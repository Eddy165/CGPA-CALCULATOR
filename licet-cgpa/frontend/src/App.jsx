import React, { useState, useEffect } from 'react';
import UploadZone from './components/Upload/UploadZone';
import Dashboard from './components/Dashboard/Dashboard';

const API = 'http://localhost:3001';

function App() {
  const [appState, setAppState]     = useState('UPLOAD');
  const [dashboardData, setDashboardData] = useState(null);
  const [errorMsg, setErrorMsg]     = useState('');
  const [parseStatus, setParseStatus] = useState([]);
  const [usedMock, setUsedMock]     = useState(false);
  const [ollamaReady, setOllamaReady] = useState(null); // null=checking, true=ready, false=offline
  const [activeModel, setActiveModel] = useState('');

  const [studentInfo, setStudentInfo] = useState({
    name: '',
    rollNo: '',
    regulation: 'R-2024',
    department: 'B.Tech Information Technology',
    institution: 'LICET, Chennai',
  });

  // Check Ollama status on mount
  useEffect(() => {
    fetch(`${API}/api/parse-results/status`)
      .then(r => r.json())
      .then(d => {
        setOllamaReady(d.ready);
        if (d.model) setActiveModel(d.model);
      })
      .catch(() => setOllamaReady(false));
  }, []);

  const handleUpload = async (files) => {
    if (!files || files.length === 0) return;
    setAppState('LOADING');
    setErrorMsg('');
    setParseStatus([]);
    setUsedMock(false);

    try {
      const formData = new FormData();
      files.forEach(f => formData.append('images', f));

      const parseRes = await fetch(`${API}/api/parse-results`, { method: 'POST', body: formData });
      if (!parseRes.ok) throw new Error('Failed to parse images');
      const parseData = await parseRes.json();

      setParseStatus(parseData.parseStatus || []);
      setUsedMock(parseData.usedMock || false);

      const calcRes = await fetch(`${API}/api/calculate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ results: parseData.parsedResults, studentInfo }),
      });
      if (!calcRes.ok) throw new Error('Failed to calculate CGPA');
      const calcData = await calcRes.json();

      setDashboardData({ ...calcData, allParsedResults: parseData.parsedResults });
      setAppState('DASHBOARD');
    } catch (err) {
      console.error(err);
      setErrorMsg(err.message || 'An error occurred during processing');
      setAppState('ERROR');
    }
  };

  return (
    <div className="app-container">
      {/* Ollama status — always visible in top-right */}
      {appState !== 'LOADING' && (
        <div style={{ position: 'fixed', top: 16, right: 20, zIndex: 100 }}>
          {ollamaReady === null ? (
            <span className="ollama-status offline">● Checking Ollama...</span>
          ) : ollamaReady ? (
            <span className="ollama-status ready">● {activeModel || 'Ollama'}</span>
          ) : (
            <span className="ollama-status offline">● Ollama offline — using mock data</span>
          )}
        </div>
      )}

      {appState === 'UPLOAD' && (
        <UploadZone
          onUpload={handleUpload}
          studentInfo={studentInfo}
          setStudentInfo={setStudentInfo}
          ollamaReady={ollamaReady}
          activeModel={activeModel}
        />
      )}

      {appState === 'LOADING' && (
        <div className="card text-center" style={{ marginTop: '20vh', maxWidth: 480, margin: '20vh auto 0' }}>
          <svg className="spin" style={{ color: 'var(--accent)', width: 40, height: 40, margin: '0 auto var(--s4)' }}
            xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          <h2 style={{ marginBottom: 'var(--s2)' }}>Analyzing Results...</h2>
          <p className="text-muted">
            {ollamaReady
              ? `Extracting grades with ${activeModel}...`
              : 'Loading academic data...'}
          </p>
        </div>
      )}

      {appState === 'ERROR' && (
        <div className="card text-center border-danger" style={{ marginTop: '20vh', maxWidth: 480, margin: '20vh auto 0' }}>
          <h2 className="text-danger" style={{ marginBottom: 'var(--s2)' }}>Analysis Failed</h2>
          <p className="text-muted">{errorMsg}</p>
          <button className="btn mt-2" onClick={() => setAppState('UPLOAD')}>Try Again</button>
        </div>
      )}

      {appState === 'DASHBOARD' && dashboardData && (
        <Dashboard
          data={dashboardData}
          studentInfo={studentInfo}
          parseStatus={parseStatus}
          usedMock={usedMock}
        />
      )}
    </div>
  );
}

export default App;
