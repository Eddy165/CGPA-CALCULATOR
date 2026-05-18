// LICET CBCS R-2024 — Precision GPA/CGPA Engine
// GPA = Σ(credit×gradePoint) / Σ(credit) [per sem, nonCredit excluded]
// CGPA = raw pooled Σ(ALL credits×gradePoints) / Σ(ALL credits) — NOT avg of GPAs
// Failed courses (U/F/RA/W/AB): gradePoint=0 but credit IS counted in denominator
// Round ONLY final displayed value — no intermediate .toFixed()

const express = require("express");
const { CURRICULUM, GRADE_POINT_MAP, TOTAL_PROGRAMME_CREDITS, CATEGORY_FULL_NAMES } = require("../data/curriculum");
const router = express.Router();

function getGradePoint(grade) {
  if (!grade) return null;
  const n = grade.trim().toUpperCase();
  return GRADE_POINT_MAP.has(n) ? GRADE_POINT_MAP.get(n) : null;
}

function calculateSemesterGPA(semKey, resolvedResultMap) {
  const semData = CURRICULUM[semKey];
  if (!semData) return null;
  let weightedSum = 0, creditSum = 0;
  const courseRows = [], warnings = [], arrears = [];

  for (const course of semData.courses) {
    if (course.nonCredit === true || course.credits === 0) {
      const result = resolvedResultMap[course.code] || null;
      courseRows.push({ ...course, grade: result?.grade ?? null, gradePoint: null, contribution: null,
        examType: result?.examType ?? null, examPeriod: result?.examPeriod ?? null, isNonCredit: true,
        status: result ? "PARSED_NON_CREDIT" : "MISSING_NON_CREDIT", point: null, weighted: null });
      continue;
    }
    const result = resolvedResultMap[course.code] || null;
    if (!result) {
      warnings.push({ code: course.code, message: `No result for ${course.code} (${course.name})` });
      courseRows.push({ ...course, grade: null, gradePoint: null, contribution: null, isNonCredit: false, status: "MISSING" });
      continue;
    }
    const gradePoint = getGradePoint(result.grade);
    if (gradePoint === null) {
      warnings.push({ code: course.code, message: `Unrecognized grade "${result.grade}" for ${course.code}` });
      courseRows.push({ ...course, grade: result.grade, gradePoint: null, contribution: null, status: "UNRECOGNIZED_GRADE" });
      continue;
    }
    const contribution = course.credits * gradePoint;
    weightedSum += contribution;
    creditSum += course.credits;
    if (gradePoint === 0) arrears.push({ ...course, grade: result.grade, examType: result.examType });
    courseRows.push({ ...course, grade: result.grade, gradePoint, contribution,
      examType: result.examType, examPeriod: result.examPeriod, isNonCredit: false,
      status: gradePoint === 0 ? "ARREAR" : "PASSED", point: gradePoint, weighted: contribution });
  }

  const gpa = creditSum > 0 ? Math.round((weightedSum / creditSum) * 100) / 100 : null;
  const parsedCount   = courseRows.filter(c => c.status !== "MISSING" && c.status !== "MISSING_NON_CREDIT").length;
  const totalExpected = semData.courses.filter(c => !c.nonCredit && c.credits > 0).length;

  return {
    semKey, semester: semKey, label: semData.label, examPattern: semData.examPattern,
    gpa, weightedSum, creditSum, totalCredits: creditSum,
    earnedCredits: courseRows.filter(c => c.status === "PASSED").reduce((s, c) => s + c.credits, 0),
    weightedPoints: weightedSum, courses: courseRows, courseRows, warnings, arrears,
    parsedCount, totalExpected, isComplete: parsedCount >= totalExpected,
  };
}

