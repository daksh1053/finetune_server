/* eslint-disable react/prop-types */
import React, { useState, useEffect, useCallback } from "react";
import {
  Table,
  Button,
  Modal,
  Form,
  Alert,
  Spinner,
  Container,
  Row,
  Col,
  OverlayTrigger,
  Tooltip,
  Card,
  Popover,
  Badge,
} from "react-bootstrap";
import axios from "../../src/helpers/axiosInstance.js";
import "./PromptTemplate.css";
import { debounce } from "lodash";

// Utility function to get prompt template ID
const GetPromptTemplateId = async (params) => {
  try {
    const response = await axios.get(
      `get-prompt-template-id?promptTemplateName=${params.promptTemplateName}`,
      { withCredentials: true }
    );
    return response.data._id || null;
  } catch (error) {
    console.error("Error getting prompt template ID:", error);
    return null;
  }
};

const ShowPromptTemplatesTable = ({ promptTemplates, onSelectTemplate, currentPage, totalPages, onPageChange }) => (
  <div>
    <Table className="mt-3" striped bordered>
      <thead>
        <tr>
          <th>Prompt Name</th>
          <th>Prompt Template</th>
          <th style={{ width: "1%" }}>Action</th>
        </tr>
      </thead>
      <tbody>
        {promptTemplates.length ? (
          promptTemplates.map((template) => (
            <tr key={template._id}>
              <td>{template.name}</td>
              <td>
                <div className="prompt-template">{template.promptTemplate}</div>
              </td>
              <td style={{ width: "1%", whiteSpace: "nowrap" }}>
                <Button
                  variant="primary"
                  onClick={() => onSelectTemplate(template)}
                >
                  Select
                </Button>
              </td>
            </tr>
          ))
        ) : (
          <tr>
            <td colSpan="3">No prompt templates available.</td>
          </tr>
        )}
      </tbody>
    </Table>
    {totalPages > 1 && (
      <div className="d-flex justify-content-center gap-2 mt-3">
        <Button 
          variant="outline-primary" 
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
        >
          Previous
        </Button>
        <div className="d-flex align-items-center gap-2">
          {[...Array(totalPages)].map((_, idx) => (
            <Button
              key={idx}
              variant={currentPage === idx + 1 ? "primary" : "outline-primary"}
              onClick={() => onPageChange(idx + 1)}
            >
              {idx + 1}
            </Button>
          ))}
        </div>
        <Button 
          variant="outline-primary" 
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
        >
          Next
        </Button>
      </div>
    )}
  </div>
);

const SelectPromptTemplateDiv = ({ selectedPromptTemplate }) => (
  <div>
    {selectedPromptTemplate && (
      <div className="mb-3">
        <h4>Selected Prompt Template</h4>
        <Card>
          <Card.Body>
            <div className="mb-3">
              <strong className="d-block mb-2">Template Name:</strong>
              <div className="ps-3">{selectedPromptTemplate.name}</div>
            </div>
            <div>
              <strong className="d-block mb-2">Prompt Template:</strong>
              <pre className="prompt-display p-3 bg-light border rounded" 
                   style={{ 
                     whiteSpace: "pre-wrap", 
                     wordBreak: "break-word",
                     maxHeight: "400px",
                     overflowY: "auto",
                     fontSize: "14px",
                     fontFamily: "monospace",
                     margin: 0
                   }}>
                {selectedPromptTemplate.promptTemplate}
              </pre>
            </div>
          </Card.Body>
        </Card>
      </div>
    )}
  </div>
);

