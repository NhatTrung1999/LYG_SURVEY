import { useLayoutEffect, useRef, useState } from "react"

import { cn } from "@/lib/utils"

interface SlidingToggleOption<T extends string> {
  value: T
  label: string
  disabled?: boolean
}

interface SlidingToggleProps<T extends string> {
  value: T
  onChange: (value: T) => void
  options: SlidingToggleOption<T>[]
  className?: string
  thumbClassName?: string
  activeClassName?: string
  inactiveClassName?: string
}

function SlidingToggle<T extends string>({
  value,
  onChange,
  options,
  className,
  thumbClassName = "bg-emerald-500 shadow-sm",
  activeClassName = "text-white",
  inactiveClassName = "text-muted-foreground hover:text-foreground",
}: SlidingToggleProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null)
  const buttonRefs = useRef<Partial<Record<T, HTMLButtonElement | null>>>({})
  const [thumb, setThumb] = useState<{ left: number; width: number } | null>(null)

  useLayoutEffect(() => {
    function measure() {
      const container = containerRef.current
      const button = buttonRefs.current[value]
      if (!container || !button) return
      const containerRect = container.getBoundingClientRect()
      const buttonRect = button.getBoundingClientRect()
      setThumb({ left: buttonRect.left - containerRect.left, width: buttonRect.width })
    }
    measure()
    window.addEventListener("resize", measure)
    return () => window.removeEventListener("resize", measure)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, options.map((o) => o.label).join("|")])

  return (
    <div
      ref={containerRef}
      className={cn("relative inline-flex shrink-0 rounded-full bg-muted p-1 text-sm", className)}
    >
      {thumb && (
        <span
          aria-hidden
          className={cn(
            "absolute top-1 bottom-1 rounded-full transition-[left,width] duration-300 ease-out",
            thumbClassName
          )}
          style={{ left: thumb.left, width: thumb.width }}
        />
      )}
      {options.map((option) => (
        <button
          key={option.value}
          ref={(el) => {
            buttonRefs.current[option.value] = el
          }}
          type="button"
          disabled={option.disabled}
          onClick={() => !option.disabled && onChange(option.value)}
          className={cn(
            "relative z-10 rounded-full px-4 py-1.5 font-semibold whitespace-nowrap transition-colors duration-300",
            option.disabled
              ? "cursor-not-allowed text-muted-foreground/50"
              : value === option.value
                ? activeClassName
                : inactiveClassName
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

export { SlidingToggle }
