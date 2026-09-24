import {
  BarChart3,
  CheckCircle2,
  ClipboardList,
  ListChecks,
  MessageSquareText,
  PieChart,
  Smile,
  Star,
  ThumbsUp,
  TrendingUp,
  Users,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const DECORATIONS = [
  { Icon: ClipboardList, top: '8%', left: '6%', size: 'size-20', rot: -12, duration: 7, delay: 0 },
  { Icon: BarChart3, top: '6%', left: '42%', size: 'size-16', rot: 6, duration: 8, delay: 0.4 },
  { Icon: PieChart, top: '20%', left: '58%', size: 'size-24', rot: 12, duration: 9, delay: 0.8 },
  { Icon: Star, top: '34%', left: '28%', size: 'size-14', rot: 6, duration: 6, delay: 1.2 },
  { Icon: CheckCircle2, top: '48%', left: '8%', size: 'size-16', rot: -6, duration: 7.5, delay: 0.2 },
  { Icon: ListChecks, top: '58%', left: '46%', size: 'size-20', rot: 12, duration: 8.5, delay: 1.6 },
  { Icon: ThumbsUp, top: '70%', left: '62%', size: 'size-14', rot: -12, duration: 7, delay: 0.6 },
  { Icon: Star, top: '78%', left: '18%', size: 'size-10', rot: 12, duration: 6.5, delay: 2 },
  { Icon: BarChart3, top: '86%', left: '52%', size: 'size-14', rot: -6, duration: 9, delay: 1 },
  { Icon: Users, top: '4%', left: '76%', size: 'size-16', rot: 6, duration: 8, delay: 1.4 },
  { Icon: TrendingUp, top: '38%', left: '72%', size: 'size-16', rot: -6, duration: 7, delay: 0.3 },
  { Icon: Smile, top: '16%', left: '20%', size: 'size-12', rot: 12, duration: 6, delay: 1.8 },
  { Icon: MessageSquareText, top: '46%', left: '36%', size: 'size-14', rot: -12, duration: 8, delay: 0.9 },
  { Icon: CheckCircle2, top: '62%', left: '80%', size: 'size-12', rot: 12, duration: 7.5, delay: 1.5 },
  { Icon: Star, top: '90%', left: '70%', size: 'size-10', rot: -6, duration: 6.5, delay: 0.5 },
  { Icon: ClipboardList, top: '2%', left: '58%', size: 'size-10', rot: 12, duration: 9, delay: 2.2 },
  { Icon: PieChart, top: '80%', left: '36%', size: 'size-12', rot: -12, duration: 7, delay: 1.1 },
] as const;

export function DecorativeIcons({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}>
      {DECORATIONS.map(({ Icon, top, left, size, rot, duration, delay }, index) => (
        <Icon
          key={index}
          className={cn('absolute animate-float', size)}
          strokeWidth={1.25}
          style={
            {
              top,
              left,
              '--rot': `${rot}deg`,
              animationDuration: `${duration}s`,
              animationDelay: `${delay}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
