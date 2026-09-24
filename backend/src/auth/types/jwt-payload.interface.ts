import type { HrisFactory } from '../../hris/hris.service';

export interface JwtPayload {
  sub: string;
  factory: HrisFactory;
}
