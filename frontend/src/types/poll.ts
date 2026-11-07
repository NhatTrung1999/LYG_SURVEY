import { createId } from '@/lib/utils';

export type PollQuestionType = 'singleChoice' | 'multipleChoice';

export interface PollQuestion {
  id: string;
  type: PollQuestionType;
  label: string;
  options: string[];
}

export function createPollQuestion(type: PollQuestionType): PollQuestion {
  return { id: createId(), type, label: '', options: ['', ''] };
}
