import { useEffect, useState } from 'react';
import { evaluateWebVital, observeCoreWebVitals, type WebVitalMetric } from './lib/observability';
import {
  computeLosingStreak,
  computeStandingsDelta,
  sampleFanReactions,
  sampleMatches,
  sampleStandings,
  type MatchOutcome,
  type MatchResult,
} from './streak';

export function ManDanTracker() {
  const [matches, setMatches] = useState<MatchResult[]>(sampleMatches);
  const [standings, setStandings] = useState(sampleStandings);
  const [status, setStatus] = useState('');
  const [lcp, setLcp] = useState<WebVitalMetric | null>(null);

  useEffect(() => observeCoreWebVitals((metric) => {
    if (metric.name === 'LCP') setLcp(metric);
  }), []);

  const streak = computeLosingStreak(matches);
  const delta = computeStandingsDelta(standings, 'Man Dan FC');

  function recordMatch(outcome: MatchOutcome) {
    const nextId = 'm-' + (matches.length + 14);
    const score = outcome === 'L' ? '0-1' : outcome === 'D' ? '1-1' : '2-1';
    const nextMatch: MatchResult = {
      matchId: nextId,
      opponent: 'Matchday ' + (matches.length + 14),
      score,
      outcome,
      playedAt: new Date(Date.parse(matches[0]?.playedAt ?? '2026-12-30T14:00:00Z') + 86_400_000).toISOString(),
    };
    const nextMatches = [nextMatch, ...matches];
    setMatches(nextMatches);
    const gained = outcome === 'W' ? 3 : outcome === 'D' ? 1 : 0;
    if (gained > 0) {
      setStandings((current) => current.map((row) => row.club === 'Man Dan FC'
        ? { ...row, points: row.points + gained }
        : row));
    }
    const nextStreak = computeLosingStreak(nextMatches);
    setStatus(
      outcome === 'L'
        ? `Defeat recorded. Consecutive losing streak is now ${nextStreak}.`
        : `Streak reset to ${nextStreak} after ${outcome === 'W' ? 'win' : 'draw'}.`,
    );
  }

  return <section className="tracker panel" aria-labelledby="mandan-heading">
    <div className="timeline-header">
      <div>
        <h2 id="mandan-heading">Man Dan FC Crisis &amp; Table Tracker</h2>
        <p className="muted">Live consecutive losing-streak monitor and 2nd-from-bottom relegation delta.</p>
      </div>
      <div className="actions">
        <button type="button" onClick={() => recordMatch('L')}>Record defeat</button>
        <button type="button" onClick={() => recordMatch('W')}>Record win</button>
      </div>
    </div>

    <div className="tracker-metrics">
      <div className="metric-card">
        <span className="metric-label">Consecutive losing streak</span>
        <strong className="metric-value" data-testid="losing-streak">{streak}</strong>
      </div>
      <div className="metric-card">
        <span className="metric-label">Table status</span>
        <strong className="metric-value" data-testid="relegation-status">
          {delta?.isSecondFromBottom ? `#${delta.position} (2nd from bottom)` : `#${delta?.position ?? '-'}`}
        </strong>
      </div>
      <div className="metric-card">
        <span className="metric-label">Delta to 17th safety</span>
        <strong className="metric-value" data-testid="safety-delta">
          {delta ? (delta.pointsToSafety > 0 ? `-${delta.pointsToSafety} pts` : 'Safe') : '-'}
        </strong>
      </div>
    </div>

    <p role="status">{status}</p>
    <p className="telemetry-bar" data-testid="cwv-telemetry">
      Sentry RUM Core Web Vitals targets: LCP &lt; 2.5s ({lcp ? `${lcp.value} ms - ${evaluateWebVital(lcp)}` : 'monitoring'}), INP &lt; 200ms, CLS &lt; 0.1
    </p>

    <ul className="fan-stories" aria-label="Post-match fan reaction stories">
      {sampleFanReactions.map((item) => <li key={item._id}>
        <strong>{item.fan}:</strong> {item.reaction}
      </li>)}
    </ul>
  </section>;
}
