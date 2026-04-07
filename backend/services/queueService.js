const { Queue } = require("bullmq");
const Redis = require("ioredis");

const redisConfig = require("../config/redis");

const connection = new Redis(redisConfig);

connection.on("connect", () => {
  console.log("Redis connected successfully");
});

connection.on("error", (error) => {
  console.error("Redis connection error:", error.message);
});

const optimizerQueue = new Queue("optimizer", {
  connection,
});

module.exports = {
  connection,
  optimizerQueue,
  redisConfig,
};
