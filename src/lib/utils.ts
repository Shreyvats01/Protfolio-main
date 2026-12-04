import { clsx, type ClassValue } from "clsx"
import { extendTailwindMerge } from "tailwind-merge"

/**
 * tailwind-merge must know about the custom type scale and elevation tokens
 * defined in globals.css; otherwise e.g. `text-eyebrow` is mistaken for a
 * text color and silently dropped when merged with `text-muted-subtle`.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "display-2xl",
            "display-xl",
            "display-lg",
            "display-md",
            "display-sm",
            "lead",
            "body",
            "eyebrow",
          ],
        },
      ],
      shadow: [{ shadow: ["soft", "lift", "float"] }],
    },
  },
})

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
