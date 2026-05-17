const { CURRICULUM } = require("../data/curriculum");

function resolveConflictsAndMerge(parsedResultsArray) {
  // Flatten multiple image results if any
  const flatResults = parsedResultsArray.flat();
  const mergedMap = new Map();
  const warnings = [];
  const conflicts = [];

  flatResults.forEach((result) => {
    // Basic validations
    if (!result.courseCode) return;
    
    // Find course in curriculum
    let foundCourse = null;
    let foundSem = null;
    for (const [semKey, semData] of Object.entries(CURRICULUM)) {
      const course = semData.courses.find(c => c.code === result.courseCode);
      if (course) {
        foundCourse = course;
        foundSem = semKey;
        break;
      }
    }

    if (!foundCourse) {
      warnings.push(`Course ${result.courseCode} not found in curriculum.`);
      // Add it as UNKNOWN
      foundCourse = { code: result.courseCode, name: result.courseName || "Unknown", credits: null, category: "UNKNOWN" };
    }

    const enhancedResult = {
      ...result,
      ...foundCourse,
      curriculumSem: foundSem
    };

    const key = result.courseCode;
    if (mergedMap.has(key)) {
      const existing = mergedMap.get(key);
      
      // Conflict resolution: Priority order: REVALUATION > ARREAR_CLEARED > REGULAR
      // Actually we have REVALUATION, ARREAR, REGULAR
      const getPriority = (type) => {
        if (type === "REVALUATION") return 3;
        if (type === "ARREAR") return 2;
        return 1;
      };

      const existingPriority = getPriority(existing.examType);
      const newPriority = getPriority(result.examType);

      if (newPriority > existingPriority) {
        conflicts.push({ course: key, resolvedTo: result.examType, from: existing.examType });
        mergedMap.set(key, enhancedResult);
      } else if (newPriority === existingPriority) {
        // If same type, take the higher grade? The prompt says:
        // "If same type appears twice -> use higher grade (benefit of doubt)"
        const gradeRank = { "O": 10, "A+": 9, "A": 8, "B+": 7, "B": 6, "C": 5, "U": 0, "F": 0, "RA": 0, "W": 0 };
        const eGrade = gradeRank[existing.grade] || 0;
        const nGrade = gradeRank[result.grade] || 0;
        if (nGrade > eGrade) {
          mergedMap.set(key, enhancedResult);
          conflicts.push({ course: key, resolvedTo: result.grade, from: existing.grade });
        }
      }
    } else {
      mergedMap.set(key, enhancedResult);
    }
  });

  return {
    parsedResults: Array.from(mergedMap.values()),
    conflicts,
    warnings
  };
}

module.exports = { resolveConflictsAndMerge };
