require("dotenv").config();

const {
  CACHE_PREFIX,
  buildCacheKey,
  clearAllCache,
  closeCacheConnection,
  deleteCache,
  getCache,
  listCacheKeys,
} = require("../services/cacheService");

const printUsage = () => {
  console.log("Usage:");
  console.log("  npm run cache:list");
  console.log("  npm run cache:get -- --key <cacheKey>");
  console.log("  npm run cache:get -- --code \"<code snippet>\"");
  console.log("  npm run cache:delete -- --key <cacheKey>");
  console.log("  npm run cache:delete -- --code \"<code snippet>\"");
  console.log("  npm run cache:clear");
  console.log(`Cache key prefix: ${CACHE_PREFIX}`);
};

const getArgValue = (flag) => {
  const index = process.argv.indexOf(flag);
  if (index === -1 || index === process.argv.length - 1) {
    return "";
  }

  return process.argv[index + 1];
};

const resolveKey = () => {
  const explicitKey = getArgValue("--key");
  if (explicitKey) {
    return explicitKey;
  }

  const code = getArgValue("--code");
  if (code) {
    return buildCacheKey(code);
  }

  return "";
};

const main = async () => {
  const command = process.argv[2];

  try {
    if (!command) {
      printUsage();
      return;
    }

    if (command === "list") {
      const keys = await listCacheKeys();

      if (!keys.length) {
        console.log("No cache entries found.");
        return;
      }

      keys.forEach((key) => console.log(key));
      return;
    }

    if (command === "get") {
      const key = resolveKey();
      if (!key) {
        throw new Error("Provide --key or --code for cache:get");
      }

      const value = await getCache(key);
      if (!value) {
        console.log("Cache entry not found.");
        return;
      }

      console.log(JSON.stringify(value, null, 2));
      return;
    }

    if (command === "delete") {
      const key = resolveKey();
      if (!key) {
        throw new Error("Provide --key or --code for cache:delete");
      }

      const deletedCount = await deleteCache(key);
      console.log(deletedCount ? `Deleted cache key: ${key}` : "Cache entry not found.");
      return;
    }

    if (command === "clear") {
      const deletedCount = await clearAllCache();
      console.log(`Cleared ${deletedCount} cache entr${deletedCount === 1 ? "y" : "ies"}.`);
      return;
    }

    printUsage();
    throw new Error(`Unknown command: ${command}`);
  } finally {
    await closeCacheConnection();
  }
};

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
