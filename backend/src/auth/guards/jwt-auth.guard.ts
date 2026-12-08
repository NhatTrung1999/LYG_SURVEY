import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      // Public routes stay open, but a valid token still sets req.user so a
      // route can tell who is calling (e.g. LYG APP surveys need a login).
      // A missing / invalid / expired token just means "anonymous" here.
      const req = context
        .switchToHttp()
        .getRequest<{ headers?: Record<string, unknown> }>();
      if (req.headers?.authorization) {
        try {
          await super.canActivate(context);
        } catch {
          /* anonymous */
        }
      }
      return true;
    }
    return (await super.canActivate(context)) as boolean;
  }
}
