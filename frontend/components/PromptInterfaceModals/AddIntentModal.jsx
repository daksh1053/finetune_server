import React, { useState, useEffect } from 'react';
import styles from './AddIntentModal.module.css';
import axios from '../../helpers/axiosInstance';
import { newAlert } from '../../slices/alertSlice';
import { useDispatch } from 'react-redux';
import { FaPlus, FaSpinner } from 'react-icons/fa6';

const AddIntentModal = ({ 
  onClose, 
  onSave, 
  datasets, 
  onUploadDataset,
  formData,
  onFormChange
}) => {
  const dispatch = useDispatch();
  const [intentName, setIntentName] = useState(formData.intentName);
  const [selectedDataset, setSelectedDataset] = useState(formData.selectedDataset || '');
  const [jsonInput, setJsonInput] = useState(formData.jsonInput);
  const [jsonError, setJsonError] = useState(null);
  const [errorLine, setErrorLine] = useState(null);
  const [joiValidator, setJoiValidator] = useState('');
  const [isGeneratingValidator, setIsGeneratingValidator] = useState(false);
  const [fGenerateValidatorStarted, setFGenerateValidatorStarted] = useState(null);
  const [hasValidJson, setHasValidJson] = useState(false);

  useEffect(() => {
    onFormChange({
      intentName,
      selectedDataset,
      jsonInput
    });
  }, [intentName, selectedDataset, jsonInput]);

  const validateJson = (input) => {
    try {
      const parsed = JSON.parse(input);
      const isValid = Object.keys(parsed)?.length > 0;
      setHasValidJson(isValid);
      setJsonError(null);
      setErrorLine(null);
      return true;
    } catch (error) {
      setHasValidJson(false);
      setJsonError(error.message);
      const lineMatch = error.message.match(/at line (\d+)/);
      if (lineMatch) {
        setErrorLine(parseInt(lineMatch[1]));
      } else {
        const posMatch = error.message.match(/at position (\d+)/);
        if (posMatch) {
          const pos = parseInt(posMatch[1]);
          const lines = input.slice(0, pos).split('\n');
          setErrorLine(lines.length);
        }
      }
      return false;
    }
  };

  const handleJsonChange = (e) => {
    const newValue = e.target.value;
    setJsonInput(newValue);
    validateJson(newValue);
  };

  const generateValidator = async () => {
    setIsGeneratingValidator(true);
    setFGenerateValidatorStarted(true);
    try {
      const response = await axios.post(
        `${process.env.REACT_APP_DATA_MASTER_BACK_END_DOMAIN}api/prompt-interface/generate-validator-for-target-json`,
        { targetJson: JSON.parse(jsonInput) }
      );
      
      if (response.status === 200) {
        setJoiValidator(response.data.validator);
      }
    } catch (error) {
      console.error('Error generating validator:', error);
      dispatch(newAlert({
        message: 'Error generating validator',
        type: 'error'
      }));
    } finally {
      setIsGeneratingValidator(false);
    }
  };

  const handleSave = () => {
    if (validateJson(jsonInput)) {
      const parsedJson = JSON.parse(jsonInput);
      if (!Object.keys(parsedJson)?.length) {
        setJsonError('JSON must contain at least one key-value pair');
        return;
      }
      onSave({ 
        intentName, 
        dataset: selectedDataset,
        targetJson: parsedJson,
        joiValidator
      });
      onClose();
    }
  };

  const handleScroll = (e) => {
    const lineNumbers = e.target.parentElement.querySelector(`.${styles.lineNumbers}`);
    if (lineNumbers) {
      lineNumbers.scrollTop = e.target.scrollTop;
    }
  };

  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modal}>
        <h2>Prompt Intent</h2>
        
        <div className={styles.formGroup}>
          {/* <label htmlFor="intentName">Prompt Intent:</label> */}
          <input
            id="intentName"
            type="text"
            value={intentName}
            onChange={(e) => setIntentName(e.target.value)}
            placeholder="Enter prompt intent"
          />
        </div>

        <div className={styles.formGroup}>
            <div className={styles.datasetContainer}>  
                <label htmlFor="dataset">Dataset:</label>
                <button 
                    className={styles.uploadDatasetButton}
                    onClick={onUploadDataset}
                >
                    <FaPlus />
                    <span>Add New</span>
                </button>
            </div>
          <select
            id="dataset"
            value={selectedDataset}
            onChange={(e) => setSelectedDataset(e.target.value)}
            // disabled={!datasets?.length}
          >
            {!selectedDataset && (
              <option value="" disabled>
                Select Dataset
              </option>
            )}
            {datasets?.length > 0 ? (
              datasets.map(dataset => (
                <option key={dataset._id} value={dataset._id}>
                  {dataset.datasetName}
                </option>
              ))
            ) : (
              <option value="" disabled>
                No Datasets Found
              </option>
            )}
          </select>
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="jsonEditor">Target JSON:</label>
          <pre className={styles.jsonEditorWrapper}>
            <div className={styles.lineNumbers}>
              {jsonInput.split('\n').map((_, i) => (
                <div 
                  key={i} 
                  className={`${styles.lineNumber} ${errorLine === i + 1 ? styles.errorLine : ''}`}
                >
                  {i + 1}
                </div>
              ))}
            </div>
            <textarea
              id="jsonEditor"
              className={`${styles.jsonEditor} ${jsonError ? styles.jsonError : ''}`}
              value={jsonInput}
              onChange={handleJsonChange}
              onScroll={handleScroll}
              spellCheck="false"
            />
          </pre>
          {/* {jsonError && ( */}
            <div className={styles.errorMessage}>
              {jsonError?.replace(/\n/g, ' ')}
            </div>
          {/* )} */}
        </div>

        <div className={styles.formGroup}>
          <div className={styles.validatorHeader}>
            <label>Joi Validator:</label>
            <button
              className={styles.generateButton}
              onClick={generateValidator}
              disabled={!hasValidJson || isGeneratingValidator}
            >
              <span className={styles.buttonContent}>
                {isGeneratingValidator ? (
                  <FaSpinner className={styles.spinner} />
                ) : (
                  'Generate Validator'
                )}
              </span>
            </button>
          </div>
          
          {(fGenerateValidatorStarted || joiValidator) && (
            <pre className={`${styles.jsonEditorWrapper} ${isGeneratingValidator ? styles.flickering : ''}`}>
              <div className={styles.lineNumbers}>
                {(joiValidator || '').split('\n').map((_, i) => (
                  <div key={i} className={styles.lineNumber}>
                    {i + 1}
                  </div>
                ))}
              </div>
              <textarea
                className={styles.jsonEditor}
                value={joiValidator}
                onChange={(e) => setJoiValidator(e.target.value)}
                onScroll={handleScroll}
                spellCheck="false"
                disabled={isGeneratingValidator}
              />
            </pre>
          )}
        </div>

        <div className={styles.modalFooter}>
          <button onClick={onClose} className={styles.cancelButton}>
            Cancel
          </button>
          <button 
            onClick={handleSave}
            className={styles.saveButton}
            disabled={!intentName || !selectedDataset || jsonError || !fGenerateValidatorStarted || !joiValidator}
          >
            Insert
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddIntentModal; 