function calculateCGPA(semesterResults) {
  const validSems = semesterResults.filter(s => s.gpa !== null && s.creditSum > 0);
  const totalWeighted = validSems.reduce((sum, s) => sum + s.weightedSum, 0);
  const totalCredits  = validSems.reduce((sum, s) => sum + s.creditSum, 0);
  const cgpa = totalCredits > 0 ? Math.round((totalWeighted / totalCredits) * 100) / 100 : null;
  return { cgpa, totalWeighted, totalCredits, completedSems: validSems.length,
    semBreakdown: validSems.map(s => ({ semKey: s.semKey, label: s.label, gpa: s.gpa, weightedSum: s.weightedSum, creditSum: s.creditSum })) };
}

function buildAnalytics(semesterResults, cgpaResult) {
  const allRows = semesterResults.flatMap(s => s.courseRows);
  const gradeDistribution = {};
  for (const c of allRows) {
    if (!c.isNonCredit && c.grade) {
      const g = c.grade.toUpperCase();
      gradeDistribution[g] = (gradeDistribution[g] || 0) + 1;
    }
  }
  const catAccum = {}, typeAccum = {};
  for (const c of allRows) {
    if (c.isNonCredit || c.gradePoint === null || c.credits === 0) continue;
    const cat = c.category || "UNKNOWN";
    if (!catAccum[cat]) catAccum[cat] = { sumGP: 0, sumCr: 0, count: 0 };
    catAccum[cat].sumGP += c.gradePoint * c.credits;
    catAccum[cat].sumCr += c.credits; catAccum[cat].count++;
    const t = c.type || "THEORY";
    if (!typeAccum[t]) typeAccum[t] = { sumGP: 0, sumCr: 0, count: 0 };
    typeAccum[t].sumGP += c.gradePoint * c.credits;
    typeAccum[t].sumCr += c.credits; typeAccum[t].count++;
  }
  const categoryPerformance = {}, categoryAnalysis = {};
  for (const [cat, d] of Object.entries(catAccum)) {
    const avg = d.sumCr > 0 ? Math.round((d.sumGP / d.sumCr) * 100) / 100 : null;
    categoryPerformance[cat] = { avgGradePoint: avg, totalCredits: d.sumCr, courseCount: d.count, fullName: CATEGORY_FULL_NAMES[cat] || cat };
    categoryAnalysis[cat] = { avgGradePoints: avg, totalCredits: d.sumCr, courseCount: d.count };
  }
  const typePerformance = {};
  for (const [t, d] of Object.entries(typeAccum)) {
    typePerformance[t] = { avgGradePoint: d.sumCr > 0 ? Math.round((d.sumGP / d.sumCr) * 100) / 100 : null, totalCredits: d.sumCr, courseCount: d.count };
  }
  return { gradeDistribution, categoryPerformance, categoryAnalysis, typePerformance, allArrears: semesterResults.flatMap(s => s.arrears) };
}

