import React, { useState, useEffect } from "react";
import {
  Container,
  Row,
  Col,
  Form,
  Table,
  Button,
  Modal,
  Spinner,
  Alert,
  Card,
} from "react-bootstrap";
import Select from "react-select";
import axios from "../../src/helpers/axiosInstance.js";

const FineTuningTaskDiv = ({
  selectedDataset,
  selectedPromptTemplate,
  selectedTaskType,
  selectedModel,
  selectedConfig,
}) => {
  console.log("\n\n\n\n\n\n")
  console.log("selectedModel", selectedModel);
  console.log("selectedDataset", selectedDataset);
  console.log("selectedPromptTemplate", selectedPromptTemplate);
  console.log("selectedTaskType", selectedTaskType);
  console.log("config", selectedConfig); 
  const [fineTuningTasks, setFineTuningTasks] = useState([]);
  const [selectedFineTuningTask, setSelectedFineTuningTask] = useState(null);
  const [newFineTuningTask, setNewFineTuningTask] = useState({});
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [finetuningFile, setFinetuningFile] = useState();
  const [finetuningFileOptions, setFinetuningFileOptions] = useState([]);
  const [maxRuntimeHours, setMaxRuntimeHours] = useState('');
  const [maxRuntimeMinutes, setMaxRuntimeMinutes] = useState('');

  // console.log(newFineTuningTask, "newFineTuningTask");
  const getFineTuningTasks = async (term) => {
    setLoading(true);
    try {
      const { data } = await axios.get(
        `get-finetuning-tasks?searchTerm=${term}`,
        { withCredentials: true }
      );
      // console.log(data);
      setFineTuningTasks(data);
      setLoading(false);
      setError("");
    } catch (err) {
      setError("Error fetching fine-tuning tasks.");
      setLoading(false);
    }
  };

  useEffect(() => {
    if (searchTerm) {
      getFineTuningTasks(searchTerm);
    }
  }, [searchTerm]);

  const handleSelectTask = (task) => {
    setSelectedFineTuningTask(task);
    setSearchTerm(task.finetuningFile.file);
    setFinetuningFile({
      value: task.finetuningFile._id,
      label: task.finetuningFile.file,
    });
    setIsSearching(false);
  };

  const handleAddNewTask = () => {
    setNewFineTuningTask({
      dataset: selectedDataset,
      promptTemplate: selectedPromptTemplate,
      taskType: selectedTaskType,
      model: selectedModel,
      ...selectedFineTuningTask
    });
    setShowModal(true);
  };

  const handleSaveTask = async () => {
    setLoading(true);
    console.log("handleSaveTask called");

    try {
      const maxRuntime = parseInt(maxRuntimeHours || 0) * 60 + parseInt(maxRuntimeMinutes || 0);

      // Parse config safely
      let parsedConfig = {};
      console.log("selectedConfig:", selectedConfig);
      console.log("selectedConfig type:", typeof selectedConfig);

      if (selectedConfig) {
        if (typeof selectedConfig === 'string') {
          try {
            parsedConfig = JSON.parse(selectedConfig);
            console.log("Successfully parsed config:", parsedConfig);
          } catch (parseError) {
            console.error("Failed to parse selectedConfig:", parseError);
            console.error("selectedConfig value:", selectedConfig);
            setError("Invalid JSON in config");
            setLoading(false);
            return;
          }
        } else if (typeof selectedConfig === 'object') {
          parsedConfig = selectedConfig;
          console.log("Config is already an object:", parsedConfig);
        }
      }

      const payload = {
        id: finetuningFile?.value,
        dataset: selectedDataset?._id,
        model: selectedModel?._id,
        taskType: selectedTaskType?._id,
        promptTemplate: selectedPromptTemplate?._id,
        finetuningFile: finetuningFile?.value,
        type: newFineTuningTask.type || 'finetuning',
        priority: parseInt(newFineTuningTask.priority) || 1,
        maxRuntime: maxRuntime || undefined,
        config: parsedConfig
      };
      console.log("payload:", payload);

      const { data } = await axios.post(
        "upsert-finetuning-task",
        payload,
        { withCredentials: true }
      );
      console.log("Response data:", data);

      if (data.success) {
        const parsedConfig = typeof data.data.config === 'string' ?
          JSON.parse(data.data.config) :
          data.data.config;

        setSelectedFineTuningTask({
          ...data.data,
          config: parsedConfig
        });
        setShowModal(false);
        setLoading(false);
        setError("");
      } else {
        throw new Error(data.message);
      }
    } catch (err) {
      console.error("Error in handleSaveTask:", err);
      console.error("Error details:", err.message, err.response?.data);
      setError(`Error saving fine-tuning task: ${err.message}`);
      setLoading(false);
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setNewFineTuningTask({});
  };

  const handleInputChange = (field, value) => {
    if (field === "fClassificationHead" || field === "quantization") {
      setNewFineTuningTask((prev) => ({
        ...newFineTuningTask,
        config: { ...prev.config, [field]: value },
      }));
    } else {
      setNewFineTuningTask({ ...newFineTuningTask, [field]: value });
      // Clear file selection when type changes
      if (field === "type") {
        setFinetuningFile(null);
        setFinetuningFileOptions([]);
      }
    }
  };

  const [showModal, setShowModal] = useState(false);

  const renderCell = (value) => (value ? value : "N/A");

  const handleSelectChange = (name, selectedOption) => {
    setNewFineTuningTask((prevState) => {
      if (name === "finetuningFile") {
        return {
          ...prevState,
          [name]: { _id: selectedOption.value, file: selectedOption.label },
        };
      }
      return prevState;
    });
  };

  const getFileApi = async (inputValue) => {
    try {
      const response = await axios.get(
        `get-file?search=${inputValue}&type=${newFineTuningTask.type || 'finetuning'}`,
        { withCredentials: true }
      );
      // Ensure we always set an array
      const files = response.data || [];
      setFinetuningFileOptions(
        files.map((file) => ({ value: file._id, label: file.file }))
      );
    } catch (error) {
      console.error("Error fetching data processing files:", error);
      setFinetuningFileOptions([]); // Set empty array on error
      setError("Error fetching fine-tuning files");
    }
  };

  const fetchFinetuningFiles = (inputValue) => {
    getFileApi(inputValue);
  };

  const handleFinetuningFileFocus = () => {
    getFileApi("");
  };

  return (
    <div style={{ marginBottom: "100px" }}>
      {error && (
        <div
          style={{
            position: "fixed",
            top: "10px",
            right: "10px",
            zIndex: 1050,
          }}
        >
          <Alert variant="danger">{error}</Alert>
        </div>
      )}
      <Row className="my-3">
        <label className="mb-1 fw-semibold">Finetuning Task</label>
        <Col>
          <Form.Control
            type="text"
            placeholder="Search Fine-Tuning Tasks"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setIsSearching(true);
            }}
            style={{
              backgroundColor: selectedFineTuningTask ? "#e8ecef" : "#f0f8ff",
              color: selectedFineTuningTask ? "#6d757d" : "#000000",
            }}
          />
          {loading && <Spinner animation="border" />}
        </Col>
      </Row>

      {searchTerm && isSearching && (
        <Row>
          <Col>
            <Table striped bordered>
              <thead>
                <tr>
                  <th>File Name</th>
                  <th>Type</th>
                  <th>Dataset</th>
                  <th>Model</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Created At</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {fineTuningTasks.length ? (
                  fineTuningTasks.map((task) => (
                    <tr key={task._id}>
                      <td>{renderCell(task.finetuningFile?.file)}</td>
                      <td>{renderCell(task.type)}</td>
                      <td>{renderCell(task.dataset?.datasetName)}</td>
                      <td>{renderCell(task.model?.modelName)}</td>
                      <td>{renderCell(task.priority)}</td>
                      <td>{renderCell(task.status)}</td>
                      <td>{new Date(task.createdAt).toLocaleDateString()}</td>
                      <td>
                        <Button onClick={() => handleSelectTask(task)}>Select</Button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="8">No tasks found</td>
                  </tr>
                )}
              </tbody>
            </Table>
          </Col>
        </Row>
      )}
      <Button onClick={handleAddNewTask}>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width={25}
          height={25}
          fill="currentColor"
          className={`bi bi-plus`}
          viewBox="0 0 16 16"
        >
          <path d="M8 4a.5.5 0 0 1 .5.5v3h3a.5.5 0 0 1 0 1h-3v3a.5.5 0 0 1-1 0v-3h-3a.5.5 0 0 1 0-1h3v-3A.5.5 0 0 1 8 4z" />
        </svg>
        <span style={{ position: "relative", top: "1px" }}>
          Add New Fine-Tuning Task
        </span>
      </Button>

      {selectedFineTuningTask && (
        <Row className="my-3">
          <Col>
            <Card className="p-2">
              <Card.Body style={{ maxHeight: "450px", overflowY: "auto" }}>
                <Card.Title>
                  <strong>Selected Fine-Tuning Task</strong>
                </Card.Title>
                <Card.Text style={{ paddingLeft: "15px" }}>
                  <strong>File Name:</strong>{" "}
                  {renderCell(selectedFineTuningTask.finetuningFile?.file)}
                </Card.Text>
                <Card.Text style={{ paddingLeft: "15px" }}>
                  <strong>Type:</strong> {renderCell(selectedFineTuningTask.type)}
                </Card.Text>
                <Card.Text style={{ paddingLeft: "15px" }}>
                  <strong>Priority:</strong>{" "}
                  {renderCell(selectedFineTuningTask.priority)}
                </Card.Text>
                <Card.Text style={{ paddingLeft: "15px" }}>
                  <strong>Dataset:</strong>{" "}
                  {renderCell(selectedFineTuningTask.dataset?.datasetName)}
                </Card.Text>
                <Card.Text style={{ paddingLeft: "15px" }}>
                  <strong>Model:</strong>{" "}
                  {renderCell(selectedFineTuningTask.model?.modelName)}
                </Card.Text>
                <Card.Text style={{ paddingLeft: "15px" }}>
                  <strong>Model By:</strong>{" "}
                  {renderCell(selectedFineTuningTask.model?.modelBy)}
                </Card.Text>
                <Card.Text style={{ paddingLeft: "15px" }}>
                  <strong>Model HF URL:</strong>{" "}
                  {renderCell(selectedFineTuningTask.model?.modelHfUrl)}
                </Card.Text>
                <Card.Text style={{ paddingLeft: "15px" }}>
                  <strong>Context Window:</strong>{" "}
                  {renderCell(selectedFineTuningTask.model?.contextWindow)}
                </Card.Text>
                <Card.Text style={{ paddingLeft: "15px" }}>
                  <strong>Instruction Tuned:</strong>{" "}
                  {selectedFineTuningTask.model?.fInstructionTuned ? "Yes" : "No"}
                </Card.Text>
                <Card.Text style={{ paddingLeft: "15px" }}>
                  <strong>Prompt Template:</strong>{" "}
                  {renderCell(selectedFineTuningTask.promptTemplate?.name)}
                </Card.Text>
                <Card.Text style={{ paddingLeft: "15px" }}>
                  <strong>Prompt:</strong>{" "}
                  {renderCell(selectedFineTuningTask.promptTemplate?.promptTemplate)}
                </Card.Text>
                <Card.Text style={{ paddingLeft: "15px" }}>
                  <strong>Config:</strong>{" "}
                  {selectedFineTuningTask.config ? 
                    JSON.stringify(selectedFineTuningTask.config, null, 2) : 
                    "N/A"}
                </Card.Text>
                <Card.Text style={{ paddingLeft: "15px" }}>
                  <strong>Created At:</strong>{" "}
                  {new Date(selectedFineTuningTask.createdAt).toLocaleDateString()}
                </Card.Text>
              </Card.Body>
            </Card>
          </Col>
        </Row>
      )}

      <Modal show={showModal} onHide={handleCloseModal} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>New FineTuning Task Modal</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Priority</Form.Label>
              <Form.Control
                as="select"
                value={newFineTuningTask.priority || ""}
                onChange={(e) => handleInputChange("priority", e.target.value)}
              >
                <option value="">Select Priority</option>
                {[1, 2, 3, 4, 5].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </Form.Control>
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>Type</Form.Label>
              <Form.Control
                as="select"
                value={newFineTuningTask.type || ""}
                onChange={(e) => handleInputChange("type", e.target.value)}
              >
                <option value="">Select Type</option>
                <option value="finetuning">Fine-tuning</option>
                <option value="inference">Inference</option>
              </Form.Control>
            </Form.Group>

            <Form.Group controlId="finetuningFile">
              <Form.Label>Fine tuning File</Form.Label>
              <Select
                name="finetuningFile"
                value={finetuningFile}
                onChange={(selectedOption) => {
                  handleSelectChange("finetuningFile", selectedOption);
                  setFinetuningFile(selectedOption);
                }}
                onInputChange={fetchFinetuningFiles}
                options={finetuningFileOptions}
                onFocus={handleFinetuningFileFocus}
                placeholder="Select or search a fine tuning file"
              />
            </Form.Group>
            <br></br>
            {/* <Form.Group className="mb-3">
              <Form.Label>Quantization</Form.Label>
              <Form.Control
                as="select"
                value={newFineTuningTask.config?.quantization || ""}
                onChange={(e) =>
                  handleInputChange("quantization", e.target.value)
                }
              >
                <option value="">Select Quantization</option>
                <option value="4-bit">4-bit</option>
                <option value="8-bit">8-bit</option>
              </Form.Control>
            </Form.Group> */}
            {/* <Form.Group className="mb-3">
              <Form.Check
                type="checkbox"
                label="Classification Head"
                checked={
                  newFineTuningTask?.config?.fClassificationHead || false
                }
                onChange={(e) =>
                  handleInputChange("fClassificationHead", e.target.checked)
                }
              />
            </Form.Group> */}
            <Form.Group className="mb-3">
              <Form.Label>Max Runtime</Form.Label>
              <Row>
                <Col>
                  <Form.Control
                    type="number"
                    min="0"
                    placeholder="Hours"
                    value={maxRuntimeHours}
                    onChange={(e) => setMaxRuntimeHours(e.target.value)}
                  />
                </Col>
                <Col>
                  <Form.Control
                    type="number"
                    min="0"
                    max="59"
                    placeholder="Minutes"
                    value={maxRuntimeMinutes}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '' || (parseInt(val) >= 0 && parseInt(val) <= 59)) {
                        setMaxRuntimeMinutes(val);
                      }
                    }}
                  />
                </Col>
              </Row>
              <Form.Text className="text-muted">
                Specify the maximum runtime for this task (optional)
              </Form.Text>
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseModal}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSaveTask} disabled={loading}>
            Save
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default FineTuningTaskDiv;
