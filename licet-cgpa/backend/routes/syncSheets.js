const express = require("express");
const { syncToGoogleSheets, loadRegistry } = require("../services/sheetsService");
const router = express.Router();

router.post("/", async (req, res) => {
  const { rollNumber, studentName, semesterResults, cgpaResult, analytics } = req.body;
  if (!rollNumber || !studentName) {
    return res.status(400).json({ error: "MISSING_FIELDS", message: "rollNumber and studentName are required" });
  }
  if (!process.env.GOOGLE_SERVICE_ACCOUNT_PATH) {
    return res.status(503).json({
      error: "SHEETS_NOT_CONFIGURED",
      message: "Google Sheets service account not configured. See README for free setup steps.",
      setupUrl: "https://console.cloud.google.com",
    });
  }
  try {
    const result = await syncToGoogleSheets({ rollNumber, studentName, semesterResults, cgpaResult, analytics });
    res.json({ success: true, ...result });
  } catch (err) {
    console.error("Sheets sync error:", err.message);
    res.status(500).json({
      error: "SYNC_FAILED",
      message: err.message.includes("not found")
        ? "Service account file not found. Check GOOGLE_SERVICE_ACCOUNT_PATH."
        : "Sheets sync failed. Check backend logs for details.",
    });
  }
});

router.get("/status", (req, res) => {
  const configured = !!process.env.GOOGLE_SERVICE_ACCOUNT_PATH;
  const registry = loadRegistry();
  const { rollNumber } = req.query;
  const entry = rollNumber ? registry[rollNumber] : null;
  res.json({
    configured,
    hasExistingSheet: !!entry,
    sheetId: entry?.sheetId ?? null,
    sheetUrl: entry?.sheetId ? `https://docs.google.com/spreadsheets/d/${entry.sheetId}` : null,
    lastSynced: entry?.lastSynced ?? null,
  });
});

module.exports = router;
