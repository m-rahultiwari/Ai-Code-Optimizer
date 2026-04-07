require("dotenv").config();

const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");
const requestIdMiddleware = require("./middleware/requestId");
const optimizeRoutes = require("./routes/optimizeRoutes");
const resultRoutes = require("./routes/resultRoutes");
const logger = require("./utils/logger");
const { client } = require("./utils/metrics");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());
app.use(requestIdMiddleware);

app.get("/health", (req, res) => {
  res.status(200).json({ status: "OK" });
});

app.get("/metrics", async (req, res) => {
  if (req.query.reset === "true") {
    client.register.resetMetrics();
    logger.info({
      event: "metrics_reset",
      requestId: req.requestId,
    });
  }

  res.set("Content-Type", client.register.contentType);
  res.end(await client.register.metrics());
});

app.use("/optimize", optimizeRoutes);
app.use("/result", resultRoutes);

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      logger.info({
        event: "server_started",
        port: PORT,
      });
    });
  } catch (error) {
    logger.error({
      event: "server_start_failed",
      errorMessage: error.message,
    });
    process.exit(1);
  }
};

startServer();

