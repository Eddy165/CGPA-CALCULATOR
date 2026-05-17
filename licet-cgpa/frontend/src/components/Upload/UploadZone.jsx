import React, { useCallback, useState } from 'react';
import { UploadCloud, FileImage } from 'lucide-react';
import { motion } from 'framer-motion';

function UploadZone({ onUpload, studentInfo, setStudentInfo }) {
  const [dragActive, setDragActive] = useState(false);
  const [files, setFiles] = useState([]);

  const handleDrag = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  }, []);

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const newFiles = Array.from(e.dataTransfer.files);
      setFiles(prev => [...prev, ...newFiles]);
    }
  }, []);

  const handleChange = (e) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      const newFiles = Array.from(e.target.files);
      setFiles(prev => [...prev, ...newFiles]);
    }
  };

  const handleAnalyze = () => {
    onUpload(files);
  };

  const removeFile = (index) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="card"
    >
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h1 style={{ color: 'var(--accent)', marginBottom: '0.5rem' }}>LICET Academic Intelligence</h1>
        <p className="text-muted">Upload your result screenshots to instantly generate your dashboard.</p>
      </div>

      <div className="dashboard-grid">
        <div>
          <div 
            className={`upload-zone ${dragActive ? 'drag-active' : ''}`}
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => document.getElementById('file-upload').click()}
          >
            <UploadCloud className="upload-icon" />
            <h3>Drag & Drop Results</h3>
            <p className="text-muted mt-2">or click to browse (PNG, JPG, WEBP)</p>
            <input 
              id="file-upload" 
              type="file" 
              multiple 
              accept="image/png, image/jpeg, image/jpg, image/webp" 
              onChange={handleChange} 
              style={{ display: 'none' }} 
            />
          </div>

          {files.length > 0 && (
            <div className="preview-grid">
              {files.map((file, i) => (
                <div key={i} className="preview-item">
                  <img src={URL.createObjectURL(file)} alt="preview" />
                  <button 
                    onClick={(e) => { e.stopPropagation(); removeFile(i); }}
                    style={{ position: 'absolute', top: 5, right: 5, background: 'rgba(0,0,0,0.7)', color: 'white', border: 'none', borderRadius: '50%', width: 24, height: 24, cursor: 'pointer' }}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          )}

          <div style={{ marginTop: '2rem', textAlign: 'center' }}>
            <button 
              className="btn" 
              disabled={files.length === 0} 
              onClick={handleAnalyze}
            >
              Analyze Results
            </button>
          </div>
        </div>

        <div className="card" style={{ background: 'rgba(0,0,0,0.2)' }}>
          <h3 className="mb-2">Student Context</h3>
          <div className="form-group">
            <label>Full Name</label>
            <input className="form-control" value={studentInfo.name} onChange={e => setStudentInfo({...studentInfo, name: e.target.value})} />
          </div>
          <div className="form-group">
            <label>Roll Number</label>
            <input className="form-control" value={studentInfo.rollNo} onChange={e => setStudentInfo({...studentInfo, rollNo: e.target.value})} />
          </div>
          <div className="form-group">
            <label>Department</label>
            <input className="form-control" value={studentInfo.department} onChange={e => setStudentInfo({...studentInfo, department: e.target.value})} />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

export default UploadZone;
