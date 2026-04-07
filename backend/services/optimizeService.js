const Result = require("../models/Result");
const { buildCacheKey, getCache } = require("./cacheService");
const { optimizerQueue } = require("./queueService");
const logger = require("../utils/logger");

const optimizeCode = async (code, requestId) => {
  const cacheKey = buildCacheKey(code);
  const cachedResult = await getCache(cacheKey, { requestId });

  if (cachedResult) {
    return {
      source: "cache",
      data: cachedResult,
    };
  }

  let savedResult;

  try {
    savedResult = await Result.create({
      code,
      issues: [],
      optimizedCode: "",
      suggestions: [],
      performanceScore: 0,
      status: "pending",
    });

    logger.info({
      event: "db_write_success",
      requestId,
      jobId: savedResult._id.toString(),
      collection: "Result",
      operation: "create_pending",
    });
  } catch (error) {
    logger.error({
      event: "db_write_failed",
      requestId,
      errorMessage: error.message,
      collection: "Result",
      operation: "create_pending",
    });
    throw new Error(`Failed to create optimization result: ${error.message}`);
  }

  try {
    await optimizerQueue.add("optimize-code", {
      code,
      resultId: savedResult._id.toString(),
      cacheKey,
      requestId,
    });

    logger.info({
      event: "job_enqueued",
      requestId,
      jobId: savedResult._id.toString(),
    });

    return {
      source: "ai",
      data: {
        jobId: savedResult._id.toString(),
        status: "pending",
      },
    };
  } catch (error) {
    try {
      await Result.findByIdAndDelete(savedResult._id);
    } catch (cleanupError) {
      logger.error({
        event: "db_write_failed",
        requestId,
        jobId: savedResult._id.toString(),
        errorMessage: cleanupError.message,
        collection: "Result",
        operation: "cleanup_pending",
      });
    }

    throw new Error(`Failed to enqueue optimization job: ${error.message}`);
  }
};

module.exports = {
  optimizeCode,
};
