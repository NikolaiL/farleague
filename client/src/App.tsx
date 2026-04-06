import { useEffect, useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { Toaster } from "@/components/ui/toaster";
import { initFarcaster, FarcasterUser } from "@/lib/farcaster";
import HomePage from "@/pages/HomePage";
import GamePage from "@/pages/GamePage";
import ResultsPage from "@/pages/ResultsPage";

type Screen = "home" | "game" | "results";

export default function App() {
  const [user, setUser] = useState<FarcasterUser | null>(null);
  const [screen, setScreen] = useState<Screen>("home");
  const [lastScore, setLastScore] = useState(0);

  useEffect(() => {
    // Force dark class for gaming aesthetic
    document.documentElement.classList.add("dark");
    document.documentElement.setAttribute("data-theme", "dark");

    initFarcaster().then(setUser);
  }, []);

  if (!user) {
    return (
      <div className="flex flex-col items-center justify-center h-dvh bg-background">
        <div className="w-10 h-10 rounded-full border-2 border-violet/30 border-t-violet animate-spin mb-4" />
        <p className="text-muted-foreground text-sm">Loading FarLeague...</p>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <div className="max-w-sm mx-auto relative overflow-hidden" style={{ height: "100dvh" }}>
        {screen === "home" && (
          <HomePage
            user={user}
            onPlay={() => setScreen("game")}
          />
        )}

        {screen === "game" && (
          <GamePage
            user={user}
            onGameEnd={(score) => {
              setLastScore(score);
              setScreen("results");
            }}
          />
        )}

        {screen === "results" && (
          <ResultsPage
            user={user}
            score={lastScore}
            onPlayAgain={() => setScreen("game")}
            onHome={() => setScreen("home")}
          />
        )}
      </div>
      <Toaster />
    </QueryClientProvider>
  );
}
