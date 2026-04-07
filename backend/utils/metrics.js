const client = require("prom-client");

const requestsTotal = new client.Counter({
  name: "requests_total",
  help: "Total number of HTTP requests received",
});

const providerCallsTotal = new client.Counter({
  name: "provider_calls_total",
  help: "Total number of AI provider calls",
  labelNames: ["provider"],
});

const providerFailuresTotal = new client.Counter({
  name: "provider_failures_total",
  help: "Total number of failed AI provider calls",
  labelNames: ["provider"],
});

const fallbackTotal = new client.Counter({
  name: "fallback_total",
  help: "Total number of fallback transitions",
});

const cacheHitsTotal = new client.Counter({
  name: "cache_hits_total",
  help: "Total number of cache hits",
});

const cacheMissesTotal = new client.Counter({
  name: "cache_misses_total",
  help: "Total number of cache misses",
});

const jobsCompletedTotal = new client.Counter({
  name: "jobs_completed_total",
  help: "Total number of completed jobs",
});

const jobsFailedTotal = new client.Counter({
  name: "jobs_failed_total",
  help: "Total number of failed jobs",
});

const apiLatencyMs = new client.Histogram({
  name: "api_latency_ms",
  help: "API request latency in milliseconds",
  buckets: [10, 25, 50, 100, 250, 500, 1000, 2500, 5000],
});

const providerLatencyMs = new client.Histogram({
  name: "provider_latency_ms",
  help: "AI provider latency in milliseconds",
  labelNames: ["provider"],
  buckets: [50, 100, 250, 500, 1000, 2500, 5000, 10000, 20000],
});

const jobProcessingTimeMs = new client.Histogram({
  name: "job_processing_time_ms",
  help: "Job processing time in milliseconds",
  buckets: [50, 100, 250, 500, 1000, 2500, 5000, 10000, 30000],
});

module.exports = {
  client,
  requestsTotal,
  providerCallsTotal,
  providerFailuresTotal,
  fallbackTotal,
  cacheHitsTotal,
  cacheMissesTotal,
  jobsCompletedTotal,
  jobsFailedTotal,
  apiLatencyMs,
  providerLatencyMs,
  jobProcessingTimeMs,
};
