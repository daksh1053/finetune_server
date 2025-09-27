import React, { useState } from 'react';
import styles from './UploadDatasetModal.module.css';
import { useDispatch } from 'react-redux';
import { newAlert } from '../../slices/alertSlice';
import axios from 'axios';

const UploadDatasetModal = ({ onClose, onUploadComplete }) => {
  const dispatch = useDispatch();
  const [datasetName, setDatasetName] = useState('');
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [uploadMode, setUploadMode] = useState('csv');
  const [uploadStats, setUploadStats] = useState(null);
  const [showAllKeys, setShowAllKeys] = useState(false);

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    const fileExtension = selectedFile?.name.split('.').pop().toLowerCase();
    const isValidFile = uploadMode === 'csv' ? fileExtension === 'csv' : fileExtension === 'json';
    
    if (selectedFile && isValidFile) {
      setFile(selectedFile);
      setFileError(null);
    } else {
      e.target.value = '';
      setFile(null);
      setFileError(`Only ${uploadMode.toUpperCase()} files allowed.`);
    }
  };

  const resetUploadState = () => {
    setUploadProgress(null);
    setUploadStats(null);
  };

  const handleError = (message) => {
    dispatch(newAlert({
      message,
      type: 'danger'
    }));
    resetUploadState();
  };

  const handleUpload = async () => {
    try {
      setUploadProgress(0);

      const formData = new FormData();
      formData.append('datasetName', datasetName);
      formData.append('fileType', uploadMode);
      formData.append('datasetFile', file);

      const response = await axios({
        method: 'post',
        url: `${process.env.REACT_APP_DATA_MASTER_BACK_END_DOMAIN}api/prompt-interface/upload-testing-dataset`,
        data: formData,
        withCredentials: true,
        responseType: 'stream',
        onDownloadProgress: (progressEvent) => {
          const text = progressEvent.event.target.responseText;
          const chunks = text.split('}{').map((chunk, index, array) => {
            if (index === 0) return chunk + '}';
            if (index === array.length - 1) return '{' + chunk;
            return '{' + chunk + '}';
          });

          // Process each chunk
          for (const chunk of chunks) {
            try {
              const data = JSON.parse(chunk);
              
              if (data.phase === 'error') {
                throw new Error(data.message || 'Upload failed');
              }
              
              if (data.phase === 'complete') {
                setUploadStats({
                  keys: data.keys,
                  totalRecords: data.recordCount,
                  dataset: data.dataset
                });
                return;
              }

              // Calculate overall progress
              const progress = data.phase === 'parsing' 
                ? data.progress * 0.1  // Parsing is 10% of total progress
                : 10 + (data.progress * 0.9);  // Saving is 90% of total progress
              
              setUploadProgress(Math.round(progress));
            } catch (e) {
              // Ignore parsing errors for incomplete chunks
              if (chunk.trim()) {
                console.error('Error parsing chunk:', e);
              }
            }
          }
        }
      });

      if (!response.data) {
        throw new Error('No response data received');
      }

    } catch (error) {
      console.error('Upload error:', error);
      handleError(error.response?.data?.message || error.message || 'Failed to upload dataset');
    }
  };

  const handleModeChange = (e) => {
    const newMode = e.target.checked ? 'json' : 'csv';
    setUploadMode(newMode);
    setFile(null);
    setFileError(null);
    resetUploadState();
  };

  if (uploadStats) {
    return (
      <div className={styles.modalOverlay}>
        <div className={`${styles.modal} ${styles.uploadModal}`}>
          <h3>Dataset Uploaded Successfully</h3>
          
          <div className={styles.statsContainer}>
            <div className={styles.statItem}>
              <label>Dataset Name:</label>
              <span>{uploadStats.dataset?.datasetName}</span>
            </div>
            <div className={styles.statItem}>
              <label>Total Records:</label>
              <span>{uploadStats.totalRecords}</span>
            </div>
            <div className={styles.statItem}>
              <label>Available Fields:</label>
              <div className={styles.keysList}>
                {uploadStats.keys.slice(0, showAllKeys ? undefined : 3).map((key, index) => (
                  <span key={index} className={styles.keyItem}>{key}</span>
                ))}
                {!showAllKeys && uploadStats.keys.length > 3 && (
                  <button 
                    className={styles.showMoreButton}
                    onClick={() => setShowAllKeys(true)}
                  >
                    +{uploadStats.keys.length - 3} more
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className={`${styles.modalFooter} justify-content-center`}>
            <button 
              onClick={() => {
                onUploadComplete();
                onClose();
              }}
              className={styles.okButton}
            >
              OK
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.modalOverlay}>
      <div className={`${styles.modal} ${styles.uploadModal}`}>
        <h3>Dataset</h3>
        
        <div className={styles.formGroup}>
          <input
            id="datasetName"
            type="text"
            value={datasetName}
            onChange={(e) => setDatasetName(e.target.value)}
            placeholder="Enter name"
          />
        </div>

        <div className={styles.inputModeSelector}>
          <label className={styles.toggleSwitch}>
            <input
              type="checkbox"
              checked={uploadMode === 'json'}
              onChange={handleModeChange}
            />
            <span className={styles.slider}>
              <span className={styles.csvLabel}>CSV</span>
              <span className={styles.jsonLabel}>JSON</span>
            </span>
          </label>
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="file">Upload File ({uploadMode.toUpperCase()}) :</label>
          <input
            id="file"
            type="file"
            accept={`.${uploadMode}`}
            className={styles.fileInput}
            onChange={handleFileChange}
          />
          <div className={styles.errorMessage}>{fileError}</div>
        </div>

        <div className={styles.uploadProgressWrapper}>
          {uploadProgress !== null && (
            <div className={styles.progressWrapper}>
              <div className={styles.progressContainer}>
                <div 
                  className={styles.progressBar} 
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
              <div className={styles.progressText}>
                Uploading Dataset: {uploadProgress}%
              </div>
            </div>
          )}
        </div>

        <div className={styles.modalFooter}>
          <button 
            onClick={onClose} 
            className={styles.cancelButton}
            disabled={uploadProgress !== null}
          >
            Cancel
          </button>
          <button 
            onClick={handleUpload}
            className={styles.saveButton}
            disabled={!datasetName || !file || uploadProgress !== null}
          >
            Upload
          </button>
        </div>
      </div>
    </div>
  );
};

export default UploadDatasetModal; 