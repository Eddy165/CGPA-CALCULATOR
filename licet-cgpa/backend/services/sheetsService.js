// Google Sheets sync service — FREE, no billing required
// Uses Service Account auth. One persistent sheet per student roll number.
// Registry file maps rollNumber → spreadsheetId to avoid creating duplicates.

const { google } = require("googleapis");
const fs = require("fs");
const path = require("path");

const REGISTRY_PATH = path.join(process.cwd(), "store", "sheetRegistry.json");

function loadRegistry() {
  if (!fs.existsSync(REGISTRY_PATH)) return {};
  try { return JSON.parse(fs.readFileSync(REGISTRY_PATH, "utf-8")); } catch { return {}; }
}

function saveRegistry(data) {
  fs.mkdirSync(path.dirname(REGISTRY_PATH), { recursive: true });
  fs.writeFileSync(REGISTRY_PATH, JSON.stringify(data, null, 2));
}

function getAuth() {
  const keyPath = process.env.GOOGLE_SERVICE_ACCOUNT_PATH;
  if (!keyPath || !fs.existsSync(keyPath)) throw new Error("GOOGLE_SERVICE_ACCOUNT_PATH not set or file not found");
  const key = JSON.parse(fs.readFileSync(keyPath, "utf-8"));
  return new google.auth.JWT(key.client_email, null, key.private_key,
    ["https://www.googleapis.com/auth/spreadsheets", "https://www.googleapis.com/auth/drive"]);
}

async function getOrCreateSheet(auth, rollNumber, studentName) {
  const registry = loadRegistry();
  const sheets = google.sheets({ version: "v4", auth });
  if (registry[rollNumber]?.sheetId) {
    try {
      await sheets.spreadsheets.get({ spreadsheetId: registry[rollNumber].sheetId });
      return registry[rollNumber].sheetId;
    } catch { /* Sheet was deleted externally — fall through to recreate */ }
  }
  const created = await sheets.spreadsheets.create({
    requestBody: {
      properties: { title: `LICET_${rollNumber}_Academic_Record` },
      sheets: [
        { properties: { title: "Summary", sheetId: 0 } },
        { properties: { title: "All Results", sheetId: 1 } },
        { properties: { title: "Category Analysis", sheetId: 2 } },
        { properties: { title: "Grade Distribution", sheetId: 3 } },
        { properties: { title: "Changelog", sheetId: 4 } },
      ],
    },
  });
  const sheetId = created.data.spreadsheetId;
  const email = process.env.GOOGLE_STUDENT_EMAIL;
  if (email) {
    const drive = google.drive({ version: "v3", auth });
    await drive.permissions.create({
      fileId: sheetId,
      requestBody: { role: "writer", type: "user", emailAddress: email },
      sendNotificationEmail: false,
    });
  }
  registry[rollNumber] = { sheetId, studentName, createdAt: new Date().toISOString() };
  saveRegistry(registry);
  return sheetId;
}

function buildSummaryTab(name, roll, sems, cgpa, timestamp) {
  return [
    ["Student Name", name, "", "Roll Number", roll],
    ["Department", "B.Tech IT", "", "Regulation", "R-2024 (CBCS)"],
    ["Institution", "LICET, Chennai", "", "Last Updated", timestamp],
    [],
    ["Semester", "Credits", "Weighted Points", "GPA", "Arrears", "Status"],
    ...sems.filter(s => s.gpa !== null).map(s => [
      s.label || s.semester,
      s.creditSum || s.totalCredits,
      parseFloat((s.weightedSum || s.weightedPoints || 0).toFixed(4)),
      s.gpa,
      s.arrears?.length > 0 ? s.arrears.map(a => a.code).join(", ") : "None",
      s.isComplete ? "✓ Complete" : "⚠ Partial",
    ]),
    [],
    ["CUMULATIVE", cgpa.totalCredits, parseFloat((cgpa.totalWeighted || 0).toFixed(4)), cgpa.cgpa, "", ""],
  ];
}

function buildAllResultsTab(sems) {
  const header = ["Semester", "Exam Period", "Course Code", "Course Name", "Type", "Category", "Credits", "Grade", "Grade Points", "Weighted Points", "Exam Type", "Status", "Non-Credit?"];
  const rows = [header];
  for (const sem of sems) {
    const courseList = sem.courseRows || sem.courses || [];
    for (const c of courseList) {
      rows.push([
        sem.label || sem.semester, c.examPeriod || "",
        c.code || c.courseCode, c.name || c.courseName,
        c.type || "", c.category || "",
        c.credits, c.grade || "",
        c.isNonCredit ? "N/A" : (c.gradePoint ?? c.point ?? ""),
        c.isNonCredit ? "N/A" : (c.contribution != null ? parseFloat(c.contribution.toFixed(4)) : (c.weighted ?? "")),
        c.examType || "REGULAR", c.status || "", c.isNonCredit ? "Yes" : "No",
      ]);
    }
  }
  return rows;
}

