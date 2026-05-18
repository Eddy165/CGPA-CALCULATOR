const ExcelJS = require("exceljs");
const path = require("path");

// Color palette matching app design
const NAVY       = "FF1B2A6B";
const GOLD       = "FFC9A84C";
const WHITE      = "FFFFFFFF";
const EVEN_ROW   = "FFF5F7FA";
const ODD_ROW    = "FFFFFFFF";

const GRADE_FONT_COLORS = {
  "O": "FF2EC97E", "A+": "FF5BC890", "A": "FF4A7CF7",
  "B+": "FFB0B8CC", "B": "FF8B91A0", "C": "FFF5A623",
  "U": "FFF55252", "F": "FFF55252", "RA": "FFF55252",
};

function styleHeaderRow(ws) {
  ws.getRow(1).eachCell(cell => {
    cell.font      = { bold: true, size: 11, color: { argb: WHITE } };
    cell.fill      = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
    cell.alignment = { vertical: "middle", horizontal: "center", wrapText: false };
    cell.border    = { bottom: { style: "thin", color: { argb: GOLD } } };
  });
  ws.getRow(1).height = 24;
  ws.views = [{ state: "frozen", ySplit: 1 }];
}

function styleDataRows(ws, gradeColIdx) {
  ws.eachRow((row, rowNum) => {
    if (rowNum === 1) return;
    row.eachCell({ includeEmpty: true }, (cell, colNum) => {
      cell.fill      = { type: "pattern", pattern: "solid", fgColor: { argb: rowNum % 2 === 0 ? EVEN_ROW : ODD_ROW } };
      cell.font      = { size: 10 };
      cell.alignment = { vertical: "middle" };
      // Color grade cells
      if (gradeColIdx && colNum === gradeColIdx && cell.value) {
        const argb = GRADE_FONT_COLORS[cell.value] || "FF333333";
        cell.font  = { bold: true, size: 10, color: { argb } };
      }
    });
  });
}

