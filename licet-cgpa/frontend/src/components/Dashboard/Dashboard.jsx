import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  PieChart, Pie, Cell, BarChart, Bar, LabelList, ResponsiveContainer, Legend
} from 'recharts';
import { Download, ExternalLink } from 'lucide-react';
import { runFullCalculation, requiredAvgGPA } from '../../utils/calculateGPA';
import { GRADE_COLORS, CURRICULUM, GRADE_POINT_MAP, TOTAL_PROGRAMME_CREDITS } from '../../data/curriculum';

const API = 'http://localhost:3001';
const GRADE_OPTIONS = ['O','A+','A','B+','B','C'];

const item = { hidden: { opacity: 0, y: 16 }, show: { opacity: 1, y: 0 } };
const container = { hidden: { opacity: 0 }, show: { opacity: 1, transition: { staggerChildren: 0.07 } } };

// ── Tooltip ──────────────────────────────────────────────────────────────────
const ChartTip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', borderRadius: 8, padding: '10px 14px', fontSize: 12, fontFamily: 'var(--font-data)' }}>
      <div style={{ color: 'var(--text-dim)', marginBottom: 4 }}>{label}</div>
      {payload.map(p => <div key={p.dataKey} style={{ color: p.color }}>{p.name}: <strong>{p.value}</strong></div>)}
    </div>
  );
};

// ── ExportPanel ──────────────────────────────────────────────────────────────
function ExportPanel({ rollNumber, studentName, dashboardData }) {
  const [pdfLoading, setPdfLoading]     = useState(false);
  const [excelLoading, setExcelLoading] = useState(false);
  const [sheetsLoading, setSheetsLoading] = useState(false);
  const [sheetsResult, setSheetsResult]   = useState(null);
  const [sheetsError, setSheetsError]     = useState(null);
  const [sheetsStatus, setSheetsStatus]   = useState({ configured: false, hasExistingSheet: false });

  React.useEffect(() => {
    fetch(`${API}/api/sync-sheets/status?rollNumber=${rollNumber}`)
      .then(r => r.json()).then(setSheetsStatus).catch(() => {});
  }, [rollNumber]);

  const handlePDF = async () => {
    setPdfLoading(true);
    try {
      await fetch(`${API}/api/generate-pdf/prepare`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ studentInfo: { name: studentName, rollNo: rollNumber }, ...dashboardData }) });
      window.open(`${API}/api/generate-pdf?rollNo=${rollNumber}`, '_blank');
    } catch (e) { console.error(e); } finally { setPdfLoading(false); }
  };

  const handleExcel = async () => {
    setExcelLoading(true);
    try {
      await fetch(`${API}/api/export-excel/prepare`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ studentInfo: { name: studentName, rollNo: rollNumber }, ...dashboardData }) });
      window.open(`${API}/api/export-excel/download?rollNo=${rollNumber}`, '_blank');
    } catch (e) { console.error(e); } finally { setExcelLoading(false); }
  };

  const handleSheets = async () => {
    setSheetsLoading(true); setSheetsError(null);
    try {
      const res  = await fetch(`${API}/api/sync-sheets`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rollNumber, studentName, ...dashboardData }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setSheetsResult(data);
    } catch (e) { setSheetsError(e.message); } finally { setSheetsLoading(false); }
  };

  return (
    <div className="export-panel">
      <div className="section-label" style={{ marginBottom: 'var(--s2)' }}>Export</div>
      <button className="export-btn primary" onClick={handlePDF} disabled={pdfLoading}>
        <Download size={14} /> {pdfLoading ? 'Generating...' : 'Download PDF Report'}
      </button>
      <button className="export-btn" onClick={handleExcel} disabled={excelLoading}>
        <Download size={14} /> {excelLoading ? 'Building...' : 'Download Excel (.xlsx)'}
      </button>
      <button className={`export-btn ${!sheetsStatus.configured ? 'disabled-soft' : ''}`}
        onClick={handleSheets} disabled={sheetsLoading || !sheetsStatus.configured}
        title={!sheetsStatus.configured ? 'Set GOOGLE_SERVICE_ACCOUNT_PATH to enable' : ''}>
        <ExternalLink size={14} />
        {sheetsLoading ? 'Syncing...' : sheetsStatus.hasExistingSheet ? 'Update Google Sheet' : 'Create Google Sheet'}
      </button>
      {!sheetsStatus.configured && (
        <p className="export-note">Google Sheets: free feature. <a href="https://console.cloud.google.com" target="_blank" rel="noreferrer">Setup →</a></p>
      )}
      {sheetsResult && <a className="sheet-link" href={sheetsResult.sheetUrl} target="_blank" rel="noreferrer">Open in Google Sheets ↗</a>}
      {sheetsError && <p className="export-error">{sheetsError}</p>}
    </div>
  );
}

