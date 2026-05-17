const express = require("express");
const { GRADE_POINTS } = require("../data/curriculum");

const router = express.Router();

router.post("/", (req, res) => {
  try {
    const { results, studentInfo } = req.body;
    if (!results || !Array.isArray(results)) {
      return res.status(400).json({ error: "Results array is required" });
    }

    const semestersMap = new Map();
    let totalWeightedPoints = 0;
    let totalCreditsEarned = 0;
    let totalValidCredits = 0; // Exclude 0 credit from denominator

    const categoryStats = {
      BSC: { points: 0, credits: 0, count: 0 },
      PCC: { points: 0, credits: 0, count: 0 },
      ESC: { points: 0, credits: 0, count: 0 },
      HSMC: { points: 0, credits: 0, count: 0 },
      EEC: { points: 0, credits: 0, count: 0 }
    };

    const gradeCount = {
      "O": 0, "A+": 0, "A": 0, "B+": 0, "B": 0, "C": 0, "U/F": 0
    };

    const arrears = [];

    // Process each result
    results.forEach((course) => {
      // Find proper semester (either parsed from image or curriculum map)
      const semKey = course.curriculumSem || course.semester || "UNKNOWN";
      if (!semestersMap.has(semKey)) {
        semestersMap.set(semKey, {
          semester: semKey,
          courses: [],
          totalCredits: 0,
          earnedCredits: 0,
          weightedPoints: 0,
          gpa: 0
        });
      }

      const semData = semestersMap.get(semKey);
      
      const grade = course.grade || "";
      const point = GRADE_POINTS[grade] !== undefined ? GRADE_POINTS[grade] : 0;
      const credits = parseFloat(course.credits) || 0;

      const isPass = ["O", "A+", "A", "B+", "B", "C"].includes(grade);
      const isFail = ["U", "F", "RA", "W"].includes(grade);

      if (isFail) {
        gradeCount["U/F"]++;
        arrears.push(course);
      } else if (gradeCount[grade] !== undefined) {
        gradeCount[grade]++;
      } else if (isPass) {
        gradeCount[grade] = 1; // Fallback
      }

      const weighted = point * credits;
      
      semData.courses.push({
        ...course,
        point,
        weighted
      });

      if (credits > 0) {
        semData.totalCredits += credits;
        totalValidCredits += credits;
        if (isPass) {
          semData.earnedCredits += credits;
          totalCreditsEarned += credits;
        }
        semData.weightedPoints += weighted;
        totalWeightedPoints += weighted;

        if (categoryStats[course.category]) {
          categoryStats[course.category].points += point;
          categoryStats[course.category].credits += credits;
          categoryStats[course.category].count += 1;
        }
      }
    });

    const semesters = Array.from(semestersMap.values()).map(sem => {
      sem.gpa = sem.totalCredits > 0 ? Number((sem.weightedPoints / sem.totalCredits).toFixed(2)) : 0;
      return sem;
    });

    semesters.sort((a, b) => a.semester.localeCompare(b.semester));

    const cgpa = totalValidCredits > 0 ? Number((totalWeightedPoints / totalValidCredits).toFixed(2)) : 0;

    // Averages for categories
    const categoryAnalysis = {};
    for (const [cat, data] of Object.entries(categoryStats)) {
      categoryAnalysis[cat] = {
        avgGradePoints: data.count > 0 ? Number((data.points / data.count).toFixed(2)) : 0,
        totalCredits: data.credits,
        courseCount: data.count
      };
    }

    // Generate insights
    const insights = [];
    const bestCategory = Object.entries(categoryAnalysis).sort((a, b) => b[1].avgGradePoints - a[1].avgGradePoints)[0];
    const worstCategory = Object.entries(categoryAnalysis).filter(c => c[1].avgGradePoints > 0).sort((a, b) => a[1].avgGradePoints - b[1].avgGradePoints)[0];

    if (bestCategory && bestCategory[1].avgGradePoints > 0) {
      insights.push(`Your strongest subject category is ${bestCategory[0]} with avg ${bestCategory[1].avgGradePoints}`);
    }
    if (worstCategory && worstCategory[1].avgGradePoints > 0 && worstCategory[0] !== bestCategory?.[0]) {
      insights.push(`${worstCategory[0]} courses are your lowest — avg ${worstCategory[1].avgGradePoints}`);
    }

    if (arrears.length > 0) {
      insights.push(`You have ${arrears.length} pending arrear(s) that need to be cleared.`);
    }

    // Trend insight
    if (semesters.length > 1) {
      const firstSemGPA = semesters[0].gpa;
      const lastSemGPA = semesters[semesters.length - 1].gpa;
      const trend = lastSemGPA > firstSemGPA ? "improving" : (lastSemGPA < firstSemGPA ? "declining" : "stable");
      insights.push(`Your GPA trend is ${trend}.`);
    }

    res.json({
      semesters,
      cgpa,
      categoryAnalysis,
      gradeDistribution: gradeCount,
      insights,
      arrears
    });

  } catch (error) {
    console.error("Calculate Error:", error);
    res.status(500).json({ error: "Failed to calculate GPA" });
  }
});

module.exports = router;
