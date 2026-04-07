const mongoose = require("mongoose");

const Result = require("../models/Result");

const getResultByJobId = async (jobId) => {
  if (!mongoose.Types.ObjectId.isValid(jobId)) {
    throw new Error("Invalid result id");
  }

  try {
    return await Result.findById(jobId);
  } catch (error) {
    throw new Error(`Failed to fetch result: ${error.message}`);
  }
};

module.exports = {
  getResultByJobId,
};
