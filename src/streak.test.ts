import * as Sentry from '@sentry/react';
import { expect, it, vi } from 'vitest';
import { initObservability, trackCoreWebVitals } from './lib/observability';
import { computeLosingStreak, computeStandingsDelta, sampleMatches, sampleStandings } from './streak';

vi.mock('@sentry/react', () => ({
  init: vi.fn(),
  browserTracingIntegration: vi.fn(() => ({ name: 'BrowserTracing' })),
  setMeasurement: vi.fn(),
}));

it('computes consecutive losing-streak edge cases accurately', () => {
  expect(computeLosingStreak([])).toBe(0);
  expect(computeLosingStreak(sampleMatches)).toBe(4);
  expect(computeLosingStreak([
    { matchId: 'm-19', opponent: 'Cup XI', score: '2-0', outcome: 'W', playedAt: '2026-12-31T14:00:00Z' },
    ...sampleMatches,
  ])).toBe(0);
  expect(computeLosingStreak([
    { matchId: 'm-19', opponent: 'Cup XI', score: '1-1', outcome: 'D', playedAt: '2026-12-31T14:00:00Z' },
    ...sampleMatches,
  ])).toBe(0);
});

it('detects 2nd-from-bottom standings delta accurately', () => {
  const delta = computeStandingsDelta(sampleStandings, 'Man Dan FC');
  expect(delta).toEqual({
    position: 19,
    points: 13,
    isSecondFromBottom: true,
    pointsToSafety: 4,
    pointsAboveBottom: 2,
  });
  expect(computeStandingsDelta(sampleStandings, 'Unknown FC')).toBeNull();
});

it('initializes Sentry RUM when DSN is present and records Core Web Vitals measurements', () => {
  expect(initObservability('')).toBe(false);
  expect(Sentry.init).not.toHaveBeenCalled();

  expect(initObservability('https://fixture@example.ingest.sentry.io/1')).toBe(true);
  expect(Sentry.init).toHaveBeenCalledOnce();
  expect(Sentry.browserTracingIntegration).toHaveBeenCalledOnce();

  trackCoreWebVitals({ name: 'LCP', value: 1120 });
  trackCoreWebVitals({ name: 'INP', value: 64 });
  trackCoreWebVitals({ name: 'CLS', value: 0.02 });
  expect(Sentry.setMeasurement).toHaveBeenCalledWith('LCP', 1120, 'millisecond');
  expect(Sentry.setMeasurement).toHaveBeenCalledWith('INP', 64, 'millisecond');
  expect(Sentry.setMeasurement).toHaveBeenCalledWith('CLS', 0.02, 'none');
});
