import { Image as ImageIcon, Video as VideoIcon } from 'lucide-react';
import { mediaSrc } from '@/lib/surveyMedia';
import { cn } from '@/lib/utils';
import { createDefaultProps, type SurveyField, type TextAlign } from '@/types/survey';

/**
 * Renders an `image` / `video` field: the uploaded file, or a placeholder
 * icon when nothing has been uploaded yet. `interactive` adds video controls
 * (off in the builder canvas, where clicks select / drag the field).
 */
export function MediaBlock({
  field,
  interactive = true,
  className,
}: {
  field: SurveyField;
  interactive?: boolean;
  className?: string;
}) {
  const props = field.props ?? createDefaultProps(field.type);
  const width = typeof props.width === 'number' ? props.width : 100;
  const align = (props.align as TextAlign) ?? 'center';
  const justify = align === 'left' ? 'justify-start' : align === 'right' ? 'justify-end' : 'justify-center';
  const src = mediaSrc(props);
  const Icon = field.type === 'image' ? ImageIcon : VideoIcon;

  return (
    <div className={cn('flex', justify, className)}>
      <div style={{ width: `${width}%` }}>
        {src && field.type === 'image' && (
          <img src={src} alt="" className="h-auto w-full rounded-lg" draggable={false} />
        )}
        {src && field.type === 'video' && (
          <video
            src={src}
            controls={interactive}
            preload="metadata"
            playsInline
            className={cn('w-full rounded-lg bg-black', !interactive && 'pointer-events-none')}
          />
        )}
        {!src && (
          <div className="flex aspect-video w-full items-center justify-center rounded-lg border bg-muted/30">
            <Icon className="size-10 text-muted-foreground" />
          </div>
        )}
      </div>
    </div>
  );
}
