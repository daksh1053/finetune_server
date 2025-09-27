import React, { useState } from "react";
import TaskTypeDiv from "../components/TaskTypeDiv/TaskTypeDiv.jsx";
import PromptTemplateDiv from "../components/PromptTemplateDiv/PromptTemplateDiv.jsx";
import ModelDiv from "../components/ModelDiv/ModelDiv.jsx";
import FineTuningTaskDiv from "../components/FineTuningTaskDiv/FineTuningTaskDiv.jsx";
import DatasetDiv from "../components/DataSetDiv/DataSetDiv.jsx";
import FileDiv from "../components/FileDiv/FileDiv.jsx";
import ConfigDiv from "../components/ConfigDiv/ConfigDiv.jsx";
import OutputTemplateDiv from "../components/OutputTemplateDiv/OutputTempateDiv.jsx";
import FinetuningFileDiv from "../components/FinetuningFileDiv/FinetuningFileDiv.jsx";

function Finetuning() {
  const [selectedTaskType, setSelectedTaskType] = useState(null);
  console.log("selectedTaskTYpe", selectedTaskType);

  const [selectedModel, setSelectedModel] = useState(null);
  console.log("selectedModle", selectedModel);

  const [selectedDataset, setSelectedDataset] = useState(null);

  console.log("selectedDataset", selectedDataset);

  const [selectedPromptTemplate, setSelectedPromptTemplate] = useState(null);

  console.log("selectedPromptTemplate", selectedPromptTemplate);

  const [selectedConfig, setSelectedConfig] = useState(null);

  console.log("selectedConfig", selectedConfig);

  const [selectedOutputTemplate, setSelectedOutputTemplate] = useState(null);

  return (
    <div className="px-4">
      <TaskTypeDiv
        selectedTaskType={selectedTaskType}
        setSelectedTaskType={setSelectedTaskType}
      />
      <DatasetDiv
        setSelectedDataset={setSelectedDataset}
        selectedDataset={selectedDataset}
      />
      <ModelDiv
        setSelectedModel={setSelectedModel}
        selectedModel={selectedModel}
      />
      <FileDiv />
      <PromptTemplateDiv
        selectedModel={selectedModel}
        selectedPromptTemplate={selectedPromptTemplate}
        setSelectedPromptTemplate={setSelectedPromptTemplate}
        selectedDataset={selectedDataset}
      />
      <OutputTemplateDiv
        selectedTaskType={selectedTaskType}
        setSelectedOutputTemplate={setSelectedOutputTemplate}
        selectedOutputTemplate={selectedOutputTemplate}
      />
      <ConfigDiv
        setSelectedConfig={setSelectedConfig}
        selectedConfig={selectedConfig}
        selectedModel={selectedModel}
      />
      <FinetuningFileDiv
        selectedDataset={selectedDataset}
        selectedModel={selectedModel}
      />
      <FineTuningTaskDiv
        selectedDataset={selectedDataset}
        selectedTaskType={selectedTaskType}
        selectedModel={selectedModel}
        selectedPromptTemplate={selectedPromptTemplate}
      />
    </div>
  );
}

export default Finetuning;
