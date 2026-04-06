import { useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import { FarcasterUser, shareCast, buildShareText } from "@/lib/farcaster";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Score } from "@shared/schema";

interface Props {
  user: FarcasterUser;
  score: number;
  onPlayAgain: () => void;
  onHome: () => void;
}

interface LeaderboardEntry extends Score {
  isMe: boolean;
}

interface LeaderboardResponse {
  scores: LeaderboardEntry[];
  myRank: number;
  total: number;
}

export default function ResultsPage({ user, score, onPlayAgain, onHome }: Props) {
  const submitted = useRef(false);

  // Submit score once
  const submitMutation = useMutation({
    mutationFn: () =>
      apiRequest("POST", "/api/scores", {
        fid: user.fid,
        username: user.username,
        displayName: user.displayName,
        pfpUrl: user.pfpUrl,
        score,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leaderboard"] });
      queryClient.invalidateQueries({ queryKey: ["/api/scores/me"] });
    },
  });

  // Seed demo scores in demo mode (best effort)
  useEffect(() => {
    fetch("/api/demo/seed", { method: "POST" }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!submitted.current) {
      submitted.current = true;
      submitMutation.mutate();
    }
  }, []);

  const { data: leaderboard, isLoading } = useQuery<LeaderboardResponse>({
    queryKey: ["/api/leaderboard/social", user.fid],
    queryFn: async () => {
      const res = await fetch(`/api/leaderboard/social/${user.fid}`);
      return res.json();
    },
    enabled: !!user.fid,
    refetchInterval: 5000,
  });

  const myRank = leaderboard?.myRank ?? 0;
  const total = leaderboard?.total ?? 0;

  const shareText = buildShareText(score, myRank, total);

  const getRankEmoji = (rank: number) => {
    if (rank === 1) return "🥇";
    if (rank === 2) return "🥈";
    if (rank === 3) return "🥉";
    return `#${rank}`;
  };

  const getScoreGrade = (s: number) => {
    if (s >= 45) return { label: "LEGENDARY", color: "text-amber", glow: "amber-glow" };
    if (s >= 35) return { label: "ELITE", color: "text-violet", glow: "violet-glow" };
    if (s >= 25) return { label: "GREAT", color: "text-emerald", glow: "green-glow" };
    if (s >= 15) return { label: "GOOD", color: "text-foreground", glow: "" };
    return { label: "ROOKIE", color: "text-muted-foreground", glow: "" };
  };

  const grade = getScoreGrade(score);

  return (
    <div className="flex flex-col h-dvh bg-background overflow-y-auto">
      {/* Score hero */}
      <div className="flex flex-col items-center pt-10 pb-6 px-5">
        <div className="animate-slide-up" style={{ animationDelay: "0ms" }}>
          <div className={cn("text-xs font-display font-black uppercase tracking-[0.2em] mb-2 text-center", grade.color)}>
            {grade.label}
          </div>
          <div
            className="font-display font-black text-center leading-none shimmer-text"
            style={{ fontSize: "clamp(4rem, 20vw, 6rem)" }}
            data-testid="final-score"
          >
            {score}
          </div>
          <div className="text-muted-foreground text-sm text-center mt-1">taps scored today</div>
        </div>

        {/* Rank badge */}
        {myRank > 0 && (
          <div
            className="mt-5 px-5 py-3 rounded-2xl game-surface animate-slide-up text-center"
            style={{ animationDelay: "100ms" }}
            data-testid="rank-badge"
          >
            <span className="text-2xl">{getRankEmoji(myRank)}</span>
            <div className="font-display font-bold text-white mt-1">
              {myRank === 1
                ? "You're leading your network!"
                : `Rank ${myRank} of ${total} in your network`}
            </div>
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="mx-4 mb-5 space-y-3 animate-slide-up" style={{ animationDelay: "160ms" }}>
        <button
          onClick={() => shareCast(shareText)}
          data-testid="share-button"
          className="w-full py-4 rounded-2xl font-display font-black text-lg text-white transition-all duration-200 active:scale-95"
          style={{
            background: "linear-gradient(135deg, hsl(263 85% 58%), hsl(200 85% 55%))",
            boxShadow: "0 4px 24px hsl(263 85% 65% / 0.35)",
          }}
        >
          🚀 Share on Farcaster
        </button>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={onPlayAgain}
            data-testid="play-again-button"
            className="py-3.5 rounded-xl font-display font-bold text-base text-white border border-violet/30 bg-violet/10 hover:bg-violet/20 transition-all duration-200 active:scale-95"
          >
            🔄 Play Again
          </button>
          <button
            onClick={onHome}
            data-testid="home-button"
            className="py-3.5 rounded-xl font-display font-bold text-base text-muted-foreground border border-border bg-muted/20 hover:bg-muted/40 transition-all duration-200 active:scale-95"
          >
            🏠 Home
          </button>
        </div>
      </div>

      {/* Social leaderboard */}
      <div className="mx-4 mb-8 animate-slide-up" style={{ animationDelay: "220ms" }}>
        <div className="game-surface p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display font-bold text-sm text-muted-foreground uppercase tracking-wider">
              Your Network Today
            </h2>
            {isLoading && (
              <div className="w-4 h-4 rounded-full border-2 border-violet/30 border-t-violet animate-spin" />
            )}
          </div>

          {isLoading && !leaderboard && (
            <div className="space-y-2.5">
              {[1,2,3,4].map((i) => (
                <div key={i} className="flex items-center gap-3 animate-pulse">
                  <div className="w-5 h-4 bg-muted/30 rounded" />
                  <div className="w-8 h-8 bg-muted/30 rounded-full" />
                  <div className="flex-1 h-4 bg-muted/30 rounded" />
                  <div className="w-10 h-4 bg-muted/30 rounded" />
                </div>
              ))}
            </div>
          )}

          {leaderboard?.scores && leaderboard.scores.length > 0 ? (
            <div className="space-y-2">
              {leaderboard.scores.map((entry, i) => (
                <LeaderboardRow key={entry.id} entry={entry} rank={i + 1} isMe={entry.isMe} />
              ))}
            </div>
          ) : !isLoading ? (
            <p className="text-sm text-muted-foreground text-center py-4">
              Be the first in your network to play today!
            </p>
          ) : null}
        </div>
      </div>

      {/* Share text preview */}
      <div className="mx-4 mb-8 animate-slide-up" style={{ animationDelay: "280ms" }}>
        <div className="game-surface p-4">
          <h2 className="font-display font-bold text-xs text-muted-foreground uppercase tracking-wider mb-2">
            Cast preview
          </h2>
          <p className="text-sm text-foreground leading-relaxed whitespace-pre-line">{shareText}</p>
        </div>
      </div>

      <div className="pb-8" />
    </div>
  );
}

function LeaderboardRow({
  entry, rank, isMe,
}: {
  entry: LeaderboardEntry;
  rank: number;
  isMe: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 px-3 py-2 rounded-xl transition-colors",
        isMe
          ? "bg-violet/10 border border-violet/20"
          : "hover:bg-muted/20"
      )}
      data-testid={`leaderboard-row-${entry.fid}`}
    >
      <span className={cn(
        "font-display font-black text-sm w-6 text-center shrink-0",
        rank === 1 ? "text-amber" : rank <= 3 ? "text-muted-foreground" : "text-muted-foreground/50"
      )}>
        {rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : rank}
      </span>

      <img
        src={entry.pfpUrl || `https://api.dicebear.com/7.x/identicon/svg?seed=${entry.fid}`}
        alt={entry.displayName}
        className="w-8 h-8 rounded-full object-cover shrink-0 border border-border"
        onError={(e) => { (e.target as HTMLImageElement).src = `https://api.dicebear.com/7.x/identicon/svg?seed=${entry.fid}`; }}
      />

      <div className="flex-1 min-w-0">
        <div className={cn("text-sm truncate font-medium", isMe ? "text-violet" : "text-foreground")}>
          {entry.displayName}
          {isMe && <span className="ml-1.5 text-xs text-violet/70">(you)</span>}
        </div>
        <div className="text-xs text-muted-foreground">@{entry.username}</div>
      </div>

      <div className={cn(
        "font-display font-black text-base shrink-0 tabular-nums",
        isMe ? "text-violet" : rank === 1 ? "text-amber" : "text-white"
      )}>
        {entry.score}
      </div>
    </div>
  );
}
