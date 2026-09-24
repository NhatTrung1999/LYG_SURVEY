import { Archive, BarChart3, BookOpen, ClipboardList, Layers } from 'lucide-react';

export const NAV_ITEMS = [
  { key: 'allSurveys', icon: ClipboardList, to: '/' },
  { key: 'onlinePoll', icon: BarChart3, to: '/online-poll' },
  { key: 'surveyBank', icon: Layers, to: '/survey-bank' },
  { key: 'archive', icon: Archive, to: '/archive' },
  { key: 'userManual', icon: BookOpen, to: '/user-manual' },
] as const;
