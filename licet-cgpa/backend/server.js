require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const path = require("path");

const parseResultsRoute = require("./routes/parseResults");
const calculateRoute    = require("./routes/calculate");
const exportExcelRoute  = require("./routes/exportExcel");
const generatePdfRoute  = require("./routes/generatePdf");
const syncSheetsRouter  = require("./routes/syncSheets");

const app  = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: "50mb" }));

// Ensure required directories exist
const dirs = ["uploads", "reports", "store", "secrets"].map(d => path.join(__dirname, d));
dirs.forEach(dir => { if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true }); });

const upload = multer({ storage: multer.memoryStorage() });

// Routes
app.use("/api/parse-results", upload.array("images"), parseResultsRoute);
app.use("/api/calculate",      calculateRoute);
app.use("/api/export-excel",   exportExcelRoute);
app.use("/api/generate-pdf",   generatePdfRoute);
app.use("/api/sync-sheets",    syncSheetsRouter);

app.listen(port, () => {
  console.log(`Backend server running on http://localhost:${port}`);
  console.log(`Ollama URL: ${process.env.OLLAMA_URL || "http://localhost:11434"}`);
  console.log(`Google Sheets: ${process.env.GOOGLE_SERVICE_ACCOUNT_PATH ? "configured" : "not configured (optional)"}`);
});
