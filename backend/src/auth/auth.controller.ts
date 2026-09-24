import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { HrisService } from '../hris/hris.service';
import { AuthService, type RequestMeta } from './auth.service';
import { Public } from './decorators/public.decorator';
import { LoginByTokenDto } from './dto/login-by-token.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import type { JwtPayload } from './types/jwt-payload.interface';

function requestMeta(req: Request): RequestMeta {
  // Node reports IPv4 connections as an IPv4-mapped IPv6 address
  // ("::ffff:192.168.1.2") when the server listens on a dual-stack socket —
  // strip that prefix so the plain IPv4 form is what gets logged.
  const ipAddress = req.ip?.replace(/^::ffff:/, '');
  return { userAgent: req.headers['user-agent'], ipAddress };
}

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly hrisService: HrisService,
  ) {}

  @Public()
  @Post('login')
  login(@Body() dto: LoginDto, @Req() req: Request) {
    return this.authService.login(dto, requestMeta(req));
  }

  @Public()
  @Post('refresh')
  refresh(@Body() dto: RefreshDto, @Req() req: Request) {
    return this.authService.refresh(dto, requestMeta(req));
  }

  @Public()
  @Post('login-by-token')
  loginByToken(@Body() dto: LoginByTokenDto, @Req() req: Request) {
    return this.authService.loginByToken(dto, requestMeta(req));
  }

  @Public()
  @Post('logout')
  logout(@Body() dto: RefreshDto) {
    return this.authService.logout(dto);
  }

  @Get('me')
  async me(@Req() req: Request & { user: JwtPayload }) {
    const { sub, factory } = req.user;
    const [user] = await this.hrisService.query<{
      userId: string;
      fullName: string;
      level: string | null;
      lock: number | null;
    }>(
      factory,
      'SELECT userId, fullName, level, lock FROM users WHERE userId = @userId',
      { userId: sub },
    );
    return { ...user, factory };
  }
}
