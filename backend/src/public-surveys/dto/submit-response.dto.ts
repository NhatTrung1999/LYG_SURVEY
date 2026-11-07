import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDefined,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

export class SubmitAnswerDto {
  @IsString()
  @IsNotEmpty()
  fieldId: string;

  /** string | string[] | number | object — shape depends on the field type */
  @IsDefined()
  value: unknown;
}

export class SubmitResponseDto {
  /** Surveyor-info inputs (whoFillOut = 'lyGroup'), keyed by Survey.surveyorInfoFields */
  @IsOptional()
  @IsObject()
  surveyorInfo?: Record<string, string>;

  @IsOptional()
  @IsInt()
  @Min(0)
  elapsedSeconds?: number;

  @IsArray()
  @ArrayMaxSize(500)
  @ValidateNested({ each: true })
  @Type(() => SubmitAnswerDto)
  answers: SubmitAnswerDto[];
}
