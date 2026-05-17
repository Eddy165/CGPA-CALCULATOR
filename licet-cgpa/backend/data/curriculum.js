const CURRICULUM = {
  "SEM1": {
    examCode: "NOV/DEC2024",
    totalCredits: 21,
    courses: [
      { code: "MA24101", name: "Calculus for Engineers",           credits: 4, category: "BSC" },
      { code: "BE24101", name: "Basic Electrical and Electronics", credits: 3, category: "ESC" },
      { code: "CY24101", name: "Applied Chemistry",                credits: 3, category: "BSC" },
      { code: "HS24101", name: "English for Professional Comm.",   credits: 3, category: "HSMC" },
      { code: "GE24101", name: "Heritage of Tamils",               credits: 1, category: "HSMC" },
      { code: "GE24112", name: "Problem Solving using Python",     credits: 4, category: "ESC" },
      { code: "CY24121", name: "Engineering Chemistry Laboratory", credits: 1, category: "BSC" },
      { code: "GE24121", name: "Engg Practices (Civil & Mech)",    credits: 1, category: "ESC" },
      { code: "FC24101", name: "Life Skills",                      credits: 1, category: "HSMC" }
    ]
  },
  "SEM2": {
    examCode: "APR/MAY2025",
    totalCredits: 20,
    courses: [
      { code: "MA24204", name: "Probability and Statistics",        credits: 4, category: "BSC" },
      { code: "CS24201", name: "Programming in C",                  credits: 3, category: "PCC" },
      { code: "PH24201", name: "Physics for Information Science",   credits: 3, category: "BSC" },
      { code: "GE24201", name: "Tamils and Technology",             credits: 1, category: "HSMC" },
      { code: "GE24111", name: "Engineering Graphics",              credits: 4, category: "ESC" },
      { code: "CS24221", name: "C Programming Laboratory",          credits: 2, category: "PCC" },
      { code: "GE24122", name: "Engg Practices (Electrical)",       credits: 1, category: "ESC" },
      { code: "PH24121", name: "Physics Laboratory",                credits: 1, category: "BSC" },
      { code: "GE24123", name: "Design Thinking",                   credits: 1, category: "HSMC" },
      { code: "FC24102", name: "Cultural Identities & Globalization", credits: 0, category: "HSMC" }
    ]
  },
  "SEM3": {
    examCode: "NOV/DEC2025",
    totalCredits: 24,
    courses: [
      { code: "FC24301", name: "Soft Skills",                           credits: 1, category: "HSMC" },
      { code: "BS24301", name: "Environmental Science & Sustainability", credits: 3, category: "BSC" },
      { code: "MA24301", name: "Discrete Mathematics",                  credits: 4, category: "BSC" },
      { code: "IT24301", name: "Data Structures and Algorithms",        credits: 3, category: "PCC" },
      { code: "IT24321", name: "DSA Laboratory",                        credits: 2, category: "PCC" },
      { code: "BS24321", name: "System Discovery and Analysis",         credits: 0, category: "BSC" },
      { code: "CS24311", name: "Digital Principles & Computer Org.",    credits: 4, category: "ESC" },
      { code: "CS24413", name: "Foundation of Data Science",            credits: 3, category: "PCC" },
      { code: "CS24312", name: "OOP in Java",                           credits: 4, category: "PCC" }
    ]
  },
  "SEM4": {
    examCode: "APR/MAY2026",
    totalCredits: 22,
    courses: [
      { code: "MA24401", name: "Linear Algebra and Number Theory",      credits: 4, category: "BSC" },
      { code: "CS24302", name: "Database Management Systems",           credits: 3, category: "PCC" },
      { code: "CS24401", name: "Operating Systems",                     credits: 3, category: "PCC" },
      { code: "IT24402", name: "Computer Architecture",                 credits: 3, category: "PCC" },
      { code: "IT24411", name: "Web Essentials",                        credits: 4, category: "PCC" },
      { code: "CS24322", name: "DBMS Laboratory",                       credits: 1.5, category: "PCC" },
      { code: "CS24421", name: "OS Laboratory",                         credits: 1.5, category: "PCC" },
      { code: "HS24321", name: "Communication Skills Lab",              credits: 1, category: "HSMC" },
      { code: "IT24423", name: "Project Driven Learning",               credits: 1, category: "EEC" }
    ]
  }
};

const GRADE_POINTS = {
  "O":  10,
  "A+":  9,
  "A":   8,
  "B+":  7,
  "B":   6,
  "C":   5,
  "U":   0,
  "F":   0,
  "RA":  0,
  "W":   0
};

module.exports = { CURRICULUM, GRADE_POINTS };
