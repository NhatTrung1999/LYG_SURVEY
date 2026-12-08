import { useLayoutEffect, useRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

/**
 * Drop-in for a one-line canvas <input>: wraps long text onto more lines and
 * grows to fit it instead of cutting it off. Enter does not add a line break
 * (titles stay one paragraph) unless `multiline` is set.
 */
export function AutoText({
  value,
  multiline = false,
  className,
  onChange,
  onKeyDown,
  ...rest
}: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'value' | 'rows'> & {
  value: string;
  multiline?: boolean;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);

  // Fit the height to the content whenever it (or the width) changes.
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      el.style.height = 'auto';
      el.style.height = `${el.scrollHeight}px`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      onChange={(e) => {
        // Pasted line breaks become spaces in single-line fields.
        if (!multiline && /[\r\n]/.test(e.target.value)) {
          e.target.value = e.target.value.replace(/\s*[\r\n]+\s*/g, ' ');
        }
        onChange?.(e);
      }}
      onKeyDown={(e) => {
        if (!multiline && e.key === 'Enter') e.preventDefault();
        onKeyDown?.(e);
      }}
      className={cn('block resize-none overflow-hidden wrap-break-word', className)}
      {...rest}
    />
  );
}
