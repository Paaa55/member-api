import {
  BadRequestException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { del, put } from '@vercel/blob';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { AuditLogService } from '../admin-auth/audit-log.service.js';
import type { StaffActor } from '../admin-auth/staff-auth.types.js';

export type MediaFolder =
  | 'banners'
  | 'promotions'
  | 'coupons'
  | 'missions'
  | 'rewards'
  | 'retail'
  | 'news';

const ALLOWED_FOLDERS = new Set<MediaFolder>([
  'banners',
  'promotions',
  'coupons',
  'missions',
  'rewards',
  'retail',
  'news',
]);

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export interface UploadedImageFile {
  mimetype: string;
  size: number;
  buffer: Buffer;
  originalname?: string;
}

export interface UploadedMediaResult {
  url: string;
  pathname: string;
  contentType: string;
  size: number;
  storage: 'vercel-blob' | 'local';
}

function hasValidImageSignature(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  if (mimeType === 'image/gif') {
    const header = buffer.subarray(0, 6).toString('ascii');
    return header === 'GIF87a' || header === 'GIF89a';
  }
  return false;
}

@Injectable()
export class MediaService {
  constructor(private readonly auditLog: AuditLogService) {}

  sanitizeFolder(rawFolder?: string): MediaFolder {
    const normalized = rawFolder?.trim().toLowerCase() as MediaFolder;
    return ALLOWED_FOLDERS.has(normalized) ? normalized : 'banners';
  }

  async uploadImage(
    file: UploadedImageFile | undefined,
    rawFolder: string | undefined,
    staff?: StaffActor,
  ): Promise<UploadedMediaResult> {
    if (!file) {
      throw new BadRequestException('Image file is required (field name: "file")');
    }

    if (file.size <= 0 || file.size > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException('Image file size must be between 1 byte and 5 MB');
    }

    const ext = MIME_TO_EXT[file.mimetype];
    if (!ext) {
      throw new BadRequestException(
        'Unsupported image type. Allowed: JPEG, PNG, WebP, GIF',
      );
    }

    if (!hasValidImageSignature(file.buffer, file.mimetype)) {
      throw new BadRequestException('File contents do not match the declared image type');
    }

    const folder = this.sanitizeFolder(rawFolder);
    const now = new Date();
    const ym = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const filename = `${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`;
    const pathname = `tj-member/${folder}/${ym}/${filename}`;

    const driver = (process.env.STORAGE_DRIVER?.trim().toLowerCase() ||
      'vercel-blob') as 'vercel-blob' | 'local';

    let result: UploadedMediaResult;

    if (driver === 'local') {
      result = await this.saveToLocalDisk(pathname, file);
    } else {
      result = await this.saveToVercelBlob(pathname, file);
    }

    await this.auditLog.record({
      staff,
      action: 'UPLOAD',
      entityType: 'media',
      entityId: result.pathname,
      after: result,
    });

    return result;
  }

  async deleteBlobByUrl(url: string, staff?: StaffActor): Promise<{ deleted: true }> {
    const trimmed = url.trim();
    if (!trimmed) {
      throw new BadRequestException('Blob URL is required');
    }

    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      throw new BadRequestException('Invalid media URL');
    }

    if (!parsed.hostname.endsWith('.public.blob.vercel-storage.com')) {
      throw new BadRequestException('Only Vercel Blob URLs can be deleted via this endpoint');
    }

    const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
    if (!token) {
      throw new ServiceUnavailableException(
        'BLOB_READ_WRITE_TOKEN is not configured on member-api',
      );
    }

    await del(trimmed, { token });

    await this.auditLog.record({
      staff,
      action: 'DELETE',
      entityType: 'media',
      entityId: parsed.pathname,
      before: { url: trimmed },
    });

    return { deleted: true };
  }

  private async saveToVercelBlob(
    pathname: string,
    file: UploadedImageFile,
  ): Promise<UploadedMediaResult> {
    const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
    if (!token) {
      throw new ServiceUnavailableException(
        'BLOB_READ_WRITE_TOKEN is not configured on member-api. Add it to .env (or set STORAGE_DRIVER=local for offline dev).',
      );
    }

    const blob = await put(pathname, file.buffer, {
      access: 'public',
      contentType: file.mimetype,
      addRandomSuffix: true,
      token,
    });

    return {
      url: blob.url,
      pathname: blob.pathname,
      contentType: file.mimetype,
      size: file.size,
      storage: 'vercel-blob',
    };
  }

  private async saveToLocalDisk(
    pathname: string,
    file: UploadedImageFile,
  ): Promise<UploadedMediaResult> {
    const rootDir = join(process.cwd(), 'uploads');
    const targetPath = join(rootDir, pathname);
    const parentDir = join(targetPath, '..');
    await mkdir(parentDir, { recursive: true });
    await writeFile(targetPath, file.buffer);

    const publicBase = (
      process.env.MEDIA_LOCAL_PUBLIC_BASE_URL?.trim() || 'http://localhost:3001'
    ).replace(/\/+$/, '');

    return {
      url: `${publicBase}/uploads/${pathname}`,
      pathname,
      contentType: file.mimetype,
      size: file.size,
      storage: 'local',
    };
  }
}
