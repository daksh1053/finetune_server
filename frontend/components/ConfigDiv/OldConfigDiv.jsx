/* eslint-disable react/prop-types */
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
  OverlayTrigger,
  Popover,
} from "react-bootstrap";
import "./config.css";
import Select from "react-select";
import axios from "../../src/helpers/axiosInstance.js";

const ConfigDiv = ({ selectedConfig, setSelectedConfig, selectedModel }) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notification, setNotification] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [jsonParseError, setJsonParseError] = useState();
  const [configs, setConfigs] = useState([]);
  const [showTable, setShowTable] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [config, setConfig] = useState(null);
  const [newConfig, setNewConfig] = useState({ config: "", _id: null });

  const getConfigs = async () => {
    setLoading(true);
    try {
      const params = {
        modelSize: selectedModel?.modelSize,
        modelFamilyName: selectedModel?.modelFamily?.modelFamilyName,
      };
      console.log(params, "params", selectedModel);
      const { data } = await axios.get(
        "get-configs",
        { withCredentials: true, params }
      );
      console.log(data, "data");
      setConfigs(data);
      setError("");
    } catch (err) {
      setError(err.toString());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedModel) {
      setShowTable(true);
      getConfigs();
    }
  }, [selectedModel]);

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => {
        setError(null);
      }, 5000);
      return () => clearTimeout(timer); // Clean up the timer on component unmount
    }
    if (notification) {
      const timer = setTimeout(() => {
        setNotification(null);
      }, 5000);
      return () => clearTimeout(timer); // Clean up the timer on component unmount
    }
  }, [error, notification]);

  const handleSelectConfig = (config) => {
    setSelectedConfig(config);
    setConfig(config.config);
    setIsSearching(false);
    setShowTable(false);
    setNewConfig(config);
  };

  // Function to beautify JSON
  const beautifyJSON = (json) => {
    try {
      return JSON.stringify(JSON.parse(json), null, 2); // Beautify JSON
    } catch (e) {
      return json; // Return as is if it's not valid JSON
    }
  };

  const handleCloseModal = () => {
    setShowModal(false);
  };

  const handleUpsertConfig = async () => {
    try {
      console.log(newConfig, "newConfgi");
      const { data } = await axios.post(
        "upsert-config",
        { _id: newConfig._id, config: newConfig.config },
        { withCredentials: true }
      );
      console.log(data, "data");
      setConfig(data.config.config);
      setNewConfig(data.config)
      setSelectedConfig(data.config)
      setError("");
      setNotification("Upserted Config");
    } catch (error) {
      setError(error.toString());
    }finally{
      setShowModal(false);
    }
  };

  const handleInputChange = (name, value) => {
    setConfig(name);
    setNewConfig((prev) => ({ ...prev, [name]: value }));
  };

  console.log(newConfig);

  return (
    <div>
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
      {/* {selectedConfig && (
        <div className="mt-3">
          <h4>Selected Config:</h4>
          {selectedConfig && (
            <>
              <div
                style={{
                  marginLeft: "10px",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                Config:
                <p className="config-text" style={{ marginLeft: "10px" }}>
                  {beautifyJSON(selectedConfig.config)}
                </p>
              </div>
            </>
          )}
        </div>
      )} */}

      {selectedConfig && (
        <div className="p-2 mt-3">
          <h4>Selected Config</h4>
          <Card className="p-2">
            <Card.Body>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  marginBottom: "10px",
                }}
              >
                <span style={{ marginRight: "10px" }}>Config:</span>
                <Card.Text className="selected-config-text">
                  {beautifyJSON(selectedConfig.config)}
                </Card.Text>
              </div>
            </Card.Body>
          </Card>
        </div>
      )}

      {/* <Row className="my-3">
        <label className="mb-1 fw-semibold">Config</label>
        <Col>
          <Form.Control
            type="text"
            placeholder="Search Config"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setIsSearching(true);
            }}
            style={{
              backgroundColor: selectedConfig ? "#e8ecef" : "#f0f8ff",
              color: selectedConfig ? "#6d757d" : "#000000",
            }}
          />
          {loading && <Spinner animation="border" />}
        </Col>
      </Row> */}

      {selectedModel && showTable && (
        <Row className="mt-3">
          <Col>
            <Table striped bordered>
              <thead>
                <tr>
                  <th>Config</th>
                  <th style={{ width: "1%" }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {configs.length ? (
                  configs.map((config) => (
                    <tr key={config._id}>
                      <td>
                        <div className="config-text">
                          <pre>{beautifyJSON(config?.config)}</pre>
                        </div>
                      </td>
                      <td style={{ width: "1%", whiteSpace: "nowrap" }}>
                        <Button onClick={() => handleSelectConfig(config)}>
                          Select
                        </Button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="3">No config found</td>
                  </tr>
                )}
              </tbody>
            </Table>
          </Col>
        </Row>
      )}

      <Modal show={showModal} onHide={handleCloseModal} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>New Config</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3">
              <Form.Label>Config (JSON)</Form.Label>
              <Form.Control
                as="textarea"
                rows={10}
                value={config}
                isInvalid={jsonParseError}
                onChange={(e) => {
                  const value = e.target.value;
                  try {
                    // Validate JSON
                    JSON.parse(value);
                    setJsonParseError(false); // Clear error if valid
                    handleInputChange("config", value);
                    setConfig(value);
                  } catch (error) {
                    setConfig(value);
                    setJsonParseError(true); // Set error if invalid
                  }
                }}
              />
              {jsonParseError && (
                <Form.Control.Feedback type="invalid">
                  JSON is not valid. Please correct it.
                </Form.Control.Feedback>
              )}
            </Form.Group>
            <br></br>
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseModal}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleUpsertConfig}
            disabled={loading}
          >
            {newConfig._id ? "Update" : "Save"}
          </Button>
        </Modal.Footer>
      </Modal>

      <div>
        <label className="mb-1 mt-3 fw-semibold">Config</label>
      </div>

      <Button className="mb-3" onClick={() => setShowModal(true)}>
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
          {selectedConfig ? "Edit Config" : "Add Config"}
        </span>
      </Button>
    </div>
  );
};

export default ConfigDiv;