function generateInsights(semesterResults, cgpaResult, analytics) {
  const insights = [];
  const completed = semesterResults.filter(s => s.gpa !== null);
  if (cgpaResult.cgpa !== null) {
    const { cgpa, totalCredits, completedSems } = cgpaResult;
    const standing = cgpa >= 9.0 ? "First Class with Distinction (Outstanding)" :
      cgpa >= 8.5 ? "First Class with Distinction" : cgpa >= 7.5 ? "First Class" : cgpa >= 6.0 ? "Second Class" : "Pass Class";
    insights.push({ type: "STANDING", severity: cgpa >= 8.5 ? "positive" : cgpa >= 7.0 ? "neutral" : "warning",
      title: "Academic Standing", message: `CGPA ${cgpa} over ${completedSems} semester(s) (${totalCredits} credits) — "${standing}" under Anna University norms.` });
  }
  if (completed.length >= 2) {
    const first = completed[0], last = completed[completed.length - 1];
    const delta = parseFloat((last.gpa - first.gpa).toFixed(2));
    const trend = delta >= 0.3 ? "RISING" : delta <= -0.3 ? "FALLING" : "STABLE";
    insights.push({ type: "TREND", severity: trend === "RISING" ? "positive" : trend === "FALLING" ? "warning" : "neutral",
      title: "GPA Trend", message: trend === "RISING" ? `GPA improved by +${delta} from ${first.label || first.semester} (${first.gpa}) to ${last.label || last.semester} (${last.gpa}).` :
        trend === "FALLING" ? `GPA dropped by ${Math.abs(delta)} from ${first.label || first.semester} (${first.gpa}) to ${last.label || last.semester} (${last.gpa}). Identify which courses caused this.` :
        `GPA stable (${first.gpa} → ${last.gpa}) across ${completed.length} semesters.` });
  }
  const cats = Object.entries(analytics.categoryPerformance).filter(([, d]) => d.avgGradePoint !== null && d.courseCount >= 2);
  if (cats.length >= 2) {
    cats.sort((a, b) => a[1].avgGradePoint - b[1].avgGradePoint);
    const [wCat, wD] = cats[0], [sCat, sD] = cats[cats.length - 1];
    insights.push({ type: "WEAK_CATEGORY", severity: wD.avgGradePoint < 7 ? "warning" : "neutral",
      title: "Weakest Subject Category", message: `${wD.fullName || wCat} (${wCat}) avg ${wD.avgGradePoint}/10 across ${wD.courseCount} courses (${wD.totalCredits} credits). Targeted study here has the highest CGPA impact.` });
    insights.push({ type: "STRONG_CATEGORY", severity: "positive",
      title: "Strongest Subject Category", message: `${sD.fullName || sCat} (${sCat}) is your best category at ${sD.avgGradePoint}/10 average across ${sD.courseCount} courses.` });
  }
  const theoryAvg = analytics.typePerformance["THEORY"]?.avgGradePoint;
  const labAvg = analytics.typePerformance["LAB"]?.avgGradePoint;
  if (theoryAvg != null && labAvg != null) {
    const gap = parseFloat((labAvg - theoryAvg).toFixed(2));
    insights.push({ type: "THEORY_VS_LAB", severity: Math.abs(gap) < 0.5 ? "neutral" : labAvg > theoryAvg ? "positive" : "warning",
      title: "Theory vs Lab Performance", message: `Lab avg: ${labAvg}/10 | Theory avg: ${theoryAvg}/10 | Gap: ${gap > 0 ? "+" : ""}${gap}. ${labAvg > theoryAvg ? "You perform better in practicals." : "You perform better in theory than labs. Review lab records and viva preparation."}` });
  }
  const weakCourses = completed.flatMap(s => s.courseRows).filter(c => !c.isNonCredit && c.gradePoint !== null && c.gradePoint < 7 && c.gradePoint > 0).sort((a, b) => b.credits - a.credits);
  if (weakCourses.length > 0) {
    const top3 = weakCourses.slice(0, 3);
    insights.push({ type: "HIGH_IMPACT_COURSES", severity: "warning", title: "High-Impact Low Grades",
      message: `${weakCourses.length} course(s) below B+ affecting CGPA. Top offenders: ${top3.map(c => `${c.code} (${c.credits}cr, ${c.grade})`).join(", ")}.` });
  }
  const arrears = analytics.allArrears || [];
  if (arrears.length > 0) {
    const creditLoss = arrears.reduce((s, a) => s + (a.credits || 0), 0);
    const cgpaLoss = cgpaResult.totalCredits > 0 ? parseFloat((creditLoss * 10 / cgpaResult.totalCredits).toFixed(2)) : 0;
    insights.push({ type: "ARREARS", severity: "danger", title: `${arrears.length} Pending Arrear(s)`,
      message: `Uncleared: ${arrears.map(a => `${a.code} (${a.credits}cr)`).join(", ")}. Costing ~${cgpaLoss} CGPA points. Clear immediately for maximum impact.` });
  }
  if (cgpaResult.cgpa !== null && cgpaResult.completedSems < 8) {
    const remainingCredits = TOTAL_PROGRAMME_CREDITS - cgpaResult.totalCredits;
    for (const target of [9.0, 8.5, 8.0, 7.5].filter(t => t > cgpaResult.cgpa)) {
      const needed = remainingCredits > 0 ? (target * (cgpaResult.totalCredits + remainingCredits) - cgpaResult.totalWeighted) / remainingCredits : null;
      if (needed !== null && needed > 0 && needed <= 10) {
        insights.push({ type: "TARGET", severity: needed <= 9 ? "positive" : "warning", title: `Path to CGPA ${target}`,
          message: `Need avg GPA of ${needed.toFixed(2)}/10 across the remaining ${remainingCredits} credits (${8 - cgpaResult.completedSems} semester(s)). ${needed <= 9 ? "Achievable with consistent effort." : "Challenging — clear arrears first."}` });
        break;
      }
    }
  }
  const passedCr = completed.flatMap(s => s.courseRows).filter(c => !c.isNonCredit && c.gradePoint > 0).reduce((s, c) => s + c.credits, 0);
  const eff = cgpaResult.totalCredits > 0 ? Math.round((passedCr / cgpaResult.totalCredits) * 100) : 0;
  insights.push({ type: "EFFICIENCY", severity: eff >= 95 ? "positive" : eff >= 80 ? "neutral" : "warning",
    title: "Credit Pass Rate", message: `${passedCr} of ${cgpaResult.totalCredits} attempted credits earned (${eff}%). ${eff < 100 ? "Arrears reduce this metric." : "No credit losses."}` });
  const ORDER = { danger: 0, warning: 1, neutral: 2, positive: 3 };
  return insights.sort((a, b) => ORDER[a.severity] - ORDER[b.severity]);
}