// Add this utility function near the top
const categorizeVariables = (dataset) => {
  const inputVars = [];
  const outputVars = [];

  if (dataset) {
    // Input variables
    if (dataset.inputColumn) inputVars.push(dataset.inputColumn);
    if (dataset.instructionColumn) inputVars.push(dataset.instructionColumn);
    if (dataset.userRoleName) inputVars.push(dataset.userRoleName);

    // Output variables
    if (dataset.outputColumn) outputVars.push(dataset.outputColumn);
    if (dataset.assistantRoleName) outputVars.push(dataset.assistantRoleName);

    // Handle additional variables
    try {
      // Handle input variables
      if (dataset.addInputVariables) {
        const addInputVars = typeof dataset.addInputVariables === 'string' 
          ? JSON.parse(dataset.addInputVariables)
          : dataset.addInputVariables;

        if (Array.isArray(addInputVars)) {
          inputVars.push(...addInputVars);
        } else if (typeof addInputVars === 'object') {
          if (addInputVars.addInputVariables) {
            inputVars.push(...Object.keys(addInputVars.addInputVariables));
          }
        }
      }

      // Handle output variables
      if (dataset.addOutputVariables) {
        const addOutputVars = typeof dataset.addOutputVariables === 'string'
          ? JSON.parse(dataset.addOutputVariables)
          : dataset.addOutputVariables;

        if (Array.isArray(addOutputVars)) {
          outputVars.push(...addOutputVars);
        } else if (typeof addOutputVars === 'object') {
          if (addOutputVars.addOutputVariables) {
            outputVars.push(...Object.keys(addOutputVars.addOutputVariables));
          }
        }
      }
    } catch (error) {
      console.error('Error parsing additional variables:', error);
    }
  }

  return {
    inputVariables: [...new Set(inputVars)].filter(v => v && typeof v === 'string'),
    outputVariables: [...new Set(outputVars)].filter(v => v && typeof v === 'string')
  };
};