// ── Main Dashboard ───────────────────────────────────────────────────────────
function Dashboard({ data, studentInfo, parseStatus = [], usedMock = false }) {
  const { semesters, cgpa, categoryAnalysis, gradeDistribution, insights, arrears,
          semesterResults, cgpaResult, analytics, allParsedResults } = data;

  const sems     = semesterResults || semesters || [];
  const cgpaVal  = cgpaResult?.cgpa ?? cgpa;
  const catPerf  = analytics?.categoryPerformance || {};
  const gradeDist = analytics?.gradeDistribution || gradeDistribution || {};
  const insArr   = Array.isArray(insights) ? insights : [];

  const [overrides, setOverrides]   = useState({});
  const [targetCGPA, setTargetCGPA] = useState('');

  const flatResults = useMemo(() => allParsedResults || sems.flatMap(s =>
    (s.courseRows || s.courses || []).map(c => ({ courseCode: c.code || c.courseCode, grade: c.grade, examType: c.examType || 'REGULAR' }))
  ), [allParsedResults, sems]);

  const projected = useMemo(() => runFullCalculation(flatResults, overrides), [flatResults, overrides]);

  const neededGPA = useMemo(() => {
    const t = parseFloat(targetCGPA);
    if (!t || t < 0 || t > 10) return null;
    const rem = (cgpaResult?.totalCredits != null) ? TOTAL_PROGRAMME_CREDITS - cgpaResult.totalCredits : null;
    if (!rem || rem <= 0) return null;
    return requiredAvgGPA(projected.totalWeighted, projected.totalCredits, rem, t);
  }, [targetCGPA, projected, cgpaResult]);

  // Chart data
  const timelineData = sems.filter(s => s.gpa != null).map(s => ({ name: s.label || s.semester, gpa: s.gpa }));

  const radarData = Object.entries(catPerf)
    .filter(([, d]) => d.avgGradePoint != null)
    .map(([cat, d]) => ({ category: cat, avgGP: d.avgGradePoint, fullName: d.fullName || cat }));

  const donutData = Object.entries(gradeDist)
    .filter(([, v]) => v > 0)
    .sort((a, b) => (GRADE_POINT_MAP.get(b[0]) ?? 0) - (GRADE_POINT_MAP.get(a[0]) ?? 0))
    .map(([grade, count]) => {
      const total = Object.values(gradeDist).reduce((a, b) => a + b, 0);
      return { grade, count, percentage: total > 0 ? `${((count / total) * 100).toFixed(1)}%` : '0%' };
    });

  const typeData = Object.entries(analytics?.typePerformance || {})
    .filter(([, d]) => d.avgGradePoint != null)
    .map(([type, d]) => ({ type: type.replace('_', ' '), avgGP: d.avgGradePoint, count: d.courseCount }));

  const projColor = projected.cgpa >= 9 ? 'var(--green)' : projected.cgpa >= 8 ? 'var(--accent)' : projected.cgpa >= 7 ? 'var(--amber)' : 'var(--red)';

  return (
    <motion.div variants={container} initial="hidden" animate="show">
      {/* Mock banner */}
      {usedMock && <div className="mock-banner">⚡ Demo mode — showing sample data (Ollama offline). Upload real screenshots when Ollama is running.</div>}

      {/* Parse status */}
      {parseStatus.length > 0 && (
        <div className="parse-status-list" style={{ marginBottom: 'var(--s6)' }}>
          {parseStatus.map((p, i) => (
            <div key={i} className={`parse-status-item ${p.error ? 'failed' : 'success'}`}>
              <span className="filename">{p.filename}</span>
              <span className="count">{p.error ? `⚠ ${p.error}` : `✓ ${p.count} course(s)`}</span>
              {p.model && <span className="model-badge">via {p.model}</span>}
            </div>
          ))}
        </div>
      )}

      {/* Header */}
      <motion.div variants={item} className="dashboard-header card">
        <div className="student-info">
          <h1>{studentInfo.name || 'Student'}</h1>
          <div className="student-meta">
            <span className="badge">{studentInfo.rollNo || '—'}</span>
            <span className="badge">{studentInfo.department}</span>
            <span className="badge">{studentInfo.regulation}</span>
            {sems.length > 0 && <span className="badge" style={{ background: 'var(--accent-subtle)', color: 'var(--accent)' }}>
              Latest: {sems[sems.length - 1]?.label || sems[sems.length - 1]?.semester}
            </span>}
          </div>
        </div>
        <div className="cgpa-display">
          <div className="cgpa-label">Overall CGPA</div>
          <div className="cgpa-value">{cgpaVal ?? '—'}</div>
        </div>
      </motion.div>

      <div className="dashboard-grid">
        {/* LEFT COLUMN */}
        <div>
          {/* GPA Timeline */}
          <motion.div variants={item} className="card mb-2">
            <div className="section-header"><span className="section-title">Performance Timeline</span></div>
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={timelineData} margin={{ top: 20, right: 16, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="gpaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="var(--accent)" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--bg-border)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: 'var(--text-dim)', fontSize: 11, fontFamily: 'var(--font-data)' }} axisLine={{ stroke: 'var(--bg-border)' }} tickLine={false} />
                <YAxis domain={[0, 10]} ticks={[0, 5, 6, 7, 8, 9, 10]} tick={{ fill: 'var(--text-dim)', fontSize: 10, fontFamily: 'var(--font-data)' }} axisLine={false} tickLine={false} width={28} />
                <Tooltip content={<ChartTip />} />
                {cgpaVal && <ReferenceLine y={cgpaVal} stroke="var(--accent-line)" strokeDasharray="5 3" label={{ value: `CGPA ${cgpaVal}`, position: 'insideTopRight', fill: 'var(--accent)', fontSize: 10, fontFamily: 'var(--font-data)' }} />}
                <ReferenceLine y={5} stroke="var(--red)" strokeDasharray="2 4" strokeOpacity={0.35} />
                <Area type="monotone" dataKey="gpa" name="GPA" stroke="var(--accent)" strokeWidth={2} fill="url(#gpaGrad)"
                  dot={{ r: 4, fill: 'var(--accent)', stroke: 'var(--bg-surface)', strokeWidth: 2 }}
                  activeDot={{ r: 6, fill: 'var(--accent)' }} />
              </AreaChart>
            </ResponsiveContainer>
          </motion.div>

          {/* Semester Cards */}
          <div className="semester-cards">
            {sems.map((sem, i) => {
              const courses = sem.courseRows || sem.courses || [];
              const creditSum = sem.creditSum || sem.totalCredits || 0;
              const wSum = (sem.weightedSum || sem.weightedPoints || 0);
              return (
                <motion.div variants={item} key={sem.semKey || i} className="card">
                  <div className="flex justify-between items-center mb-2">
                    <div>
                      <h3>{sem.label || sem.semester}</h3>
                      <p className="text-muted text-sm">{creditSum} credits · {sem.examPattern || ''}</p>
                    </div>
                    <div style={{ fontFamily: 'var(--font-data)', fontSize: '2rem', fontWeight: 500, color: sem.gpa >= 8.5 ? 'var(--green)' : sem.gpa >= 7 ? 'var(--accent)' : 'var(--amber)' }}>
                      {sem.gpa ?? '—'}
                    </div>
                  </div>
                  <div className="progress-container mb-2"><div className="progress-bar" style={{ width: `${((sem.gpa || 0) / 10) * 100}%` }} /></div>

                  {sem.warnings?.length > 0 && <div className="incomplete-warning">⚠ {sem.parsedCount}/{sem.totalExpected} courses parsed</div>}

                  <div style={{ overflowX: 'auto', marginTop: 'var(--s3)' }}>
                    <table className="course-table">
                      <thead><tr>
                        <th>Code</th><th>Course</th><th>Type</th><th style={{textAlign:'right'}}>Cr</th>
                        <th style={{textAlign:'center'}}>Grade</th><th style={{textAlign:'right'}}>GP</th><th style={{textAlign:'right'}}>GP×Cr</th>
                      </tr></thead>
                      <tbody>
                        {courses.map((c, j) => {
                          const isArrear = c.status === 'ARREAR' || ['U','F','RA'].includes(c.grade);
                          const isReval  = c.examType === 'REVALUATION';
                          const isNC     = c.isNonCredit;
                          const gColor   = GRADE_COLORS[c.grade] || 'var(--text-p)';
                          return (
                            <tr key={j} className={`${isArrear ? 'arrear' : ''} ${isNC ? 'non-credit' : ''}`}>
                              <td className="cell-num" style={{fontFamily:'var(--font-data)',fontSize:'11px'}}>{c.code || c.courseCode}</td>
                              <td>{c.name || c.courseName}{isReval && <span className="rev-badge">REV</span>}</td>
                              <td style={{color:'var(--text-dim)',fontSize:'10px'}}>{c.type || ''}</td>
                              <td className="cell-num">{c.credits}</td>
                              <td className="cell-grade" style={{color: gColor}}>{c.grade || (isNC ? '—' : '?')}</td>
                              <td className="cell-num">{isNC ? '—' : (c.gradePoint ?? c.point ?? '')}</td>
                              <td className="cell-num">{isNC ? '—' : (c.contribution?.toFixed(1) ?? c.weighted?.toFixed?.(1) ?? '')}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  {sem.gpa != null && (
                    <div className="gpa-formula">
                      Σ(GP×Cr) {wSum.toFixed(2)} ÷ Σ(Cr) {creditSum} =<span className="result">GPA {sem.gpa}</span>
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <div className="charts-container">
          {/* Export */}
          <motion.div variants={item} className="card">
            <ExportPanel rollNumber={studentInfo.rollNo} studentName={studentInfo.name} dashboardData={data} />
          </motion.div>

          {/* Insights */}
          <motion.div variants={item} className="card">
            <div className="section-header"><span className="section-title">Insights</span><span className="section-label">{insArr.length} findings</span></div>
            {insArr.length === 0 ? <p className="text-dim text-sm">No insights available yet.</p> : insArr.map((ins, i) => (
              <div key={i} className="insight-row">
                <div className={`insight-severity-bar ${ins.severity}`} />
                <div>
                  {ins.title && <div className="insight-title">{ins.title}</div>}
                  <div className="insight-message">{ins.message || ins}</div>
                </div>
              </div>
            ))}
          </motion.div>

          {/* What-If Simulator */}
          <motion.div variants={item} className="card" style={{ border: '1px solid var(--accent-line)' }}>
            <div className="section-header"><span className="section-title" style={{color:'var(--accent)'}}>What-If Simulator</span></div>
            <div className="whatif-cgpa-display">
              <span style={{color:'var(--text-p)',fontSize:13}}>Projected CGPA</span>
              <span className="whatif-cgpa-value" style={{color: projColor}}>{projected.cgpa ?? '—'}</span>
            </div>
            <div style={{ maxHeight: 260, overflowY: 'auto', paddingRight: 4 }}>
              {sems.map((sem, idx) => {
                const courses = (sem.courseRows || sem.courses || []).filter(c => !c.isNonCredit && c.credits > 0);
                if (!courses.length) return null;
                return (
                  <div key={idx} style={{ marginBottom: 'var(--s3)' }}>
                    <div style={{ fontSize: 10, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 6 }}>{sem.label || sem.semester}</div>
                    {courses.map((c, j) => {
                      const code = c.code || c.courseCode;
                      return (
                        <div key={j} className="flex justify-between items-center" style={{ fontSize: 12, marginBottom: 4 }}>
                          <span style={{ color: 'var(--text-p)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '60%' }} title={c.name || c.courseName}>{code}</span>
                          <select className="form-control" style={{ width: 70, padding: '3px 24px 3px 6px', fontSize: 12 }}
                            value={overrides[code] || c.grade || 'O'}
                            onChange={e => setOverrides(prev => ({ ...prev, [code]: e.target.value }))}>
                            {GRADE_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
            <div className="target-input-row">
              <label>Target CGPA:</label>
              <input className="form-control" style={{ width: 80, padding: '4px 8px' }} type="number" min="0" max="10" step="0.1"
                placeholder="e.g. 9.0" value={targetCGPA} onChange={e => setTargetCGPA(e.target.value)} />
              {neededGPA !== null && <span className="target-result">→ Need avg GPA <strong>{neededGPA}</strong></span>}
              {targetCGPA && neededGPA === null && <span className="target-result" style={{color:'var(--red)'}}>Not achievable</span>}
            </div>
          </motion.div>

          {/* Category Radar */}
          {radarData.length > 0 && (
            <motion.div variants={item} className="card">
              <div className="section-header"><span className="section-title">Category Performance</span></div>
              <ResponsiveContainer width="100%" height={220}>
                <RadarChart data={radarData} margin={{ top: 8, right: 20, bottom: 8, left: 20 }}>
                  <PolarGrid stroke="var(--bg-border)" />
                  <PolarAngleAxis dataKey="category" tick={{ fill: 'var(--text-p)', fontSize: 10, fontFamily: 'var(--font-data)' }} />
                  <PolarRadiusAxis angle={90} domain={[0, 10]} tick={false} axisLine={false} />
                  <Radar name="Avg GP" dataKey="avgGP" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.18} strokeWidth={1.5} />
                  <Tooltip formatter={val => [`${val}/10`, 'Avg Grade Point']} contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', borderRadius: 8, fontSize: 12, fontFamily: 'var(--font-data)' }} />
                </RadarChart>
              </ResponsiveContainer>
            </motion.div>
          )}

          {/* Grade Donut */}
          {donutData.length > 0 && (
            <motion.div variants={item} className="card">
              <div className="section-header"><span className="section-title">Grade Distribution</span></div>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={donutData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={2} dataKey="count" labelLine={false}>
                    {donutData.map((entry) => <Cell key={entry.grade} fill={GRADE_COLORS[entry.grade] || 'var(--bg-border)'} />)}
                  </Pie>
                  <text x="50%" y="47%" textAnchor="middle" dominantBaseline="middle" fill="var(--text-h)" fontSize={20} fontFamily="var(--font-data)" fontWeight={500}>{donutData.reduce((s, d) => s + d.count, 0)}</text>
                  <text x="50%" y="57%" textAnchor="middle" dominantBaseline="middle" fill="var(--text-dim)" fontSize={10} fontFamily="var(--font-data)">courses</text>
                  <Tooltip formatter={(val, name, p) => [`${val} (${p.payload.percentage})`, p.payload.grade]} contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', borderRadius: 8, fontSize: 12 }} />
                  <Legend formatter={(val, e) => <span style={{ color: 'var(--text-p)', fontSize: 11 }}>{val} {e.payload.count}</span>} />
                </PieChart>
              </ResponsiveContainer>
            </motion.div>
          )}

          {/* Type Bar Chart */}
          {typeData.length > 0 && (
            <motion.div variants={item} className="card">
              <div className="section-header"><span className="section-title">By Course Type</span></div>
              <ResponsiveContainer width="100%" height={Math.max(120, typeData.length * 36)}>
                <BarChart data={typeData} layout="vertical" margin={{ top: 0, right: 50, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--bg-border)" horizontal={false} />
                  <XAxis type="number" domain={[0, 10]} ticks={[0, 5, 6, 7, 8, 9, 10]} tick={{ fill: 'var(--text-dim)', fontSize: 10, fontFamily: 'var(--font-data)' }} axisLine={{ stroke: 'var(--bg-border)' }} tickLine={false} />
                  <YAxis type="category" dataKey="type" width={110} tick={{ fill: 'var(--text-p)', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(val, n, p) => [`${val}/10 (${p.payload.count} courses)`, 'Avg GP']} contentStyle={{ background: 'var(--bg-elevated)', border: '1px solid var(--bg-border)', borderRadius: 8, fontSize: 12 }} cursor={{ fill: 'var(--bg-hover)' }} />
                  <Bar dataKey="avgGP" radius={[0, 4, 4, 0]} maxBarSize={18}>
                    {typeData.map((e, i) => <Cell key={i} fill={e.avgGP >= 8.5 ? 'var(--green)' : e.avgGP >= 7.5 ? 'var(--accent)' : e.avgGP >= 6.5 ? 'var(--amber)' : 'var(--red)'} />)}
                    <LabelList dataKey="avgGP" position="right" style={{ fill: 'var(--text-p)', fontSize: 11, fontFamily: 'var(--font-data)' }} formatter={v => v?.toFixed(2)} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

export default Dashboard;
