"use client";

import React, { useState } from "react";
import { ArrowUpRight, Check, Send } from "lucide-react";
import { GithubIcon, LinkedinIcon, XIcon } from "@/components/icons";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CopyEmailButton } from "@/components/copy-email-button";
import { LocalTime } from "@/components/local-time";
import { ButtonArrow, Eyebrow, buttonStyles } from "@/components/primitives";
import { siteConfig } from "@/lib/site-config";
import { cn } from "@/lib/utils";

const PROFILES = [
  {
    label: "GitHub",
    href: siteConfig.socials.github,
    handle: `@${siteConfig.handle}`,
    Icon: GithubIcon,
  },
  {
    label: "X",
    href: siteConfig.socials.x,
    handle: `@${siteConfig.handle}`,
    Icon: XIcon,
  },
  {
    label: "LinkedIn",
    href: siteConfig.socials.linkedin,
    handle: siteConfig.handle,
    Icon: LinkedinIcon,
  },
];

export function ContactSection() {
  const [senderEmail, setSenderEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<
    "idle" | "sending" | "sent" | "fallback" | "invalid"
  >("idle");

  const emailLooksValid = senderEmail.trim().includes("@");
  const messageLooksValid = message.trim().length >= 5;
  const emailInvalid = status === "invalid" && !emailLooksValid;
  const messageInvalid = status === "invalid" && !messageLooksValid;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = senderEmail.trim();
    const trimmedMessage = message.trim();

    if (
      !trimmedEmail ||
      !trimmedEmail.includes("@") ||
      trimmedMessage.length < 5
    ) {
      setStatus("invalid");
      return;
    }

    setStatus("sending");
    try {
      const res = await fetch(siteConfig.contact.mailEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: trimmedEmail,
          email: trimmedEmail,
          to: siteConfig.contact.email,
          subject: `Message from ${trimmedEmail}`,
          message: trimmedMessage,
        }),
      });

      if (res.ok) {
        setStatus("sent");
        setSenderEmail("");
        setMessage("");
        return;
      }
      setStatus("fallback");
    } catch {
      setStatus("fallback");
    }
  };

  return (
    <div className="grid gap-16 border-t border-border pt-12 sm:pt-16 lg:grid-cols-12 lg:gap-12">
      {/* Direct details */}
      <div className="space-y-14 lg:col-span-5">
        <div className="space-y-6">
          <Eyebrow index="01">Email</Eyebrow>
          <a
            href={`mailto:${siteConfig.contact.email}`}
            className="group block w-fit max-w-full font-display text-[clamp(1.875rem,1.4rem+1.6vw,2.75rem)] leading-[1.1] text-foreground [overflow-wrap:anywhere]"
          >
            <span className="link-underline-group">
              {siteConfig.contact.email}
            </span>
          </a>
          <div className="flex flex-wrap gap-3 pt-2">
            <a
              href={`mailto:${siteConfig.contact.email}`}
              className={buttonStyles()}
            >
              Email me
              <ButtonArrow />
            </a>
            <CopyEmailButton email={siteConfig.contact.email} />
          </div>
        </div>

        <div className="space-y-6">
          <Eyebrow index="02">Elsewhere</Eyebrow>
          <ul className="border-t border-border">
            {PROFILES.map(({ label, href, handle, Icon }) => (
              <li key={label} className="border-b border-border">
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex min-h-16 items-center justify-between gap-4 py-4"
                >
                  <span className="inline-flex items-center gap-3.5">
                    <Icon className="size-[18px] text-muted-subtle transition-colors duration-300 group-hover:text-foreground" />
                    <span className="text-[17px] font-medium tracking-tight text-foreground">
                      {label}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-2 font-mono text-[12px] text-muted-subtle transition-colors duration-300 group-hover:text-brand">
                    {handle}
                    <ArrowUpRight
                      aria-hidden="true"
                      className="size-3.5 transition-transform duration-300 ease-out-expo group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                    />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-4">
          <Eyebrow index="03">Based in</Eyebrow>
          <p className="text-[17px] text-foreground">
            {siteConfig.location}{" "}
            <span className="text-muted-subtle">
              · <LocalTime />
            </span>
          </p>
        </div>
      </div>

      {/* Message form */}
      <div className="lg:col-span-7">
        <form
          onSubmit={handleSubmit}
          noValidate
          aria-labelledby="contact-form-heading"
          className="rounded-2xl border border-border bg-surface p-6 shadow-soft sm:p-10"
        >
          <div className="space-y-3">
            <h2
              id="contact-form-heading"
              className="font-display text-display-sm font-normal text-foreground"
            >
              Send a <em className="text-brand">message.</em>
            </h2>
            <p className="max-w-md text-[15px] leading-relaxed text-muted-foreground">
              Messages go straight to my inbox. If delivery fails, you can send
              it from your own email app instead.
            </p>
          </div>

          <div className="mt-10 space-y-6">
            <div className="space-y-2.5">
              <label
                htmlFor="contact-email"
                className="block font-mono text-eyebrow uppercase text-muted-subtle"
              >
                Your email
              </label>
              <Input
                id="contact-email"
                type="email"
                autoComplete="email"
                required
                value={senderEmail}
                aria-invalid={emailInvalid || undefined}
                aria-describedby={emailInvalid ? "contact-status" : undefined}
                onChange={(e) => {
                  setSenderEmail(e.target.value);
                  if (status === "invalid") setStatus("idle");
                }}
                placeholder="you@example.com"
              />
            </div>

            <div className="space-y-2.5">
              <label
                htmlFor="contact-message"
                className="block font-mono text-eyebrow uppercase text-muted-subtle"
              >
                Message
              </label>
              <Textarea
                id="contact-message"
                rows={5}
                required
                value={message}
                aria-invalid={messageInvalid || undefined}
                aria-describedby={messageInvalid ? "contact-status" : undefined}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (status === "invalid") setStatus("idle");
                }}
                placeholder="What would you like to discuss?"
              />
            </div>
          </div>

          <div className="mt-8 flex flex-col-reverse gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div
              id="contact-status"
              aria-live="polite"
              className="min-h-5 text-sm leading-relaxed"
            >
              {status === "invalid" && (
                <span className="text-destructive">
                  Please enter a valid email and a short message.
                </span>
              )}
              {status === "sent" && (
                <span className="inline-flex items-center gap-2 text-success">
                  <Check className="size-4" aria-hidden="true" />
                  Sent — thanks for reaching out.
                </span>
              )}
              {status === "fallback" && (
                <a
                  href={`mailto:${siteConfig.contact.email}?subject=${encodeURIComponent(
                    `Message from ${senderEmail || "Portfolio"}`
                  )}&body=${encodeURIComponent(message)}`}
                  className="text-brand underline decoration-brand/40 underline-offset-4 transition-colors hover:decoration-brand"
                >
                  Couldn&apos;t reach the mail server — send it from your email
                  app instead →
                </a>
              )}
            </div>

            <button
              type="submit"
              disabled={status === "sending"}
              className={cn(buttonStyles({ size: "lg" }), "self-start sm:self-auto")}
            >
              {status === "sending" ? "Sending…" : "Send message"}
              <Send
                aria-hidden="true"
                className="size-4 transition-transform duration-300 ease-out-expo group-hover/btn:-translate-y-0.5 group-hover/btn:translate-x-0.5"
              />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
