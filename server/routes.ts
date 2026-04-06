import type { Express } from "express";
import { Server } from "http";
import { storage } from "./storage";
import { insertScoreSchema } from "@shared/schema";
import axios from "axios";
import path from "path";

const TODAY = () => new Date().toISOString().split("T")[0];

// Mock followers for demo mode when NEYNAR_API_KEY is absent
const DEMO_FOLLOWERS = [
  { fid: "1", username: "vitalik", displayName: "Vitalik Buterin", pfpUrl: "https://api.dicebear.com/7.x/identicon/svg?seed=vitalik" },
  { fid: "2", username: "dwr", displayName: "Dan Romero", pfpUrl: "https://api.dicebear.com/7.x/identicon/svg?seed=dwr" },
  { fid: "3", username: "linda", displayName: "Linda Xie", pfpUrl: "https://api.dicebear.com/7.x/identicon/svg?seed=linda" },
  { fid: "4", username: "jacob", displayName: "Jacob", pfpUrl: "https://api.dicebear.com/7.x/identicon/svg?seed=jacob" },
  { fid: "5", username: "horsefacts", displayName: "Horsefacts", pfpUrl: "https://api.dicebear.com/7.x/identicon/svg?seed=horsefacts" },
  { fid: "6", username: "ted", displayName: "ted", pfpUrl: "https://api.dicebear.com/7.x/identicon/svg?seed=ted" },
  { fid: "7", username: "rish", displayName: "Rish", pfpUrl: "https://api.dicebear.com/7.x/identicon/svg?seed=rish" },
  { fid: "8", username: "jayme", displayName: "Jayme", pfpUrl: "https://api.dicebear.com/7.x/identicon/svg?seed=jayme" },
];

async function getNeynarFollowers(fid: string): Promise<{ fid: string; username: string; displayName: string; pfpUrl: string }[]> {
  const apiKey = process.env.NEYNAR_API_KEY;
  if (!apiKey) return DEMO_FOLLOWERS;

  try {
    let cursor: string | undefined;
    const followers: any[] = [];
    do {
      const params: any = { fid, limit: 150 };
      if (cursor) params.cursor = cursor;
      const { data } = await axios.get("https://api.neynar.com/v2/farcaster/followers", {
        params,
        headers: { api_key: apiKey },
      });
      followers.push(...(data.users || []));
      cursor = data.next?.cursor;
    } while (cursor && followers.length < 500);

    return followers.map((u: any) => ({
      fid: String(u.fid),
      username: u.username,
      displayName: u.display_name,
      pfpUrl: u.pfp_url || "",
    }));
  } catch {
    return DEMO_FOLLOWERS;
  }
}

export function registerRoutes(httpServer: Server, app: Express) {
  // Farcaster Mini App manifest
  app.get("/.well-known/farcaster.json", (req, res) => {
    res.json({
      accountAssociation: {
        header: "placeholder_header",
        payload: "placeholder_payload",
        signature: "placeholder_signature",
      },
      frame: {
        version: "1",
        name: "FarLeague",
        iconUrl: `${process.env.APP_URL || ""}/icon.png`,
        homeUrl: process.env.APP_URL || "",
        imageUrl: `${process.env.APP_URL || ""}/og.png`,
        buttonTitle: "Play Today",
        splashImageUrl: `${process.env.APP_URL || ""}/splash.png`,
        splashBackgroundColor: "#070714",
        webhookUrl: `${process.env.APP_URL || ""}/api/webhook`,
      },
    });
  });

  // Submit or update score
  app.post("/api/scores", async (req, res) => {
    const parsed = insertScoreSchema.safeParse({
      ...req.body,
      gameDate: req.body.gameDate || TODAY(),
    });
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

    const score = storage.upsertScore(parsed.data);
    res.json(score);
  });

  // Get my score for today
  app.get("/api/scores/me", (req, res) => {
    const { fid } = req.query;
    if (!fid) return res.status(400).json({ error: "fid required" });
    const score = storage.getScoreByFidAndDate(String(fid), TODAY());
    res.json(score || null);
  });

  // Social leaderboard: scores from people I follow
  app.get("/api/leaderboard/social/:fid", async (req, res) => {
    const { fid } = req.params;
    const followers = await getNeynarFollowers(fid);
    const fids = followers.map((f) => f.fid);

    // Also include the requester's own score
    fids.push(fid);

    const rawScores = storage.getScoresByFidsAndDate(fids, TODAY());

    // Merge with follower profile data (use DB data as fallback)
    const followerMap = new Map(followers.map((f) => [f.fid, f]));

    const enriched = rawScores
      .map((s) => {
        const profile = followerMap.get(s.fid);
        return {
          ...s,
          displayName: profile?.displayName || s.displayName,
          pfpUrl: profile?.pfpUrl || s.pfpUrl,
          isMe: s.fid === fid,
        };
      })
      .sort((a, b) => b.score - a.score);

    const myRank = enriched.findIndex((s) => s.fid === fid) + 1;

    res.json({ scores: enriched, myRank, total: enriched.length });
  });

  // Global top scores for today
  app.get("/api/leaderboard/global", (req, res) => {
    const top = storage.getTopScoresByDate(TODAY(), 50);
    res.json(top);
  });

  // Demo: seed some scores so leaderboard isn't empty
  app.post("/api/demo/seed", (req, res) => {
    const today = TODAY();
    DEMO_FOLLOWERS.forEach((f, i) => {
      storage.upsertScore({
        fid: f.fid,
        username: f.username,
        displayName: f.displayName,
        pfpUrl: f.pfpUrl,
        score: Math.floor(Math.random() * 40) + 10,
        gameDate: today,
      });
    });
    res.json({ ok: true });
  });

  // Webhook stub
  app.post("/api/webhook", (req, res) => {
    res.json({ ok: true });
  });
}
