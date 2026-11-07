import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

/** `tzOffset`: the viewer's UTC offset in minutes (Vietnam = 420), for day grouping. */
export class TimezoneQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(-840)
  @Max(840)
  tzOffset?: number;
}

export class ListResponsesQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number;

  /** Matches the surveyor's Person_ID or any surveyor-info value. */
  @IsOptional()
  @IsString()
  search?: string;
}
