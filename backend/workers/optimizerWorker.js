require("dotenv").config();

const { Worker } = require("bullmq");

const connectDB = require("../config/db");
const Result = require("../models/Result");
const { analyzeCode } = require("../services/aiService");
const { CACHE_TTL_SECONDS, setCache } = require("../services/cacheService");
const { connection } = require("../services/queueService");
const logger = require("../utils/logger");
const { jobsCompletedTotal, jobsFailedTotal, jobProcessingTimeMs } = require("../utils/metrics");

const NON_CACHEABLE_PROVIDERS = new Set(["Final fallback", "Local fallback", "Unknown"]);

const buildFallbackResponse = (code) => {
  const issues = [];
  const suggestions = [];
  let score = 7;

  if (/for\s*\(|while\s*\(/.test(code)) {
    issues.push("Loop-heavy logic detected. Review for avoidable repeated work.");
    suggestions.push("Check whether repeated iterations can be reduced or cached.");
    score -= 1;
  }

  if (
    /readFileSync|writeFileSync|execSync|bcrypt\.hashSync|bcrypt\.compareSync/.test(
      code
    )
  ) {
    issues.push("Blocking synchronous operations detected.");
    suggestions.push("Prefer async alternatives to reduce request blocking.");
    score -= 2;
  }

  if (/find\s*\(\s*\{.*\}\s*\)\s*\.sort|aggregate\s*\(/.test(code)) {
    issues.push("Potentially expensive database query path detected.");
    suggestions.push("Verify indexes and query projections for MongoDB operations.");
    score -= 1;
  }

  if (/console\.log\s*\(/.test(code)) {
    suggestions.push("Reduce noisy runtime logging in hot paths where possible.");
  }

  if (!/try\s*\{/.test(code) && /await\s+/.test(code)) {
    issues.push("Async flow appears to have limited error handling.");
    suggestions.push("Wrap critical async operations in try/catch blocks.");
    score -= 1;
  }

  if (issues.length === 0) {
    issues.push("No obvious local performance hotspots were detected in fallback mode.");
  }

  if (suggestions.length === 0) {
    suggestions.push("Review request hot paths, query efficiency, and blocking work manually.");
  }

  return {
    issues,
    optimizedCode: code,
    suggestions,
    performanceScore: Math.max(1, Math.min(10, score)),
    provider: "Local fallback",
  };
};

const shouldCacheResult = (analysis, usedLocalFallback) => {
  if (usedLocalFallback) {
    return false;
  }

  if (!analysis || NON_CACHEABLE_PROVIDERS.has(analysis.provider || "Unknown")) {
    return false;
  }

  return Boolean(
    analysis.optimizedCode &&
      analysis.optimizedCode.trim() &&
      Array.isArray(analysis.issues) &&
      Array.isArray(analysis.suggestions)
  );
};

const processOptimizationJob = async (job) => {
  const startedAt = Date.now();
  const { code, resultId, cacheKey, requestId } = job.data;
  const jobId = job.id ? String(job.id) : String(resultId);
  const context = { requestId, jobId };

  logger.info({
    event: "job_started",
    requestId,
    jobId,
  });

  try {
    let analysis;
    let usedLocalFallback = false;

    try {
      analysis = await analyzeCode(code, context);
    } catch (error) {
      usedLocalFallback = true;
      analysis = buildFallbackResponse(code);
    }

    const updatedResult = await Result.findByIdAndUpdate(
      resultId,
      {
        code,
        issues: analysis.issues,
        optimizedCode: analysis.optimizedCode,
        suggestions: analysis.suggestions,
        performanceScore: analysis.performanceScore,
        provider: analysis.provider || (usedLocalFallback ? "Local fallback" : "Unknown"),
        status: "completed",
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!updatedResult) {
      throw new Error(`Result not found for id ${resultId}`);
    }

    logger.info({
      event: "db_write_success",
      requestId,
      jobId,
      collection: "Result",
      operation: "update_completed",
    });

    if (cacheKey && shouldCacheResult(analysis, usedLocalFallback)) {
      await setCache(
        cacheKey,
        {
          code: updatedResult.code,
          issues: updatedResult.issues,
          optimizedCode: updatedResult.optimizedCode,
          suggestions: updatedResult.suggestions,
          performanceScore: updatedResult.performanceScore,
          provider: updatedResult.provider,
          createdAt: updatedResult.createdAt,
        },
        CACHE_TTL_SECONDS,
        context
      );
    }

    const durationMs = Date.now() - startedAt;
    jobsCompletedTotal.inc();
    jobProcessingTimeMs.observe(durationMs);

    logger.info({
      event: "job_completed",
      requestId,
      jobId,
      durationMs,
    });

    return updatedResult;
  } catch (error) {
    const durationMs = Date.now() - startedAt;
    jobsFailedTotal.inc();
    jobProcessingTimeMs.observe(durationMs);

    logger.error({
      event: "job_failed",
      requestId,
      jobId,
      durationMs,
      errorMessage: error.message,
    });

    if (resultId) {
      try {
        await Result.findByIdAndUpdate(
          resultId,
          {
            status: "failed",
          },
          {
            returnDocument: "after",
          }
        );

        logger.info({
          event: "db_write_success",
          requestId,
          jobId,
          collection: "Result",
          operation: "mark_failed",
        });
      } catch (dbError) {
        logger.error({
          event: "db_write_failed",
          requestId,
          jobId,
          errorMessage: dbError.message,
          collection: "Result",
          operation: "mark_failed",
        });
      }
    }

    throw error;
  }
};

const startWorker = async () => {
  try {
    await connectDB();

    const worker = new Worker("optimizer", processOptimizationJob, {
      connection,
    });

    worker.on("error", (error) => {
      logger.error({
        event: "worker_error",
        errorMessage: error.message,
      });
    });

    logger.info({
      event: "worker_started",
    });
  } catch (error) {
    logger.error({
      event: "worker_start_failed",
      errorMessage: error.message,
    });
    process.exit(1);
  }
};

startWorker();
