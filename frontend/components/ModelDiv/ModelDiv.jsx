/* eslint-disable react/prop-types */
import React, { useState, useEffect, useCallback } from "react";
import {
  Container,
  Form,
  Button,
  Table,
  Modal,
  Spinner,
  Alert,
  Card,
} from "react-bootstrap";
import Select from "react-select";
import debounce from "lodash/debounce";
import axios from "../../src/helpers/axiosInstance.js";

const ModelDiv = ({ selectedModel, setSelectedModel }) => {
  // States
  // const [selectedModel, setSelectedModel] = useState(null);
  const [modelSearchTerm, setModelSearchTerm] = useState("");
  const [modelSearchResults, setModelSearchResults] = useState([]);
  const [modelFamilySearchResults, setModelFamilySearchResults] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [newModelFamily, setNewModelFamily] = useState({
    modelFamilyName: "",
    modelArch: "",
    modelBy: "",
    // dictSize: "",
  });
  const [newModel, setNewModel] = useState({
    modelName: "",
    modelHfUrl: "",
    modelSize: "",
    contextWindow: "",
    modelBy: "",
    fInstructionTuned: false,
    modelFamily: null,
  });
  const [showModelFamilyModal, setShowModelFamilyModal] = useState(false);
  const [showModelModal, setShowModelModal] = useState(false);
  const [notification, setNotification] = useState(null);
  const [modelName, setModelName] = useState("");
  const [modelHfUrl, setModelHfUrl] = useState("");
  const [modelSize, setModelSize] = useState("");
  const [contextWindow, setContextWindow] = useState("");
  const [modelBy, setModelBy] = useState("");
  const [fInstructionTuned, setFInstructionTuned] = useState(false);
  const [modelFamily, setModelFamily] = useState(null);
  const [modelFamilyName, setModelFamilyName] = useState({
    value: "",
    label: "",
  });

  useEffect(() => {
    if (notification || error) {
      const timer = setTimeout(() => {
        setNotification(null);
        setError(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [notification, error]);

  // Debounced search functions
  const debounceSearchModel = debounce(async (searchTerm) => {
    setLoading(true);
    try {
      const response = await axios.get(
        `get-models?modelName=${searchTerm}`,
        {
          credentials: "include",
        }
      );
      if (response.data) {
        setModelSearchResults(response.data);
        setError(null);
      } else {
        setError("Failed to fetch models.");
      }
    } catch (error) {
      setError(error.toString());
    }
    setLoading(false);
  }, 300);

  const debounceSearchModelFamily = debounce(async (searchTerm) => {
    try {
      const response = await axios.get(
        `get-model-family?search=${searchTerm}`,
        { withCredentials: true }
      );
      setModelFamilySearchResults(
        response.data.map((family) => ({
          value: family._id,
          label: family.modelFamilyName,
        }))
      );
    } catch (error) {
      setError(error.toString());
    }
  }, 300);

  // Event Handlers
  const handleModelSearchChange = (e) => {
    setModelSearchTerm(e.target.value);
    if (e.target.value === '') {
      // Clear selected model and reset form when search is cleared
      setSelectedModel(null);
      setNewModel({
        modelName: "",
        modelHfUrl: "",
        modelSize: "",
        contextWindow: "",
        modelBy: "",
        fInstructionTuned: false,
        modelFamily: null,
      });
      setModelName("");
      setModelSize("");
      setModelHfUrl("");
      setContextWindow("");
      setModelBy("");
      setFInstructionTuned(false);
      setModelFamily(null);
    }
    if (e.target.value !== "") {
      debounceSearchModel(e.target.value);
    }
  };

  const handleModelSelection = (model) => {
    setSelectedModel({ ...model, updatedAt: undefined, createdAt: undefined });
    setNewModel({
      ...model,
      updatedAt: undefined,
      createdAt: undefined,
    });
    // setNewModel({})
    setModelSearchTerm(model?.modelName);
    setModelName(model.modelName);
    setModelSize(model.modelSize);
    setModelHfUrl(model.modelHfUrl);
    setContextWindow(model.contextWindow);
    setModelBy(model.modelBy);
    setFInstructionTuned(model.fInstructionTuned);
    setModelFamily({
      label: model.modelFamily.modelFamilyName,
      value: model.modelFamily._id,
    });
    setModelSearchResults([]);
    setShowModelFamilyModal(false);
    setShowModelModal(false);
  };

  const handleNewModelFamilyInsertUpdate = () => {
    const {
      modelFamilyName,
      modelArch,
      modelBy,
      // dictSize,
    } = newModelFamily;
    axios.post(
      "upsert-model-family",
      {
        modelFamilyName,
        modelArch,
        modelBy,
        // dictSize,
      },
      {
        withCredentials: true,
        headers: { 'Content-Type': 'application/json' },
      }
    )
      .then(() => {
        setShowModelFamilyModal(false);
        setNotification("Model family upserted");
        setNewModel((prev) => ({ ...prev, modelFamily: newModelFamily }));
        setSelectedModel((prev) => ({ ...prev, modelFamily: newModelFamily }));
      })
  };

  const handleNewModelInsertUpdate = async () => {
    try {
      console.log(newModel, "handle");
      const {
        _id,
        modelName,
        modelHfUrl,
        modelSize,
        contextWindow,
        modelBy,
        fInstructionTuned,
        modelFamily,
      } = newModel;
  
      const response = await axios.post(
        "upsert-model",
        {
          _id,
          modelName,
          modelHfUrl,
          modelSize,
          contextWindow,
          modelBy,
          fInstructionTuned,
          modelFamily: modelFamily._id,
        },
        {
          withCredentials: true,
          headers: { 'Content-Type': 'application/json' },
        }
      );
  
      const res = response.data;
  
      setShowModelModal(false);
      setNotification("Model upserted");
      setSelectedModel({ ...newModel, _id: res._id });
      setNewModel({ ...newModel, _id: res._id });
      setModelSearchTerm(modelName);
    } catch (error) {
      console.error("Error upserting model:", error);
      setError(error?.response?.data?.message?.toString() || error.toString())
    }
  };
  

  // console.log("newModel", newModel);

  const getModelId = async (params) => {
    try {
      // console.log(params, params);
      // Make the API call to get the dataset ID
      const response = await axios.get(
        "get-model-id",
        { params, withCredentials: true } // Pass params as query parameters
      );

      // Check if the response is empty or contains a valid ID
      if (response.data && response.data.modelId) {
        return response.data.modelId; // Return the ID if available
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
    // setNewModel((prev) => ({ ...prev, [name]: value }));

    if (name === "modelName" || name === "modelHfUrl") {
      getModelId({ [name]: value })
        .then((id) => {
          setNewModel((prev) => ({ ...prev, _id: id, [name]: value }));
        })
        .catch(() =>
          setNewModel((prev) => ({ ...prev, _id: null, [name]: value }))
        );
    } else {
      // console.log("asdfasdfasdf", newModel);
      const payloadToSend = {
        ...newModel,
        [name]: value,
        modelFamily: newModel?.modelFamily?._id,
      };
      delete payloadToSend.modelName;
      delete payloadToSend.modelHfUrl;
      delete payloadToSend._id;

      getModelId(payloadToSend)
        .then((id) => {
          setNewModel((prev) => ({ ...prev, _id: id, [name]: value }));
        })
        .catch(() =>
          setNewModel((prev) => ({ ...prev, _id: null, [name]: value }))
        );
    }
    //   }, []);
  };

  const handleSelectChange = (name, selectedOption) => {
    setNewModel((prevState) => {
      if (name === "modelFamily") {
        return {
          ...prevState,
          [name]: {
            _id: selectedOption.value,
            modelFamilyName: selectedOption.label,
          },
        };
      }
      return prevState;
    });
  };

  const fetchModelFamilies = (inputValue) => {
    if (inputValue !== "") {
      debounceSearchModelFamily(inputValue);
    }
  };

  const handleModelFamilySearchTerm = (inputValue) => {
    if (inputValue !== "") {
      setModelFamilyName({ _id: null, label: inputValue });
      setNewModelFamily({
        ...newModelFamily,
        _id: null,
        modelFamilyName: inputValue,
      });
      debounceSearchModelFamily(inputValue);
    }
  };

  // console.log("newModelFamily", newModelFamily);

  const handleModelFamilyFocus = () => {
    debounceSearchModelFamily("");
  };

  console.log(modelFamilyName, "modelFamilyName");
  return (
    <div className="mt-3">
      {notification && (
        <div
          style={{
            position: "fixed",
            top: "10px",
            right: "10px",
            zIndex: 1050,
          }}
        >
          <Alert variant="success">{notification}</Alert>
        </div>
      )}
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

      {/* {selectedModel && (
        <Card className="my-3 p-2">
          <Card.Body>
            <Card.Title>
              <strong>Selected Model</strong>
            </Card.Title>
            <Card.Text style={{ paddingLeft: "15px" }}>
              <strong>Model Name:</strong> {selectedModel.modelName}
            </Card.Text>
            <Card.Text style={{ paddingLeft: "15px" }}>
              <strong>Model HF repo:</strong> {selectedModel.modelHfUrl}
            </Card.Text>
            <Card.Text style={{ paddingLeft: "15px" }}>
              <strong>Model Size:</strong> {selectedModel.modelSize}
            </Card.Text>

            <Card.Text style={{ paddingLeft: "15px" }}>
              <strong>Context Window:</strong> {selectedModel.contextWindow}
            </Card.Text>

            <Card.Text style={{ paddingLeft: "15px" }}>
              <strong>Model By:</strong> {selectedModel.modelBy}
            </Card.Text>

            <Card.Text style={{ paddingLeft: "15px" }}>
              <strong>Model Family Name:</strong>{" "}
              {selectedModel.modelFamily.modelFamilyName}
            </Card.Text>

            <Card.Text style={{ paddingLeft: "15px" }}>
              <strong>Model Arch:</strong> {selectedModel.modelFamily.modelArch}
            </Card.Text>
            <Card.Text style={{ paddingLeft: "15px" }}>
              <strong>Instruction Tuned:</strong>{" "}
              {selectedModel.fInstructionTuned ? "Yes" : "No"}
            </Card.Text>
          </Card.Body>
        </Card>
      )} */}

      {selectedModel && (
        <div className="mb-3 p-2">
          <h4>Selected Model</h4>
          <Card
            className="p-2"
            style={{ maxHeight: "450px", overflowY: "auto" }}
          >
            <Card.Body>
              <Card.Text
                style={{ paddingLeft: "1rem", whiteSpace: "pre-wrap" }}
              >
                <span style={{ marginRight: "1rem" }}>
                  <span style={{ fontSize: "18px" }}>Model Name: </span>
                  {selectedModel.modelName}
                ,
                </span>
                <span style={{ marginRight: "1rem" }}>
                  <span style={{ fontSize: "18px" }}>Model HF repo: </span>
                  {selectedModel.modelHfUrl}
                ,
                </span>
                <span style={{ marginRight: "1rem" }}>
                  <span style={{ fontSize: "18px" }}>Model Size: </span>
                  {selectedModel.modelSize}
                ,
                </span>
                <span style={{ marginRight: "1rem" }}>
                  <span style={{ fontSize: "18px" }}>Context Window: </span>
                  {selectedModel.contextWindow}
                ,
                </span>
                <span style={{ marginRight: "1rem" }}>
                  <span style={{ fontSize: "18px" }}>Model By: </span>
                  {selectedModel.modelBy}
                ,
                </span>
                <span style={{ marginRight: "1rem" }}>
                  <span style={{ fontSize: "18px" }}>Model Family Name: </span>
                  {selectedModel.modelFamily.modelFamilyName}
                ,
                </span>
                <span style={{ marginRight: "1rem" }}>
                  <span style={{ fontSize: "18px" }}>Model Arch: </span>
                  {selectedModel.modelFamily.modelArch}
                ,
                </span>
                <span style={{ marginRight: "1rem" }}>
                  <span style={{ fontSize: "18px" }}>Instruction Tuned: </span>
                  {selectedModel.fInstructionTuned ? "Yes" : "No"}
                </span>
              </Card.Text>
            </Card.Body>
          </Card>
        </div>
      )}

      {/* Search Box for Models */}
      <label className="mb-1 fw-semibold">Model</label>
      <Form.Group>
        <Form.Control
          type="text"
          value={modelSearchTerm}
          onChange={handleModelSearchChange}
          placeholder="Enter model name"
          style={{
            backgroundColor: selectedModel ? "#e8ecef" : "#f0f8ff",
            color: selectedModel ? "#6d757d" : "#000000",
          }}
        />
      </Form.Group>

      {loading && <Spinner animation="border" />}
      <div className="mt-3">
        {/* Models Table */}
        {modelSearchResults.length > 0 && (
          <Table striped bordered hover>
            <thead>
              <tr>
                <th>Model Name</th>
                <th>Model HF repo</th>
                <th>Model Family</th>
                <th>Instruction Tuned</th>
                <th>Model Size</th>
                <th>Context Window</th>
                <th>Model By</th>
                <th>Model Arch</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {modelSearchResults.map((model) => (
                <tr key={model._id}>
                  <td>{model.modelName}</td>
                  <td>{model.modelHfUrl}</td>
                  <td>{model.modelFamily.modelFamilyName}</td>
                  <td>{model.fInstructionTuned ? "Yes" : "No"}</td>
                  <td>{model.modelSize}</td>
                  <td>{model.contextWindow}</td>
                  <td>{model.modelBy}</td>
                  <td>{model.modelFamily.modelArch}</td>
                  <td>
                    <Button onClick={() => handleModelSelection(model)}>
                      Select
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </div>
      <div className="mt-3" style={{ display: "flex" }}>
        <Button
          onClick={() => {
            setShowModelFamilyModal(true);
            setNewModelFamily(
              newModel?.modelFamily || {
                modelFamilyName: "",
                modelArch: "",
                modelBy: "",
                // dictSize: "",
              }
            );
          }}
        >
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
            Add New Model Family
          </span>
        </Button>
        <Button
          onClick={() => {
            setShowModelModal(true);
          }}
          style={{ marginLeft: "10px" }}
        >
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
            {selectedModel ? "Edit Model" : "Add New Model"}
          </span>
        </Button>
      </div>

      {/* New Model Family Modal */}
      <Modal
        show={showModelFamilyModal}
        onHide={() => setShowModelFamilyModal(false)}
        size="lg"
      >
        <Modal.Header closeButton>
          <Modal.Title>New ModalFamily</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group>
              <Form.Label>Model Family Name</Form.Label>
              <Select
                value={modelFamilyName}
                onChange={(selectedOption) => {
                  setNewModelFamily({
                    ...newModelFamily,
                    _id: selectedOption.value,
                    modelFamilyName: selectedOption.label,
                  });
                  setModelFamilyName(selectedOption);
                }}
                onInputChange={handleModelFamilySearchTerm}
                onFocus={handleModelFamilyFocus}
                options={modelFamilySearchResults}
                placeholder="Search for Model Family"
              />
            </Form.Group>
            <br></br>
            <Form.Group>
              <Form.Label>Model Arch</Form.Label>
              <Form.Control
                as="select"
                value={newModelFamily?.modelArch}
                onChange={(e) =>
                  setNewModelFamily({
                    ...newModelFamily,
                    modelArch: e.target.value,
                  })
                }
              >
                <option value=""></option>
                <option value="encoder">encoder</option>
                <option value="decoder">decoder</option>
                <option value="seq2seq">seq2seq</option>
              </Form.Control>
            </Form.Group>
            <br></br>
            <Form.Group>
              <Form.Label>Model By</Form.Label>
              <Form.Control
                type="text"
                value={newModelFamily?.modelBy}
                placeholder="Enter ModelBy"
                onChange={(e) =>
                  setNewModelFamily({
                    ...newModelFamily,
                    modelBy: e.target.value,
                  })
                }
              />
            </Form.Group>
            {/* <br></br>
            <Form.Group>
              <Form.Label>Dict Size</Form.Label>
              <Form.Control
                type="text"
                placeholder="Enter DictSize"
                value={newModelFamily?.dictSize}
                onChange={(e) =>
                  setNewModelFamily({
                    ...newModelFamily,
                    dictSize: e.target.value,
                  })
                }
              />
            </Form.Group> */}
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => setShowModelFamilyModal(false)}
          >
            Close
          </Button>
          <Button variant="primary" onClick={handleNewModelFamilyInsertUpdate}>
            {newModelFamily._id ? "Update" : "Insert"}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* New Model Modal */}
      <Modal show={showModelModal} onHide={() => setShowModelModal(false)} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>New ModelModal</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group style={{ marginBotton: "5px" }}>
              <Form.Label>Model Name</Form.Label>
              <Form.Control
                type="text"
                name="modelName"
                placeholder="Enter ModelName"
                value={modelName}
                onChange={(e) => {
                  handleInputChange(e, true);
                  setModelName(e.target.value);
                }}
              />
            </Form.Group>
            <br></br>
            <Form.Group>
              <Form.Label>Model Family</Form.Label>
              <Select
                value={modelFamily}
                onChange={(selectedOption) => {
                  setModelFamily(selectedOption);
                  handleSelectChange("modelFamily", selectedOption);
                  //   setNewModel({
                  //     ...newModel,
                  //     modelFamily: {
                  //       _id: selectedOption.value,
                  //       modelFamilyName: selectedOption.label,
                  //     },
                  //   });
                }}
                onInputChange={fetchModelFamilies}
                options={modelFamilySearchResults}
                onBlur={() => {
                  // const params = newModel;
                  // delete params._id;
                  // delete params.modelName;
                  // delete params.modelHfUrl;
                  getModelId({
                    ...newModel,
                    modelFamily: newModel?.modelFamily?._id,
                    _id: undefined,
                    modelName: undefined,
                    modelHfUlr: undefined,
                  })
                    .then((id) => {
                      setNewModel((prevState) => ({
                        ...prevState,
                        _id: id,
                      }));
                      setModelFamily({
                        label: newModel?.modelFamily?.modelFamilyName,
                        value: newModel?.modelFamily?._id,
                      });
                    })
                    .catch(() => {
                      setNewModel((prevState) => ({
                        ...prevState,
                        _id: null,
                      }));
                    });
                }}
                onFocus={handleModelFamilyFocus}
              />
            </Form.Group>
            <br></br>
            <Form.Group>
              <Form.Label>Model HF repo</Form.Label>
              <Form.Control
                type="text"
                name="modelHfUrl"
                placeholder="Enter ModelHfUrl"
                value={modelHfUrl}
                onChange={(e) => {
                  handleInputChange(e, true);
                  setModelHfUrl(e.target.value);
                }}
              />
            </Form.Group>
            <br></br>
            <Form.Group>
              <Form.Label>Model Size</Form.Label>
              <Form.Control
                type="text"
                name="modelSize"
                placeholder="Enter ModelSize"
                value={modelSize}
                onChange={(e) => {
                  setModelSize(e.target.value);
                  handleInputChange(e);
                }}
              />
            </Form.Group>
            <br></br>
            <Form.Group>
              <Form.Label>Context Window</Form.Label>
              <Form.Control
                type="text"
                name="contextWindow"
                placeholder="Enter Context Window"
                value={contextWindow}
                onChange={(e) => {
                  handleInputChange(e);
                  setContextWindow(e.target.value);
                }}
              />
            </Form.Group>
            <br></br>
            <Form.Group>
              <Form.Label>Model By</Form.Label>
              <Form.Control
                type="text"
                name="modelBy"
                placeholder="Enter ModelBy"
                value={modelBy}
                onChange={(e) => {
                  handleInputChange(e);
                  setModelBy(e.target.value);
                }}
              />
            </Form.Group>
            <br></br>
            <Form.Group>
              <Form.Label>Instruction Tuned</Form.Label>
              <Form.Check
                type="radio"
                label="Yes"
                name="fInstructionTuned"
                value={true}
                checked={fInstructionTuned === true}
                onChange={(e) => {
                  setFInstructionTuned(true);
                  handleInputChange(e);
                  //   setNewModel({ ...newModel, fInstructionTuned: true });
                }}
              />
              <Form.Check
                type="radio"
                label="No"
                name="fInstructionTuned"
                value={false}
                checked={fInstructionTuned === false}
                onChange={(e) => {
                  setFInstructionTuned(false);
                  handleInputChange(e);
                }}
              />
            </Form.Group>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowModelModal(false)}>
            Close
          </Button>
          <Button variant="primary" onClick={handleNewModelInsertUpdate}>
            {newModel._id ? "Update" : "Insert"}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default ModelDiv;
