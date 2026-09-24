import { createHash } from 'crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { VarChar } from 'mssql';
import { HRIS_FACTORIES, HrisFactory, HrisService } from '../hris/hris.service';
import { PrismaService } from '../prisma/prisma.service';
import { LoginByTokenDto } from './dto/login-by-token.dto';
import { LoginDto } from './dto/login.dto';
import { RefreshDto } from './dto/refresh.dto';
import { JwtPayload } from './types/jwt-payload.interface';

/** Metadata captured from the HTTP request for session logging — never trusted for authorization. */
export interface RequestMeta {
  userAgent?: string;
  ipAddress?: string;
}

interface HrisUserProfileRow {
  userId: string;
  fullName: string;
  level: string | null;
  lock: number | null;
}

/** Shape of the base64-decoded `?ID=` payload built by the portal's SSO launcher. */
interface PortalSsoPayload {
  account_actual?: string;
  timestamp?: number;
}

/**
 * Factory whose `users` table (in LIY_ERP) stores passwords in plaintext,
 * matching the legacy system's `comparePasswordLYG`. All other factories use
 * a double SHA1 hash, matching the legacy system's `comparePasswordSHA`.
 */
const PLAINTEXT_PASSWORD_FACTORY: HrisFactory = 'LYG';

/**
 * How old a portal SSO link may be before we refuse it. The portal never
 * enforced this itself, but since the link's only "proof" is knowledge of an
 * account_actual (no signature — see loginByToken), shrinking the replay
 * window meaningfully reduces risk if a link ends up in browser history,
 * server logs, or a proxy, at no cost to the normal click-through flow.
 */
const SSO_LINK_MAX_AGE_MS = 5 * 60 * 1000;

