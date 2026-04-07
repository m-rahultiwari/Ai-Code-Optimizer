const express = require("express");

const { optimizeCode } = require("../controllers/optimizeController");

const router = express.Router();

router.post("/", optimizeCode);

module.exports = router;
