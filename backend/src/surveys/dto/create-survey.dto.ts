import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { CreateSurveyFieldDto } from './create-survey-field.dto';

export class CreateSurveyDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(500)
  title: string;

  @IsOptional()
  @IsIn(['open', 'draft', 'closed', 'archived'])
  status?: string;

  @IsOptional()
  @IsIn(['public', 'private'])
  visibility?: string;

  /**
   * Ảnh nền đã upload (`/public/backgrounds/<uuid>.<ext>`) hoặc nền có sẵn
   * (`preset:<key>`); null = không có nền. Không nhận URL tùy ý vì giá trị
   * này được đưa vào CSS của trang công khai.
   */
  @IsOptional()
  @Matches(
    /^(\/public\/backgrounds\/[0-9a-f-]{36}\.(jpg|png|webp|gif)|preset:[a-z0-9-]{1,40})$/,
  )
  backgroundImageUrl?: string | null;
  @IsOptional() @IsBoolean() transparent?: boolean;

  @IsOptional()
  @IsIn(['classic', 'card'])
  layout?: string;

  @IsOptional() @IsBoolean() checkInOutEnabled?: boolean;

  @IsOptional()
  @IsIn(['anonymous', 'lyGroup', 'lygApp'])
  whoFillOut?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  surveyorInfoFields?: string[];

  @IsOptional() @IsBoolean() displayElapsedTime?: boolean;
  @IsOptional() @IsBoolean() showEndTime?: boolean;

  @IsOptional()
  @IsDateString()
  /** ISO string; null = không có ngày kết thúc */
  endDate?: string | null;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => CreateSurveyFieldDto) // bắt buộc có để validate object lồng nhau
  fields?: CreateSurveyFieldDto[];
}
