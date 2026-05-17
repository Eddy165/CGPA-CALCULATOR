const express = require("express");
const fs = require("fs");
const { generateExcelReport } = require("../services/excelService");

const router = express.Router();

// Prepare data for excel export, similar to how we did PDF
router.post("/prepare", (req, res) => {
  const { studentInfo } = req.body;
  if (!studentInfo || !studentInfo.rollNo) {
    return res.status(400).json({ error: "Missing rollNo in studentInfo" });
  }
  
  // Store data in an app-level memory store or local var (like PDF)
  req.app.locals.excelDataStore = req.app.locals.excelDataStore || new Map();
  req.app.locals.excelDataStore.set(studentInfo.rollNo, req.body);
  
  res.json({ success: true });
});

router.get("/download", async (req, res) => {
  try {
    const rollNo = req.query.rollNo;
    if (!rollNo) return res.status(400).json({ error: "rollNo is required" });

    const store = req.app.locals.excelDataStore;
    if (!store || !store.has(rollNo)) {
      return res.status(404).json({ error: "Data for this rollNo not prepared. Call POST /api/export-excel/prepare first." });
    }

    const data = store.get(rollNo);
    const excelPath = await generateExcelReport(data);

    res.download(excelPath, `${rollNo}_academic_record.xlsx`, (err) => {
      if (err) {
        console.error("Excel Download Error:", err);
      }
      // Optionally clean up the file
      // fs.unlinkSync(excelPath);
    });

  } catch (error) {
    console.error("Generate Excel Error:", error);
    res.status(500).json({ error: "Failed to generate Excel report." });
  }
});

module.exports = router;
