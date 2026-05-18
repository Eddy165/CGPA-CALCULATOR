// src/utils/calculateGPA.js
// What-If simulator engine — mirrors backend calculate.js exactly.
// MUST produce identical results for same inputs.
// CGPA = raw pooled cumulative, NOT average of per-semester GPAs.

import { CURRICULUM, GRADE_POINT_MAP, TOTAL_PROGRAMME_CREDITS } from '../data/curriculum.js';

const EXAM_PRIORITY = { REVALUATION: 3, ARREAR: 2, REGULAR: 1, WHAT_IF: 0 };

function buildResolvedMap(allResults, overrides = {}) {
  const grouped = {};
  for (const r of allResults) {
    const code = (r.courseCode || r.code || '').replace(/\s/g, '').toUpperCase();
    if (!code) continue;
    if (!grouped[code]) grouped[code] = [];
    grouped[code].push(r);
  }
  const resolved = {};
  for (const [code, results] of Object.entries(grouped)) {
    resolved[code] = results.reduce((best, curr) => {
      const bp = EXAM_PRIORITY[best.examType] ?? 1;
      const cp = EXAM_PRIORITY[curr.examType] ?? 1;
      const bg = GRADE_POINT_MAP.get((best.grade || '').toUpperCase()) ?? 0;
      const cg = GRADE_POINT_MAP.get((curr.grade || '').toUpperCase()) ?? 0;
      if (cp > bp) return curr;
      if (cp === bp && cg > bg) return curr;
      return best;
    });
  }
  // Apply What-If overrides
  for (const [code, grade] of Object.entries(overrides)) {
    const normalizedCode = code.replace(/\s/g, '').toUpperCase();
    resolved[normalizedCode] = {
      ...(resolved[normalizedCode] || {}),
      courseCode: normalizedCode,
      grade,
      examType: 'WHAT_IF',
    };
  }
  return resolved;
}

/**
 * Full GPA/CGPA calculation — identical arithmetic to backend.
 * @param {Array} allResults — flat array of parsed course results
 * @param {Object} overrides — { courseCode: grade } for What-If changes
 * @returns {{ semesterResults, cgpa, totalWeighted, totalCredits }}
 */
export function runFullCalculation(allResults, overrides = {}) {
  const resolvedMap = buildResolvedMap(allResults, overrides);
  const semesterResults = [];
  let totalWeighted = 0;
  let totalCredits  = 0;

  for (const [semKey, semData] of Object.entries(CURRICULUM)) {
    const hasSemResults = semData.courses.some(c => resolvedMap[c.code] !== undefined);
    if (!hasSemResults) continue;

    let semWeighted = 0;
    let semCredits  = 0;

    for (const course of semData.courses) {
      if (course.nonCredit || course.credits === 0) continue;
      const result = resolvedMap[course.code];
      if (!result) continue;
      const gradePoint = GRADE_POINT_MAP.get((result.grade || '').trim().toUpperCase());
      if (gradePoint === undefined || gradePoint === null) continue;
      // Exact float arithmetic — no rounding here
      semWeighted += course.credits * gradePoint;
      semCredits  += course.credits;
    }

    if (semCredits > 0) {
      semesterResults.push({
        semKey,
        label:       semData.label,
        gpa:         Math.round((semWeighted / semCredits) * 100) / 100,
        weightedSum: semWeighted,
        creditSum:   semCredits,
      });
      totalWeighted += semWeighted;
      totalCredits  += semCredits;
    }
  }

  const cgpa = totalCredits > 0
    ? Math.round((totalWeighted / totalCredits) * 100) / 100
    : null;

  return { semesterResults, cgpa, totalWeighted, totalCredits };
}

/**
 * Project CGPA if remaining credits are completed at a given avg GPA.
 */
export function projectCGPA(currentWeighted, currentCredits, remainingCredits, hypotheticalAvgGP) {
  if (currentCredits + remainingCredits <= 0) return null;
  const projected = (currentWeighted + remainingCredits * hypotheticalAvgGP) / (currentCredits + remainingCredits);
  return Math.round(projected * 100) / 100;
}

/**
 * Calculate avg GPA needed in remaining credits to hit a target CGPA.
 */
export function requiredAvgGPA(currentWeighted, currentCredits, remainingCredits, targetCGPA) {
  if (remainingCredits <= 0) return null;
  const needed = (targetCGPA * (currentCredits + remainingCredits) - currentWeighted) / remainingCredits;
  if (needed < 0 || needed > 10) return null;
  return Math.round(needed * 100) / 100;
}

// Legacy export kept for backward compat
export function calculateProjectedCGPA(semesters, whatIfGrades) {
  const allResults = semesters.flatMap(sem =>
    (sem.courseRows || sem.courses || []).map(c => ({
      courseCode: c.code || c.courseCode,
      grade:      c.grade,
      examType:   c.examType || 'REGULAR',
    }))
  );
  const { cgpa } = runFullCalculation(allResults, whatIfGrades);
  return cgpa !== null ? cgpa.toFixed(2) : '0.00';
}
