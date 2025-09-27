import React, { useEffect, useState, useRef } from "react";
import { Form } from "react-bootstrap";

const TaskTypeSearch = ({ onSearch, onSelection, showTaskTypes, taskType }) => {
  const [searchText, setSearchText] = useState("");
  const debounceTimeout = useRef(null);

  const handleChange = (e) => {
    const value = e.target.value;
    setSearchText(value);
    // Clear the previous timeout if it exists
    if (debounceTimeout.current) {
      clearTimeout(debounceTimeout.current);
    }

    // Set a new timeout
    debounceTimeout.current = setTimeout(() => {
      onSearch(value);
    }, 500);
  };

  useEffect(() => {
    if (taskType) {
      setSearchText(taskType.taskTypeName);
    }
  }, [taskType]);

  const handleFocus = () => {
    const inputElement = document.getElementById("taskTypeSearch");
    inputElement.style.backgroundColor = "#f0f8ff";
    inputElement.style.color = "#000000"; // Reset text color to black on focus
  };

  const handleBlur = () => {
    const inputElement = document.getElementById("taskTypeSearch");
    inputElement.style.backgroundColor = "#e8ecef"; // Light grey
    inputElement.style.color = "#6d757d"; // Medium grey
  };

  return (
    <div>
      <Form.Control
        id="taskTypeSearch"
        type="text"
        value={searchText}
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        placeholder="Search task types"
        style={{
          backgroundColor: "#f0f8ff",
          color: "#000000",
        }}
      />
    </div>
  );
};

export default TaskTypeSearch;
