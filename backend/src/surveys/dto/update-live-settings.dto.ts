import { IsBoolean, IsDateString, IsIn, IsOptional } from 'class-validator';

/**
 * Những cài đặt vẫn được sửa khi survey đã bị khóa (đang mở hoặc đã có câu
 * trả lời): không đụng tới câu hỏi / câu trả lời nên không làm sai dữ liệu.
 */
export class UpdateLiveSettingsDto {
  @IsOptional()
  @IsIn(['public', 'private'])
  visibility?: string;

  @IsOptional() @IsBoolean() showEndTime?: boolean;

  @IsOptional()
  @IsDateString()
  /** ISO string; null = không có ngày kết thúc */
  endDate?: string | null;
}