@Injectable()
export class AuthService {
  constructor(
    private readonly hrisService: HrisService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {}

  async login({ userId, password, factory }: LoginDto, meta: RequestMeta = {}) {
    try {
      const user = await this.getActiveUser(factory, userId);

      const passwordValid =
        factory === PLAINTEXT_PASSWORD_FACTORY
          ? await this.verifyPlainPassword(factory, userId, password)
          : await this.verifyHashedPassword(factory, userId, password);

      if (!passwordValid) {
        throw new UnauthorizedException('Invalid password');
      }

      const tokens = await this.issueTokens(
        { sub: user.userId, factory },
        { ...user, factory },
        { loginMethod: 'password', ...meta },
      );
      await this.recordLoginHistory({ userId, factory, loginMethod: 'password', success: true, ...meta });
      return tokens;
    } catch (error) {
      await this.recordFailedLogin(error, { userId, factory, loginMethod: 'password', ...meta });
      throw error;
    }
  }

  /**
   * SSO handoff from the company portal (erp.lacty.com.vn): the user already
   * signed in there, clicks the "Survey MGMT" tile, and the portal redirects
   * here with `?ID=<base64 JSON>` containing `account_actual` (factory code
   * + userId, e.g. "LYV31759"). This intentionally mirrors the legacy
   * system's behavior/trust model as-is (no signature — anyone holding a
   * copy of the link can use it) per explicit decision; the only hardening
   * added is the link-age check below, which needs no portal-side change.
   */
  async loginByToken({ id }: LoginByTokenDto, meta: RequestMeta = {}) {
    let payload: PortalSsoPayload;
    try {
      payload = JSON.parse(Buffer.from(id, 'base64').toString('utf8'));
    } catch {
      throw new UnauthorizedException('Invalid login link');
    }

    if (typeof payload.timestamp === 'number') {
      const age = Date.now() - payload.timestamp;
      if (Math.abs(age) > SSO_LINK_MAX_AGE_MS) {
        throw new UnauthorizedException('This login link has expired');
      }
    }

    const { factory, userId } = this.parseAccountActual(payload.account_actual);

    try {
      const user = await this.getActiveUser(factory, userId);
      const tokens = await this.issueTokens(
        { sub: user.userId, factory },
        { ...user, factory },
        { loginMethod: 'sso', ...meta },
      );
      await this.recordLoginHistory({ userId, factory, loginMethod: 'sso', success: true, ...meta });
      return tokens;
    } catch (error) {
      await this.recordFailedLogin(error, { userId, factory, loginMethod: 'sso', ...meta });
      throw error;
    }
  }

  private parseAccountActual(accountActual: string | undefined) {
    if (!accountActual || accountActual === 'admin') {
      throw new UnauthorizedException('Invalid login link');
    }

    const factory = accountActual.slice(0, 3).toUpperCase();
    const userId = accountActual.slice(3);

    if (!userId || !HRIS_FACTORIES.includes(factory as HrisFactory)) {
      throw new UnauthorizedException('Invalid login link');
    }

    return { factory: factory as HrisFactory, userId };
  }

  async refresh({ refreshToken }: RefreshDto, meta: RequestMeta = {}) {
    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // The JWT signature alone only proves the token was issued by us — the
    // DB-backed session is what lets a logout (or reuse of an
    // already-rotated token) actually invalidate it before its 7-day expiry.
    const session = await this.prisma.userSession.findUnique({
      where: { refreshTokenHash: this.hashToken(refreshToken) },
    });
    if (!session || session.revokedAt) {
      throw new UnauthorizedException('Session has been revoked');
    }

    const user = await this.getActiveUser(payload.factory, payload.sub);

    return this.issueTokens(
      { sub: user.userId, factory: payload.factory },
      { ...user, factory: payload.factory },
      { loginMethod: session.loginMethod as 'password' | 'sso', ...meta, rotateSessionId: session.id },
    );
  }

  async logout({ refreshToken }: RefreshDto) {
    await this.prisma.userSession.updateMany({
      where: { refreshTokenHash: this.hashToken(refreshToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { success: true };
  }

  private hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }

  private async recordLoginHistory(entry: {
    userId: string;
    factory: string;
    loginMethod: 'password' | 'sso';
    success: boolean;
    failureReason?: string;
    userAgent?: string;
    ipAddress?: string;
  }) {
    await this.prisma.loginHistory.create({ data: entry });
  }

  /** Only logs actual auth rejections (wrong password, locked, ...) — not infra errors like a DB timeout. */
  private async recordFailedLogin(
    error: unknown,
    entry: { userId: string; factory: string; loginMethod: 'password' | 'sso' } & RequestMeta,
  ) {
    if (!(error instanceof UnauthorizedException)) return;
    const response = error.getResponse();
    const failureReason = typeof response === 'string' ? response : (response as { message?: string }).message;
    await this.recordLoginHistory({ ...entry, success: false, failureReason });
  }

  private async getActiveUser(factory: HrisFactory, userId: string) {
    const [user] = await this.hrisService.query<HrisUserProfileRow>(
      factory,
      'SELECT userId, fullName, level, lock FROM users WHERE userId = @userId',
      { userId: { type: VarChar, value: userId } },
    );

    if (!user) {
      throw new UnauthorizedException('Account not found');
    }
    if (user.lock === 1) {
      throw new UnauthorizedException('Account is locked');
    }
    return user;
  }

  private async verifyPlainPassword(
    factory: HrisFactory,
    userId: string,
    password: string,
  ) {
    const [row] = await this.hrisService.query<{ password: string }>(
      factory,
      'SELECT password FROM users WHERE userId = @userId',
      { userId: { type: VarChar, value: userId } },
    );
    return Boolean(row) && password === row.password;
  }

  /**
   * Mirrors the legacy `comparePasswordSHA`: both the stored hash and the
   * hash of the submitted password are computed/cast by SQL Server itself
   * (HASHBYTES/CAST), so the comparison stays byte-identical regardless of
   * collation/encoding quirks — matching exactly how the original hashes
   * were produced.
   */
  private async verifyHashedPassword(
    factory: HrisFactory,
    userId: string,
    password: string,
  ) {
    const [storedRow] = await this.hrisService.query<{ password: Buffer }>(
      factory,
      'SELECT CAST(password AS VARBINARY) AS password FROM users WHERE userId = @userId',
      { userId: { type: VarChar, value: userId } },
    );
    const [hashRow] = await this.hrisService.query<{ hash: Buffer }>(
      factory,
      "SELECT CAST(HASHBYTES('SHA1', HASHBYTES('SHA1', @password)) AS VARBINARY(20)) AS hash",
      { password: { type: VarChar, value: password } },
    );
    if (!storedRow || !hashRow) {
      return false;
    }
    return Buffer.compare(storedRow.password, hashRow.hash) === 0;
  }

  private async issueTokens(
    payload: JwtPayload,
    user: { userId: string; fullName: string; level: string | null; factory: HrisFactory },
    session: RequestMeta & { loginMethod: 'password' | 'sso'; rotateSessionId?: string },
  ) {
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: this.configService.get<string>('JWT_ACCESS_EXPIRES_IN', '30m') as never,
      }),
      this.jwtService.signAsync(payload, {
        secret: this.configService.getOrThrow<string>('JWT_REFRESH_SECRET'),
        expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRES_IN', '7d') as never,
      }),
    ]);

    const { exp } = this.jwtService.decode<{ exp: number }>(refreshToken);
    const sessionData = {
      refreshTokenHash: this.hashToken(refreshToken),
      userAgent: session.userAgent,
      ipAddress: session.ipAddress,
      expiresAt: new Date(exp * 1000),
      lastUsedAt: new Date(),
    };

    if (session.rotateSessionId) {
      await this.prisma.userSession.update({
        where: { id: session.rotateSessionId },
        data: sessionData,
      });
    } else {
      await this.prisma.userSession.create({
        data: {
          userId: user.userId,
          factory: user.factory,
          loginMethod: session.loginMethod,
          ...sessionData,
        },
      });
    }

    return { accessToken, refreshToken, user };
  }
}
