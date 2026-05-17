require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const fs = require("fs");
const path = require("path");

const parseResultsRoute = require("./routes/parseResults");
const calculateRoute = require("./routes/calculate");
const exportExcelRoute = require("./routes/exportExcel");
const generatePdfRoute = require("./routes/generatePdf");

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json({ limit: "50mb" }));

// Ensure upload and output directories exist
const uploadDir = path.join(__dirname, "uploads");
const reportDir = path.join(__dirname, "reports");
const storeDir = path.join(__dirname, "store");

[uploadDir, reportDir, storeDir].forEach((dir) => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

// Configure Multer for in-memory uploads or disk uploads
// Using memory storage for ease of processing with external APIs, though disk is also fine.
const storage = multer.memoryStorage();
const upload = multer({ storage });

// Routes
app.use("/api/parse-results", upload.array("images"), parseResultsRoute);
app.use("/api/calculate", calculateRoute);
app.use("/api/export-excel", exportExcelRoute);
app.use("/api/generate-pdf", generatePdfRoute);

app.listen(port, () => {
  console.log(`Backend server running on http://localhost:${port}`);
});
