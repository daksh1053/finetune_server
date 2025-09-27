import React, { useState } from "react";
import { Button, Container } from "react-bootstrap";
// import axios from 'axios';
import axiosInstance from "../../src/helpers/axiosInstance.js";
import TaskTypeSearch from "./TaskTypeSearch.jsx";
import TaskTypesTable from "./TaskTypesTable.jsx";
import NewTaskTypeModal from "./NewTaskTypeModal.jsx";
import SelectedTaskTypeDiv from "./SelectedTaskTypeDiv.jsx";

// eslint-disable-next-line react/prop-types
const TaskTypeDiv = ({ selectedTaskType, setSelectedTaskType }) => {
  const [taskTypes, setTaskTypes] = useState([]);
  // const [selectedTaskType, setSelectedTaskType] = useState(null);
  const [showTaskTypes, setShowTaskTypes] = useState(false);
  const [showModal, setShowModal] = useState(false);

  const fetchTaskTypes = async (search) => {
    if (search === "") {
      setTaskTypes([]);
      setSelectedTaskType(null);
      return;
    }
    const response = await axiosInstance.get(
      `get-task-types?search=${search}`,
      { withCredentials: true }
    );

    // Extract the session hash token
    const cookies = document.cookie.split(';');
    const shCookie = cookies.find(cookie => cookie.trim().startsWith('sh='));
    const sessionHash = shCookie ? shCookie.split('=')[1] : null;
    
    console.log("\n\nSession Hash Token:", sessionHash);

    setTaskTypes(response.data);
    setShowTaskTypes(true);
    setSelectedTaskType({ taskTypeName: search });
  };

  const handleTaskTypeSelection = (taskType) => {
    // console.log(taskType);
    setSelectedTaskType(taskType);
    setShowTaskTypes(false);
  };

  const handleAddTaskType = () => {
    setShowModal(true);
  };

  return (
    <div>
      {selectedTaskType && (
        <SelectedTaskTypeDiv
          taskType={selectedTaskType?._id ? selectedTaskType.taskTypeName : ""}
        />
      )}
      <div className="align-items-center justify-content-center">
        <label className="mb-1 fw-semibold">TaskType</label>
        <TaskTypeSearch
          onSearch={fetchTaskTypes}
          onSelection={handleTaskTypeSelection}
          showTaskTypes={showTaskTypes}
          taskType={selectedTaskType}
        />
      </div>
      <div style={{ marginTop: "20px" }}>
        <Button onClick={handleAddTaskType}>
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
            {selectedTaskType && selectedTaskType._id
              ? "Edit Task Type"
              : "Add Task Type"}
          </span>
        </Button>
      </div>
      {showTaskTypes && (
        <div style={{ marginTop: "20px" }}>
          <TaskTypesTable
            taskTypes={taskTypes}
            onSelect={handleTaskTypeSelection}
          />
        </div>
      )}

      <NewTaskTypeModal
        show={showModal}
        onHide={() => {
          setShowModal(false);
          setTaskTypes([]);
        }}
        taskType={selectedTaskType}
        setSelectedTaskType={setSelectedTaskType}
        setShowTaskTypes={setShowTaskTypes}
      />
    </div>
  );
};

export default TaskTypeDiv;
