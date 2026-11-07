import {
  IsBoolean,
  IsIn,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export const SURVEY_FIELD_TYPES = [
  'heading',
  'paragraph',
  'shortText',
  'inputDate',
  'longText',
  'singleChoice',
  'multipleChoice',
  'image',
  'video',
  'dropdown',
  'inputTable',
  'evaluateImportant',
  'starRating',
  'scaleRating',
  'signature',
  'upload',
  'options',
  'divider',
  'pageBreak',
] as const;

export class CreateSurveyFieldDto {
  /** Id của field đã có trong DB (khi update). Field mới thì bỏ trống hoặc gửi id tạm của client. */
  @IsOptional()
  @IsString()
  id?: string;

  @IsIn(SURVEY_FIELD_TYPES)
  type: (typeof SURVEY_FIELD_TYPES)[number];

  /** Bỏ trống thì dùng vị trí trong mảng */
  @IsOptional()
  @IsInt()
  @Min(0)
  order?: number;

  @IsOptional()
  @IsString()
  label?: string;

  @IsOptional()
  @IsString()
  subtitle?: string;

  @IsOptional() @IsBoolean() required?: boolean;
  @IsOptional() @IsBoolean() disabled?: boolean;
  @IsOptional() @IsBoolean() titleBold?: boolean;
  @IsOptional() @IsBoolean() titleItalic?: boolean;
  @IsOptional() @IsBoolean() titleUnderline?: boolean;

  // Client gửi object, service sẽ JSON.stringify trước khi lưu (SQL Server không có cột Json)
  @IsOptional() @IsObject() headingProps?: Record<string, unknown>;
  @IsOptional() @IsObject() paragraphProps?: Record<string, unknown>;
  @IsOptional() @IsObject() props?: Record<string, unknown>;
}
