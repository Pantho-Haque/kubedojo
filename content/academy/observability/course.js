// Assembles the Observability course. Facts follow Prometheus 3.17.0, Alertmanager/amtool 0.35.1, OpenTelemetry spec 1.64.0 and Collector 0.167.0, December 2026.
const COURSE = {
  id: 'observability',
  title: 'Observability: Prometheus, PromQL and OpenTelemetry',
  short: 'Observability',
  subtitle: 'From /metrics pages to burn-rate alerts and traces',
  tagline: 'Understand the three signals, then store, query, alert on and trace a real service, on a PromQL engine that returns the same numbers as a real Prometheus.',
  level: 'For developers and operators · you can read a little YAML · no monitoring experience needed',
  // Brand mark: a pulse line over a baseline.
  icon: 'M2 12h4l3-8 4 16 3-8h6',
  outcomes: [
    'Choose between metrics, logs and traces, and say what each costs',
    'Read a /metrics page, count series, and spot a cardinality explosion',
    'Explain scraping, up, relabeling, the head block, the WAL and retention',
    'Write PromQL: rate with counter resets, aggregation, vector matching and histogram_quantile',
    'Write recording and alerting rules, route alerts, and compute SLO burn rates',
    'Explain spans, traceparent, OTLP, Collector pipelines, sampling and exemplars'
  ],
  glossary: GLOSSARY,
  commands: COMMANDS,
  modules: [OB1, OB2, OB3, OB4]
};
