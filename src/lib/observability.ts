import * as Sentry from '@sentry/react';

export interface WebVitalMetric {
  name: 'LCP' | 'INP' | 'CLS';
  value: number;
}

export const WEB_VITAL_THRESHOLDS = {
  LCP: 2500,
  INP: 200,
  CLS: 0.1,
} as const;

export function evaluateWebVital(metric: WebVitalMetric): 'good' | 'needs-improvement' {
  return metric.value < WEB_VITAL_THRESHOLDS[metric.name] ? 'good' : 'needs-improvement';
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

export function observeCoreWebVitals(onMetric: (metric: WebVitalMetric) => void): () => void {
  if (typeof PerformanceObserver === 'undefined') return () => {};
  const observers: PerformanceObserver[] = [];
  try {
    const lcpObserver = new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const last = entries[entries.length - 1];
      if (last) {
        const metric: WebVitalMetric = { name: 'LCP', value: Math.round(last.startTime) };
        trackCoreWebVitals(metric);
        onMetric(metric);
      }
    });
    lcpObserver.observe({ type: 'largest-contentful-paint', buffered: true });
    observers.push(lcpObserver);
  } catch {
    // Unsupported entry type in headless/jsdom environments.
  }
  return () => {
    for (const observer of observers) observer.disconnect();
  };
}
