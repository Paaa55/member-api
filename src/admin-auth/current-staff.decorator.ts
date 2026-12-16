import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { StaffActor, StaffAuthenticatedRequest } from './staff-auth.types.js';

export const CurrentStaff = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): StaffActor | undefined => {
    const request = ctx.switchToHttp().getRequest<StaffAuthenticatedRequest>();
    return request.staff;
  },
);