const PromptTemplateDiv = ({
  selectedModel,
  selectedPromptTemplate,
  setSelectedPromptTemplate,
  selectedDataset,
}) => {
  const [promptTemplates, setPromptTemplates] = useState([]);
  const [newPromptTemplate, setNewPromptTemplate] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [showTable, setShowTable] = useState(true); // State to control table visibility
  const [promptTemplateString, setPromptTempateString] = useState("");
  const [promptName, setPromptName] = useState(""); // New state for Prompt Name
  const [promptVariables, setPromptVariables] = useState([]); // New state for Prompt Variables
  const [newVariable, setNewVariable] = useState(""); // New state for new prompt variable input
  const [editableError, setEditableError] = useState(null);
  const [isEditable, setIsEditable] = useState(true);
  const [availableVariables, setAvailableVariables] = useState([]);
  const [invalidVariables, setInvalidVariables] = useState([]);
  const [promptSearchTerm, setPromptSearchTerm] = useState("");
  const [promptSearchResults, setPromptSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [useTokenizerDefault, setUseTokenizerDefault] = useState(false);
  const [inputVariables, setInputVariables] = useState([]);
  const [outputVariables, setOutputVariables] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const PROMPTS_PER_PAGE = 4;

  console.log(newPromptTemplate, "newPromptTemplate");

  useEffect(() => {
    if (selectedModel?._id && selectedDataset?._id) {
      setIsLoading(true);
      axios
        .get(
          "get-all-prompt-templates-sortby-dataset-model",
          {
            withCredentials: true,
            params: {
              modelName: selectedModel.modelName,
              datasetName: selectedDataset.datasetName,
              search: promptSearchTerm
            },
          }
        )
        .then((response) => {
          setPromptTemplates(response.data);
          setPromptSearchResults([]);
          setError(null);
        })
        .catch((err) => setError(err.message))
        .finally(() => {
          setIsLoading(false);
          setShowTable(true);
        });
    }
  }, [selectedModel, selectedDataset, promptSearchTerm]);

  useEffect(() => {
    if (successMessage || error) {
      const timer = setTimeout(() => {
        setSuccessMessage("");
        setError(null);
      }, 5000);
      return () => clearTimeout(timer); // Clean up the timer on component unmount
    }
  }, [successMessage, error]);

  const extractAvailableVariables = useCallback(() => {
    if (!selectedDataset) return [];
    const { inputVariables, outputVariables } = categorizeVariables(selectedDataset);
    return [...inputVariables, ...outputVariables];
  }, [selectedDataset]);

  const validateTemplateVariables = (templateVars) => {
    const availableVars = extractAvailableVariables();
    if (availableVars.length > 0) {
      const invalid = templateVars.filter(v => !availableVars.includes(v));
      setInvalidVariables(invalid);
      return invalid.length === 0;
    }
    return true;
  };

  const handleSelectPromptTemplate = async (template) => {
    try {
      if (!template) {
        setError("Invalid prompt template.");
        return;
      }

      // Reset editable state before checking
      setIsEditable(true);
      setEditableError(null);

      // Check template editability
      const {data} = await axios.get(
        "get-prompt-template-editable-status",
        {
          withCredentials: true,
          params: { "promptTemplate": template._id },
        }
      );

      if (!data.fEditable) {
        setEditableError("PromptTemplate is already used in existing fine-tuning task.");
        setIsEditable(false);
        setSelectedPromptTemplate(template); // Still set the template even if not editable
        setShowTable(false);
        return;
      }

      // Only validate variables if not a finetuned model
      if (!selectedDataset?.isInstructionTuned) {
        const templateVars = extractVariablesFromTemplate(template.promptTemplate);
        if (!validateTemplateVariables(templateVars)) {
          setError(`Template contains invalid variables: ${invalidVariables.join(', ')}`);
          return;
        }
        setPromptVariables(templateVars);
      }

      setSelectedPromptTemplate(template);
      setPromptName(template.name || "");
      setPromptTempateString(template.promptTemplate || "");
      setShowTable(false);
    } catch (error) {
      setError(error.toString());
      setIsEditable(true); // Reset editable state on error
    }
  };

  const handleAddPromptTemplate = () => {
    if (selectedDataset?.isInstructionTuned) {
      setShowModal(true);
      return;
    }
    setNewPromptTemplate(selectedPromptTemplate || {});
    setPromptTempateString(selectedPromptTemplate?.promptTemplate);
    setShowModal(true);
  };

  const extractVariablesFromTemplate = (template) => {
    if (!template || typeof template !== 'string') return [];
    
    // Match variables in {{variable}} format, including those with spaces and special characters
    const variablePattern = /\{\{([^{}]+?)\}\}/g;
    const variables = new Set();
    
    let match;
    while ((match = variablePattern.exec(template)) !== null) {
      const variable = match[1].trim();
      if (variable) {
        variables.add(variable);
      }
    }

    return Array.from(variables);
  };

  const handleInputChange = async (e) => {
    const { name, value } = e.target;
    const updatedTemplate = { ...newPromptTemplate, [name]: value };

    if (name === "name") {
      setPromptName(value);
      const id = await GetPromptTemplateId({
        promptTemplateName: value,
      });
      updatedTemplate._id = id;
    } else if (name === "promptTemplate") {
      setPromptTempateString(value);
      
      // Only validate variables if not a finetuned model
      if (!selectedDataset?.isInstructionTuned) {
        const variables = extractVariablesFromTemplate(value);
        if (!validateTemplateVariables(variables)) {
          setError(`Template contains invalid variables: ${invalidVariables.join(', ')}`);
        } else {
          setError(null);
        }
        setPromptVariables(variables);
        updatedTemplate.promptVariables = variables;
      }
    }
    
    setNewPromptTemplate(updatedTemplate);
  };

  const handleSavePromptTemplate = async () => {
    if (selectedDataset?.isInstructionTuned) {
      setIsLoading(true);
      try {
        const payload = {
          _id: newPromptTemplate._id,
          name: newPromptTemplate.name,
          useTokenizerDefault: useTokenizerDefault,
          promptTemplate: useTokenizerDefault ? null : newPromptTemplate.promptTemplate,
        };
        const response = await axios.post(
          "upsert-prompt-template",
          payload,
          { withCredentials: true }
        );
        setSelectedPromptTemplate(response.data);
        setSuccessMessage("Prompt template saved successfully");
        setShowModal(false);
      } catch (err) {
        setError(err.toString());
      } finally {
        setIsLoading(false);
      }
      return;
    }

    const variables = extractVariablesFromTemplate(newPromptTemplate.promptTemplate);
    if (!validateTemplateVariables(variables)) {
      setError(`Cannot save template with invalid variables: ${invalidVariables.join(', ')}`);
      return;
    }

    setIsLoading(true);
    try {
      // Categorize variables
      const { inputVariables, outputVariables } = categorizeVariables(selectedDataset);
      const templateVars = variables.reduce((acc, v) => {
        if (inputVariables.includes(v)) {
          acc.inputVariables.push(v);
        } else if (outputVariables.includes(v)) {
          acc.outputVariables.push(v);
        }
        return acc;
      }, { inputVariables: [], outputVariables: [] });

      const payload = {
        _id: newPromptTemplate._id,
        name: newPromptTemplate.name,
        promptTemplate: newPromptTemplate.promptTemplate,
        inputVariables: templateVars.inputVariables,
        outputVariables: templateVars.outputVariables,
      };

      const response = await axios.post(
        "upsert-prompt-template",
        payload,
        { withCredentials: true }
      );
      
      setSelectedPromptTemplate(response.data);
      setSuccessMessage("Prompt template upserted successfully");
      setShowModal(false);
      setError(null);
    } catch (err) {
      setError(err.toString());
      setSuccessMessage("");
    } finally {
      setIsLoading(false);
      setShowTable(false);
    }
  };

  const handleCloseModal = () => {
    // Optional: Implement unsaved changes handling
    setShowModal(false);
  };

  const handleAddVariable = () => {
    if (newVariable && !promptVariables.includes(newVariable)) {
      setPromptVariables([...promptVariables, newVariable]);
      setNewPromptTemplate((prev) => ({
        ...prev,
        promptVariables: [...promptVariables, newVariable],
      }));
      setNewVariable("");
    }
  };

  const handleDeleteVariable = (variableToDelete) => {
    const newPromptVariables = promptVariables.filter(
      (variable) => variable !== variableToDelete
    );
    setPromptVariables(newPromptVariables);

    // Only attempt to update template string if it exists
    if (promptTemplateString) {
      const newPromptTemplate = promptTemplateString.replace(
        new RegExp(`{{${variableToDelete}}}`, "g"),
        ""
      );
      setPromptTempateString(newPromptTemplate);
      setNewPromptTemplate((prev) => ({
        ...prev,
        promptVariables: newPromptVariables,
        promptTemplate: newPromptTemplate,
      }));
    } else {
      // If no template string exists, just update the variables
      setNewPromptTemplate((prev) => ({
        ...prev,
        promptVariables: newPromptVariables,
      }));
    }
  };

  const handleShowTable = () => {
    setShowTable(true);
    setSelectedPromptTemplate(null);
    setIsEditable(true);
    setEditableError(null);
    setCurrentPage(1);
  };

  const debouncedSetSearchTerm = debounce((term) => {
    setPromptSearchTerm(term);
  }, 300);

  const handlePromptSearchChange = (e) => {
    const searchTerm = e.target.value;
    debouncedSetSearchTerm(searchTerm);
  };

  // Add new function to get tokenizer default template
  const getTokenizerDefaultTemplate = async () => {
    setIsLoading(true);
    try {
      console.log("\n\nstart");
      console.log(selectedModel.modelHfUrl, "selectedModel.modelHfUrl");
      const response = await axios.get(
        "get-tokenizer-default-template",
        {
          withCredentials: true,
          params: {
            modelId: selectedModel._id,
            modelRepo: selectedModel.modelHfUrl,
            modelFamily: selectedModel.modelBy,
          },
        }
      );
      console.log(response.data, "response.data");
      setPromptTempateString(response.data.chatTemplate);
      setNewPromptTemplate(prev => ({
        ...prev,
        promptTemplate: response.data.chatTemplate
      }));
      setSuccessMessage("Default tokenizer template loaded");
    } catch (err) {
      setError("Failed to get default tokenizer template: " + err.message);
    } finally {
      setIsLoading(false);
    }
  };

  // Modify Modal content rendering
  const renderModalContent = () => {
    if (selectedDataset?.isInstructionTuned) {
      return (
        <Form>
          <Form.Group className="mb-3" controlId="promptName">
            <Form.Label>Prompt Name</Form.Label>
            <Form.Control
              type="text"
              name="name"
              value={promptName}
              onChange={handleInputChange}
              placeholder="Enter prompt name"
            />
          </Form.Group>

          <Form.Group className="mb-4">
            <Form.Label>Use Tokenizer Default Template?</Form.Label>
            <div className="d-flex gap-2">
              <Button
                variant={useTokenizerDefault ? "primary" : "outline-primary"}
                onClick={() => setUseTokenizerDefault(true)}
              >
                Yes
              </Button>
              <Button
                variant={!useTokenizerDefault ? "primary" : "outline-primary"}
                onClick={() => setUseTokenizerDefault(false)}
              >
                No
              </Button>
            </div>
          </Form.Group>

          {!useTokenizerDefault && (
            <>
              <Form.Group className="mb-3" controlId="promptTemplate">
                <Form.Label>Prompt Template</Form.Label>
                <div className="d-flex gap-2 mb-2">
                  <Button 
                    variant="secondary" 
                    onClick={getTokenizerDefaultTemplate}
                    disabled={isLoading}
                  >
                    Get Tokenizer Default
                  </Button>
                </div>
                <Form.Control
                  as="textarea"
                  rows={15}
                  name="promptTemplate"
                  value={promptTemplateString}
                  onChange={handleInputChange}
                  placeholder="Enter prompt template"
                  style={{
                    fontFamily: 'monospace',
                    fontSize: '14px'
                  }}
                />
              </Form.Group>
            </>
          )}
        </Form>
      );
    }

    // Return existing modal content for non-finetuned datasets
    return (
      <Form>
        <Form.Group className="mb-3" controlId="promptName">
          <Form.Label>Prompt Name</Form.Label>
          <Form.Control
            type="text"
            name="name"
            value={promptName}
            onChange={handleInputChange}
            placeholder="Enter prompt name"
          />
        </Form.Group>

        {/* Add Available Variables Section */}
        <Form.Group className="mb-3">
          <Form.Label>Available Variables from Dataset</Form.Label>
          <Card className="bg-light">
            <Card.Body>
              <div className="d-flex flex-wrap gap-2">
                {extractAvailableVariables().map((variable, index) => (
                  <Button
                    key={index}
                    variant="outline-secondary"
                    size="sm"
                    onClick={() => {
                      const textareaElement = document.getElementById('promptTemplateTextarea');
                      if (!textareaElement) return;

                      const cursorPosition = textareaElement.selectionStart;
                      const currentValue = promptTemplateString || '';
                      const beforeCursor = currentValue.substring(0, cursorPosition);
                      const afterCursor = currentValue.substring(cursorPosition);
                      
                      const newValue = `${beforeCursor}{{${variable}}}${afterCursor}`;
                      
                      // Update the template string
                      setPromptTempateString(newValue);
                      
                      // Update the template in newPromptTemplate
                      setNewPromptTemplate(prev => ({
                        ...prev,
                        promptTemplate: newValue
                      }));

                      // Trigger variable extraction
                      const variables = extractVariablesFromTemplate(newValue);
                      if (!validateTemplateVariables(variables)) {
                        setError(`Template contains invalid variables: ${invalidVariables.join(', ')}`);
                      } else {
                        setError(null);
                      }
                      setPromptVariables(variables);

                      // Set focus back to textarea and update cursor position
                      setTimeout(() => {
                        textareaElement.focus();
                        const newCursorPosition = cursorPosition + variable.length + 4; // +4 for {{ and }}
                        textareaElement.setSelectionRange(newCursorPosition, newCursorPosition);
                      }, 0);
                    }}
                  >
                    {variable}
                  </Button>
                ))}
              </div>
              {extractAvailableVariables().length === 0 && (
                <div className="text-muted">
                  No variables available from dataset
                </div>
              )}
            </Card.Body>
          </Card>
        </Form.Group>

        <Form.Group className="mb-3" controlId="promptTemplate">
          <Form.Label>Prompt Template</Form.Label>
          <Form.Control
            id="promptTemplateTextarea"
            as="textarea"
            rows={5}
            name="promptTemplate"
            value={promptTemplateString}
            onChange={handleInputChange}
            placeholder="Enter prompt template using available variables"
          />
          {invalidVariables.length > 0 && (
            <Form.Text className="text-danger">
              Invalid variables used: {invalidVariables.join(', ')}
            </Form.Text>
          )}
        </Form.Group>

        <Form.Group className="mb-3" controlId="promptVariables">
          <Form.Label>Used Variables</Form.Label>
          {promptVariables.length > 0 ? (
            <div className="d-flex flex-wrap gap-2">
              {promptVariables.map((variable, index) => (
                <Badge 
                  key={index} 
                  bg={invalidVariables.includes(variable) ? "danger" : "primary"}
                  className="p-2 me-2"
                >
                  {variable}
                  <Button
                    variant="link"
                    className="p-0 ms-2 text-light"
                    onClick={() => handleDeleteVariable(variable)}
                  >
                    ×
                  </Button>
                </Badge>
              ))}
            </div>
          ) : (
            <div className="text-muted">No variables used in template</div>
          )}
        </Form.Group>
      </Form>
    );
  };

  // Add this utility function after other utility functions
  const paginatePrompts = (prompts) => {
    const indexOfLastPrompt = currentPage * PROMPTS_PER_PAGE;
    const indexOfFirstPrompt = indexOfLastPrompt - PROMPTS_PER_PAGE;
    return {
      currentPrompts: prompts.slice(indexOfFirstPrompt, indexOfLastPrompt),
      totalPages: Math.ceil(prompts.length / PROMPTS_PER_PAGE)
    };
  };

  // Add this effect to reset pagination when search term changes
  useEffect(() => {
    setCurrentPage(1);
  }, [promptSearchTerm]);

  return (
    <div className="mt-3">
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
      {successMessage && (
        <div
          style={{
            position: "fixed",
            top: "10px",
            right: "10px",
            zIndex: 1050,
          }}
        >
          <Alert variant="success">{successMessage}</Alert>
        </div>
      )}
      {selectedPromptTemplate && (
        <SelectPromptTemplateDiv
          selectedPromptTemplate={selectedPromptTemplate}
        />
      )}
      <div className="d-flex gap-2 align-items-center mb-3">
        <div>
          <label className="mb-1 fw-semibold">PromptTemplate</label>
        </div>
        <Button onClick={handleAddPromptTemplate} disabled={!isEditable}>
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
            {!selectedPromptTemplate
              ? "Add New Prompt Template"
              : "Edit Prompt Template"}
          </span>
        </Button>
        {!showTable && (
          <Button variant="secondary" onClick={handleShowTable}>
            Back to Table
          </Button>
        )}
      </div>
      {!isEditable && editableError && (
        <div className="text-danger mb-3">
          {editableError}
        </div>
      )}

      {selectedModel && selectedDataset && showTable && (
        <>
          <Form.Group className="mb-3">
            <Form.Control
              type="text"
              onChange={handlePromptSearchChange}
              placeholder="Search prompt templates..."
              style={{
                backgroundColor: selectedPromptTemplate ? "#e8ecef" : "#f0f8ff",
                color: selectedPromptTemplate ? "#6d757d" : "#000000",
              }}
            />
          </Form.Group>

          {isLoading && <Spinner animation="border" />}

          {!isLoading && (
            <>
              <div className="text-muted mb-2">
                Showing {Math.min(PROMPTS_PER_PAGE, promptTemplates.length)} of {promptTemplates.length} templates
              </div>
              <ShowPromptTemplatesTable
                promptTemplates={paginatePrompts(promptTemplates).currentPrompts}
                onSelectTemplate={handleSelectPromptTemplate}
                currentPage={currentPage}
                totalPages={paginatePrompts(promptTemplates).totalPages}
                onPageChange={(page) => {
                  setCurrentPage(page);
                  window.scrollTo(0, 0);
                }}
              />
            </>
          )}
        </>
      )}

      <Modal show={showModal} onHide={handleCloseModal} size="lg" centered>
        <Modal.Header closeButton>
          <Modal.Title>
            {!selectedPromptTemplate ? "Add New Prompt Template" : "Edit Prompt Template"}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {renderModalContent()}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleCloseModal}>
            Close
          </Button>
          <Button
            variant="primary"
            onClick={handleSavePromptTemplate}
            disabled={isLoading}
          >
            {isLoading ? (
              <>
                <Spinner size="sm" className="me-2" />
                Saving...
              </>
            ) : (
              newPromptTemplate._id ? "Update" : "Insert"
            )}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default PromptTemplateDiv;
