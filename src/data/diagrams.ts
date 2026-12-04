export type DiagramStep = {
  /** Stage tag, e.g. "02 · RUST SERVICE". */
  step: string;
  /** Short node label used on compact architecture plates. */
  short: string;
  title: string;
  detail: string;
  accent?: boolean;
};

export type DiagramConfig = {
  header: string;
  tech: string;
  steps: DiagramStep[];
};

export const DIAGRAMS: Record<string, DiagramConfig> = {
  "lemon-signer": {
    header: "Telegram → Solana RPC",
    tech: "Tokio / Ed25519",
    steps: [
      {
        step: "01 · CHAT",
        short: "Telegram",
        title: "Telegram Bot Updates",
        detail: "Receives user commands and transfer parameters from chat.",
      },
      {
        step: "02 · RUST SERVICE",
        short: "Tokio worker",
        title: "Tokio Worker & Tx Builder",
        detail:
          "Parses commands asynchronously and constructs Solana instructions.",
        accent: true,
      },
      {
        step: "03 · VERIFICATION",
        short: "Simulate & sign",
        title: "RPC Simulation & Ed25519 Signer",
        detail:
          "Runs a pre-flight simulation check before signing with the keypair.",
      },
      {
        step: "04 · NETWORK",
        short: "Solana RPC",
        title: "Solana JSON-RPC Node",
        detail: "Broadcasts the signed transaction to the Solana network.",
      },
    ],
  },
  "solana-vault": {
    header: "Vault & Escrow PDAs",
    tech: "Anchor / SPL Token",
    steps: [
      {
        step: "01 · SIGNER",
        short: "Token account",
        title: "User Token Account",
        detail: "Initiates deposit, withdrawal, or escrow instruction.",
      },
      {
        step: "02 · SOLANA PROGRAM",
        short: "Vault PDA",
        title: "Vault & Escrow PDA Authority",
        detail:
          'Validates seeds = [b"vault", mint.key(), bump] and computes shares.',
        accent: true,
      },
      {
        step: "03 · CPI SETTLEMENT",
        short: "SPL transfer",
        title: "SPL Token Vault & Share Mint",
        detail:
          "Executes cross-program token transfers and mints or burns vault shares.",
      },
    ],
  },
  "wiki-realtime": {
    header: "WebSockets & SQLx",
    tech: "Rust / PostgreSQL",
    steps: [
      {
        step: "01 · CLIENTS",
        short: "WS clients",
        title: "WebSocket Subscribers",
        detail:
          "Connected peers listening for live task updates and activity feeds.",
      },
      {
        step: "02 · RUST BACKEND",
        short: "Rust server",
        title: "HTTP Router & WS Broadcast Rooms",
        detail:
          "Handles requests, runs compile-time checked SQLx queries, and broadcasts deltas.",
        accent: true,
      },
      {
        step: "03 · DATABASE",
        short: "PostgreSQL",
        title: "PostgreSQL Connection Pool",
        detail: "Stores relational task state and community member records.",
      },
    ],
  },
  "spl-launchpad": {
    header: "Token Mint Pipeline",
    tech: "Solana web3.js / SPL",
    steps: [
      {
        step: "01 · WALLET",
        short: "Wallet",
        title: "Browser Wallet Adapter",
        detail:
          "Connects user wallet and configures token decimals and supply.",
      },
      {
        step: "02 · TRANSACTION",
        short: "Atomic batch",
        title: "Atomic Instruction Batch",
        detail:
          "Bundles account creation, mint initialization, and token minting.",
        accent: true,
      },
      {
        step: "03 · ON-CHAIN",
        short: "SPL program",
        title: "SPL Token Program",
        detail: "Initializes the token mint and assigns authority on Solana.",
      },
    ],
  },
  "media-pipeline": {
    header: "Media Processing Queue",
    tech: "Node.js / Streams",
    steps: [
      {
        step: "01 · INPUT",
        short: "Upload",
        title: "Telegram Media Upload",
        detail: "Receives user image or video stream from Telegram.",
      },
      {
        step: "02 · WORKER",
        short: "Job queue",
        title: "Queued Stream Compositor",
        detail:
          "Applies visual effects and merges audio tracks in an async queue.",
        accent: true,
      },
      {
        step: "03 · OUTPUT",
        short: "Delivery",
        title: "Processed Media Delivery",
        detail:
          "Sends the finished file back to chat and cleans up temp buffers.",
      },
    ],
  },
};

export function getDiagramConfig(type: string, title: string): DiagramConfig {
  return (
    DIAGRAMS[type] || {
      header: title,
      tech: "Architecture",
      steps: [
        {
          step: "01 · INPUT",
          short: "Ingress",
          title: "Request Ingress",
          detail: "Validates incoming parameters and state.",
        },
        {
          step: "02 · CORE",
          short: "Pipeline",
          title: "Execution Pipeline",
          detail: "Processes logic and state transitions.",
          accent: true,
        },
        {
          step: "03 · OUTPUT",
          short: "Output",
          title: "Finalized State",
          detail: "Commits and returns verified output.",
        },
      ],
    }
  );
}

/** "02 · RUST SERVICE" → "Rust service" */
export function stageName(step: DiagramStep): string {
  const raw = step.step.split("·")[1]?.trim() || step.step;
  return raw.charAt(0) + raw.slice(1).toLowerCase();
}
