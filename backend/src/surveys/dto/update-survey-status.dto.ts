import { IsIn } from 'class-validator';

export const SURVEY_STATUSES = ['open', 'draft', 'closed', 'archived'] as const;

export class UpdateSurveyStatusDto {
  @IsIn(SURVEY_STATUSES)
  status: (typeof SURVEY_STATUSES)[number];
}
