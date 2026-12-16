import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHash } from 'node:crypto';
import type { StaffActor, StaffAuthenticatedRequest } from './staff-auth.types.js';

interface CachedStaffEntry {
  actor: StaffActor;
  expiresAt: number;
}

const CACHE_TTL_MS = 30_000;
const MAX_CACHE_ENTRIES = 500;

@Injectable()
export class StaffAuthGuard implements CanActivate {
  private readonly cache = new Map<string, CachedStaffEntry>();

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<StaffAuthenticatedRequest>();
    const authorization = request.headers.authorization;
    const [scheme, token] = authorization?.split(' ') ?? [];

    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('Staff Bearer token is required');
    }

    const actor = await this.resolveStaffFromToken(token);
    this.assertRequiredRoles(actor);
    request.staff = actor;
    return true;
  }

  private assertRequiredRoles(actor: StaffActor): void {
    const rawRequired = process.env.STAFF_AUTH_REQUIRED_ROLES?.trim();
    if (!rawRequired) return;

    const requiredRoles = rawRequired
      .split(',')
      .map((role) => role.trim())
      .filter(Boolean);

    if (requiredRoles.length === 0) return;

    const hasMatch = requiredRoles.some((role) => actor.roles.includes(role));
    if (!hasMatch) {
      throw new ForbiddenException('Insufficient staff permissions for TJ Member Admin');
    }
  }

  private async resolveStaffFromToken(token: string): Promise<StaffActor> {
    if (
      process.env.NODE_ENV !== 'production' &&
      process.env.STAFF_AUTH_DEV_BYPASS === 'true'
    ) {
      return {
        id: 'dev-staff',
        username: 'dev-staff',
        name: 'Development Staff',
        roles: ['member_cms', 'member_coupon'],
      };
    }

    const cacheKey = createHash('sha256').update(token).digest('hex');
    const cached = this.cache.get(cacheKey);
    const now = Date.now();
    if (cached && cached.expiresAt > now) {
      return cached.actor;
    }

    const authMeUrl =
      process.env.STAFF_AUTH_ME_URL?.trim() ||
      'https://auth-prod.tjinternal.com/auth/v1/me';

    let response: Response;
    try {
      response = await fetch(authMeUrl, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
        signal: AbortSignal.timeout(5_000),
      });
    } catch {
      throw new UnauthorizedException('Unable to verify staff token with auth service');
    }

    if (!response.ok) {
      this.cache.delete(cacheKey);
      throw new UnauthorizedException('Invalid or expired staff token');
    }

    const payload = (await response.json()) as Record<string, unknown>;
    const actor = this.parseActor(payload);

    if (this.cache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey) this.cache.delete(oldestKey);
    }
    this.cache.set(cacheKey, { actor, expiresAt: now + CACHE_TTL_MS });

    return actor;
  }

  private toSafeString(value: unknown): string | null {
    if (typeof value === 'string' && value.trim()) return value.trim();
    if (typeof value === 'number') return String(value);
    return null;
  }

  private parseActor(payload: Record<string, unknown>): StaffActor {
    const data =
      payload.data && typeof payload.data === 'object'
        ? (payload.data as Record<string, unknown>)
        : payload;

    const id =
      this.toSafeString(data.id) ??
      this.toSafeString(data.employee_id) ??
      this.toSafeString(data.username) ??
      'unknown';
    const username =
      this.toSafeString(data.username) ?? this.toSafeString(data.email) ?? id;
    const firstName = this.toSafeString(data.first_name) ?? '';
    const lastName = this.toSafeString(data.last_name) ?? '';
    const fullName =
      this.toSafeString(data.name) ?? (`${firstName} ${lastName}`.trim() || username);

    const rawRoles = Array.isArray(data.roles) ? data.roles : [];
    const roles = rawRoles
      .map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object' && 'name' in item) {
          return this.toSafeString((item as Record<string, unknown>).name) ?? '';
        }
        return '';
      })
      .filter(Boolean);

    return {
      id,
      username,
      name: fullName,
      roles,
    };
  }
}
