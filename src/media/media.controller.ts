import {
  Body,
  Controller,
  Delete,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { StaffAuthGuard } from '../admin-auth/staff-auth.guard.js';
import { CurrentStaff } from '../admin-auth/current-staff.decorator.js';
import type { StaffActor } from '../admin-auth/staff-auth.types.js';
import { MediaService, type UploadedImageFile } from './media.service.js';

@ApiTags('Admin - Media')
@ApiBearerAuth('access-token')
@UseGuards(StaffAuthGuard)
@Controller('admin/member/media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @ApiOperation({ summary: 'Upload image to Vercel Blob (max 5MB: JPG, PNG, WebP, GIF)' })
  @ApiConsumes('multipart/form-data')
  @ApiQuery({
    name: 'folder',
    required: false,
    enum: ['banners', 'promotions', 'coupons', 'missions', 'rewards', 'retail', 'news'],
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: { type: 'string', format: 'binary' },
      },
      required: ['file'],
    },
  })
  @Post('upload')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 5 * 1024 * 1024,
      },
    }),
  )
  uploadImage(
    @UploadedFile() file: UploadedImageFile | undefined,
    @Query('folder') folder?: string,
    @CurrentStaff() staff?: StaffActor,
  ) {
    return this.mediaService.uploadImage(file, folder, staff);
  }

  @ApiOperation({ summary: 'Delete uploaded image from Vercel Blob' })
  @Delete()
  deleteImage(
    @Body('url') url: string,
    @CurrentStaff() staff?: StaffActor,
  ) {
    return this.mediaService.deleteBlobByUrl(url ?? '', staff);
  }
}
