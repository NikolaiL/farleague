// Farcaster Mini App SDK integration
// Falls back to demo mode when not running inside Farcaster

export interface FarcasterUser {
  fid: string;
  username: string;
  displayName: string;
  pfpUrl: string;
}

const DEMO_USER: FarcasterUser = {
  fid: "demo-" + Math.floor(Math.random() * 99999),
  username: "farleague-demo",
  displayName: "Demo Player",
  pfpUrl: "https://api.dicebear.com/7.x/identicon/svg?seed=farleague",
};

let _sdkUser: FarcasterUser | null = null;
let _sdkReady = false;
let _isInFarcaster = false;

export async function initFarcaster(): Promise<FarcasterUser> {
  if (_sdkReady) return _sdkUser ?? DEMO_USER;

  try {
    // Dynamic import to avoid crashes outside Farcaster environment
    const sdk = await import("@farcaster/miniapp-sdk");

    if (sdk && typeof sdk.sdk?.actions?.ready === "function") {
      await sdk.sdk.actions.ready();
      const ctx = sdk.sdk.context;
      if (ctx?.user) {
        _isInFarcaster = true;
        _sdkUser = {
          fid: String(ctx.user.fid),
          username: ctx.user.username || "unknown",
          displayName: ctx.user.displayName || ctx.user.username || "User",
          pfpUrl: ctx.user.pfpUrl || "",
        };
      }
    }
  } catch {
    // Not in Farcaster — demo mode
  }

  _sdkReady = true;
  return _sdkUser ?? DEMO_USER;
}

export function isInFarcaster(): boolean {
  return _isInFarcaster;
}

export async function shareCast(text: string): Promise<void> {
  try {
    const sdk = await import("@farcaster/miniapp-sdk");
    if (sdk?.sdk?.actions?.composeCast) {
      await sdk.sdk.actions.composeCast({ text });
      return;
    }
  } catch {}
  // Fallback: open Warpcast compose URL
  const encoded = encodeURIComponent(text);
  window.open(`https://warpcast.com/~/compose?text=${encoded}`, "_blank");
}

export function buildShareText(score: number, rank: number, total: number): string {
  const rankStr = rank > 0 ? ` I rank #${rank} of ${total} in my network.` : "";
  return `I scored ${score} taps in FarLeague today! 🎯${rankStr}\n\nPlay and beat me 👇\n\nFarLeague — the daily social tap game on Farcaster`;
}