async function generateExcelReport(data) {
  const { studentInfo, semesters, cgpa, categoryAnalysis, gradeDistribution,
          semesterResults, cgpaResult, analytics } = data;

  // Normalize to either format
  const sems   = semesterResults || semesters || [];
  const cgpaV  = (cgpaResult && cgpaResult.cgpa != null) ? cgpaResult.cgpa : cgpa;
  const catAn  = (analytics && analytics.categoryAnalysis) || categoryAnalysis || {};
  const gradeDist = (analytics && analytics.gradeDistribution) || gradeDistribution || {};

  const workbook = new ExcelJS.Workbook();
  workbook.creator = "LICET Academic Intelligence System";
  workbook.created = new Date();

  // ── Tab 1: Summary ────────────────────────────────────────────────────────
  const sumWs = workbook.addWorksheet("Summary");
  sumWs.columns = [
    { key: "a", width: 22 }, { key: "b", width: 28 },
    { key: "c", width: 4  }, { key: "d", width: 18 }, { key: "e", width: 28 },
  ];
  // Info block
  const infoRows = [
    ["Student Name", studentInfo.name || "", "", "Roll Number",   studentInfo.rollNo || ""],
    ["Department",   studentInfo.department || "B.Tech IT", "", "Regulation", studentInfo.regulation || "R-2024 (CBCS)"],
    ["Institution",  studentInfo.institution || "LICET, Chennai", "", "Generated", new Date().toLocaleString("en-IN")],
    [],
    ["Semester", "Credits", "Weighted Points", "GPA", "Arrears", "Status"],
  ];
  infoRows.forEach(r => sumWs.addRow(r));
  // Header row is row 5
  sumWs.getRow(5).eachCell(cell => {
    cell.font = { bold: true, size: 11, color: { argb: WHITE } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
    cell.alignment = { vertical: "middle", horizontal: "center" };
    cell.border = { bottom: { style: "thin", color: { argb: GOLD } } };
  });
  sems.filter(s => s.gpa != null).forEach((s, i) => {
    const arrears = s.arrears || [];
    const row = sumWs.addRow([
      s.label || s.semester,
      s.creditSum || s.totalCredits || 0,
      parseFloat(((s.weightedSum || s.weightedPoints || 0)).toFixed(4)),
      s.gpa,
      arrears.length > 0 ? arrears.map(a => a.code).join(", ") : "None",
      s.isComplete !== false ? "✓ Complete" : "⚠ Partial",
    ]);
    const gpaCell = row.getCell(4);
    const gpaVal = s.gpa;
    if (gpaVal >= 9) gpaCell.font = { bold: true, color: { argb: "FF2EC97E" } };
    else if (gpaVal >= 8) gpaCell.font = { bold: true, color: { argb: "FF4A7CF7" } };
    else if (gpaVal >= 7) gpaCell.font = { bold: true, color: { argb: "FFF5A623" } };
    else gpaCell.font = { bold: true, color: { argb: "FFF55252" } };
    row.eachCell(cell => {
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: i % 2 === 0 ? EVEN_ROW : ODD_ROW } };
      cell.alignment = { vertical: "middle" };
    });
  });
  const totalRow = sumWs.addRow(["CUMULATIVE", cgpaResult?.totalCredits || "", "", cgpaV, "", ""]);
  totalRow.font = { bold: true, size: 12 };
  totalRow.getCell(4).font = { bold: true, size: 14, color: { argb: "FF4A7CF7" } };
  sumWs.views = [{ state: "frozen", ySplit: 5 }];

  // ── Tab 2: All Results ────────────────────────────────────────────────────
  const allWs = workbook.addWorksheet("All Results");
  allWs.columns = [
    { header: "Semester",         key: "sem",      width: 14 },
    { header: "Exam Period",      key: "exam",     width: 16 },
    { header: "Course Code",      key: "code",     width: 14 },
    { header: "Course Name",      key: "name",     width: 36 },
    { header: "Type",             key: "type",     width: 16 },
    { header: "Category",         key: "cat",      width: 10 },
    { header: "Credits",          key: "credits",  width: 9  },
    { header: "Grade",            key: "grade",    width: 8  },
    { header: "Grade Points",     key: "pts",      width: 12 },
    { header: "Weighted Points",  key: "wts",      width: 14 },
    { header: "Exam Type",        key: "etype",    width: 14 },
    { header: "Status",           key: "status",   width: 16 },
    { header: "Non-Credit?",      key: "nc",       width: 11 },
  ];
  styleHeaderRow(allWs);
  sems.forEach(sem => {
    const courses = sem.courseRows || sem.courses || [];
    courses.forEach(c => {
      allWs.addRow({
        sem:     sem.label || sem.semester,
        exam:    c.examPeriod || "",
        code:    c.code || c.courseCode,
        name:    c.name || c.courseName,
        type:    c.type || "",
        cat:     c.category || "",
        credits: c.credits,
        grade:   c.grade || "",
        pts:     c.isNonCredit ? "N/A" : (c.gradePoint ?? c.point ?? ""),
        wts:     c.isNonCredit ? "N/A" : (c.contribution ?? c.weighted ?? ""),
        etype:   c.examType || "REGULAR",
        status:  c.status || "",
        nc:      c.isNonCredit ? "Yes" : "No",
      });
    });
  });
  styleDataRows(allWs, 8); // Grade is column 8

  // ── Tab 3: Category Analysis ──────────────────────────────────────────────
  const catWs = workbook.addWorksheet("Category Analysis");
  catWs.columns = [
    { header: "Category",       key: "cat",    width: 14 },
    { header: "Full Name",      key: "full",   width: 26 },
    { header: "Avg Grade Point",key: "avg",    width: 16 },
    { header: "Total Credits",  key: "cr",     width: 14 },
    { header: "Course Count",   key: "cnt",    width: 13 },
    { header: "Band",           key: "band",   width: 16 },
  ];
  styleHeaderRow(catWs);
  Object.entries(catAn).forEach(([cat, d], i) => {
    const avg = d.avgGradePoint ?? d.avgGradePoints ?? 0;
    const row = catWs.addRow({
      cat, full: d.fullName || cat, avg,
      cr: d.totalCredits, cnt: d.courseCount,
      band: avg >= 9 ? "Outstanding" : avg >= 8 ? "Very Good" : avg >= 7 ? "Good" : avg >= 6 ? "Average" : "Below Average",
    });
    row.eachCell(cell => {
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: i % 2 === 0 ? EVEN_ROW : ODD_ROW } };
      cell.alignment = { vertical: "middle" };
      cell.font = { size: 10 };
    });
  });

  // ── Tab 4: Grade Distribution ─────────────────────────────────────────────
  const gradeWs = workbook.addWorksheet("Grade Distribution");
  gradeWs.columns = [
    { header: "Grade",      key: "grade", width: 10 },
    { header: "Count",      key: "count", width: 10 },
    { header: "Percentage", key: "pct",   width: 12 },
  ];
  styleHeaderRow(gradeWs);
  const total = Object.values(gradeDist).reduce((a, b) => a + b, 0);
  Object.entries(gradeDist).sort((a, b) => b[1] - a[1]).forEach(([grade, count], i) => {
    const row = gradeWs.addRow({ grade, count, pct: total > 0 ? `${((count / total) * 100).toFixed(1)}%` : "0%" });
    const argb = GRADE_FONT_COLORS[grade] || "FF333333";
    row.getCell(1).font = { bold: true, color: { argb } };
    row.eachCell(cell => {
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: i % 2 === 0 ? EVEN_ROW : ODD_ROW } };
      cell.alignment = { vertical: "middle" };
    });
  });

  // ── Tab 5: Changelog ──────────────────────────────────────────────────────
  const logWs = workbook.addWorksheet("Changelog");
  logWs.columns = [
    { header: "Timestamp",    key: "ts",      width: 28 },
    { header: "Action",       key: "action",  width: 16 },
    { header: "Details",      key: "details", width: 40 },
    { header: "Generated By", key: "by",      width: 20 },
  ];
  styleHeaderRow(logWs);
  logWs.addRow({ ts: new Date().toLocaleString("en-IN"), action: "EXPORT", details: "Generated Excel Report from LICET Academic Intelligence Dashboard", by: "System" });

  const reportsDir = path.join(__dirname, "../reports");
  const rollNo = studentInfo.rollNo || "unknown";
  const outputPath = path.join(reportsDir, `${rollNo}_academic_record.xlsx`);
  await workbook.xlsx.writeFile(outputPath);
  return outputPath;
}

module.exports = { generateExcelReport };
