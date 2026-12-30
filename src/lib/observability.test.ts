import * as Sentry from '@sentry/react';
import { expect, it, vi } from 'vitest';
import { evaluateWebVital, initObservability, trackCoreWebVitals, WEB_VITAL_THRESHOLDS } from './observability';

vi.mock('@sentry/react', () => ({
  init: vi.fn(),
  browserTracingIntegration: vi.fn(() => ({ name: 'BrowserTracing' })),
  setMeasurement: vi.fn(),
}));

it('evaluates LCP, INP, and CLS thresholds accurately', () => {
  expect(WEB_VITAL_THRESHOLDS).toEqual({ LCP: 2500, INP: 200, CLS: 0.1 });
  expect(evaluateWebVital({ name: 'LCP', value: 2499 })).toBe('good');
  expect(evaluateWebVital({ name: 'LCP', value: 2500 })).toBe('needs-improvement');
  expect(evaluateWebVital({ name: 'INP', value: 199 })).toBe('good');
  expect(evaluateWebVital({ name: 'INP', value: 200 })).toBe('needs-improvement');
  expect(evaluateWebVital({ name: 'CLS', value: 0.09 })).toBe('good');
  expect(evaluateWebVital({ name: 'CLS', value: 0.1 })).toBe('needs-improvement');
});

it('forwards Core Web Vitals measurements and initializes Sentry RUM safely', () => {
  expect(initObservability('https://fixture@example.ingest.sentry.io/6')).toBe(true);
  trackCoreWebVitals({ name: 'LCP', value: 980 });
  trackCoreWebVitals({ name: 'INP', value: 45 });
  trackCoreWebVitals({ name: 'CLS', value: 0.01 });
  expect(Sentry.setMeasurement).toHaveBeenCalledWith('LCP', 980, 'millisecond');
  expect(Sentry.setMeasurement).toHaveBeenCalledWith('INP', 45, 'millisecond');
  expect(Sentry.setMeasurement).toHaveBeenCalledWith('CLS', 0.01, 'none');
});
