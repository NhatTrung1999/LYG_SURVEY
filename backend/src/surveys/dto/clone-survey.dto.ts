import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CloneSurveyDto {
  /** Tên bản sao (frontend gửi kèm hậu tố đã dịch). Bỏ trống thì lấy tên gốc. */
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  title?: string;
}
