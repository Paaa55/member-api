import {
  Controller,
  Post,
  Body,
  Get,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';

import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';

import { AuthService } from './auth.service.js';
import { LineLoginDto } from './dto/line-login.dto.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import * as currentUserDecorator from './decorators/current-user.decorator.js';
import { RequestOtpDto } from './dto/request-otp.dto.js';
import { VerifyOtpDto } from './dto/verify-otp.dto.js';
import { RegisterLineDto } from './dto/register-line.dto.js';
import { RegisterPhoneDto } from './dto/register-phone.dto.js';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('line')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify LINE identity and check member registration status',
  })
  @ApiResponse({ status: 200, description: 'Login successful' })
  @ApiResponse({ status: 401, description: 'Invalid LINE ID Token' })
  loginWithLine(@Body() dto: LineLoginDto) {
    return this.authService.loginWithLine(dto.idToken);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get current authenticated member' })
  @ApiResponse({ status: 200, description: 'Member profile' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  getMe(
    @currentUserDecorator.CurrentUser()
    user: currentUserDecorator.CurrentUserPayload,
  ) {
    return this.authService.getMe(user.sub);
  }

  @Post('request-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request phone verification OTP' })
  requestOtp(@Body() dto: RequestOtpDto) {
    return this.authService.requestOtp(dto);
  }

  @Post('verify-otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify phone OTP' })
  verifyOtp(@Body() dto: VerifyOtpDto) {
    return this.authService.verifyOtp(dto);
  }

  @Post('register/line')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Complete member registration with LINE' })
  registerWithLine(@Body() dto: RegisterLineDto) {
    return this.authService.registerWithLine(dto);
  }

  @Post('register/phone')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register member with phone OTP' })
  registerWithPhone(@Body() dto: RegisterPhoneDto) {
    return this.authService.registerWithPhone(dto);
  }
}
