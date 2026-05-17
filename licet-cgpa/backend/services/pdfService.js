const puppeteer = require("puppeteer");
const path = require("path");
const fs = require("fs");

function generateHtmlTemplate(data) {
  const { studentInfo, semesters, cgpa, categoryAnalysis, gradeDistribution } = data;

  let semestersHtml = "";
  semesters.forEach(sem => {
    let rows = "";
    sem.courses.forEach(c => {
      rows += `
        <tr>
          <td>${c.code || c.courseCode}</td>
          <td>${c.name || c.courseName}</td>
          <td>${c.credits}</td>
          <td>${c.grade}</td>
          <td>${c.point}</td>
        </tr>
      `;
    });

    semestersHtml += `
      <div class="page-break"></div>
      <div class="semester-section">
        <h2>${sem.semester} (${sem.gpa} GPA)</h2>
        <table>
          <thead>
            <tr>
              <th>Course Code</th>
              <th>Course Name</th>
              <th>Credits</th>
              <th>Grade</th>
              <th>Points</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>
    `;
  });

  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>Academic Report</title>
      <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&family=Sora:wght@400;600&display=swap" rel="stylesheet">
      <style>
        body { font-family: 'Sora', sans-serif; color: #1B2A6B; margin: 0; padding: 20px; }
        .cover { text-align: center; margin-top: 100px; }
        h1 { font-family: 'Playfair Display', serif; color: #1B2A6B; }
        .cgpa-badge { font-size: 48px; font-weight: bold; color: #C9A84C; border: 4px solid #C9A84C; display: inline-block; padding: 20px 40px; border-radius: 50%; margin: 20px 0; }
        .page-break { page-break-before: always; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 14px; }
        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
        th { background-color: #1B2A6B; color: white; }
        tr:nth-child(even) { background-color: #f2f2f2; }
        .watermark { position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%) rotate(-45deg); font-size: 60px; color: rgba(27, 42, 107, 0.05); z-index: -1; white-space: nowrap; }
      </style>
    </head>
    <body>
      <div class="watermark">CONFIDENTIAL - ${studentInfo.name}</div>
      <div class="cover">
        <h1>LICET Academic Performance Report</h1>
        <h2>${studentInfo.name} (${studentInfo.rollNo})</h2>
        <p>${studentInfo.department} | ${studentInfo.regulation}</p>
        <p>Generated on: ${new Date().toLocaleDateString()}</p>
        <div class="cgpa-badge">${cgpa}</div>
        <h3>Overall CGPA</h3>
      </div>
      ${semestersHtml}
    </body>
    </html>
  `;
}

async function generatePdf(data) {
  const { studentInfo } = data;
  const htmlTemplate = generateHtmlTemplate(data);
  const reportsDir = path.join(__dirname, "../reports");
  const outputPath = path.join(reportsDir, `${studentInfo.rollNo}_academic_report.pdf`);

  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
  const page = await browser.newPage();
  
  await page.setContent(htmlTemplate, { waitUntil: 'networkidle0' });
  
  await page.pdf({ 
    path: outputPath, 
    format: 'A4', 
    printBackground: true,
    margin: { top: '20mm', bottom: '20mm', left: '15mm', right: '15mm' }
  });

  await browser.close();
  return outputPath;
}

module.exports = { generatePdf };
