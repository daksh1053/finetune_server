import React, { useState, useEffect } from "react";
import { Modal, Button, Form, Dropdown, DropdownButton } from "react-bootstrap";
import axiosInstance from "../../src/helpers/axiosInstance.js";
import Select from "react-select";

const NewTaskTypeModal = ({
  show,
  onHide,
  taskType,
  setSelectedTaskType,
  setShowTaskTypes,
}) => {
  const [newTaskType, setNewTaskType] = useState({
    fShowInParentSearch: false,
    parentTaskType: null,
    _id: null,
  });

  const [parentTaskTypeOptions, setParentTaskTypeOptions] = useState([]);
  const [selectedParentTaskType, setSelectedParentTaskType] = useState({
    value: "",
    label: "",
  });

  useEffect(() => {
    if (taskType) {
      setNewTaskType({ ...taskType });
      if (
        typeof taskType.parentTaskType === "object" &&
        taskType?.parentTaskType !== null
      ) {
        setSelectedParentTaskType({
          value: taskType.parentTaskType._id,
          label: taskType.parentTaskType.taskTypeName,
        });
      }
    }
  }, [taskType]);

  useEffect(() => {
    if (!show) {
      resetState();
    }
  }, [show]);

  const resetState = () => {
    setParentTaskTypeOptions([]);
  };
  console.log(parentTaskTypeOptions, "parentTaskTypeOptions");
  const handleChange = async (e) => {
    const { name, value } = e.target;
    setNewTaskType({ ...newTaskType, [name]: value });
    if (name === "taskTypeName") {
      const response = await axiosInstance.get(
        `get-task-type-id?taskTypeName=${value}`,
        {
          withCredentials: true,
        }
      );
      setNewTaskType({
        ...newTaskType,
        taskTypeName: value,
        _id: response?.data?._id,
      });
    }
  };

  const handleSave = async () => {
    try {
      const taskType = newTaskType;
      console.log("response", newTaskType);
      if (
        typeof taskType?.parentTaskType === "object" &&
        taskType?.parentTaskType !== null
      ) {
        taskType.parentTaskType = taskType.parentTaskType._id;
      } else {
        if (
          taskType.hasOwnProperty("parentTaskType") &&
          taskType.parentTaskType === ""
        ) {
          delete taskType.parentTaskType;
        }
      }
      const {
        data: { upsertedTaskType },
      } = await axiosInstance.post(
        "upsert-task-type",
        { taskType },
        { withCredentials: true }
      );
      setSelectedTaskType({
        ...upsertedTaskType,
      });
      if (upsertedTaskType.parentTaskType) {
        setSelectedParentTaskType({
          value: upsertedTaskType.parentTaskType._id,
          label: upsertedTaskType.parentTaskType.taskTypeName,
        });
      }
      onHide();
      setShowTaskTypes(false);
    } catch (error) {
      console.log(error);
      setSelectedTaskType(null);
      setShowTaskTypes(false);
    }
  };

  const handleParentTaskTypeChange = (selectedOption) => {
    setNewTaskType({
      ...newTaskType,
      parentTaskType: selectedOption?.value || "",
    });
    setSelectedParentTaskType(selectedOption);
  };

  const getTaskType = async (input) => {
    const response = await axiosInstance.get(
      `get-task-types?search=${input}&fParent=${true}`,
      { withCredentials: true }
    );
    setParentTaskTypeOptions(
      response.data.map((taskType) => ({
        value: taskType._id,
        label: taskType.taskTypeName,
      }))
    );
  };

  const handleParentTaskTypeInputChange = (inputValue) => {
    getTaskType(inputValue);
  };

  const handleParentTaskTypeFocus = () => {
    getTaskType("");
  };

  return (
    <Modal show={show} onHide={onHide} size="lg">
      <Modal.Header closeButton>
        <Modal.Title>NewTaskTypeModal</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <Form>
          <Form.Group controlId="formTaskTypeName" className="mb-3">
            <Form.Label>TaskType</Form.Label>
            <Form.Control
              type="text"
              name="taskTypeName"
              value={newTaskType.taskTypeName}
              onChange={handleChange}
              placeholder="Enter TaskType Name"
            />
          </Form.Group>
          <Form.Group controlId="formShowInParentSearch" className="mb-3">
            <Form.Check
              type="switch"
              label="Show in Parent Search"
              name="fShowInParentSearch"
              checked={newTaskType.fShowInParentSearch}
              onClick={() =>
                setNewTaskType({
                  ...newTaskType,
                  fShowInParentSearch: !newTaskType.fShowInParentSearch,
                })
              }
            />
          </Form.Group>
          <Form.Group controlId="formParentTaskTypeName" className="mb-3">
            <Form.Label>Parent TaskType</Form.Label>
            <Select
              value={selectedParentTaskType}
              onInputChange={handleParentTaskTypeInputChange}
              onChange={handleParentTaskTypeChange}
              options={parentTaskTypeOptions}
              placeholder="Search and select parent task type"
              onFocus={handleParentTaskTypeFocus}
            />
          </Form.Group>
        </Form>
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onHide}>
          Cancel
        </Button>
        <Button variant="primary" onClick={handleSave}>
          {newTaskType._id ? "Update" : "Insert"}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default NewTaskTypeModal;
