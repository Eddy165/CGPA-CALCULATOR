import React, { useState } from 'react';
import UploadZone from './components/Upload/UploadZone';
import Dashboard from './components/Dashboard/Dashboard';

function App() {
  const [appState, setAppState] = useState('UPLOAD'); // UPLOAD, LOADING, DASHBOARD, ERROR
  const [dashboardData, setDashboardData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [studentInfo, setStudentInfo] = useState({
    name: 'Edwin Mario A',
    rollNo: '311124205015',
    regulation: 'R-2024',
    department: 'B.Tech Information Technology',
    institution: 'LICET, Chennai'
  });

  const handleUpload = async (files) => {
    if (!files || files.length === 0) return;
    
    setAppState('LOADING');
    setErrorMsg('');

    try {
      const formData = new FormData();
      files.forEach(f => formData.append('images', f));

      // 1. Parse Results
      const parseRes = await fetch('http://localhost:3001/api/parse-results', {
        method: 'POST',
        body: formData
      });
      
      if (!parseRes.ok) throw new Error('Failed to parse images');
      const parseData = await parseRes.json();
      
      // 2. Calculate CGPA
      const calcRes = await fetch('http://localhost:3001/api/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          results: parseData.parsedResults,
          studentInfo
        })
      });

      if (!calcRes.ok) throw new Error('Failed to calculate CGPA');
      const calcData = await calcRes.json();

      setDashboardData(calcData);
      setAppState('DASHBOARD');

    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'An error occurred during processing');
      setAppState('ERROR');
    }
  };

  return (
    <div className="app-container">
      {appState === 'UPLOAD' && (
        <UploadZone onUpload={handleUpload} studentInfo={studentInfo} setStudentInfo={setStudentInfo} />
      )}
      
      {appState === 'LOADING' && (
        <div className="card text-center" style={{ marginTop: '20vh' }}>
          <div className="upload-icon" style={{ animation: 'pulse 1.5s infinite', margin: '0 auto' }}>
            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
          </div>
          <h2>Analyzing Results...</h2>
          <p className="text-muted mt-2">Our AI is extracting grades and computing your academic standing.</p>
        </div>
      )}

      {appState === 'ERROR' && (
        <div className="card text-center border-danger" style={{ marginTop: '20vh' }}>
          <h2 className="text-danger">Analysis Failed</h2>
          <p>{errorMsg}</p>
          <button className="btn mt-2" onClick={() => setAppState('UPLOAD')}>Try Again</button>
        </div>
      )}

      {appState === 'DASHBOARD' && dashboardData && (
        <Dashboard data={dashboardData} studentInfo={studentInfo} />
      )}
    </div>
  );
}

export default App;
