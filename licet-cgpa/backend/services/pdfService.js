const puppeteer = require("puppeteer");
const path = require("path");
const fs = require("fs");

function gradeColor(grade) {
  const map = { "O": "#30C97E", "A+": "#5BC890", "A": "#4A7CF7", "B+": "#B0B8CC", "B": "#8B91A0", "C": "#F5A623", "U": "#F55252", "F": "#F55252", "RA": "#F55252" };
  return map[grade] || "#ECEEF4";
}

function generateHtmlTemplate(data) {
  const { studentInfo, semesters, cgpa, insights,
          semesterResults, cgpaResult, analytics } = data;

  const sems    = semesterResults || semesters || [];
  const cgpaVal = cgpaResult?.cgpa ?? cgpa;
  const allArrears = analytics?.allArrears || [];

  let semestersHtml = "";
  sems.forEach(sem => {
    if (sem.gpa == null) return;
    const courses = sem.courseRows || sem.courses || [];
    let rows = "";
    courses.forEach(c => {
      const isArrear  = c.status === "ARREAR" || (["U","F","RA"].includes(c.grade));
      const isReval   = c.examType === "REVALUATION";
      const isNonCr   = c.isNonCredit;
      rows += `
        <tr class="${isArrear ? "row-arrear" : ""} ${isNonCr ? "row-noncredit" : ""}">
          <td class="mono">${c.code || c.courseCode}</td>
          <td>${c.name || c.courseName}${isReval ? ' <span class="rev-badge">REV</span>' : ""}</td>
          <td>${c.type || ""}</td>
          <td>${c.category || ""}</td>
          <td class="num">${c.credits}</td>
          <td class="grade-cell mono" style="color:${gradeColor(c.grade)}">${c.grade || (isNonCr ? "—" : "?")}</td>
          <td class="num mono">${c.isNonCredit ? "—" : (c.gradePoint ?? c.point ?? "")}</td>
          <td class="num mono">${c.isNonCredit ? "—" : (c.contribution?.toFixed(2) ?? c.weighted?.toFixed?.(2) ?? "")}</td>
        </tr>`;
    });
    const creditSum   = sem.creditSum || sem.totalCredits || 0;
    const weightedSum = (sem.weightedSum || sem.weightedPoints || 0).toFixed(4);
    semestersHtml += `
      <div class="semester-block">
        <div class="sem-header">
          <span class="sem-title">${sem.label || sem.semester}</span>
          <span class="sem-gpa">GPA: <strong>${sem.gpa}</strong></span>
        </div>
        <table>
          <thead><tr>
            <th>Code</th><th>Course Name</th><th>Type</th><th>Cat</th>
            <th>Cr</th><th>Grade</th><th>GP</th><th>GP×Cr</th>
          </tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <div class="gpa-formula">
          Σ(GP×Cr) = ${weightedSum} &nbsp;÷&nbsp; Σ(Cr) = ${creditSum}
          &nbsp;=&nbsp; <strong>GPA ${sem.gpa}</strong>
          ${sem.warnings?.length ? `<span class="warn">⚠ ${sem.parsedCount}/${sem.totalExpected} courses parsed</span>` : ""}
        </div>
      </div>`;
  });

  // Insights section
  const severityColors = { danger: "#F55252", warning: "#F5A623", positive: "#30C97E", neutral: "#4A7CF7" };
  let insightsHtml = "";
  const insArr = Array.isArray(insights) ? insights : [];
  insArr.forEach(ins => {
    const color = severityColors[ins.severity] || "#4A7CF7";
    const msg = typeof ins === "string" ? ins : ins.message;
    const title = typeof ins === "string" ? "" : ins.title;
    insightsHtml += `
      <div class="insight-row">
        <div class="insight-bar" style="background:${color}"></div>
        <div>
          ${title ? `<div class="insight-title">${title}</div>` : ""}
          <div class="insight-msg">${msg}</div>
        </div>
      </div>`;
  });

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<title>LICET Academic Performance Report — ${studentInfo.name}</title>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:'IBM Plex Sans',sans-serif;color:#1B2A6B;background:#fff;font-size:13px}
  .mono{font-family:'IBM Plex Mono',monospace}
  .cover{text-align:center;padding:80px 40px 60px;page-break-after:always}
  .cover h1{font-size:26px;color:#1B2A6B;letter-spacing:-0.5px;margin-bottom:8px}
  .cover .sub{font-size:14px;color:#525870;margin-bottom:6px}
  .cgpa-badge{display:inline-block;font-family:'IBM Plex Mono',monospace;font-size:52px;font-weight:500;
    color:#C9A84C;border:3px solid #C9A84C;padding:18px 36px;border-radius:50%;margin:28px 0}
  .cgpa-label{font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#9BA3B8;margin-bottom:28px}
  .meta-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 40px;max-width:400px;margin:0 auto;text-align:left}
  .meta-grid span{font-size:11px;color:#525870}.meta-grid strong{color:#1B2A6B}
  .section{padding:20px 32px;page-break-inside:avoid}
  .section-title{font-size:15px;font-weight:600;color:#1B2A6B;border-bottom:2px solid #C9A84C;padding-bottom:6px;margin-bottom:14px}
  .semester-block{margin-bottom:28px;page-break-inside:avoid}
  .sem-header{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:8px}
  .sem-title{font-size:14px;font-weight:600;color:#1B2A6B}
  .sem-gpa{font-family:'IBM Plex Mono',monospace;font-size:14px;color:#4A7CF7}
  table{width:100%;border-collapse:collapse;font-size:11.5px}
  th{background:#1B2A6B;color:#fff;padding:6px 8px;text-align:left;font-weight:500;font-size:10px;letter-spacing:0.05em;text-transform:uppercase}
  td{padding:5px 8px;border-bottom:1px solid #E8EAF0;vertical-align:middle}
  tr:nth-child(even) td{background:#F5F7FA}
  .row-arrear{border-left:3px solid #F55252}
  .row-noncredit td{color:#9BA3B8;font-style:italic}
  .grade-cell{font-weight:500;text-align:center}
  .num{text-align:right}
  .rev-badge{font-size:9px;background:#FFF3CD;color:#F5A623;padding:1px 4px;border-radius:3px;font-family:'IBM Plex Mono',monospace}
  .gpa-formula{font-family:'IBM Plex Mono',monospace;font-size:11px;color:#525870;text-align:right;padding:6px 4px 2px;border-top:1px solid #E8EAF0;margin-top:4px}
  .gpa-formula strong{color:#1B2A6B;font-size:13px}
  .warn{color:#F5A623;margin-left:12px;font-family:'IBM Plex Sans',sans-serif}
  .insight-row{display:flex;gap:10px;padding:8px 0;border-bottom:1px solid #E8EAF0;align-items:flex-start}
  .insight-row:last-child{border-bottom:none}
  .insight-bar{width:3px;border-radius:2px;flex-shrink:0;align-self:stretch;min-height:18px}
  .insight-title{font-size:12px;font-weight:600;color:#1B2A6B;margin-bottom:3px}
  .insight-msg{font-size:11px;color:#525870;line-height:1.6}
  .footnote{font-size:9.5px;color:#9BA3B8;padding:8px 32px;border-top:1px solid #E8EAF0;margin-top:16px}
  @media print{
    .page-break{page-break-before:always}
    .semester-block{page-break-inside:avoid}
  }
  @page{size:A4;margin:16mm 14mm 20mm}
</style>
</head>
<body>
  <div class="cover">
    <h1>LICET Academic Performance Report</h1>
    <p class="sub">${studentInfo.name || ""}</p>
    <div class="cgpa-badge">${cgpaVal ?? "—"}</div>
    <div class="cgpa-label">Cumulative GPA (CGPA)</div>
    <div class="meta-grid">
      <span>Roll No: <strong>${studentInfo.rollNo || ""}</strong></span>
      <span>Department: <strong>${studentInfo.department || "B.Tech IT"}</strong></span>
      <span>Regulation: <strong>${studentInfo.regulation || "R-2024 (CBCS)"}</strong></span>
      <span>Institution: <strong>${studentInfo.institution || "LICET, Chennai"}</strong></span>
    </div>
    <p style="margin-top:20px;font-size:11px;color:#9BA3B8">Generated: ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</p>
  </div>

  <div class="section">
    <div class="section-title">AI-Generated Insights</div>
    ${insightsHtml || "<p style='color:#9BA3B8'>No insights available</p>"}
  </div>

  <div class="section page-break">
    <div class="section-title">Semester Results</div>
    ${semestersHtml}
    <div class="gpa-formula" style="font-size:12px;margin-top:12px;border-top:2px solid #1B2A6B;padding-top:8px">
      CGPA = Σ(All GP×Cr) ÷ Σ(All Cr) = <strong>CGPA ${cgpaVal ?? "—"}</strong> &nbsp;
      (${cgpaResult?.totalCredits || 0} total credits)
    </div>
  </div>

  <div class="footnote">
    Calculation Method: GPA computed per LICET CBCS R-2024. Non-credit courses (FC24102, BS24321) excluded from credit sums.
    Failed courses (U/F) included in credit denominator at 0 grade points. CGPA = raw pooled cumulative, not average of semester GPAs. |
    Generated by LICET Academic Intelligence System | Verify with official LICET records | Not an official document.
  </div>
</body>
</html>`;
}

async function generatePdf(data) {
  const { studentInfo } = data;
  const htmlTemplate = generateHtmlTemplate(data);
  const reportsDir = path.join(__dirname, "../reports");
  const rollNo = studentInfo.rollNo || "unknown";
  const outputPath = path.join(reportsDir, `${rollNo}_academic_report.pdf`);

  const browser = await puppeteer.launch({ headless: "new", args: ["--no-sandbox", "--disable-dev-shm-usage"] });
  const page = await browser.newPage();
  await page.setContent(htmlTemplate, { waitUntil: "networkidle0" });
  await page.pdf({ path: outputPath, format: "A4", printBackground: true, margin: { top: "16mm", bottom: "20mm", left: "14mm", right: "14mm" } });
  await browser.close();
  return outputPath;
}

module.exports = { generatePdf };
