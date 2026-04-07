require("dotenv").config();

const { optimizerQueue, connection } = require("../services/queueService");

const printUsage = () => {
  console.log("Usage:");
  console.log("  npm run queue:list");
  console.log("  npm run queue:drain");
  console.log("  npm run queue:clear");
};

const listJobs = async () => {
  const counts = await optimizerQueue.getJobCounts(
    "waiting",
    "active",
    "completed",
    "failed",
    "delayed",
    "paused"
  );

  console.log(JSON.stringify(counts, null, 2));
};

const drainQueue = async () => {
  await optimizerQueue.drain(true);
  console.log("Drained waiting and delayed jobs from optimizer queue.");
};

const clearQueue = async () => {
  await optimizerQueue.obliterate({ force: true });
  console.log("Cleared all jobs from optimizer queue.");
};

const closeConnections = async () => {
  await optimizerQueue.close();
  await connection.quit();
};

const main = async () => {
  const command = process.argv[2];

  try {
    if (!command) {
      printUsage();
      return;
    }

    if (command === "list") {
      await listJobs();
      return;
    }

    if (command === "drain") {
      await drainQueue();
      return;
    }

    if (command === "clear") {
      await clearQueue();
      return;
    }

    printUsage();
    throw new Error(`Unknown command: ${command}`);
  } finally {
    await closeConnections();
  }
};

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
