const crypto = require("crypto");
const Redis = require("ioredis");

const redisConfig = require("../config/redis");
const logger = require("../utils/logger");
const { cacheHitsTotal, cacheMissesTotal } = require("../utils/metrics");

const CACHE_TTL_SECONDS = 1800;
const CACHE_PREFIX = "cache:optimize:";

const cacheConnection = new Redis(redisConfig);

cacheConnection.on("error", (error) => {
  logger.error({
    event: "cache_connection_error",
    errorMessage: error.message,
  });
});

const normalizeCode = (code) => code.replace(/\s+/g, " ").trim();

const buildCacheKey = (code) => {
  const normalizedCode = normalizeCode(code);
  const hash = crypto.createHash("sha256").update(normalizedCode).digest("hex");

  return `${CACHE_PREFIX}${hash}`;
};

const getCache = async (key, context = {}) => {
  const cachedValue = await cacheConnection.get(key);

  if (!cachedValue) {
    cacheMissesTotal.inc();
    logger.info({
      event: "cache_miss",
      requestId: context.requestId,
      jobId: context.jobId,
      cacheKey: key,
    });
    return null;
  }

  cacheHitsTotal.inc();
  logger.info({
    event: "cache_hit",
    requestId: context.requestId,
    jobId: context.jobId,
    cacheKey: key,
  });

  try {
    return JSON.parse(cachedValue);
  } catch (error) {
    logger.error({
      event: "cache_parse_failed",
      requestId: context.requestId,
      jobId: context.jobId,
      errorMessage: error.message,
      cacheKey: key,
    });
    return null;
  }
};

const setCache = async (key, value, ttl = CACHE_TTL_SECONDS, context = {}) => {
  await cacheConnection.set(key, JSON.stringify(value), "EX", ttl);
  logger.info({
    event: "cache_stored",
    requestId: context.requestId,
    jobId: context.jobId,
    cacheKey: key,
  });
};

const listCacheKeys = async () => {
  const keys = [];
  let cursor = "0";

  do {
    const result = await cacheConnection.scan(cursor, "MATCH", `${CACHE_PREFIX}*`, "COUNT", 100);
    cursor = result[0];
    keys.push(...result[1]);
  } while (cursor !== "0");

  return keys;
};

const deleteCache = async (key) => cacheConnection.del(key);

const clearAllCache = async () => {
  const keys = await listCacheKeys();

  if (!keys.length) {
    return 0;
  }

  return cacheConnection.del(keys);
};

const closeCacheConnection = async () => {
  await cacheConnection.quit();
};

module.exports = {
  CACHE_PREFIX,
  CACHE_TTL_SECONDS,
  buildCacheKey,
  cacheConnection,
  clearAllCache,
  closeCacheConnection,
  deleteCache,
  getCache,
  listCacheKeys,
  normalizeCode,
  setCache,
};
