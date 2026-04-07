const express = require("express");

const { getResultByJobId } = require("../controllers/resultController");

const router = express.Router();

router.get("/:jobId", getResultByJobId);

module.exports = router;
