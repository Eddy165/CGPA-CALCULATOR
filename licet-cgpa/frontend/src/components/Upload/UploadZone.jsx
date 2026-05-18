import React, { useCallback, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { motion } from 'framer-motion';

function UploadZone({ onUpload, studentInfo, setStudentInfo, ollamaReady, activeModel }) {
  const [dragActive, setDragActive] = useState(false);
  const [files, setFiles] = useState([]);

  const handleDrag = useCallback((e) => {
    e.preventDefault(); e.stopPropagation();
    setDragActive(e.type === 'dragenter' || e.type === 'dragover');
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault(); e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) setFiles(prev => [...prev, ...Array.from(e.dataTransfer.files)]);
  }, []);

  const handleChange = (e) => {
    if (e.target.files?.[0]) setFiles(prev => [...prev, ...Array.from(e.target.files)]);
  };

  const removeFile = (idx) => setFiles(prev => prev.filter((_, i) => i !== idx));

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
      <div style={{ textAlign: 'center', marginBottom: 'var(--s8)' }}>
        <h1 style={{ fontSize: '1.8rem', color: 'var(--text-h)', marginBottom: 'var(--s2)' }}>LICET Academic Intelligence</h1>
        <p className="text-muted">Upload your result screenshots to instantly generate your academic dashboard.</p>
        {ollamaReady !== null && (
          <div style={{ marginTop: 'var(--s3)' }}>
            {ollamaReady
              ? <span className="ollama-status ready">● {activeModel || 'Ollama'} ready</span>
              : <span className="ollama-status offline">● Ollama offline — will use demo data</span>}
          </div>
        )}
      </div>

      <div className="dashboard-grid">
        {/* Upload area */}
        <div>
          <div
            className={`upload-zone ${dragActive ? 'drag-active' : ''}`}
            onDragEnter={handleDrag} onDragLeave={handleDrag}
            onDragOver={handleDrag} onDrop={handleDrop}
            onClick={() => document.getElementById('file-upload').click()}
          >
            <UploadCloud className="upload-icon" />
            <h3 style={{ color: 'var(--text-h)', marginBottom: 'var(--s2)' }}>Drag &amp; Drop Results</h3>
            <p className="text-muted" style={{ fontSize: 13 }}>or click to browse · PNG, JPG, WEBP</p>
            <p className="text-dim" style={{ fontSize: 11, marginTop: 'var(--s2)' }}>
              Supports: Regular results · Revaluation results · Multiple semesters at once
            </p>
            <input id="file-upload" type="file" multiple accept="image/png,image/jpeg,image/jpg,image/webp"
              onChange={handleChange} style={{ display: 'none' }} />
          </div>

          {files.length > 0 && (
            <div className="preview-grid">
              {files.map((file, i) => (
                <div key={i} className="preview-item">
                  <img src={URL.createObjectURL(file)} alt="preview" />
                  <button onClick={(e) => { e.stopPropagation(); removeFile(i); }}
                    style={{ position: 'absolute', top: 4, right: 4, background: 'rgba(0,0,0,0.75)', color: '#fff', border: 'none', borderRadius: '50%', width: 22, height: 22, cursor: 'pointer', fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>×</button>
                  <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'rgba(0,0,0,0.6)', padding: '2px 6px', fontSize: 10, color: '#fff', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.name}</div>
                </div>
              ))}
            </div>
          )}

          <div style={{ marginTop: 'var(--s6)', textAlign: 'center' }}>
            <button className="btn" style={{ padding: '12px 32px', fontSize: 14 }}
              disabled={files.length === 0} onClick={() => onUpload(files)}>
              Analyze {files.length > 0 ? `${files.length} Image${files.length > 1 ? 's' : ''}` : 'Results'}
            </button>
          </div>
        </div>

        {/* Student Info */}
        <div className="card">
          <div className="section-header"><span className="section-title">Student Context</span></div>
          <div className="form-group">
            <label>Full Name</label>
            <input id="student-name" className="form-control" placeholder="e.g. Priya Sharma"
              value={studentInfo.name} onChange={e => setStudentInfo({ ...studentInfo, name: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Roll Number</label>
            <input id="roll-number" className="form-control" placeholder="e.g. 311124205001"
              value={studentInfo.rollNo} onChange={e => setStudentInfo({ ...studentInfo, rollNo: e.target.value })} />
          </div>
          <div className="form-group">
            <label>Department</label>
            <input id="department" className="form-control"
              value={studentInfo.department} onChange={e => setStudentInfo({ ...studentInfo, department: e.target.value })} />
          </div>
          <div style={{ marginTop: 'var(--s2)', padding: 'var(--s3)', background: 'var(--bg-elevated)', borderRadius: 'var(--r-sm)', fontSize: 11.5 }}>
            <p className="text-dim" style={{ marginBottom: 'var(--s1)' }}>Name and roll number are used only for file naming and export headers. Nothing is stored permanently.</p>
            <p className="text-dim">Curriculum: LICET B.Tech IT · R-2024 (CBCS) · Semesters 1–8</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default UploadZone;
