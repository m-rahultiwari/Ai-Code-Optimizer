const resultService = require("../services/resultService");

const getResultByJobId = async (req, res) => {
  try {
    const { jobId } = req.params;
    const result = await resultService.getResultByJobId(jobId);

    if (!result) {
      return res.status(404).json({
        message: "Result not found",
      });
    }

    if (result.status === "pending") {
      return res.status(200).json({
        status: "pending",
      });
    }

    return res.status(200).json({
      status: result.status,
      data: {
        code: result.code,
        issues: result.issues,
        optimizedCode: result.optimizedCode,
        suggestions: result.suggestions,
        performanceScore: result.performanceScore,
        provider: result.provider,
        createdAt: result.createdAt,
      },
    });
  } catch (error) {
    const statusCode = error.message === "Invalid result id" ? 400 : 500;

    return res.status(statusCode).json({
      message: error.message || "Failed to fetch result",
    });
  }
};

module.exports = {
  getResultByJobId,
};
