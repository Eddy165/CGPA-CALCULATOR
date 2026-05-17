import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, PieChart, Pie, Cell } from 'recharts';
import { Download } from 'lucide-react';
import { calculateProjectedCGPA } from '../../utils/calculateGPA';
import { CURRICULUM, GRADE_POINTS } from '../../data/curriculum';

const COLORS = ['#00e5ff', '#00e676', '#ffb300', '#ff3d00', '#9aa0a6', '#f0f2f5', '#181b21'];

function Dashboard({ data, studentInfo }) {
  const { semesters, cgpa, categoryAnalysis, gradeDistribution, insights, arrears } = data;
  
  const [whatIfGrades, setWhatIfGrades] = useState({});

  // Chart data preps
  const timelineData = semesters.map(sem => ({
    name: sem.semester,
    gpa: sem.gpa
  }));

  const radarData = Object.keys(categoryAnalysis).map(cat => ({
    subject: cat,
    A: categoryAnalysis[cat].avgGradePoints,
    fullMark: 10
  }));

  const pieData = Object.keys(gradeDistribution)
    .filter(g => gradeDistribution[g] > 0)
    .map((g, index) => ({
      name: g,
      value: gradeDistribution[g]
    }));

  const handleDownloadReport = async () => {
    try {
      // 1. Prepare data
      await fetch('http://localhost:3001/api/generate-pdf/prepare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentInfo, semesters, cgpa, categoryAnalysis, gradeDistribution })
      });
      // 2. Download
      window.open(`http://localhost:3001/api/generate-pdf?rollNo=${studentInfo.rollNo}`, '_blank');
    } catch (err) {
      console.error(err);
      alert('Failed to generate report.');
    }
  };

  const handleWhatIfChange = (courseCode, newGrade) => {
    setWhatIfGrades(prev => ({
      ...prev,
      [courseCode]: newGrade
    }));
  };

  const handleDownloadExcel = async () => {
    try {
      // 1. Prepare data
      await fetch('http://localhost:3001/api/export-excel/prepare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ studentInfo, semesters, cgpa, categoryAnalysis, gradeDistribution })
      });
      // 2. Download
      window.open(`http://localhost:3001/api/export-excel/download?rollNo=${studentInfo.rollNo}`, '_blank');
    } catch (err) {
      console.error(err);
      alert('Failed to generate Excel file.');
    }
  };

  const projectedCGPA = calculateProjectedCGPA(semesters, whatIfGrades);

  // Stagger animation
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <motion.div variants={container} initial="hidden" animate="show">
      {/* HEADER */}
      <motion.div variants={item} className="dashboard-header card">
        <div className="student-info">
          <h1>{studentInfo.name}</h1>
          <div className="student-meta">
            <span className="badge">{studentInfo.rollNo}</span>
            <span className="badge">{studentInfo.department}</span>
            <span className="badge">{studentInfo.regulation}</span>
            <span className="badge" style={{ background: 'rgba(0,229,255,0.2)', color: 'var(--accent)' }}>
              Latest: {semesters[semesters.length - 1]?.semester}
            </span>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <button className="btn btn-secondary" onClick={handleDownloadExcel}>
            <Download size={18} /> Export Excel
          </button>
          <button className="btn btn-secondary" onClick={handleDownloadReport}>
            <Download size={18} /> Download PDF
          </button>
          <div className="cgpa-display">
            <div>
              <div className="cgpa-label">Overall CGPA</div>
              <div className="cgpa-value number-font">{cgpa}</div>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="dashboard-grid">
        {/* LEFT COLUMN */}
        <div>
          {/* TIMELINE CHART */}
          <motion.div variants={item} className="card mb-2">
            <h3 className="mb-2">Performance Timeline</h3>
            <div style={{ height: 250 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timelineData}>
                  <XAxis dataKey="name" stroke="var(--text-muted)" />
                  <YAxis domain={[0, 10]} stroke="var(--text-muted)" />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }} />
                  <ReferenceLine y={cgpa} label="CGPA Avg" stroke="var(--accent)" strokeDasharray="3 3" />
                  <Line type="monotone" dataKey="gpa" stroke="var(--accent)" strokeWidth={3} dot={{ r: 5, fill: 'var(--accent)' }} activeDot={{ r: 8 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* SEMESTER CARDS */}
          <div className="semester-cards">
            {semesters.map((sem, i) => (
              <motion.div variants={item} key={i} className="card">
                <div className="flex justify-between items-center mb-2">
                  <div>
                    <h3>{sem.semester}</h3>
                    <p className="text-muted text-sm">{sem.totalCredits} Credits Earned</p>
                  </div>
                  <div className="text-accent number-font" style={{ fontSize: '2rem', fontWeight: 'bold' }}>
                    {sem.gpa}
                  </div>
                </div>

                <div className="progress-container mb-2">
                  <div className="progress-bar" style={{ width: `${(sem.gpa / 10) * 100}%` }} />
                </div>

                <div style={{ overflowX: 'auto' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Code</th>
                        <th>Course</th>
                        <th>Cr</th>
                        <th>Grade</th>
                        <th>Pts</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sem.courses.map((c, j) => {
                        let rowClass = "";
                        if (c.grade === "O") rowClass = "grade-O";
                        else if (["U", "F", "RA"].includes(c.grade)) rowClass = "grade-F";
                        else if (c.examType === "REVALUATION") rowClass = "grade-reval";

                        return (
                          <tr key={j} className={rowClass}>
                            <td className="number-font">{c.code || c.courseCode}</td>
                            <td>{c.name || c.courseName} {c.examType === "REVALUATION" && <span title="Revaluation">🔄</span>}</td>
                            <td>{c.credits}</td>
                            <td>{c.grade}</td>
                            <td>{c.point}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="charts-container">
          {/* INSIGHTS */}
          <motion.div variants={item} className="card">
            <h3 className="mb-2">AI Insights</h3>
            <ul style={{ paddingLeft: '1.2rem', color: 'var(--text-muted)' }}>
              {insights.map((insight, i) => (
                <li key={i} className="mb-1">{insight}</li>
              ))}
            </ul>
          </motion.div>

          {/* WHAT-IF SIMULATOR */}
          <motion.div variants={item} className="card" style={{ border: '1px solid var(--accent)' }}>
            <h3 className="text-accent mb-2">What-If Simulator</h3>
            <p className="text-muted mb-2" style={{ fontSize: '0.85rem' }}>See how improving specific grades affects your CGPA.</p>
            
            <div className="flex justify-between items-center mb-2">
              <span>Projected CGPA:</span>
              <span className="text-accent number-font" style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{projectedCGPA}</span>
            </div>

            <div style={{ maxHeight: '250px', overflowY: 'auto', paddingRight: '5px' }}>
              {semesters.map((sem, idx) => (
                <div key={idx} className="mb-2">
                  <div className="text-muted" style={{ fontSize: '0.8rem', marginBottom: '4px' }}>{sem.semester}</div>
                  {sem.courses.map((c, j) => (
                    <div key={j} className="flex justify-between items-center mb-1" style={{ fontSize: '0.9rem' }}>
                      <span title={c.name} style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '60%' }}>
                        {c.code}
                      </span>
                      <select 
                        className="form-control" 
                        style={{ padding: '0.2rem 1.5rem 0.2rem 0.5rem', backgroundPosition: 'right 0.5rem top 50%' }}
                        value={whatIfGrades[c.code] || c.grade}
                        onChange={(e) => handleWhatIfChange(c.code, e.target.value)}
                      >
                        {Object.keys(GRADE_POINTS).map(g => (
                          <option key={g} value={g}>{g}</option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </motion.div>

          {/* RADAR CHART */}
          <motion.div variants={item} className="card">
            <h3 className="text-center mb-1">Category Performance</h3>
            <div style={{ height: 250 }}>
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                  <PolarGrid stroke="var(--border)" />
                  <PolarAngleAxis dataKey="subject" tick={{ fill: 'var(--text-muted)', fontSize: 12 }} />
                  <PolarRadiusAxis angle={30} domain={[0, 10]} tick={false} />
                  <Radar name="GPA" dataKey="A" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.4} />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* DONUT CHART */}
          <motion.div variants={item} className="card">
            <h3 className="text-center mb-1">Grade Distribution</h3>
            <div style={{ height: 220 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border)' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

        </div>
      </div>
    </motion.div>
  );
}

export default Dashboard;
