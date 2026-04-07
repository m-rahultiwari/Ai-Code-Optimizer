const mongoose = require("mongoose");

const resultSchema = new mongoose.Schema({
  code: {
    type: String,
    required: true,
    trim: true,
  },
  issues: {
    type: [String],
    default: [],
  },
  optimizedCode: {
    type: String,
    default: "",
  },
  suggestions: {
    type: [String],
    default: [],
  },
  performanceScore: {
    type: Number,
    default: 0,
  },
  provider: {
    type: String,
    default: "Unknown",
    trim: true,
  },
  status: {
    type: String,
    default: "completed",
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model("Result", resultSchema);
