/* eslint-disable react/prop-types */
import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Button,
  Form,
  Modal,
  Table,
  Alert,
  Container,
  Card,
} from "react-bootstrap";
import Select from "react-select";
import axios from "../../src/helpers/axiosInstance.js";
import { debounce } from "lodash";
import "./DataSet.css";

const DatasetDiv = ({ selectedDataset, setSelectedDataset }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [datasets, setDatasets] = useState([]);
  // const [selectedDataset, setSelectedDataset] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [newDataset, setNewDataset] = useState({
    rawHfNameOrS3Url: "",
    targetValSelection: "",
    targetTestSelection: "",
    addInputVariables: [],
    addOutputVariables: [],
    taskTypes: [],
  });
  const [taskTypeOptions, setTaskTypeOptions] = useState([]);
  const [notification, setNotification] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [jsonParseError, setJsonParseError] = useState(false);
  const [targetTestSelection, setTargetTestSelection] = useState(null);
  const [targetValSelection, setTargetValSelection] = useState(null);
  const [datasetName, setDatasetName] = useState(null);
  const [addInputVariables, setAddInputVariables] = useState([]);
  const [addOutputVariables, setAddOutputVariables] = useState([]);

  const [rawHfNameOrS3Url, setRawHfNameOrS3Url] = useState(null);
  const [selectedTaskTypeOptions, setSelectedTaskTypeOptions] = useState([]);
  const [isInstructionTuned, setIsInstructionTuned] = useState(null);
  const [inputColumn, setInputColumn] = useState(null);
  const [outputColumn, setOutputColumn] = useState(null);
  const [instructionColumn, setInstructionColumn] = useState(null);
  const [userRoleName, setUserRoleName] = useState(null);
  const [assistantRoleName, setAssistantRoleName] = useState(null);

  // Add these new state variables after the existing useState declarations
  const [fieldMessages, setFieldMessages] = useState(null);
  const [messageFieldRole, setMessageFieldRole] = useState(null);
  const [messageFieldContent, setMessageFieldContent] = useState(null);
  const [systemRoleName, setSystemRoleName] = useState(null);

  const [inputVariablesText, setInputVariablesText] = useState("");
  const [outputVariablesText, setOutputVariablesText] = useState("");

  // Debounce the search function
  const fetchDatasets = useCallback(
    debounce(async (term) => {
      if (term) {
        setIsSearching(true); // Start searching
        try {
          const response = await axios.get(
            `get-datasets?search=${term}`,
            { withCredentials: true }
          );
          setDatasets(response.data);
        } catch (error) {
          console.error("Error fetching datasets:", error);
        } finally {
          setIsSearching(false); // Done searching
        }
      } else {
        setDatasets([]); // Clear datasets when search term is empty
        setIsSearching(false); // Done searching
      }
    }, 500),
    []
  );

  useEffect(() => {
    fetchDatasets(searchTerm);
  }, [searchTerm, fetchDatasets]);

  // console.log("dataset", datasets);

  const handleDatasetSelect = (dataset) => {
    setSelectedDataset(dataset);
    setNewDataset({
      _id: dataset._id,
      datasetName: dataset.datasetName,
      rawHfNameOrS3Url: dataset.rawHfNameOrS3Url,
      targetValSelection: dataset.targetValSelection, 
      targetTestSelection: dataset.targetTestSelection,
      addInputVariables: dataset.addInputVariables || [],
      addOutputVariables: dataset.addOutputVariables || [],
      taskTypes: dataset.taskTypes,
      isInstructionTuned: dataset.isInstructionTuned || false,
      inputColumn: dataset.inputColumn || null,
      outputColumn: dataset.outputColumn || null,
      instructionColumn: dataset.instructionColumn || null,
      userRoleName: dataset.userRoleName || null,
      assistantRoleName: dataset.assistantRoleName || null,
      fieldMessages: dataset.fieldMessages || null,
      messageFieldRole: dataset.messageFieldRole || null,
      messageFieldContent: dataset.messageFieldContent || null,
      systemRoleName: dataset.systemRoleName || null,
    });
    setAddInputVariables(dataset.addInputVariables || []);
    setAddOutputVariables(dataset.addOutputVariables || []);
    setInputVariablesText((dataset.addInputVariables || []).join(', '));
    setOutputVariablesText((dataset.addOutputVariables || []).join(', '));
    setTargetTestSelection(dataset.targetTestSelection);
    setTargetValSelection(dataset.targetValSelection);
    setDatasetName(dataset.datasetName);
    setSelectedTaskTypeOptions(
      dataset?.taskTypes?.map((t) => ({ value: t._id, label: t.taskTypeName }))
    );
    setRawHfNameOrS3Url(dataset.rawHfNameOrS3Url);
    setSearchTerm(dataset.datasetName);
    setIsInstructionTuned(dataset.isInstructionTuned || false);
    setInputColumn(dataset.inputColumn || null);
    setOutputColumn(dataset.outputColumn || null);
    setInstructionColumn(dataset.instructionColumn || null);
    setUserRoleName(dataset.userRoleName || null);
    setAssistantRoleName(dataset.assistantRoleName || null);
    setFieldMessages(dataset.fieldMessages || null);
    setMessageFieldRole(dataset.messageFieldRole || null);
    setMessageFieldContent(dataset.messageFieldContent || null);
    setSystemRoleName(dataset.systemRoleName || null);
  };

  const handleNewDatasetModal = () => {
    setShowModal(true);
  };

  const handleModalClose = () => {
    setShowModal(false);
  };
  // console.log(newDataset);

  const handleSelectChange = (name, selectedOption) => {
    setNewDataset((prevState) => {
      if (name === "taskTypes") {
        return {
          ...prevState,
          [name]: selectedOption.map((option) => ({
            _id: option.value,
            taskTypeName: option.label,
          })),
        };
      }
      return prevState;
    });
  };

  const handleDatasetUpsert = async () => {
    try {
      const payload = {
        ...newDataset,
        datasetName: datasetName,
        taskTypes: newDataset?.taskTypes?.map((t) => t?._id),
        addInputVariables: addInputVariables,
        addOutputVariables: addOutputVariables,
      };
      
      if (payload._id === null) {
        delete payload._id;
      }

      const { data } = await axios.post(
        "upsert-data-processing",
        { dataset: payload },
        { withCredentials: true }
      );
      if (data && data.success) {
        setSelectedDataset({ ...newDataset, _id: data.dataset._id });
        setNewDataset({ ...newDataset, _id: data.dataset._id });
        setSearchTerm(newDataset.datasetName);
        handleModalClose();
        setNotification("Dataset upserted successfully.");
      } else {
        setNotification("Dataset upsert failed.");
      }
    } catch (error) {
      console.error("Error upserting dataset:", error);
      setNotification(error.toString());
    } finally {
      setTimeout(() => {
        setNotification(null);
      }, 3000);
    }
  };

  const getTaskTypes = async (inputValue) => {
    try {
      const response = await axios.get(
        `get-task-types?search=${inputValue}&fParent=${true}`,
        { withCredentials: true }
      );
      setTaskTypeOptions(
        response.data.map((taskType) => ({
          value: taskType._id,
          label: taskType.taskTypeName,
        }))
      );
    } catch (error) {
      console.error("Error fetching task types:", error);
    }
  };

  const fetchTaskTypes = (inputValue) => {
    if (inputValue !== " ") {
      getTaskTypes(inputValue);
    }
  };

  const handleTaskTypeFocus = () => {
    getTaskTypes("");
  };

  const noResultsMessage = searchTerm && datasets.length === 0 && !isSearching;

  const handleDataSearchChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    setSelectedDataset(null); // Clear selected dataset when searching
  };

  const formatAdditionalInfo = (info) => {
    if (!info) return "N/A";
    try {
      // If info is a string that starts with '{', assume it's a JSON string
      const jsonObj = typeof info === 'string' && info.trim().startsWith('{') 
        ? JSON.parse(info)
        : info;
      
      // Pretty print the JSON object
      return JSON.stringify(jsonObj, null, 2);
    } catch (error) {
      console.error("Error formatting additional info:", error);
      return "Invalid JSON";
    }
  };

  const formatCounts = (counts) => {
    return counts
      ? `{ Train: ${counts.train}, Test: ${counts.test}, Val: ${counts.val}, Discarded: ${counts.discarded} }`
      : "N/A";
  };

  const getDatasetId = async (params) => {
    try {
      // console.log(params, params);
      // Make the API call to get the dataset ID
      const response = await axios.get(
        "get-dataset-id",
        { params, withCredentials: true } // Pass params as query parameters,
      );

      // Check if the response is empty or contains a valid ID
      if (response.data && response.data.datasetId) {
        return response.data.datasetId; // Return the ID if available
      } else {
        return null; // Return null if no ID is found
      }
    } catch (error) {
      console.error("Error fetching dataset ID:", error);
      return null; // Return null in case of error
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;

    // Add validation for percentage/string inputs
    if (name === "targetValSelection" || name === "targetTestSelection") {
      // Allow either a number between 0-100 or specific strings
      const isValidPercentage = !isNaN(value) && value >= 0 && value <= 100;
      const isValidString = ["train", "test", "val"].includes(value.toLowerCase());
      
      if (!isValidPercentage && !isValidString && value !== "") {
        setNotification(`Invalid input. Please enter a percentage (0-100) or 'train'/'test'/'val'`);
        setTimeout(() => setNotification(null), 3000);
        return;
      }
    }

    // Handle checkbox for isInstructionTuned
    if (name === "isInstructionTuned") {
      const isChecked = e.target.checked;
      setIsInstructionTuned(isChecked);
      
      // Clear the appropriate input fields based on checkbox state
      if (isChecked) {
        setInputColumn(null);
        setOutputColumn(null);
        setInstructionColumn(null);
        setAddInputVariables([]);
        setAddOutputVariables([]);
        setInputVariablesText("");
        setOutputVariablesText("");
      } else {
        setUserRoleName(null);
        setAssistantRoleName(null);
        setSystemRoleName(null);
        setFieldMessages(null);
        setMessageFieldContent(null);
        setMessageFieldRole(null);
      }

      setNewDataset(prev => ({
        ...prev,
        isInstructionTuned: isChecked,
        inputColumn: isChecked ? null : prev.inputColumn,
        outputColumn: isChecked ? null : prev.outputColumn,
        instructionColumn: isChecked ? null : prev.instructionColumn,
        addInputVariables: isChecked ? [] : prev.addInputVariables,
        addOutputVariables: isChecked ? [] : prev.addOutputVariables,
        userRoleName: isChecked ? prev.userRoleName : null,
        assistantRoleName: isChecked ? prev.assistantRoleName : null,
        systemRoleName: isChecked ? prev.systemRoleName : null,
        fieldMessages: isChecked ? prev.fieldMessages : null,
        messageFieldContent: isChecked ? prev.messageFieldContent : null,
        messageFieldRole: isChecked ? prev.messageFieldRole : null,
      }));
      return;
    }

    // For all other inputs, update the dataset
    if (name === "datasetName") {
      setDatasetName(value);
      if (!selectedDataset) {
        // Only fetch ID for new datasets
        getDatasetId({ datasetName: value }).then((id) => {
          setNewDataset(prev => ({
            ...prev,
            _id: id,
            datasetName: value,
          }));
        });
      } else {
        // For existing datasets, keep the current ID
        setNewDataset(prev => ({
          ...prev,
          datasetName: value,
        }));
      }
    } else {
      // For other fields, update both the individual state and newDataset
      setNewDataset(prev => ({
        ...prev,
        [name]: value,
      }));

      // Update corresponding state variables
      switch(name) {
        case "targetValSelection":
          setTargetValSelection(value);
          break;
        case "targetTestSelection":
          setTargetTestSelection(value);
          break;
        case "rawHfNameOrS3Url":
          setRawHfNameOrS3Url(value);
          break;
        case "inputColumn":
          setInputColumn(value);
          break;
        case "outputColumn":
          setOutputColumn(value);
          break;
        case "instructionColumn":
          setInstructionColumn(value);
          break;
        case "userRoleName":
          setUserRoleName(value);
          break;
        case "assistantRoleName":
          setAssistantRoleName(value);
          break;
        case "systemRoleName":
          setSystemRoleName(value);
          break;
        case "fieldMessages":
          setFieldMessages(value);
          break;
        case "messageFieldContent":
          setMessageFieldContent(value);
          break;
        case "messageFieldRole":
          setMessageFieldRole(value);
          break;
      }
    }
  };

  const handleVariableChange = (type, value) => {
    // Split the input by commas and trim whitespace
    const variables = value.split(',').map(v => v.trim()).filter(v => v);
    
    // Update both the individual state and newDataset state
    if (type === 'input') {
      setInputVariablesText(value); 
      setAddInputVariables(variables);
      setNewDataset(prev => ({
        ...prev,
        addInputVariables: variables,
        // If this is a base model, ensure these fields are properly set
        inputColumn: prev.inputColumn,
        outputColumn: prev.outputColumn,
        instructionColumn: prev.instructionColumn
      }));
    } else {
      setOutputVariablesText(value);
      setAddOutputVariables(variables);
      setNewDataset(prev => ({
        ...prev,
        addOutputVariables: variables,
        // If this is a base model, ensure these fields are properly set
        inputColumn: prev.inputColumn,
        outputColumn: prev.outputColumn,
        instructionColumn: prev.instructionColumn
      }));
    }
  };

  return (
    <div>
      {notification && (
        <div
          style={{
            position: "fixed",
            top: "10px",
            right: "10px",
            zIndex: 1050,
          }}
        >
          <Alert variant="info">{notification}</Alert>
        </div>
      )}
      {selectedDataset && (
        <div className="mt-3">
          <h4>Selected Dataset</h4>
          <Card>
            <Card.Body>
              <div>
                <strong>Dataset Name:</strong> {selectedDataset.datasetName}
              </div>
              <div>
                <strong>Raw HF Name or S3 URL:</strong> {selectedDataset.rawHfNameOrS3Url}
              </div>
              <div>
                <strong>Target Val Selection:</strong> {selectedDataset.targetValSelection}
              </div>
              <div>
                <strong>Target Test Selection:</strong> {selectedDataset.targetTestSelection}
              </div>
              <div>
                <strong>Model Type:</strong> {selectedDataset.isInstructionTuned ? "Instruction Tuned" : "Base Model"}
              </div>
              {selectedDataset.isInstructionTuned ? (
                <>
                  <div>
                    <strong>User Role:</strong> {selectedDataset.userRoleName || "N/A"}
                  </div>
                  <div>
                    <strong>Assistant Role:</strong> {selectedDataset.assistantRoleName || "N/A"}
                  </div>
                  <div>
                    <strong>System Role:</strong> {selectedDataset.systemRoleName || "N/A"}
                  </div>
                  <div>
                    <strong>Field Messages:</strong> {selectedDataset.fieldMessages || "N/A"}
                  </div>
                  <div>
                    <strong>Message Field Content:</strong> {selectedDataset.messageFieldContent || "N/A"}
                  </div>
                  <div>
                    <strong>Message Field Role:</strong> {selectedDataset.messageFieldRole || "N/A"}
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <strong>Input Column:</strong> {selectedDataset.inputColumn || "N/A"}
                  </div>
                  <div>
                    <strong>Output Column:</strong> {selectedDataset.outputColumn || "N/A"}
                  </div>
                  <div>
                    <strong>Instruction Column:</strong> {selectedDataset.instructionColumn || "N/A"}
                  </div>
                </>
              )}
              <div>
                <strong>Task Types:</strong> {selectedDataset?.taskTypes?.map(t => t.taskTypeName).join(", ") || "N/A"}
              </div>
              <div>
                <strong>Additional Info:</strong> {formatAdditionalInfo(selectedDataset.additionalInfo)}
              </div>
              <div>
                <strong>Created At:</strong> {new Date(selectedDataset.createdAt).toLocaleString()}
              </div>
            </Card.Body>
          </Card>
        </div>
      )}

      <Form.Group controlId="datasetSearch" className="mt-3">
        <label className="mb-1 fw-semibold">Dataset</label>
        <Form.Control
          type="text"
          placeholder="Search Datasets"
          value={searchTerm}
          onChange={handleDataSearchChange}
          style={{
            backgroundColor:
              selectedDataset && !isSearching ? "#e8ecef" : "#f0f8ff",
            color: selectedDataset && !isSearching ? "#6d757d" : "#000000",
          }}
        />
      </Form.Group>
      <div className="mt-3">
        <Button onClick={handleNewDatasetModal}>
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
            {!selectedDataset ? "Add New Dataset" : "Edit Dataset"}
          </span>
        </Button>
      </div>
      {datasets.length > 0 && (isSearching || !selectedDataset) && (
        <div className="table-responsive">
          <Table className="dataset-table mt-3" striped bordered>
            <thead>
              <tr>
                <th className="dataset-name-col">Dataset Name</th>
                <th className="dataset-other-cols">Raw HF Name or S3 URL</th>
                <th className="dataset-other-cols">Status</th>
                <th className="narrow-col">Target Val Selection</th>
                <th className="narrow-col">Target Test Selection</th>
                <th className="dataset-other-cols">Additional Info</th>
                <th className="dataset-other-cols">Model Type</th>
                <th className="dataset-other-cols">Counts</th>
                <th className="dataset-other-cols">Actions</th>
              </tr>
            </thead>
            <tbody>
              {datasets.map((dataset) => (
                <tr key={dataset._id}>
                  <td className="dataset-name-col">{dataset.datasetName}</td>
                  <td className="dataset-other-cols">
                    {dataset.rawHfNameOrS3Url}
                  </td>
                  <td className="dataset-other-cols">{dataset.status}</td>
                  <td className="narrow-col">{dataset.targetValSelection}</td>
                  <td className="narrow-col">{dataset.targetTestSelection}</td>
                  <td className="dataset-other-cols">
                    <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                      {formatAdditionalInfo(dataset.additionalInfo)}
                    </pre>
                  </td>
                  <td className="dataset-other-cols">
                    {dataset.isInstructionTuned ? "Instruction Tuned" : "Base Model"}
                  </td>
                  <td className="dataset-other-cols">
                    {formatCounts(dataset.counts)}
                  </td>
                  <td className="dataset-other-cols">
                    <Button
                      variant="primary"
                      onClick={() => handleDatasetSelect(dataset)}
                    >
                      Select
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        </div>
      )}
      {noResultsMessage && (
        <div className="mt-3 text-center">
          <p>No match found.</p>
        </div>
      )}

      <Modal
        show={showModal}
        onHide={handleModalClose}
        dialogClassName="modal-90w"
        style={{ maxHeight: "90vh" }}
        size="lg"
      >
        <Modal.Header closeButton>
          <Modal.Title>New Dataset Model</Modal.Title>
        </Modal.Header>
        <Modal.Body className="modal-body">
          <Form>
            <Form.Group controlId="taskTypes">
              <Form.Label>Task Types</Form.Label>
              <Select
                options={taskTypeOptions}
                value={selectedTaskTypeOptions}
                onInputChange={fetchTaskTypes}
                onChange={(selectedOptions) => {
                  handleSelectChange("taskTypes", selectedOptions);
                  setSelectedTaskTypeOptions(selectedOptions);
                }}
                onFocus={handleTaskTypeFocus}
                isMulti
                placeholder="Select task types"
              />
            </Form.Group>
            <br />
            <Form.Group controlId="datasetName">
              <Form.Label>Dataset Name</Form.Label>
              <Form.Control
                type="text"
                placeholder="Enter dataset name"
                name="datasetName"
                value={datasetName} 
                onChange={(e) => {
                  setDatasetName(e.target.value);
                  handleInputChange(e, true);
                }}
              />
            </Form.Group>
            <br />
            <Form.Group controlId="rawHfNameOrS3Url">
              <Form.Label>Raw HF Name or S3 URL</Form.Label>
              <Form.Control
                type="text"
                placeholder="Enter Raw HF Name or S3 URL"
                name="rawHfNameOrS3Url"
                value={rawHfNameOrS3Url}
                onChange={(e) => {
                  setRawHfNameOrS3Url(e.target.value);
                  handleInputChange(e);
                }}
              />
            </Form.Group>
            <br />
            <Form.Group controlId="targetValSelection">
              <Form.Label>Target Validation Percent/Split</Form.Label>
              <Form.Control
                type="text"
                placeholder="Enter percentage (0-100) or split name (train/test/val)"
                name="targetValSelection"
                value={targetValSelection}
                onChange={(e) => {
                  setTargetValSelection(e.target.value);
                  handleInputChange(e);
                }}
              />
              <Form.Text className="text-muted">
                Enter a percentage (0-100) or a split name (train/test/val)
              </Form.Text>
            </Form.Group>
            <br />
            <Form.Group controlId="targetTestSelection">
              <Form.Label>Target Test Percent/Split</Form.Label>
              <Form.Control
                type="text"
                placeholder="Enter percentage (0-100) or split name (train/test/val)"
                name="targetTestSelection"
                value={targetTestSelection}
                onChange={(e) => {
                  setTargetTestSelection(e.target.value);
                  handleInputChange(e);
                }}
              />
              <Form.Text className="text-muted">
                Enter a percentage (0-100) or a split name (train/test/val)
              </Form.Text>
            </Form.Group>
            <br />
            <Form.Group controlId="isInstructionTuned" className="mb-3">
              <Form.Check
                type="checkbox"
                label="Is Instruction Tuned Model"
                name="isInstructionTuned"
                checked={isInstructionTuned || false}
                onChange={handleInputChange}
              />
            </Form.Group>

            {!isInstructionTuned ? (
              <>
                <Form.Group controlId="inputColumn" className="mb-3">
                  <Form.Label>Input Column</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Enter Input Column"
                    name="inputColumn"
                    value={inputColumn || ""}
                    onChange={(e) => {
                      setInputColumn(e.target.value);
                      handleInputChange(e);
                    }}
                  />
                </Form.Group>

                <Form.Group controlId="outputColumn" className="mb-3">
                  <Form.Label>Output Column</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Enter Output Column"
                    name="outputColumn"
                    value={outputColumn || ""}
                    onChange={(e) => {
                      setOutputColumn(e.target.value);
                      handleInputChange(e);
                    }}
                  />
                </Form.Group>

                <Form.Group controlId="instructionColumn" className="mb-3">
                  <Form.Label>Instruction Column</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Enter Instruction Column"
                    name="instructionColumn"
                    value={instructionColumn || ""}
                    onChange={(e) => {
                      setInstructionColumn(e.target.value);
                      handleInputChange(e);
                    }}
                  />
                </Form.Group>
              </>
            ) : (
              <>
                <Form.Group controlId="userRoleName" className="mb-3">
                  <Form.Label>User Role Name</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Enter User Role Name"
                    name="userRoleName"
                    value={userRoleName || ""}
                    onChange={(e) => {
                      setUserRoleName(e.target.value);
                      handleInputChange(e);
                    }}
                  />
                </Form.Group>

                <Form.Group controlId="assistantRoleName" className="mb-3">
                  <Form.Label>Assistant Role Name</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Enter Assistant Role Name"
                    name="assistantRoleName"
                    value={assistantRoleName || ""}
                    onChange={(e) => {
                      setAssistantRoleName(e.target.value);
                      handleInputChange(e);
                    }}
                  />
                </Form.Group>

                <Form.Group controlId="systemRoleName" className="mb-3">
                  <Form.Label>System Role Name</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Enter System Role Name"
                    name="systemRoleName"
                    value={systemRoleName || ""}
                    onChange={(e) => {
                      setSystemRoleName(e.target.value);
                      handleInputChange(e);
                    }}
                  />
                </Form.Group>

                <Form.Group controlId="fieldMessages" className="mb-3">
                  <Form.Label>Field Messages</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Enter key name that has list of messages (e.g., messages, conversation)"
                    name="fieldMessages"
                    value={fieldMessages || ""}
                    onChange={(e) => {
                      setFieldMessages(e.target.value);
                      handleInputChange(e);
                    }}
                  />
                </Form.Group>

                <Form.Group controlId="messageFieldContent" className="mb-3">
                  <Form.Label>Message Field Content</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Enter key name having string of the message content (e.g., content, text)"
                    name="messageFieldContent"
                    value={messageFieldContent || ""}
                    onChange={(e) => {
                      setMessageFieldContent(e.target.value);
                      handleInputChange(e);
                    }}
                  />
                </Form.Group>

                <Form.Group controlId="messageFieldRole" className="mb-3">
                  <Form.Label>Message Field Role</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Enter key name having role (e.g., user, assistant)"
                    name="messageFieldRole"
                    value={messageFieldRole || ""}
                    onChange={(e) => {
                      setMessageFieldRole(e.target.value);
                      handleInputChange(e);
                    }}
                  />
                </Form.Group>
              </>
            )}

            {!isInstructionTuned && (
              <>
                <Form.Group controlId="addInputVariables" className="mb-3">
                  <Form.Label>Input Variables</Form.Label>
                  <Form.Text className="text-muted d-block mb-2">
                    Enter additional variable names separated by commas
                  </Form.Text>
                  <Form.Control
                    as="textarea"
                    rows={3}
                    placeholder="var1, var2, var3"
                    value={inputVariablesText} // <--- CHANGE THIS
                    onChange={(e) => handleVariableChange('input', e.target.value)}
                  />
                </Form.Group>

                <Form.Group controlId="addOutputVariables" className="mb-3">
                  <Form.Label>Output Variables</Form.Label>
                  <Form.Text className="text-muted d-block mb-2">
                    Enter additional variable names separated by commas
                  </Form.Text>
                  <Form.Control
                    as="textarea"
                    rows={3}
                    placeholder="var1, var2, var3"
                    value={outputVariablesText} // <--- CHANGE THIS
                    onChange={(e) => handleVariableChange('output', e.target.value)}
                  />
                </Form.Group>
              </>
            )}

          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleModalClose}>
            Close
          </Button>
          {selectedDataset ? (
            <Button onClick={handleDatasetUpsert}>Update Dataset</Button>
          ) : (
            <Button onClick={handleDatasetUpsert}>Insert New Dataset</Button>
          )}
        </Modal.Footer>
      </Modal>
      {notification && (
        <div style={{ position: 'fixed', top: '10px', right: '10px', zIndex: 1050 }}>
        <Alert
          variant={notification.includes("failed") ? "danger" : "success"}
          className="mt-3"
          onClose={() => setNotification(null)}
          dismissible
        >
          {notification}
        </Alert>
        </div>
      )}
    </div>
  );
};

export default DatasetDiv;
