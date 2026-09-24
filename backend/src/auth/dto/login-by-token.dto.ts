import { IsNotEmpty, IsString } from 'class-validator';

export class LoginByTokenDto {
  /** The base64-encoded `?ID=` payload produced by the portal's SSO launcher. */
  @IsString()
  @IsNotEmpty()
  id: string;
}
