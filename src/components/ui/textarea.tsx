import * as React from "react"

import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-36 w-full rounded-xl border border-input bg-background px-4 py-3 text-[15px] leading-relaxed text-foreground transition-[border-color,box-shadow] duration-200 outline-none placeholder:text-muted-subtle hover:border-border-strong focus-visible:border-brand focus-visible:ring-4 focus-visible:ring-brand-soft focus-visible:outline-none aria-invalid:border-destructive disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
