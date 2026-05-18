// LICET CBCS R-2024 — Full Programme Curriculum (Sems 1–8)
// Fields: code, name, credits, category, type, nonCredit
// nonCredit: true ONLY for courses with credits === 0 (excluded from all GPA/CGPA sums)

const CURRICULUM = {
  "SEM1": {
    label: "Semester I",
    examPattern: "NOV/DEC",
    totalCreditsByDesign: 21,
    courses: [
      { code: "MA24101", name: "Calculus for Engineers",              credits: 4,   category: "BSC",  type: "THEORY",    nonCredit: false },
      { code: "BE24101", name: "Basic Electrical and Electronics",    credits: 3,   category: "ESC",  type: "THEORY",    nonCredit: false },
      { code: "CY24101", name: "Applied Chemistry",                   credits: 3,   category: "BSC",  type: "THEORY",    nonCredit: false },
      { code: "HS24101", name: "English for Professional Comm.",      credits: 3,   category: "HSMC", type: "THEORY",    nonCredit: false },
      { code: "GE24101", name: "Heritage of Tamils",                  credits: 1,   category: "HSMC", type: "FORMATION", nonCredit: false },
      { code: "GE24112", name: "Problem Solving using Python",        credits: 4,   category: "ESC",  type: "LAB_INTEGRATED", nonCredit: false },
      { code: "CY24121", name: "Engineering Chemistry Laboratory",    credits: 1,   category: "BSC",  type: "LAB",       nonCredit: false },
      { code: "GE24121", name: "Engg Practices (Civil & Mech)",       credits: 1,   category: "ESC",  type: "LAB",       nonCredit: false },
      { code: "FC24101", name: "Life Skills",                         credits: 1,   category: "HSMC", type: "FORMATION", nonCredit: false },
    ]
  },
  "SEM2": {
    label: "Semester II",
    examPattern: "APR/MAY",
    totalCreditsByDesign: 20,
    courses: [
      { code: "MA24204", name: "Probability and Statistics",          credits: 4,   category: "BSC",  type: "THEORY",    nonCredit: false },
      { code: "CS24201", name: "Programming in C",                    credits: 3,   category: "PCC",  type: "THEORY",    nonCredit: false },
      { code: "PH24201", name: "Physics for Information Science",     credits: 3,   category: "BSC",  type: "THEORY",    nonCredit: false },
      { code: "GE24201", name: "Tamils and Technology",               credits: 1,   category: "HSMC", type: "FORMATION", nonCredit: false },
      { code: "GE24111", name: "Engineering Graphics",                credits: 4,   category: "ESC",  type: "LAB_INTEGRATED", nonCredit: false },
      { code: "CS24221", name: "C Programming Laboratory",            credits: 2,   category: "PCC",  type: "LAB",       nonCredit: false },
      { code: "GE24122", name: "Engg Practices (Electrical)",         credits: 1,   category: "ESC",  type: "LAB",       nonCredit: false },
      { code: "PH24121", name: "Physics Laboratory",                  credits: 1,   category: "BSC",  type: "LAB",       nonCredit: false },
      { code: "GE24123", name: "Design Thinking",                     credits: 1,   category: "HSMC", type: "FORMATION", nonCredit: false },
      { code: "FC24102", name: "Cultural Identities & Globalization", credits: 0,   category: "HSMC", type: "FORMATION", nonCredit: true  },
    ]
  },
  "SEM3": {
    label: "Semester III",
    examPattern: "NOV/DEC",
    totalCreditsByDesign: 24,
    courses: [
      { code: "FC24301", name: "Soft Skills",                              credits: 1,   category: "HSMC", type: "FORMATION", nonCredit: false },
      { code: "BS24301", name: "Environmental Science & Sustainability",   credits: 3,   category: "BSC",  type: "THEORY",    nonCredit: false },
      { code: "MA24301", name: "Discrete Mathematics",                     credits: 4,   category: "BSC",  type: "THEORY",    nonCredit: false },
      { code: "IT24301", name: "Data Structures and Algorithms",           credits: 3,   category: "PCC",  type: "THEORY",    nonCredit: false },
      { code: "IT24321", name: "DSA Laboratory",                           credits: 2,   category: "PCC",  type: "LAB",       nonCredit: false },
      { code: "BS24321", name: "System Discovery and Analysis",            credits: 0,   category: "BSC",  type: "FORMATION", nonCredit: true  },
      { code: "CS24311", name: "Digital Principles & Computer Org.",       credits: 4,   category: "ESC",  type: "THEORY",    nonCredit: false },
      { code: "CS24413", name: "Foundation of Data Science",               credits: 3,   category: "PCC",  type: "THEORY",    nonCredit: false },
      { code: "CS24312", name: "OOP in Java",                              credits: 4,   category: "PCC",  type: "LAB_INTEGRATED", nonCredit: false },
    ]
  },
  "SEM4": {
    label: "Semester IV",
    examPattern: "APR/MAY",
    totalCreditsByDesign: 22,
    courses: [
      { code: "MA24401", name: "Linear Algebra and Number Theory",    credits: 4,   category: "BSC",  type: "THEORY",    nonCredit: false },
      { code: "CS24302", name: "Database Management Systems",         credits: 3,   category: "PCC",  type: "THEORY",    nonCredit: false },
      { code: "CS24401", name: "Operating Systems",                   credits: 3,   category: "PCC",  type: "THEORY",    nonCredit: false },
      { code: "IT24402", name: "Computer Architecture",               credits: 3,   category: "PCC",  type: "THEORY",    nonCredit: false },
      { code: "IT24411", name: "Web Essentials",                      credits: 4,   category: "PCC",  type: "LAB_INTEGRATED", nonCredit: false },
      { code: "CS24322", name: "DBMS Laboratory",                     credits: 1.5, category: "PCC",  type: "LAB",       nonCredit: false },
      { code: "CS24421", name: "OS Laboratory",                       credits: 1.5, category: "PCC",  type: "LAB",       nonCredit: false },
      { code: "HS24321", name: "Communication Skills Lab",            credits: 1,   category: "HSMC", type: "LAB",       nonCredit: false },
      { code: "IT24423", name: "Project Driven Learning",             credits: 1,   category: "EEC",  type: "PROJECT",   nonCredit: false },
    ]
  },
  "SEM5": {
    label: "Semester V",
    examPattern: "NOV/DEC",
    totalCreditsByDesign: 22,
    courses: [
      { code: "IT24501", name: "Computer Networks",                         credits: 3,   category: "PCC",  type: "THEORY",         nonCredit: false },
      { code: "GE24501", name: "Project & Operations Management",           credits: 2,   category: "HSMC", type: "THEORY",         nonCredit: false },
      { code: "IT24502", name: "Software Engineering",                      credits: 4,   category: "PCC",  type: "LAB_INTEGRATED", nonCredit: false },
      { code: "CS24511", name: "AI and Machine Learning",                   credits: 4,   category: "PCC",  type: "LAB_INTEGRATED", nonCredit: false },
      { code: "PE1",     name: "Professional Elective I",                   credits: 3,   category: "PEC",  type: "ELECTIVE",       nonCredit: false },
      { code: "PE2",     name: "Professional Elective II",                  credits: 3,   category: "PEC",  type: "ELECTIVE",       nonCredit: false },
      { code: "IT24521", name: "Networks Laboratory",                       credits: 2,   category: "PCC",  type: "LAB",            nonCredit: false },
      { code: "FC24501", name: "Universal Human Values & Service Learning", credits: 1,   category: "HSMC", type: "FORMATION",      nonCredit: false },
      { code: "BS24502", name: "Logical Reasoning and Aptitude Training",   credits: 1,   category: "BSC",  type: "FORMATION",      nonCredit: false },
      { code: "GE24503", name: "Financial Literacy",                        credits: 0,   category: "HSMC", type: "FORMATION",      nonCredit: true  },
    ]
  },
  "SEM6": {
    label: "Semester VI",
    examPattern: "APR/MAY",
    totalCreditsByDesign: 21,
    courses: [
      { code: "IT24601", name: "Full Stack Web Development",          credits: 3,  category: "PCC",  type: "THEORY",         nonCredit: false },
      { code: "OE1",     name: "Open Elective I",                     credits: 3,  category: "OEC",  type: "ELECTIVE",       nonCredit: false },
      { code: "GE24502", name: "Entrepreneurship & Intl. Business",   credits: 2,  category: "HSMC", type: "THEORY",         nonCredit: false },
      { code: "CS24612", name: "Embedded Systems and IoT",            credits: 4,  category: "PCC",  type: "LAB_INTEGRATED", nonCredit: false },
      { code: "PE3",     name: "Professional Elective III",           credits: 3,  category: "PEC",  type: "ELECTIVE",       nonCredit: false },
      { code: "PE4",     name: "Professional Elective IV",            credits: 3,  category: "PEC",  type: "ELECTIVE",       nonCredit: false },
      { code: "IT24621", name: "Full Stack Web Development Lab",      credits: 2,  category: "PCC",  type: "LAB",            nonCredit: false },
      { code: "GE24621", name: "Interdisciplinary Project",           credits: 1,  category: "EEC",  type: "FORMATION",      nonCredit: false },
      { code: "GE24622", name: "Problem Solving Techniques",          credits: 0,  category: "EEC",  type: "FORMATION",      nonCredit: true  },
    ]
  },
  "SEM7": {
    label: "Semester VII",
    examPattern: "NOV/DEC",
    totalCreditsByDesign: 23,
    courses: [
      { code: "IT24701", name: "Cryptography and Network Security",   credits: 3,  category: "PCC",  type: "THEORY",    nonCredit: false },
      { code: "OE2",     name: "Open Elective II",                    credits: 3,  category: "OEC",  type: "ELECTIVE",  nonCredit: false },
      { code: "OE3",     name: "Open Elective III",                   credits: 3,  category: "OEC",  type: "ELECTIVE",  nonCredit: false },
      { code: "GE24701", name: "Working to Engineer a Better World",  credits: 2,  category: "HSMC", type: "THEORY",    nonCredit: false },
      { code: "PE5",     name: "Professional Elective V",             credits: 3,  category: "PEC",  type: "ELECTIVE",  nonCredit: false },
      { code: "PE6",     name: "Professional Elective VI",            credits: 3,  category: "PEC",  type: "ELECTIVE",  nonCredit: false },
      { code: "IT24721", name: "Security Laboratory",                 credits: 2,  category: "PCC",  type: "LAB",       nonCredit: false },
      { code: "IT24722", name: "Professional Project I",              credits: 2,  category: "EEC",  type: "PROJECT",   nonCredit: false },
      { code: "IT24723", name: "Internship",                          credits: 2,  category: "EEC",  type: "FORMATION", nonCredit: false },
    ]
  },
  "SEM8": {
    label: "Semester VIII",
    examPattern: "APR/MAY",
    totalCreditsByDesign: 10,
    courses: [
      { code: "IT24821", name: "Professional Project II", credits: 10, category: "EEC", type: "PROJECT", nonCredit: false },
    ]
  },
};

