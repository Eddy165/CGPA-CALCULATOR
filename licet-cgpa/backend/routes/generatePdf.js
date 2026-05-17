const express = require("express");
const fs = require("fs");
const path = require("path");
// NOTE: Ideally, the data should be fetched from DB or passed in. 
// Since GET requests cannot easily carry large JSON bodies, 
// we assume the client might pass data in a temporary storage or we fetch from sheet.
// For the scope of this project, we might need to alter the signature or accept POST.
// But the prompt says "GET /api/generate-pdf?rollNo=311124205015". 
// To make it work statelessly with just rollNo, we'd need to fetch from Google Sheets.
// However, the prompt implies "Build backend endpoint: GET /api/generate-pdf".
// We will mock fetching data, or we could change it to a POST endpoint if strictly needed,
// but let's fulfill the GET requirement by reading from an in-memory cache or a temporary file.
// Since the prompt doesn't specify a DB, we'll implement a simple mechanism.

const { generatePdf } = require("../services/pdfService");

const router = express.Router();

// Simple in-memory cache for PDF generation
router.pdfDataStore = new Map();

router.post("/prepare", (req, res) => {
  const { rollNo } = req.body.studentInfo || {};
  if (!rollNo) return res.status(400).json({ error: "Missing rollNo" });
  router.pdfDataStore.set(rollNo, req.body);
  res.json({ success: true });
});

router.get("/", async (req, res) => {
  try {
    const rollNo = req.query.rollNo;
    if (!rollNo) {
      return res.status(400).json({ error: "rollNo is required" });
    }

    const data = router.pdfDataStore.get(rollNo);
    if (!data) {
      return res.status(404).json({ error: "Data for this rollNo not prepared. Call POST /api/generate-pdf/prepare first." });
    }

    const pdfPath = await generatePdf(data);
    
    res.download(pdfPath, `${rollNo}_report.pdf`, (err) => {
      if (err) {
        console.error("PDF Download Error:", err);
      }
      // Optionally clean up the file
      // fs.unlinkSync(pdfPath);
    });

  } catch (error) {
    console.error("Generate PDF Error:", error);
    res.status(500).json({ error: "Failed to generate PDF." });
  }
});

module.exports = router;
