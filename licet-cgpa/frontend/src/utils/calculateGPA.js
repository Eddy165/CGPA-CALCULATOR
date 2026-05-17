import { GRADE_POINTS } from "../data/curriculum";

export function calculateProjectedCGPA(semesters, whatIfGrades) {
  let totalWeighted = 0;
  let totalCredits = 0;

  // Process completed semesters
  semesters.forEach(sem => {
    sem.courses.forEach(course => {
      // If course is an arrear, and we have a what-if grade for it, use that instead? 
      // The what-if simulator usually applies to future/pending semesters or specific courses.
      // We will merge whatIfGrades which is a map of courseCode -> expectedGrade
      const grade = whatIfGrades[course.code] || course.grade;
      const point = GRADE_POINTS[grade] || 0;
      const credits = parseFloat(course.credits) || 0;
      
      if (credits > 0) {
        totalWeighted += (point * credits);
        totalCredits += credits;
      }
    });
  });

  return totalCredits > 0 ? (totalWeighted / totalCredits).toFixed(2) : "0.00";
}
