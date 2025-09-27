/* eslint-disable react/prop-types */
import React, { useState, useEffect } from "react";
import { Form, Alert, Button, Modal } from "react-bootstrap";

const ConfigDiv = ({ selectedConfig, setSelectedConfig }) => {
  const [config, setConfig] = useState("");
  const [isValidJson, setIsValidJson] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [validationWarnings, setValidationWarnings] = useState([]);
  const [validationMode, setValidationMode] = useState("finetuneConfigs"); // changed to "inferenceConfigs"

  const finetuneRequiredFields = [
    "sequence_len",
    "adapter",
    "lora_r",
    "lora_alpha",
    "gradient_accumulation_step",
    "micro_batch_size",
    "num_epochs",
    "lr_scheduler",
    "learning_rate",
    "train_on_input",
    "warmup_step",
    "max_steps",
    "special_tokens"
  ];

  const inferenceRequiredFields = [
    "use_lora_adapter",
    "use_quantised",
    "is_instruction_tuned",
    "lora_repository_id",
    "lora_rank",
    "max_sequence_length",
    "max_tokens",
    "temperature"
  ];

  const defaultFinetuneConfig = {
    sequence_len: "",
    adapter: "",
    lora_r: "",
    lora_alpha: "",
    gradient_accumulation_step: "",
    micro_batch_size: "",
    num_epochs: "",
    lr_scheduler: "",
    learning_rate: "",
    train_on_input: "",
    warmup_step: "",
    max_steps: "",
    special_tokens: ""
  };

  const defaultInferenceConfig = {
    use_lora_adapter: false,
    use_quantised: false,
    is_instruction_tuned: false,
    lora_repository_id: "",
    lora_rank: -1,
    max_sequence_length: 2048,
    max_tokens: 200,
    temperature: 0.7
  };

  const validateJson = (json) => {
    try {
      const parsed = JSON.parse(json);
      
      const requiredFields = validationMode === "finetuneConfigs" 
        ? finetuneRequiredFields 
        : inferenceRequiredFields;
      
      // Check for missing fields but only set as warnings
      const missingFields = requiredFields.filter(field => !(field in parsed));
      if (missingFields.length > 0) {
        setValidationWarnings([`Missing recommended fields: ${missingFields.join(", ")}`]);
      } else {
        setValidationWarnings([]);
      }
      
      return true;
    } catch (error) {
      setValidationWarnings(["Invalid JSON format"]);
      return false;
    }
  };

  const handleInputChange = (e) => {
    const value = e.target.value;
    setConfig(value);
    setIsValidJson(validateJson(value));
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const content = e.target.result;
        // Clear the file input value so the same file can be uploaded again
        document.getElementById('fileInput').value = '';
        setConfig(content);
        setIsValidJson(validateJson(content));
        if (validateJson(content)) {
          setSelectedConfig(content);
        }
      };
      reader.readAsText(file);
    }
  };

  const handleDownloadConfig = () => {
    if (!config || !isValidJson) return;
    
    const blob = new Blob([config], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'config.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleUseDefault = () => {
    const defaultConfig = validationMode === "finetuneConfigs" 
      ? defaultFinetuneConfig 
      : defaultInferenceConfig;
    const formattedConfig = JSON.stringify(defaultConfig, null, 2);
    setConfig(formattedConfig);
    setIsValidJson(true);
    setValidationWarnings([]);
    setSelectedConfig(formattedConfig);
  };

  const handleBlur = () => {
    if (config === "") return;
    if (!isValidJson) return;

    const parsedConfig = JSON.parse(config);
    const formattedConfig = JSON.stringify(parsedConfig, null, 2);
    setConfig(formattedConfig);
    setSelectedConfig(formattedConfig);
  };

  const toggleValidationMode = () => {
    const newMode = validationMode === "finetuneConfigs" ? "inferenceConfigs" : "finetuneConfigs";
    setValidationMode(newMode);
    // Clear the current config when switching modes
    setConfig("");
    setValidationWarnings([]);
    setSelectedConfig("");
  };

  useEffect(() => {
    if (selectedConfig) {
      setConfig(selectedConfig);
    }
  }, [selectedConfig]);

  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-2 mt-3">
        <label className="fw-semibold">Config</label>
        <div>
          <Button variant="outline-secondary" size="sm" className="me-2" onClick={handleUseDefault}>
            Use {validationMode === "finetuneConfigs" ? "Finetune" : "Inference"} Template
          </Button>
          <Form.Control
            type="file"
            accept=".json"
            onChange={handleFileUpload}
            style={{ display: 'none' }}
            id="fileInput"
          />
          <Button 
            variant="outline-secondary" 
            size="sm" 
            className="me-2"
            onClick={() => document.getElementById('fileInput').click()}
          >
            Upload JSON
          </Button>
          <Button 
            variant="outline-secondary"
            size="sm"
            className="me-2"
            onClick={handleDownloadConfig}
            disabled={!config || !isValidJson}
          >
            Download JSON
          </Button>
          <Button 
            variant={validationMode === "finetuneConfigs" ? "primary" : "secondary"}
            size="sm"
            className="me-2"
            onClick={toggleValidationMode}
          >
            {validationMode === "finetuneConfigs" ? "Finetune Validation" : "Inference Validation"}
          </Button>
          <Button 
            variant="outline-primary" 
            size="sm"
            onClick={() => setShowModal(true)}
          >
            Edit in Large Window
          </Button>
        </div>
      </div>

      <Form>
        <Form.Group controlId="configTextarea">
          <Form.Control
            as="textarea"
            rows={8}
            value={config}
            onChange={handleInputChange}
            onBlur={handleBlur}
            placeholder="Enter JSON config"
            isInvalid={!isValidJson}
            style={{ fontFamily: "monospace" }}
          />
          {validationWarnings.map((warning, index) => (
            <Alert key={index} variant="warning" className="mt-2">
              {warning}
            </Alert>
          ))}
        </Form.Group>
      </Form>

      <Modal
        show={showModal}
        onHide={() => setShowModal(false)}
        size="lg"
        dialogClassName="modal-90w"
      >
        <Modal.Header closeButton>
          <Modal.Title>Edit Configuration</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form.Control
            as="textarea"
            rows={20}
            value={config}
            onChange={handleInputChange}
            onBlur={handleBlur}
            placeholder="Enter JSON config"
            isInvalid={!isValidJson}
            style={{ fontFamily: "monospace" }}
          />
          {validationWarnings.map((warning, index) => (
            <Alert key={index} variant="warning" className="mt-2">
              {warning}
            </Alert>
          ))}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModal(false)}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default ConfigDiv;
