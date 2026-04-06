import { cn } from "@/lib/utils";
import { FarcasterUser } from "@/lib/farcaster";
import { useQuery } from "@tanstack/react-query";
import { Score } from "@shared/schema";

interface Props {
  user: FarcasterUser;
  onPlay: () => void;
}

export default function HomePage({ user, onPlay }: Props) {
  const { data: myScore } = useQuery<Score | null>({
    queryKey: ["/api/scores/me"],
    queryFn: async () => {
      const res = await fetch(`/api/scores/me?fid=${user.fid}`);
      if (!res.ok) return null;
      return res.json();
    },
  });

  const { data: globalTop } = useQuery<Score[]>({
    queryKey: ["/api/leaderboard/global"],
    queryFn: async () => {
      const res = await fetch("/api/leaderboard/global");
      return res.json();
    },
  });

  const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric" });
  const hasPlayedToday = !!myScore;

  return (
    <div className="flex flex-col h-dvh bg-background overflow-y-auto">
      {/* Hero section */}
      <div className="flex flex-col items-center pt-10 pb-6 px-5 relative">
        {/* Logo */}
        <div className="mb-5 animate-slide-up" style={{ animationDelay: "0ms" }}>
          <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-label="FarLeague logo">
            <rect width="64" height="64" rx="18" fill="hsl(263 85% 60%)" />
            <circle cx="32" cy="28" r="13" fill="none" stroke="white" strokeWidth="3.5" strokeLinecap="round"
              strokeDasharray="81.68"
              strokeDashoffset="20"
              style={{ transform: "rotate(-90deg)", transformOrigin: "32px 28px" }}
            />
            <circle cx="32" cy="28" r="13" fill="none" stroke="hsl(142 71% 60%)" strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray="81.68"
              strokeDashoffset="61"
            />
            <circle cx="32" cy="28" r="5" fill="white" />
            <path d="M21 47h22" stroke="white" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M25 47l2-6h10l2 6" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>

        <h1
          className="font-display font-black text-4xl gradient-text text-center leading-none animate-slide-up"
          style={{ animationDelay: "60ms", letterSpacing: "-0.03em" }}
        >
          FarLeague
        </h1>

        <p
          className="text-muted-foreground text-sm text-center mt-2 animate-slide-up"
          style={{ animationDelay: "100ms" }}
        >
          Daily social tap challenge — beat your network
        </p>

        {/* Date pill */}
        <div
          className="mt-4 px-4 py-1.5 rounded-full border border-border bg-muted/30 text-xs text-muted-foreground font-body animate-slide-up"
          style={{ animationDelay: "140ms" }}
        >
          {today}
        </div>
      </div>

      {/* Player card */}
      <div className="mx-4 mb-4 animate-slide-up" style={{ animationDelay: "180ms" }}>
        <div className="game-surface p-4 flex items-center gap-3">
          <img
            src={user.pfpUrl || `https://api.dicebear.com/7.x/identicon/svg?seed=${user.fid}`}
            alt={user.displayName}
            className="w-12 h-12 rounded-full object-cover border-2 border-violet/30"
            onError={(e) => { (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/identicon/svg?seed=${user.fid}`; }}
          />
          <div className="flex-1 min-w-0">
            <div className="font-display font-bold text-white truncate">{user.displayName}</div>
            <div className="text-xs text-muted-foreground">@{user.username}</div>
          </div>
          {hasPlayedToday && (
            <div className="text-right shrink-0">
              <div className="font-display font-black text-2xl text-emerald">{myScore!.score}</div>
              <div className="text-xs text-muted-foreground">today</div>
            </div>
          )}
        </div>
      </div>

      {/* Play button */}
      <div className="mx-4 mb-5 animate-slide-up" style={{ animationDelay: "220ms" }}>
        <button
          onClick={onPlay}
          data-testid="play-button"
          className={cn(
            "w-full py-5 rounded-2xl font-display font-black text-xl text-white",
            "transition-all duration-200 active:scale-95",
            hasPlayedToday
              ? "bg-violet-dim hover:bg-violet green-glow"
              : "animate-glow-pulse"
          )}
          style={{
            background: "linear-gradient(135deg, hsl(263 85% 58%), hsl(200 85% 55%))",
            boxShadow: "0 4px 24px hsl(263 85% 65% / 0.35), 0 1px 0 hsl(0 0% 100% / 0.1) inset",
          }}
        >
          {hasPlayedToday ? "🔄 Play Again" : "🎯 Play Today's Game"}
        </button>
        {hasPlayedToday && (
          <p className="text-center text-xs text-muted-foreground mt-2">
            Your best: {myScore!.score} — keep going to improve it!
          </p>
        )}
      </div>

      {/* How to play */}
      <div className="mx-4 mb-5 animate-slide-up" style={{ animationDelay: "260ms" }}>
        <div className="game-surface p-4">
          <h2 className="font-display font-bold text-sm text-muted-foreground uppercase tracking-wider mb-3">
            How to play
          </h2>
          <div className="space-y-2.5">
            {[
              { icon: "🎯", text: "Tap circles before their timer ring runs out" },
              { icon: "⚡", text: "Hit fast for bonus points — tap speed matters" },
              { icon: "🔥", text: "Chain hits without missing to build your combo" },
              { icon: "🏆", text: "Your score ranks you against everyone you follow" },
            ].map(({ icon, text }) => (
              <div key={text} className="flex items-center gap-3">
                <span className="text-lg shrink-0">{icon}</span>
                <span className="text-sm text-muted-foreground">{text}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Global top scores */}
      {globalTop && globalTop.length > 0 && (
        <div className="mx-4 mb-8 animate-slide-up" style={{ animationDelay: "300ms" }}>
          <div className="game-surface p-4">
            <h2 className="font-display font-bold text-sm text-muted-foreground uppercase tracking-wider mb-3">
              Today's Top 5
            </h2>
            <div className="space-y-2">
              {globalTop.slice(0, 5).map((s, i) => (
                <div key={s.id} className="flex items-center gap-3">
                  <span className={cn(
                    "font-display font-black text-sm w-5 text-center shrink-0",
                    i === 0 ? "text-amber" : i === 1 ? "text-muted-foreground" : "text-muted-foreground/60"
                  )}>
                    {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}`}
                  </span>
                  <img
                    src={s.pfpUrl || `https://api.dicebear.com/7.x/identicon/svg?seed=${s.fid}`}
                    alt={s.displayName}
                    className="w-7 h-7 rounded-full object-cover shrink-0"
                    onError={(e) => { (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/identicon/svg?seed=${s.fid}`; }}
                  />
                  <span className="text-sm text-foreground flex-1 truncate">{s.displayName}</span>
                  <span className="font-display font-bold text-sm text-white shrink-0">{s.score}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="pb-6" />
    </div>
  );
}
