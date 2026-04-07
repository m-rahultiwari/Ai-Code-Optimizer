const pino = require("pino");

const logger = pino({
  base: null,
  timestamp: () => `,"timestamp":"${new Date().toISOString()}"`,
});

module.exports = logger;