// ── Grade point lookup (Map for exact key matching, no prototype issues) ───
const GRADE_POINT_MAP = new Map([
  ["O",   10],
  ["A+",   9],
  ["A",    8],
  ["B+",   7],
  ["B",    6],
  ["C",    5],
  ["U",    0],
  ["F",    0],
  ["RA",   0],
  ["W",    0],
  ["AB",   0],
]);

// Legacy plain object (kept for backward compat with existing routes)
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
  "W":   0,
  "AB":  0,
};

// ── Programme constants ─────────────────────────────────────────────────────
// Total credit-bearing credits across all 8 semesters (nonCredit:true excluded)
const TOTAL_PROGRAMME_CREDITS = 160;

const GRADE_LABELS = {
  "O": "Outstanding", "A+": "Excellent", "A": "Very Good",
  "B+": "Good", "B": "Above Average", "C": "Average",
  "U": "Unsuccessful", "F": "Fail", "RA": "Re-Appear"
};

const CATEGORY_FULL_NAMES = {
  BSC:  "Basic Science",
  PCC:  "Programme Core",
  ESC:  "Engineering Science",
  HSMC: "Humanities & Management",
  EEC:  "Employability Enhancement",
  PEC:  "Professional Elective",
  OEC:  "Open Elective",
};

const GRADE_COLORS = {
  "O":  "#30C97E",  "A+": "#5BC890",  "A":  "#4A7CF7",
  "B+": "#B0B8CC",  "B":  "#8B91A0",  "C":  "#F5A623",
  "U":  "#F55252",  "F":  "#F55252",  "RA": "#F55252", "AB": "#F55252"
};

module.exports = {
  CURRICULUM,
  GRADE_POINT_MAP,
  GRADE_POINTS,
  TOTAL_PROGRAMME_CREDITS,
  GRADE_LABELS,
  CATEGORY_FULL_NAMES,
  GRADE_COLORS,
};
