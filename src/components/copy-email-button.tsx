"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { buttonStyles, type ButtonStyleProps } from "@/components/primitives";
import { cn } from "@/lib/utils";

export function CopyEmailButton({
  email,
  label = "Copy email",
  className,
  variant = "secondary",
  size = "md",
}: {
  email: string;
  label?: string;
  className?: string;
} & ButtonStyleProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      window.location.href = `mailto:${email}`;
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={cn(buttonStyles({ variant, size }), className)}
    >
      <span className="relative inline-flex size-4 items-center justify-center">
        <Copy
          aria-hidden="true"
          className={cn(
            "absolute size-4 transition-all duration-300 ease-out-expo",
            copied ? "scale-50 opacity-0" : "scale-100 opacity-100"
          )}
        />
        <Check
          aria-hidden="true"
          className={cn(
            "absolute size-4 text-brand transition-all duration-300 ease-out-expo",
            copied ? "scale-100 opacity-100" : "scale-50 opacity-0"
          )}
        />
      </span>
      <span aria-live="polite">{copied ? "Copied" : label}</span>
    </button>
  );
}
