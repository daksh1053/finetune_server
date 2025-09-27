/* eslint-disable react/prop-types */
import React, { useState, useEffect } from "react";
import { Table, Button, Card, Form } from "react-bootstrap";
import axios from "../../src/helpers/axiosInstance.js";

const FinetuningFileDiv = ({ selectedDataset, selectedModel }) => {
  const [finetuningFiles, setFinetuningFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [showTable, setShowTable] = useState(true);
  const [finetuningString, setFinetuningString] = useState("");
  const [fileType, setFileType] = useState("jsonl"); // Default to jsonl

  useEffect(() => {
    const fetchFinetuningFiles = async () => {
      try {
        const { data } = await axios(
          `get-finetuning-files?dataset=${selectedDataset._id}&model=${selectedModel._id}`,
          { withCredentials: true }
        );
        setFinetuningFiles(data);
        setShowTable(true);
      } catch (error) {
        console.error("Error fetching finetuning files:", error);
      }
    };

    fetchFinetuningFiles();
  }, [selectedDataset, selectedModel]);

  const handleSelect = (file) => {
    setSelectedFile(file);
    setShowTable(false);
  };

  const handleSubmit = async () => {
    try {
      console.log("Selected file:", selectedFile);
      const response = await axios.post(
        "upsert-finetuning-file",
        {
          fileName: selectedFile.file,
          dataset: selectedDataset._id,
          model: selectedModel._id,
          finetuningString,
          fileType,
          selectedFile: selectedFile?._id
        },
        { withCredentials: true }
      );
      console.log("Finetuning submission response:", response.data);
      // Add any success handling here
    } catch (error) {
      console.error("Error submitting finetuning:", error);
      // Add error handling here
    }
  };

  return (
    <div>
      {selectedFile && (
        <div className="mt-3 p-2">
          <h4>Selected Finetuning File</h4>
          <Card
            className="p-2"
            style={{ maxHeight: "450px", overflowY: "auto" }}
          >
            <Card.Body>
              <Card.Text
                style={{ paddingLeft: "1rem", whiteSpace: "pre-wrap" }}
              >
                <span style={{ marginRight: "1rem" }}>
                  <span style={{ fontSize: "18px" }}>File Name: </span>
                  {selectedFile.file},
                </span>
                <span style={{ marginRight: "1rem" }}>
                  <span style={{ fontSize: "18px" }}>Description: </span>
                  {selectedFile.description},
                </span>
                <span style={{ marginRight: "1rem" }}>
                  <span style={{ fontSize: "18px" }}>
                    Model Arch Supported:{" "}
                  </span>
                  <pre
                    style={{
                      display: "inline",
                      whiteSpace: "pre-wrap",
                      wordWrap: "break-word",
                    }}
                  >
                    {JSON.stringify(selectedFile.modelArchSupported, null, 0)}
                  </pre>
                </span>
              </Card.Text>
            </Card.Body>
          </Card>
          
          <Form className="mt-3">
            <Form.Group className="mb-3">
              <Form.Label>Finetuning String</Form.Label>
              <Form.Control
                as="textarea"
                rows={4}
                value={finetuningString}
                onChange={(e) => setFinetuningString(e.target.value)}
                placeholder="Enter your finetuning string here"
              />
            </Form.Group>

            <Form.Group className="mb-3">
              <Form.Label>File Type</Form.Label>
              <Form.Select
                value={fileType}
                onChange={(e) => setFileType(e.target.value)}
              >
                <option value="jsonl">JSONL</option>
                <option value="csv">CSV</option>
                <option value="txt">TXT</option>
              </Form.Select>
            </Form.Group>

            <Button variant="primary" onClick={handleSubmit}>
              Submit Finetuning
            </Button>
          </Form>
        </div>
      )}

      {showTable && finetuningFiles.length > 0 && (
        <Table striped bordered responsive className="mt-3">
          <thead>
            <tr>
              <th>File</th>
              <th>Description</th>
              <th>Model Arch Supported</th>
              <th>Select</th>
            </tr>
          </thead>
          <tbody>
            {finetuningFiles.map((file) => (
              <tr key={file._id}>
                <td>{file.file}</td>
                <td>{file.description}</td>
                <td>
                  <pre
                    style={{ whiteSpace: "pre-wrap", wordWrap: "break-word" }}
                  >
                    {JSON.stringify(file.modelArchSupported, null, 0)}
                  </pre>
                </td>
                <td>
                  <Button variant="primary" onClick={() => handleSelect(file)}>
                    Select
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
};

export default FinetuningFileDiv;
