import * as Sentry from '@sentry/react';

export interface WebVitalMetric {
  name: 'LCP' | 'INP' | 'CLS';
  value: number;
}

export function initObservability(dsn = import.meta.env.VITE_SENTRY_DSN) {
  if (!dsn) return false;
  Sentry.init({
    dsn,
    integrations: [Sentry.browserTracingIntegration()],
    tracesSampleRate: 1.0,
    tracePropagationTargets: ['localhost', /^https:\/\/api\.s3t-lab6\.uit\.edu\.vn/],
  });
  return true;
}

export function trackCoreWebVitals(metric: WebVitalMetric) {
  const unit = metric.name === 'CLS' ? 'none' : 'millisecond';
  Sentry.setMeasurement(metric.name, metric.value, unit);
}
