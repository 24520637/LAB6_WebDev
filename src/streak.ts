import { z } from 'zod';

export const matchOutcomeSchema = z.enum(['L', 'D', 'W']);
export type MatchOutcome = z.infer<typeof matchOutcomeSchema>;

export const matchResultSchema = z.strictObject({
  matchId: z.string().min(1),
  opponent: z.string().min(1).max(60),
  score: z.string().regex(/^\d+-\d+$/),
  outcome: matchOutcomeSchema,
  playedAt: z.iso.datetime({ offset: true }),
});

export const standingsRowSchema = z.strictObject({
  position: z.number().int().min(1).max(20),
  club: z.string().min(1).max(60),
  points: z.number().int().nonnegative(),
  goalDiff: z.number().int(),
});

export const fanReactionSchema = z.strictObject({
  _id: z.string().min(1),
  fan: z.string().min(1).max(60),
  reaction: z.string().min(1).max(200),
  postedAt: z.iso.datetime({ offset: true }),
});

export type MatchResult = z.infer<typeof matchResultSchema>;
export type StandingsRow = z.infer<typeof standingsRowSchema>;
export type FanReaction = z.infer<typeof fanReactionSchema>;

export function computeLosingStreak(matches: MatchResult[]): number {
  const ordered = [...matches].sort((a, b) => Date.parse(b.playedAt) - Date.parse(a.playedAt));
  let streak = 0;
  for (const match of ordered) {
    if (match.outcome !== 'L') break;
    streak += 1;
  }
  return streak;
}

export function computeStandingsDelta(table: StandingsRow[], club = 'Man Dan FC') {
  const sorted = [...table].sort((a, b) => a.position - b.position);
  const index = sorted.findIndex((row) => row.club === club);
  if (index === -1) return null;
  const entry = sorted[index]!;
  const isSecondFromBottom = sorted.length >= 2 && index === sorted.length - 2;
  const safetyRow = sorted[Math.max(0, sorted.length - 4)];
  const bottomRow = sorted[sorted.length - 1];
  return {
    position: entry.position,
    points: entry.points,
    isSecondFromBottom,
    pointsToSafety: safetyRow ? safetyRow.points - entry.points : 0,
    pointsAboveBottom: bottomRow ? entry.points - bottomRow.points : 0,
  };
}

export const sampleMatches: MatchResult[] = [
  { matchId: 'm-18', opponent: 'S3T United', score: '0-3', outcome: 'L', playedAt: '2026-12-30T14:00:00Z' },
  { matchId: 'm-17', opponent: 'Thu Duc City', score: '1-2', outcome: 'L', playedAt: '2026-12-26T14:00:00Z' },
  { matchId: 'm-16', opponent: 'Binh Thanh FC', score: '0-2', outcome: 'L', playedAt: '2026-12-21T14:00:00Z' },
  { matchId: 'm-15', opponent: 'Saigon Harbor', score: '1-4', outcome: 'L', playedAt: '2026-12-14T14:00:00Z' },
  { matchId: 'm-14', opponent: 'VNU Rovers', score: '1-1', outcome: 'D', playedAt: '2026-12-07T14:00:00Z' },
];

export const sampleStandings: StandingsRow[] = [
  { position: 17, club: 'VNU Rovers', points: 17, goalDiff: -9 },
  { position: 18, club: 'Saigon Harbor', points: 15, goalDiff: -12 },
  { position: 19, club: 'Man Dan FC', points: 13, goalDiff: -19 },
  { position: 20, club: 'District 9 Athletic', points: 11, goalDiff: -24 },
];

export const sampleFanReactions: FanReaction[] = [
  { _id: 'f-3', fan: 'Stand B Ultras', reaction: 'Four straight defeats and 19th place. Defensive line needs an urgent reset.', postedAt: '2026-12-30T16:05:00Z' },
  { _id: 'f-2', fan: 'Matchday Analyst', reaction: 'Gap to 17th-place safety is now four points with zero clean sheets in December.', postedAt: '2026-12-30T16:12:00Z' },
];
