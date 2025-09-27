/* eslint-disable react/prop-types */
import React, { useState, useEffect } from "react";
import { Dropdown } from "react-bootstrap"; // Import Dropdown from react-bootstrap
import axios from "../../src/helpers/axiosInstance.js"; // Import axios for making API requests

const OutputTemplate = ({
  selectedTaskType,
  setSelectedOutputTemplate,
  selectedOutputTemplate,
}) => {
  const [outputTemplates, setOutputTemplates] = useState([]);

  useEffect(() => {
    const fetchOutputTemplates = async () => {
      console.log("called");
      try {
        console.log("afasfasfasdf");
        const response = await axios.get(
          `get-output-templates?taskType=${selectedTaskType?._id}`
        );
        setOutputTemplates(response.data);
      } catch (error) {
        console.error("Error fetching output templates:", error);
      }
    };
    fetchOutputTemplates();
  }, [selectedTaskType]);

  const handleSelect = (outputTemplate) => {
    setSelectedOutputTemplate(outputTemplate);
  };

  return (
    <div>
      <label className="mb-1 mt-3 fw-semibold">OutputTemplate</label>
      <Dropdown>
        <Dropdown.Toggle variant="primary" id="dropdown-basic">
          {selectedOutputTemplate
            ? selectedOutputTemplate.name
            : "Select Output Template"}
        </Dropdown.Toggle>

        <Dropdown.Menu>
          {outputTemplates.map((template) => (
            <Dropdown.Item
              key={template._id}
              onClick={() => handleSelect(template)}
            >
              {template.name}
            </Dropdown.Item>
          ))}
        </Dropdown.Menu>
      </Dropdown>
    </div>
  );
};

export default OutputTemplate;
