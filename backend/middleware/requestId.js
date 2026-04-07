const { v4: uuidv4 } = require("uuid");

const logger = require("../utils/logger");
const { requestsTotal, apiLatencyMs } = require("../utils/metrics");

const requestIdMiddleware = (req, res, next) => {
  const requestId = uuidv4();
  const startedAt = Date.now();
  const isMetricsRequest = req.path.startsWith("/metrics");
  const shouldTrackRequestMetrics = !isMetricsRequest;

  req.requestId = requestId;
  res.setHeader("x-request-id", requestId);

  if (shouldTrackRequestMetrics) {
    requestsTotal.inc();

    logger.info({
      event: "request_received",
      requestId,
      method: req.method,
      path: req.originalUrl,
    });
  }

  res.on("finish", () => {
    const durationMs = Date.now() - startedAt;

    if (shouldTrackRequestMetrics) {
      apiLatencyMs.observe(durationMs);

      logger.info({
        event: "request_completed",
        requestId,
        durationMs,
        statusCode: res.statusCode,
        method: req.method,
        path: req.originalUrl,
      });
    }
  });

  next();
};

module.exports = requestIdMiddleware;


