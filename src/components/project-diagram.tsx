"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import {
  getDiagramConfig,
  stageName,
  type DiagramConfig,
} from "@/data/diagrams";
import { cn } from "@/lib/utils";

export type DiagramType =
  | "lemon-signer"
  | "solana-vault"
  | "wiki-realtime"
  | "spl-launchpad"
  | "media-pipeline"
  | string;

const pad = (n: number) => String(n).padStart(2, "0");

/** Small screens: the same stages as a numbered vertical timeline. */
function MobileStepStack({
  config,
  activeStep,
  onSelectStep,
}: {
  config: DiagramConfig;
  activeStep: number;
  onSelectStep: (idx: number) => void;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface-2 sm:hidden">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3 font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted-subtle">
        <span className="truncate">{config.header}</span>
        <span className="shrink-0">{config.tech}</span>
      </div>

      <ol
        aria-label={`Architecture stages for ${config.header}`}
        className="space-y-1 p-2"
      >
        {config.steps.map((item, index) => {
          const isSelected = activeStep === index;
          const isLast = index === config.steps.length - 1;
          return (
            <li key={item.step}>
              <button
                type="button"
                onClick={() => onSelectStep(index)}
                aria-pressed={isSelected}
                className={cn(
                  "flex w-full gap-4 rounded-xl px-3.5 pt-4 text-left transition-[background-color,box-shadow] duration-300 ease-out-expo",
                  isLast ? "pb-4" : "pb-0",
                  isSelected ? "bg-card shadow-soft" : "hover:bg-card/50"
                )}
              >
                <span className="flex w-8 shrink-0 flex-col items-center">
                  <span
                    className={cn(
                      "font-display text-[1.625rem] leading-none tabular-nums transition-colors duration-300",
                      isSelected ? "text-brand" : "text-muted-subtle"
                    )}
                  >
                    {pad(index + 1)}
                  </span>
                  {!isLast && (
                    <span
                      aria-hidden="true"
                      className="mt-3 w-px flex-1 bg-border-strong"
                    />
                  )}
                </span>
                <span className={cn("min-w-0 space-y-1", !isLast && "pb-5")}>
                  <span className="block font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted-subtle">
                    {stageName(item)}
                  </span>
                  <span className="block text-[15px] font-medium text-foreground">
                    {item.title}
                  </span>
                  <span className="block text-sm leading-relaxed text-muted-foreground">
                    {item.detail}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function ProjectDiagram({
  type,
  title,
}: {
  type?: DiagramType;
  title: string;
}) {
  const config = getDiagramConfig(type || "", title);
  const defaultIdx = Math.max(
    0,
    config.steps.findIndex((s) => s.accent)
  );
  const [activeStep, setActiveStep] = useState<number>(defaultIdx);

  if (!type) return null;

  const currentStep = config.steps[activeStep] || config.steps[0];

  return (
    <div>
      <MobileStepStack
        config={config}
        activeStep={activeStep}
        onSelectStep={setActiveStep}
      />

      {/* ≥ 640px: interactive SVG drawing with a synchronized readout */}
      <div className="relative isolate hidden overflow-hidden rounded-2xl border border-border bg-surface-2 sm:block">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 bg-dots [mask-image:radial-gradient(ellipse_75%_70%_at_50%_45%,black_30%,transparent_80%)]"
        />

        <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-3 lg:px-6">
          <p className="min-w-0 truncate font-mono text-[11px] uppercase tracking-[0.12em] text-muted-subtle">
            {config.header}
          </p>
          <div className="flex shrink-0 items-center gap-4">
            <span className="hidden font-mono text-[11px] uppercase tracking-[0.12em] text-muted-subtle md:inline">
              {config.tech}
            </span>
            <div
              role="group"
              aria-label="Select a stage"
              className="flex items-center gap-0.5 rounded-full border border-border bg-card/80 p-0.5"
            >
              {config.steps.map((step, idx) => {
                const isSelected = activeStep === idx;
                return (
                  <button
                    key={step.step}
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    onMouseEnter={() => setActiveStep(idx)}
                    aria-pressed={isSelected}
                    aria-label={`Stage ${idx + 1}: ${step.title}`}
                    className={cn(
                      "h-7 min-w-9 rounded-full px-2.5 font-mono text-[11px] tabular-nums transition-colors duration-200",
                      isSelected
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-subtle hover:text-foreground"
                    )}
                  >
                    {pad(idx + 1)}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-[52rem] px-4 py-7 md:px-8 md:py-10">
          {type === "lemon-signer" && (
            <svg
              viewBox="0 0 640 160"
              role="img"
              aria-label={`Architecture diagram for ${title}: Telegram client sends commands to the Rust Tokio dispatcher, which simulates and signs transactions before sending them to Solana RPC`}
              className="h-auto w-full"
            >
              <defs>
                <marker
                  id="arrow-brand-lemon"
                  viewBox="0 0 10 10"
                  refX="7"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--brand)" />
                </marker>
                <marker
                  id="arrow-muted-lemon"
                  viewBox="0 0 10 10"
                  refX="7"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--muted-subtle)" />
                </marker>
              </defs>

              <g
                className="cursor-pointer"
                onClick={() => setActiveStep(0)}
                onMouseEnter={() => setActiveStep(0)}
              >
                <rect
                  x="12"
                  y="40"
                  width="124"
                  height="80"
                  rx="10"
                  fill="var(--card)"
                  stroke={activeStep === 0 ? "var(--brand)" : "var(--border)"}
                  strokeWidth={activeStep === 0 ? "1.75" : "1.25"}
                />
                <text x="26" y="64" fill={activeStep === 0 ? "var(--brand)" : "var(--muted-subtle)"} fontSize="9.5" className="font-mono">
                  01 · CHAT
                </text>
                <text x="26" y="84" fill="var(--foreground)" fontSize="11.5" fontWeight="500">
                  Telegram Bot
                </text>
                <text x="26" y="102" fill="var(--muted-foreground)" fontSize="9.5" className="font-mono">
                  User Commands
                </text>
              </g>

              <line
                x1="136"
                y1="80"
                x2="174"
                y2="80"
                stroke="var(--brand)"
                strokeWidth="1.25"
                strokeDasharray="3 3"
                className="animate-flow-dash"
                markerEnd="url(#arrow-brand-lemon)"
              />

              <g
                className="cursor-pointer"
                onClick={() => setActiveStep(1)}
                onMouseEnter={() => setActiveStep(1)}
              >
                <rect
                  x="178"
                  y="28"
                  width="142"
                  height="104"
                  rx="10"
                  fill="var(--card)"
                  stroke={activeStep === 1 ? "var(--brand)" : "var(--border)"}
                  strokeOpacity={activeStep === 1 ? "0.9" : "0.75"}
                  strokeWidth={activeStep === 1 ? "1.75" : "1.25"}
                />
                <text x="192" y="52" fill="var(--brand)" fontSize="9.5" className="font-mono">
                  02 · RUST SERVICE
                </text>
                <text x="192" y="73" fill="var(--foreground)" fontSize="11.5" fontWeight="500">
                  Tokio Worker
                </text>
                <text x="192" y="92" fill="var(--muted-foreground)" fontSize="9.5" className="font-mono">
                  • Command Parser
                </text>
                <text x="192" y="108" fill="var(--muted-foreground)" fontSize="9.5" className="font-mono">
                  • Tx Builder
                </text>
              </g>

              <line
                x1="320"
                y1="60"
                x2="358"
                y2="60"
                stroke="var(--brand)"
                strokeWidth="1.25"
                strokeDasharray="3 3"
                className="animate-flow-dash"
                markerEnd="url(#arrow-brand-lemon)"
              />
              <line
                x1="320"
                y1="102"
                x2="358"
                y2="102"
                stroke="var(--muted-subtle)"
                strokeWidth="1.25"
                strokeDasharray="3 3"
                markerEnd="url(#arrow-muted-lemon)"
              />

              <g
                className="cursor-pointer"
                onClick={() => setActiveStep(2)}
                onMouseEnter={() => setActiveStep(2)}
              >
                <rect
                  x="362"
                  y="22"
                  width="124"
                  height="58"
                  rx="10"
                  fill="var(--surface)"
                  stroke={activeStep === 2 ? "var(--brand)" : "var(--border)"}
                  strokeWidth={activeStep === 2 ? "1.75" : "1.25"}
                />
                <text x="374" y="43" fill="var(--foreground)" fontSize="10.5" fontWeight="500">
                  Ed25519 Signer
                </text>
                <text x="374" y="61" fill="var(--muted-foreground)" fontSize="9.5" className="font-mono">
                  Keypair Signature
                </text>

                <rect
                  x="362"
                  y="88"
                  width="124"
                  height="52"
                  rx="10"
                  fill="var(--card)"
                  stroke={activeStep === 2 ? "var(--brand)" : "var(--border)"}
                  strokeWidth={activeStep === 2 ? "1.75" : "1.25"}
                />
                <text x="374" y="109" fill="var(--foreground)" fontSize="10.5" fontWeight="500">
                  RPC Simulation
                </text>
                <text x="374" y="126" fill="var(--muted-subtle)" fontSize="9.5" className="font-mono">
                  Pre-flight check
                </text>
              </g>

              <line
                x1="486"
                y1="52"
                x2="518"
                y2="72"
                stroke="var(--brand)"
                strokeWidth="1.25"
                strokeDasharray="3 3"
                className="animate-flow-dash"
                markerEnd="url(#arrow-brand-lemon)"
              />
              <line
                x1="486"
                y1="112"
                x2="518"
                y2="90"
                stroke="var(--muted-subtle)"
                strokeWidth="1.25"
                markerEnd="url(#arrow-muted-lemon)"
              />

              <g
                className="cursor-pointer"
                onClick={() => setActiveStep(3)}
                onMouseEnter={() => setActiveStep(3)}
              >
                <rect
                  x="522"
                  y="40"
                  width="106"
                  height="80"
                  rx="10"
                  fill="var(--card)"
                  stroke={activeStep === 3 ? "var(--brand)" : "var(--border)"}
                  strokeWidth={activeStep === 3 ? "1.75" : "1.25"}
                />
                <text x="534" y="64" fill="var(--brand)" fontSize="9.5" className="font-mono">
                  04 · NETWORK
                </text>
                <text x="534" y="84" fill="var(--foreground)" fontSize="11.5" fontWeight="500">
                  Solana RPC
                </text>
                <text x="534" y="102" fill="var(--muted-foreground)" fontSize="9.5" className="font-mono">
                  JSON-RPC Node
                </text>
              </g>
            </svg>
          )}

          {type === "solana-vault" && (
            <svg
              viewBox="0 0 640 160"
              role="img"
              aria-label={`Architecture diagram for ${title}: User token account interacts with the Vault State PDA, which invokes SPL Token transfers and share minting`}
              className="h-auto w-full"
            >
              <defs>
                <marker
                  id="arrow-brand-vault"
                  viewBox="0 0 10 10"
                  refX="7"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--brand)" />
                </marker>
              </defs>

              <g
                className="cursor-pointer"
                onClick={() => setActiveStep(0)}
                onMouseEnter={() => setActiveStep(0)}
              >
                <rect
                  x="12"
                  y="36"
                  width="126"
                  height="88"
                  rx="10"
                  fill="var(--card)"
                  stroke={activeStep === 0 ? "var(--brand)" : "var(--border)"}
                  strokeWidth={activeStep === 0 ? "1.75" : "1.25"}
                />
                <text x="24" y="58" fill={activeStep === 0 ? "var(--brand)" : "var(--muted-subtle)"} fontSize="9.5" className="font-mono">
                  01 · SIGNER
                </text>
                <text x="24" y="79" fill="var(--foreground)" fontSize="11.5" fontWeight="500">
                  User Token Acct
                </text>
                <text x="24" y="98" fill="var(--muted-foreground)" fontSize="9.5" className="font-mono">
                  Deposit / Withdraw
                </text>
              </g>

              <line
                x1="138"
                y1="80"
                x2="184"
                y2="80"
                stroke="var(--brand)"
                strokeWidth="1.25"
                strokeDasharray="3 3"
                className="animate-flow-dash"
                markerEnd="url(#arrow-brand-vault)"
              />

              <g
                className="cursor-pointer"
                onClick={() => setActiveStep(1)}
                onMouseEnter={() => setActiveStep(1)}
              >
                <rect
                  x="188"
                  y="22"
                  width="230"
                  height="116"
                  rx="10"
                  fill="var(--card)"
                  stroke={activeStep === 1 ? "var(--brand)" : "var(--border)"}
                  strokeOpacity={activeStep === 1 ? "0.9" : "0.75"}
                  strokeWidth={activeStep === 1 ? "1.75" : "1.25"}
                />
                <text x="204" y="45" fill="var(--brand)" fontSize="9.5" className="font-mono">
                  02 · SOLANA PROGRAM · PDA
                </text>
                <text x="204" y="66" fill="var(--foreground)" fontSize="12" fontWeight="500">
                  Vault &amp; Escrow Authority
                </text>
                <text x="204" y="86" fill="var(--muted-foreground)" fontSize="9.5" className="font-mono">
                  Checked share &amp; balance math
                </text>
                <rect
                  x="204"
                  y="97"
                  width="198"
                  height="26"
                  rx="7"
                  fill="var(--surface)"
                  stroke="var(--border)"
                />
                <text x="214" y="114" fill="var(--foreground)" fontSize="9.5" className="font-mono">
                  seeds = [b&quot;vault&quot;, mint.key(), bump]
                </text>
              </g>

              <line
                x1="418"
                y1="58"
                x2="466"
                y2="50"
                stroke="var(--brand)"
                strokeWidth="1.25"
                strokeDasharray="3 3"
                className="animate-flow-dash"
                markerEnd="url(#arrow-brand-vault)"
              />
              <line
                x1="418"
                y1="102"
                x2="466"
                y2="110"
                stroke="var(--brand)"
                strokeWidth="1.25"
                strokeDasharray="3 3"
                className="animate-flow-dash"
                markerEnd="url(#arrow-brand-vault)"
              />

              <g
                className="cursor-pointer"
                onClick={() => setActiveStep(2)}
                onMouseEnter={() => setActiveStep(2)}
              >
                <rect
                  x="470"
                  y="20"
                  width="156"
                  height="54"
                  rx="10"
                  fill="var(--surface)"
                  stroke={activeStep === 2 ? "var(--brand)" : "var(--border)"}
                  strokeWidth={activeStep === 2 ? "1.75" : "1.25"}
                />
                <text x="484" y="42" fill="var(--foreground)" fontSize="10.5" fontWeight="500">
                  Token Vault Account
                </text>
                <text x="484" y="60" fill="var(--muted-foreground)" fontSize="9.5" className="font-mono">
                  SPL Transfer CPI
                </text>

                <rect
                  x="470"
                  y="86"
                  width="156"
                  height="54"
                  rx="10"
                  fill="var(--surface)"
                  stroke={activeStep === 2 ? "var(--brand)" : "var(--border)"}
                  strokeWidth={activeStep === 2 ? "1.75" : "1.25"}
                />
                <text x="484" y="108" fill="var(--foreground)" fontSize="10.5" fontWeight="500">
                  Vault Share Mint
                </text>
                <text x="484" y="126" fill="var(--brand)" fontSize="9.5" className="font-mono">
                  Mint / Burn Shares
                </text>
              </g>
            </svg>
          )}

          {type === "wiki-realtime" && (
            <svg
              viewBox="0 0 640 160"
              role="img"
              aria-label={`Architecture diagram for ${title}: WebSocket clients connect to the Rust server, which persists tasks in PostgreSQL via SQLx`}
              className="h-auto w-full"
            >
              <defs>
                <marker
                  id="arrow-brand-wiki"
                  viewBox="0 0 10 10"
                  refX="7"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--brand)" />
                </marker>
              </defs>

              <g
                className="cursor-pointer"
                onClick={() => setActiveStep(0)}
                onMouseEnter={() => setActiveStep(0)}
              >
                <rect
                  x="12"
                  y="30"
                  width="130"
                  height="100"
                  rx="10"
                  fill="var(--card)"
                  stroke={activeStep === 0 ? "var(--brand)" : "var(--border)"}
                  strokeWidth={activeStep === 0 ? "1.75" : "1.25"}
                />
                <text x="26" y="54" fill={activeStep === 0 ? "var(--brand)" : "var(--muted-subtle)"} fontSize="9.5" className="font-mono">
                  01 · CLIENTS
                </text>
                <text x="26" y="75" fill="var(--foreground)" fontSize="11.5" fontWeight="500">
                  WebSocket Peers
                </text>
                <text x="26" y="94" fill="var(--muted-foreground)" fontSize="9.5" className="font-mono">
                  • Task Updates
                </text>
                <text x="26" y="110" fill="var(--muted-foreground)" fontSize="9.5" className="font-mono">
                  • Activity Feed
                </text>
              </g>

              <line
                x1="142"
                y1="80"
                x2="188"
                y2="80"
                stroke="var(--brand)"
                strokeWidth="1.25"
                strokeDasharray="3 3"
                className="animate-flow-dash"
                markerEnd="url(#arrow-brand-wiki)"
              />

              <g
                className="cursor-pointer"
                onClick={() => setActiveStep(1)}
                onMouseEnter={() => setActiveStep(1)}
              >
                <rect
                  x="192"
                  y="24"
                  width="210"
                  height="112"
                  rx="10"
                  fill="var(--card)"
                  stroke={activeStep === 1 ? "var(--brand)" : "var(--border)"}
                  strokeOpacity={activeStep === 1 ? "0.9" : "0.75"}
                  strokeWidth={activeStep === 1 ? "1.75" : "1.25"}
                />
                <text x="208" y="48" fill="var(--brand)" fontSize="9.5" className="font-mono">
                  02 · RUST BACKEND
                </text>
                <text x="208" y="69" fill="var(--foreground)" fontSize="12" fontWeight="500">
                  HTTP Router + WS Rooms
                </text>
                <text x="208" y="90" fill="var(--muted-foreground)" fontSize="9.5" className="font-mono">
                  • Broadcast channels per room
                </text>
                <text x="208" y="108" fill="var(--muted-foreground)" fontSize="9.5" className="font-mono">
                  • SQLx compile-time queries
                </text>
              </g>

              <line
                x1="402"
                y1="80"
                x2="452"
                y2="80"
                stroke="var(--brand)"
                strokeWidth="1.25"
                strokeDasharray="3 3"
                className="animate-flow-dash"
                markerEnd="url(#arrow-brand-wiki)"
              />

              <g
                className="cursor-pointer"
                onClick={() => setActiveStep(2)}
                onMouseEnter={() => setActiveStep(2)}
              >
                <rect
                  x="456"
                  y="30"
                  width="170"
                  height="100"
                  rx="10"
                  fill="var(--surface)"
                  stroke={activeStep === 2 ? "var(--brand)" : "var(--border)"}
                  strokeWidth={activeStep === 2 ? "1.75" : "1.25"}
                />
                <text x="472" y="54" fill={activeStep === 2 ? "var(--brand)" : "var(--muted-subtle)"} fontSize="9.5" className="font-mono">
                  03 · DATABASE
                </text>
                <text x="472" y="75" fill="var(--foreground)" fontSize="11.5" fontWeight="500">
                  PostgreSQL
                </text>
                <text x="472" y="94" fill="var(--muted-foreground)" fontSize="9.5" className="font-mono">
                  Tasks &amp; Users Schema
                </text>
                <text x="472" y="110" fill="var(--brand)" fontSize="9.5" className="font-mono">
                  Connection Pool
                </text>
              </g>
            </svg>
          )}

          {type !== "lemon-signer" &&
            type !== "solana-vault" &&
            type !== "wiki-realtime" && (
              <svg
                viewBox="0 0 640 120"
                role="img"
                aria-label={`Pipeline diagram for ${title}`}
                className="h-auto w-full"
              >
                <g
                  className="cursor-pointer"
                  onClick={() => setActiveStep(0)}
                  onMouseEnter={() => setActiveStep(0)}
                >
                  <rect
                    x="14"
                    y="20"
                    width="180"
                    height="80"
                    rx="10"
                    fill="var(--card)"
                    stroke={activeStep === 0 ? "var(--brand)" : "var(--border)"}
                    strokeWidth={activeStep === 0 ? "1.75" : "1.25"}
                  />
                  <text x="28" y="46" fill={activeStep === 0 ? "var(--brand)" : "var(--muted-subtle)"} fontSize="9.5" className="font-mono">
                    {config.steps[0]?.step || "STEP 01"}
                  </text>
                  <text x="28" y="70" fill="var(--foreground)" fontSize="11.5" fontWeight="500">
                    {config.steps[0]?.title || "Input"}
                  </text>
                </g>

                <line
                  x1="194"
                  y1="60"
                  x2="230"
                  y2="60"
                  stroke="var(--brand)"
                  strokeWidth="1.25"
                  strokeDasharray="3 3"
                  className="animate-flow-dash"
                />

                <g
                  className="cursor-pointer"
                  onClick={() => setActiveStep(1)}
                  onMouseEnter={() => setActiveStep(1)}
                >
                  <rect
                    x="230"
                    y="20"
                    width="180"
                    height="80"
                    rx="10"
                    fill="var(--card)"
                    stroke={activeStep === 1 ? "var(--brand)" : "var(--border)"}
                    strokeWidth={activeStep === 1 ? "1.75" : "1.25"}
                  />
                  <text x="244" y="46" fill="var(--brand)" fontSize="9.5" className="font-mono">
                    {config.steps[1]?.step || "STEP 02"}
                  </text>
                  <text x="244" y="70" fill="var(--foreground)" fontSize="11.5" fontWeight="500">
                    {config.steps[1]?.title || "Processing"}
                  </text>
                </g>

                <line
                  x1="410"
                  y1="60"
                  x2="446"
                  y2="60"
                  stroke="var(--brand)"
                  strokeWidth="1.25"
                  strokeDasharray="3 3"
                  className="animate-flow-dash"
                />

                <g
                  className="cursor-pointer"
                  onClick={() => setActiveStep(2)}
                  onMouseEnter={() => setActiveStep(2)}
                >
                  <rect
                    x="446"
                    y="20"
                    width="180"
                    height="80"
                    rx="10"
                    fill="var(--surface)"
                    stroke={activeStep === 2 ? "var(--brand)" : "var(--border)"}
                    strokeWidth={activeStep === 2 ? "1.75" : "1.25"}
                  />
                  <text x="460" y="46" fill={activeStep === 2 ? "var(--brand)" : "var(--muted-subtle)"} fontSize="9.5" className="font-mono">
                    {config.steps[2]?.step || "STEP 03"}
                  </text>
                  <text x="460" y="70" fill="var(--foreground)" fontSize="11.5" fontWeight="500">
                    {config.steps[2]?.title || "Output"}
                  </text>
                </g>
              </svg>
            )}

        </div>

        {currentStep && (
          <div className="flex items-start justify-between gap-6 border-t border-border bg-card/70 px-5 py-5 lg:px-6">
            <div aria-live="polite" className="flex min-w-0 items-start gap-5">
              <span className="font-display text-[2.25rem] leading-[0.9] text-brand tabular-nums">
                {pad(activeStep + 1)}
              </span>
              <div className="min-w-0 space-y-1.5">
                <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-muted-subtle">
                  {stageName(currentStep)}
                </p>
                <p className="text-[15px] font-medium text-foreground">
                  {currentStep.title}
                </p>
                <p className="max-w-xl text-sm leading-relaxed text-muted-foreground">
                  {currentStep.detail}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                setActiveStep((prev) => (prev + 1) % config.steps.length)
              }
              className="group inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card px-3.5 font-mono text-[11px] uppercase tracking-[0.1em] text-muted-foreground transition-colors duration-200 hover:border-border-strong hover:text-foreground"
            >
              <span>Next stage</span>
              <ArrowRight
                aria-hidden="true"
                className="size-3.5 transition-transform duration-300 ease-out-expo group-hover:translate-x-0.5"
              />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
