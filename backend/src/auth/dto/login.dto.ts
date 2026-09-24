import { IsIn, IsNotEmpty, IsString } from 'class-validator';
import { HRIS_FACTORIES, type HrisFactory } from '../../hris/hris.service';

export class LoginDto {
  @IsString()
  @IsNotEmpty()
  userId: string;

  @IsString()
  @IsNotEmpty()
  password: string;

  @IsIn(HRIS_FACTORIES)
  factory: HrisFactory;
}
