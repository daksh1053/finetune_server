import React, { useEffect, useState } from 'react';
import { Modal, Button, Form } from 'react-bootstrap';
import styles from './GroundTruthModal.module.css';
import JsonEditor from '../JsonEditor/JsonEditor';
import PropTypes from 'prop-types';

const GroundTruthModal = ({ 
  show, 
  onHide, 
  onSave,
  initialValue = '',
  majorityVote = null,
  recordId
}) => {
  const [inputMode, setInputMode] = useState('text');
  const [value, setValue] = useState(initialValue);
  const [jsonError, setJsonError] = useState(null);
  const [errorLine, setErrorLine] = useState(null);
  const [useMajorityVote, setUseMajorityVote] = useState(false);

  const handleEditorChange = (e) => {
    setValue(e.target.value);
    if (e.error) {
      setJsonError(e.error);
      setErrorLine(e.errorLine);
    } else {
      setJsonError(null);
      setErrorLine(null);
    }
  };

  const handleSave = () => {
    if (!jsonError) {
      const groundTruth = inputMode === 'json' ? JSON.parse(value) : value;
      onSave({ 
        recordId,
        groundTruth,
      });
      onHide();
    }
  };

  const handleModeChange = (e) => {
    const newMode = e.target.checked ? 'json' : 'text';
    setInputMode(newMode);
    if(!value || value === '{\n    \n}') {
      if(newMode === 'json') {
        setValue('{\n    \n}');
      } else {
        setValue('');
      }
    }
    setJsonError(null);
    setErrorLine(null);
  };

  const handleMajorityVoteChange = (e) => {
    setUseMajorityVote(e.target.checked);
    if (e.target.checked && majorityVote) {
      const newValue = typeof majorityVote === 'object' 
        ? JSON.stringify(majorityVote, null, 2)
        : majorityVote;
      setValue(newValue);
    }
  };

  // useEffect(() => {
  //   if (inputMode === 'json') {
  //     if (initialValue) {
  //       setValue(JSON.stringify(initialValue, null, 2));
  //     } else {
  //       setValue('{\n  \n}');
  //     }
  //   } else {
  //     setValue(initialValue);
  //   }
  // }, [inputMode, initialValue]);

  return (
    <Modal show={show}>
      <Modal.Header >
        <Modal.Title>Edit Ground Truth</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div className={styles.inputModeSelector}>
          <label className={styles.toggleSwitch}>
            <input
              type="checkbox"
              checked={inputMode === 'json'}
              onChange={handleModeChange}
            />
            <span className={styles.slider}>
              <span className={styles.textLabel}>Text</span>
              <span className={styles.jsonLabel}>JSON</span>
            </span>
          </label>
        </div>

        <JsonEditor
          value={value}
          onChange={handleEditorChange}
          error={jsonError}
          errorLine={errorLine}
          height="150px"
          placeholder={inputMode === 'json' 
            ? '{\n    "key": "value"\n}'
            : 'Enter ground truth...'
          }
          validateJson={inputMode === 'json'}
        />

        {majorityVote && (
          <Form.Check
            type="checkbox"
            label="Use majority vote as ground truth"
            checked={useMajorityVote}
            onChange={handleMajorityVoteChange}
            className={styles.majorityVoteCheck}
          />
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>
          Close
        </Button>
        <Button 
          variant="primary" 
          onClick={handleSave}
          disabled={inputMode === 'json' && jsonError}
        >
          Update
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

GroundTruthModal.propTypes = {
  show: PropTypes.bool.isRequired,
  onHide: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
  initialValue: PropTypes.string,
  majorityVote: PropTypes.any,
  recordId: PropTypes.string.isRequired
};

export default GroundTruthModal; 