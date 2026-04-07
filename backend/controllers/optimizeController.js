const optimizeService = require("../services/optimizeService");

const optimizeCode = async (req, res) => {
  try {
    const { code } = req.body;

    if (!code || !code.trim()) {
      return res.status(400).json({
        message: "Code is required",
      });
    }

    const result = await optimizeService.optimizeCode(code.trim(), req.requestId);
    const statusCode = result.source === "cache" ? 200 : 202;

    return res.status(statusCode).json(result);
  } catch (error) {
    return res.status(500).json({
      message: error.message || "Failed to queue optimization job",
    });
  }
};

module.exports = {
  optimizeCode,
};