function buildResolvedResultMap(parsedResults) {
  const PRIORITY = { REVALUATION: 3, ARREAR: 2, REGULAR: 1 };
  const grouped = {};
  for (const r of parsedResults) {
    const code = (r.courseCode || r.code || "").replace(/\s/g, "").toUpperCase();
    if (!code) continue;
    if (!grouped[code]) grouped[code] = [];
    grouped[code].push({ ...r, _normalizedCode: code });
  }
  const resolved = {};
  for (const [code, results] of Object.entries(grouped)) {
    resolved[code] = results.reduce((best, curr) => {
      const bp = PRIORITY[best.examType] || 1, cp = PRIORITY[curr.examType] || 1;
      const bg = GRADE_POINT_MAP.get((best.grade || "").toUpperCase()) ?? 0;
      const cg = GRADE_POINT_MAP.get((curr.grade || "").toUpperCase()) ?? 0;
      if (cp > bp) return curr;
      if (cp === bp && cg > bg) return curr;
      return best;
    });
  }
  return resolved;
}

router.post("/", (req, res) => {
  try {
    const { results, studentInfo } = req.body;
    if (!results || !Array.isArray(results)) return res.status(400).json({ error: "Results array is required" });
    const resolvedResultMap = buildResolvedResultMap(results);
    const semesterResults = [];
    for (const semKey of Object.keys(CURRICULUM)) {
      const hasSemData = CURRICULUM[semKey].courses.some(c => resolvedResultMap[c.code]);
      if (!hasSemData) continue;
      const semResult = calculateSemesterGPA(semKey, resolvedResultMap);
      if (semResult) semesterResults.push(semResult);
    }
    semesterResults.sort((a, b) => a.semKey.localeCompare(b.semKey));
    const cgpaResult = calculateCGPA(semesterResults);
    const analytics = buildAnalytics(semesterResults, cgpaResult);
    const insights = generateInsights(semesterResults, cgpaResult, analytics);
    res.json({
      semesterResults, cgpaResult, analytics, insights,
      semesters: semesterResults, cgpa: cgpaResult.cgpa,
      categoryAnalysis: analytics.categoryAnalysis,
      gradeDistribution: analytics.gradeDistribution,
      arrears: analytics.allArrears,
    });
  } catch (error) {
    console.error("Calculate Error:", error);
    res.status(500).json({ error: "Failed to calculate GPA", detail: error.message });
  }
});

module.exports = router;
