import { drizzle } from "drizzle-orm/better-sqlite3";
import Database from "better-sqlite3";
import { eq, and, desc } from "drizzle-orm";
import * as schema from "@shared/schema";
import { scores, type Score, type InsertScore } from "@shared/schema";

const sqlite = new Database("sqlite.db");
export const db = drizzle(sqlite, { schema });

db.run(`
  CREATE TABLE IF NOT EXISTS scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    fid TEXT NOT NULL,
    username TEXT NOT NULL,
    display_name TEXT NOT NULL,
    pfp_url TEXT NOT NULL DEFAULT '',
    score INTEGER NOT NULL,
    game_date TEXT NOT NULL
  )
`);

export interface IStorage {
  upsertScore(data: InsertScore): Score;
  getScoreByFidAndDate(fid: string, date: string): Score | undefined;
  getScoresByDate(date: string): Score[];
  getScoresByFidsAndDate(fids: string[], date: string): Score[];
  getTopScoresByDate(date: string, limit: number): Score[];
}

export const storage: IStorage = {
  upsertScore(data: InsertScore): Score {
    const existing = storage.getScoreByFidAndDate(data.fid, data.gameDate);
    if (existing) {
      if (data.score > existing.score) {
        db.run(
          `UPDATE scores SET score = ?, username = ?, display_name = ?, pfp_url = ? WHERE fid = ? AND game_date = ?`,
          [data.score, data.username, data.displayName, data.pfpUrl, data.fid, data.gameDate]
        );
      }
      return storage.getScoreByFidAndDate(data.fid, data.gameDate)!;
    }
    const result = db.insert(scores).values(data).returning().get();
    return result;
  },

  getScoreByFidAndDate(fid: string, date: string): Score | undefined {
    return db
      .select()
      .from(scores)
      .where(and(eq(scores.fid, fid), eq(scores.gameDate, date)))
      .get();
  },

  getScoresByDate(date: string): Score[] {
    return db
      .select()
      .from(scores)
      .where(eq(scores.gameDate, date))
      .all();
  },

  getScoresByFidsAndDate(fids: string[], date: string): Score[] {
    if (!fids.length) return [];
    const all = storage.getScoresByDate(date);
    return all.filter((s) => fids.includes(s.fid));
  },

  getTopScoresByDate(date: string, limit: number): Score[] {
    return db
      .select()
      .from(scores)
      .where(eq(scores.gameDate, date))
      .orderBy(desc(scores.score))
      .all()
      .slice(0, limit);
  },
};