function buildCategoryTab(catPerf) {
  const rows = [["Category", "Avg Grade Point", "Total Credits", "Course Count", "Band"]];
  for (const [cat, d] of Object.entries(catPerf)) {
    const avg = d.avgGradePoint ?? d.avgGradePoints ?? 0;
    rows.push([cat, avg, d.totalCredits, d.courseCount,
      avg >= 9 ? "Outstanding" : avg >= 8 ? "Very Good" : avg >= 7 ? "Good" : avg >= 6 ? "Average" : "Below Average"]);
  }
  return rows;
}

function buildGradeDistTab(dist) {
  const total = Object.values(dist).reduce((a, b) => a + b, 0);
  return [
    ["Grade", "Count", "Percentage"],
    ...Object.entries(dist).sort((a, b) => b[1] - a[1]).map(([grade, count]) => [
      grade, count, total > 0 ? `${((count / total) * 100).toFixed(1)}%` : "0%",
    ]),
  ];
}

async function applyConditionalFormatting(sheets, spreadsheetId) {
  const rules = [
    { type: "NUMBER_GREATER_THAN_EQ", val: "9",  color: { red: 0.18, green: 0.78, blue: 0.48 } },
    { type: "NUMBER_GREATER_THAN_EQ", val: "8",  color: { red: 0.56, green: 0.87, blue: 0.68 } },
    { type: "NUMBER_GREATER_THAN_EQ", val: "7",  color: { red: 1.00, green: 0.90, blue: 0.40 } },
    { type: "NUMBER_LESS_THAN",        val: "6",  color: { red: 0.95, green: 0.33, blue: 0.33 } },
  ].map(rule => ({
    addConditionalFormatRule: {
      rule: {
        ranges: [{ sheetId: 0, startRowIndex: 5, endRowIndex: 20, startColumnIndex: 3, endColumnIndex: 4 }],
        booleanRule: {
          condition: { type: rule.type, values: [{ userEnteredValue: rule.val }] },
          format: { backgroundColor: rule.color },
        },
      },
      index: 0,
    },
  }));
  try {
    await sheets.spreadsheets.batchUpdate({ spreadsheetId, requestBody: { requests: rules } });
  } catch (e) {
    console.warn("Conditional formatting failed (non-fatal):", e.message);
  }
}

async function syncToGoogleSheets({ rollNumber, studentName, semesterResults, cgpaResult, analytics }) {
  const auth = getAuth();
  const sheetId = await getOrCreateSheet(auth, rollNumber, studentName);
  const sheets = google.sheets({ version: "v4", auth });
  const now = new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" });

  const sems = semesterResults || [];
  const cgpa = cgpaResult || { cgpa: null, totalWeighted: 0, totalCredits: 0 };
  const catPerf = analytics?.categoryPerformance || analytics?.categoryAnalysis || {};
  const gradeDist = analytics?.gradeDistribution || {};

  await sheets.spreadsheets.values.batchUpdate({
    spreadsheetId: sheetId,
    requestBody: {
      valueInputOption: "USER_ENTERED",
      data: [
        { range: "Summary!A1",           values: buildSummaryTab(studentName, rollNumber, sems, cgpa, now) },
        { range: "All Results!A1",        values: buildAllResultsTab(sems) },
        { range: "Category Analysis!A1",  values: buildCategoryTab(catPerf) },
        { range: "Grade Distribution!A1", values: buildGradeDistTab(gradeDist) },
      ],
    },
  });

  await sheets.spreadsheets.values.append({
    spreadsheetId: sheetId, range: "Changelog!A:E",
    valueInputOption: "USER_ENTERED", insertDataOption: "INSERT_ROWS",
    requestBody: { values: [[now, "SYNC", `${sems.filter(s => s.gpa !== null).length} semester(s) synced`, `CGPA: ${cgpa.cgpa ?? "N/A"}`, studentName]] },
  });

  await applyConditionalFormatting(sheets, sheetId);

  const registry = loadRegistry();
  if (registry[rollNumber]) {
    registry[rollNumber].lastSynced = now;
    saveRegistry(registry);
  }

  return { sheetUrl: `https://docs.google.com/spreadsheets/d/${sheetId}`, sheetId, lastUpdated: now };
}

module.exports = { syncToGoogleSheets, loadRegistry };
