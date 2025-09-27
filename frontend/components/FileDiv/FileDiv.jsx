import React, { useState } from "react";
import { Button, Modal, Form, Alert } from "react-bootstrap";
import axios from "../../src/helpers/axiosInstance.js";

function FileDiv() {
  const [showModal, setShowModal] = useState(false);
  const [fileName, setFileName] = useState("");
  const [fileType, setFileType] = useState("");
  const [bothRequired, setBothRequired] = useState(false);
  const [saveToHf, setSaveToHf] = useState(false);
  const [hfUploadRepo, sethfUploadRepo] = useState("");
  const [errors, setErrors] = useState({ fileName: "", fileType: "", hfUploadRepo: "" });
  const [notification, setNotification] = useState({
    show: false,
    message: "",
    variant: "", // 'success' or 'danger'
  });

  const handleNewFile = () => {
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setFileName("");
    setFileType("");
    setErrors({ fileName: "", fileType: "", hfUploadRepo: "" });
  };

  const handleSave = async () => {
    let hasErrors = false;
    let newErrors = { fileName: "", fileType: "", hfUploadRepo: "" };

    if (!fileName) {
      newErrors.fileName = "File name is required";
      hasErrors = true;
    }

    if (!fileType && !bothRequired) {
      newErrors.fileType = "File type is required";
      hasErrors = true;
    }

    if (saveToHf && !hfUploadRepo) {
      newErrors.hfUploadRepo = "Hugging Face repository is required when saving to HF";
      hasErrors = true;
    }

    setErrors(newErrors);

    if (!hasErrors) {
      try {
        console.log("File name:", fileName);
        console.log("File type:", bothRequired ? "both" : fileType);
        const response = await axios.post(
          "upsert-finetuning-file",
          {
            fileName,
            fileType: bothRequired ? "both" : fileType,
            bothRequired,
            saveToHf,
            hfUploadRepo
          },
          { withCredentials: true }
        );
        console.log("Response:", response.data);

        if (response.status === 200) {
          setNotification({
            show: true,
            variant: "success",
            message: "File upserted successfully!",
          });
          setTimeout(() => setNotification({ ...notification, show: false }), 5000);
          handleCloseModal();
        } else {
          setNotification({
            show: true,
            variant: "danger",
            message: "Error upserting file.",
          });
          setTimeout(() => setNotification({ ...notification, show: false }), 5000);
        }
      } catch (error) {
        setNotification({
          show: true,
          variant: "danger",
          message: "Error upserting file.",
        });
        setTimeout(() => setNotification({ ...notification, show: false }), 5000);
        console.error("Error upserting file:", error);
      }
    }
  };

  return (
    <div className="mt-3">
      {notification.show && (
        <div style={{ position: 'fixed', top: '10px', right: '10px', zIndex: 1050 }}>
          <Alert
            variant={notification.variant}
            onClose={() => setNotification({ ...notification, show: false })}
            dismissible
          >
            {notification.message}
          </Alert>
        </div>
      )}
      <div>
        <label className="mb-1 fw-semibold">File</label>
      </div>
      <Button onClick={handleNewFile}>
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
          Add Finetuning\Dataprocessing File
        </span>
      </Button>
      <Modal show={showModal} onHide={handleCloseModal} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Add File</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <Form>
            <Form.Group className="mb-3" controlId="formFileName">
              <Form.Label>File Name</Form.Label>
              <Form.Control
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                isInvalid={!!errors.fileName}
                placeholder="Enter File Name"
              />
              <Form.Control.Feedback type="invalid">
                {errors.fileName}
              </Form.Control.Feedback>
            </Form.Group>
            <Form.Group className="mb-3" controlId="formFileType">
              <Form.Label>Type</Form.Label>
              <Form.Control
                as="select"
                value={fileType}
                onChange={(e) => setFileType(e.target.value)}
                isInvalid={!!errors.fileType}
              >
                <option value=""></option>
                <option value="inference">Inference</option>
                <option value="finetuning">Finetuning</option>
              </Form.Control>
              <Form.Control.Feedback type="invalid">
                {errors.fileType}
              </Form.Control.Feedback>
            </Form.Group>
            <Form.Group className="mb-3" controlId="formBothRequired">
              <Form.Check
                type="switch"
                id="both-required-switch"
                label="Both Required"
                checked={bothRequired}
                onChange={(e) => setBothRequired(e.target.checked)}
              />
            </Form.Group>
            <Form.Group className="mb-3" controlId="formSaveToHf">
              <Form.Check
                type="switch"
                id="save-to-hf-switch"
                label="Save to Hugging Face"
                checked={saveToHf}
                onChange={(e) => setSaveToHf(e.target.checked)}
              />
            </Form.Group>
            {saveToHf && (
              <Form.Group className="mb-3" controlId="formhfUploadRepo">
                <Form.Label>Hugging Face Repository</Form.Label>
                <Form.Control
                  type="text"
                  value={hfUploadRepo}
                  onChange={(e) => sethfUploadRepo(e.target.value)}
                  isInvalid={!!errors.hfUploadRepo}
                  placeholder="Enter HF repository name (e.g., username/repo-name)"
                />
                <Form.Control.Feedback type="invalid">
                  {errors.hfUploadRepo}
                </Form.Control.Feedback>
              </Form.Group>
            )}
          </Form>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseModal}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSave}>
            Save
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

export default FileDiv;
