const express = require("express");
const { parseImageWithClaude, getOllamaStatus } = require("../services/claudeVision");
const { resolveConflictsAndMerge } = require("../services/conflictResolver");

const router = express.Router();

// Status endpoint — frontend polls this on load
router.get("/status", async (req, res) => {
  const status = await getOllamaStatus();
  res.json(status);
});

router.post("/", async (req, res) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: "No images provided" });
    }

    const allParsedResults = [];
    const parseStatus = [];  // per-image parse feedback for UI
    let usedMock = false;

    for (const file of req.files) {
      try {
        const parsed = await parseImageWithClaude(file.buffer, file.mimetype);
        if (Array.isArray(parsed) && parsed.length > 0) {
          allParsedResults.push(parsed);
          parseStatus.push({ filename: file.originalname, count: parsed.length, error: null });
        } else {
          parseStatus.push({ filename: file.originalname, count: 0, error: "EMPTY_RESULT" });
        }
      } catch (err) {
        console.error("Failed to parse image:", file.originalname, err.message);
        parseStatus.push({ filename: file.originalname, count: 0, error: err.message });
      }
    }

    if (allParsedResults.length === 0) {
      console.warn("[MOCK] Vision API unavailable. Loading high-fidelity mock academic history...");
      usedMock = true;

      const mockData = [
        // SEM1
        { semester: "1SEM", courseCode: "MA24101", courseName: "Calculus for Engineers", grade: "A+", result: "P", examType: "REGULAR", examPeriod: "NOV/DEC2024" },
        { semester: "1SEM", courseCode: "BE24101", courseName: "Basic Electrical and Electronics", grade: "A", result: "P", examType: "REGULAR", examPeriod: "NOV/DEC2024" },
        { semester: "1SEM", courseCode: "CY24101", courseName: "Applied Chemistry", grade: "O", result: "P", examType: "REGULAR", examPeriod: "NOV/DEC2024" },
        { semester: "1SEM", courseCode: "HS24101", courseName: "English for Professional Comm.", grade: "A+", result: "P", examType: "REGULAR", examPeriod: "NOV/DEC2024" },
        { semester: "1SEM", courseCode: "GE24101", courseName: "Heritage of Tamils", grade: "O", result: "P", examType: "REGULAR", examPeriod: "NOV/DEC2024" },
        { semester: "1SEM", courseCode: "GE24112", courseName: "Problem Solving using Python", grade: "B+", result: "P", examType: "REGULAR", examPeriod: "NOV/DEC2024" },
        { semester: "1SEM", courseCode: "CY24121", courseName: "Engineering Chemistry Laboratory", grade: "O", result: "P", examType: "REGULAR", examPeriod: "NOV/DEC2024" },
        { semester: "1SEM", courseCode: "GE24121", courseName: "Engg Practices (Civil & Mech)", grade: "A+", result: "P", examType: "REGULAR", examPeriod: "NOV/DEC2024" },
        { semester: "1SEM", courseCode: "FC24101", courseName: "Life Skills", grade: "O", result: "P", examType: "REGULAR", examPeriod: "NOV/DEC2024" },
        // SEM2
        { semester: "2SEM", courseCode: "MA24204", courseName: "Probability and Statistics", grade: "A", result: "P", examType: "REGULAR", examPeriod: "APR/MAY2025" },
        { semester: "2SEM", courseCode: "CS24201", courseName: "Programming in C", grade: "A+", result: "P", examType: "REGULAR", examPeriod: "APR/MAY2025" },
        { semester: "2SEM", courseCode: "PH24201", courseName: "Physics for Information Science", grade: "B+", result: "P", examType: "REGULAR", examPeriod: "APR/MAY2025" },
        { semester: "2SEM", courseCode: "GE24201", courseName: "Tamils and Technology", grade: "O", result: "P", examType: "REGULAR", examPeriod: "APR/MAY2025" },
        { semester: "2SEM", courseCode: "GE24111", courseName: "Engineering Graphics", grade: "A", result: "P", examType: "REGULAR", examPeriod: "APR/MAY2025" },
        { semester: "2SEM", courseCode: "CS24221", courseName: "C Programming Laboratory", grade: "O", result: "P", examType: "REGULAR", examPeriod: "APR/MAY2025" },
        { semester: "2SEM", courseCode: "GE24122", courseName: "Engg Practices (Electrical)", grade: "A+", result: "P", examType: "REGULAR", examPeriod: "APR/MAY2025" },
        { semester: "2SEM", courseCode: "PH24121", courseName: "Physics Laboratory", grade: "O", result: "P", examType: "REGULAR", examPeriod: "APR/MAY2025" },
        { semester: "2SEM", courseCode: "GE24123", courseName: "Design Thinking", grade: "O", result: "P", examType: "REGULAR", examPeriod: "APR/MAY2025" },
        // SEM3
        { semester: "3SEM", courseCode: "FC24301", courseName: "Soft Skills", grade: "O", result: "P", examType: "REGULAR", examPeriod: "NOV/DEC2025" },
        { semester: "3SEM", courseCode: "BS24301", courseName: "Environmental Science & Sustainability", grade: "A", result: "P", examType: "REGULAR", examPeriod: "NOV/DEC2025" },
        { semester: "3SEM", courseCode: "MA24301", courseName: "Discrete Mathematics", grade: "B+", result: "P", examType: "REGULAR", examPeriod: "NOV/DEC2025" },
        { semester: "3SEM", courseCode: "IT24301", courseName: "Data Structures and Algorithms", grade: "A+", result: "P", examType: "REGULAR", examPeriod: "NOV/DEC2025" },
        { semester: "3SEM", courseCode: "IT24321", courseName: "DSA Laboratory", grade: "O", result: "P", examType: "REGULAR", examPeriod: "NOV/DEC2025" },
        { semester: "3SEM", courseCode: "CS24311", courseName: "Digital Principles & Computer Org.", grade: "A", result: "P", examType: "REGULAR", examPeriod: "NOV/DEC2025" },
        { semester: "3SEM", courseCode: "CS24413", courseName: "Foundation of Data Science", grade: "A+", result: "P", examType: "REGULAR", examPeriod: "NOV/DEC2025" },
        { semester: "3SEM", courseCode: "CS24312", courseName: "OOP in Java", grade: "O", result: "P", examType: "REGULAR", examPeriod: "NOV/DEC2025" },
      ];
      allParsedResults.push(mockData);
    }

    const finalData = resolveConflictsAndMerge(allParsedResults);

    res.json({ ...finalData, parseStatus, usedMock });
  } catch (error) {
    console.error("Error in parse-results route:", error);
    res.status(500).json({ error: "Internal server error during parsing.", detail: error.message });
  }
});

module.exports = router;
