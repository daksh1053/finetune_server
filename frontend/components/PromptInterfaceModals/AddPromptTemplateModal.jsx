import React, { useState, useMemo, useEffect } from 'react';
import styles from './AddPromptTemplateModal.module.css';
import Select from 'react-select';
import { newAlert } from '../../slices/alertSlice';
import { useDispatch } from 'react-redux';
import axios from '../../helpers/axiosInstance';

const modelPricing = JSON.parse(process.env.REACT_APP_MODEL_PRICING || '{}');

const AddPromptTemplateModal = ({ 
  onClose, 
  onSave, 
  models, 
  selectedDatasetId,
  isViewMode = false,
  existingTemplate = null
}) => {
  const dispatch = useDispatch();
  const [dataObject, setDataObject] = useState(null);
  const [formData, setFormData] = useState({
    templateName: existingTemplate?.promptTemplate?.templateName || '',
    promptTemplate: existingTemplate?.promptTemplate?.promptTemplate || '',
    selectedModels: [],
    variableMapping: existingTemplate?.variableMapping || {},
    fAddModels: isViewMode
  });

  // Filter out already selected models
  const availableModels = useMemo(() => {
    if (!isViewMode || !existingTemplate) return models;
    
    const existingModelIds = new Set(existingTemplate.models.map(m => m._id));
    return models.filter(model => !existingModelIds.has(model.value));
  }, [models, existingTemplate, isViewMode]);

  // Transform models into grouped format with pricing
  const groupedModels = useMemo(() => {
    // Group models by modelFamily
    const modelsToGroup = isViewMode ? availableModels : models;
    const groupedByFamily = modelsToGroup.reduce((acc, model) => {
      const family = model.modelFamily || 'Other';
      if (!acc[family]) {
        acc[family] = [];
      }

      // Get pricing info for the model
      const provider = family.toLowerCase();
      // Use the model label/name instead of ID for pricing lookup
      const modelName = (model.label || model.name || '').toLowerCase();
      const pricing = modelPricing[provider]?.[modelName];

      // Store the original label for sorting
      const originalLabel = model.label || model.name;

      acc[family].push({
        value: model.value || model.id,
        originalLabel,
        label: (
          <div className={styles.modelOption}>
            <span>{originalLabel}</span>
            {pricing && (
              <span className={styles.modelPricing}>
                {`$${(pricing.prompt).toFixed(4)}/$${(pricing.completion).toFixed(4)} per 1k tokens`}
              </span>
            )}
          </div>
        ),
        modelFamily: family
      });
      return acc;
    }, {});

    // Sort models within each group using originalLabel
    Object.keys(groupedByFamily).forEach(family => {
      groupedByFamily[family].sort((a, b) => 
        (a.originalLabel || '').localeCompare(b.originalLabel || '')
      );
    });

    // Convert to format required by react-select and sort groups
    return Object.entries(groupedByFamily)
      .sort(([familyA], [familyB]) => 
        familyA.localeCompare(familyB)
      )
      .map(([family, models]) => ({
        label: family,
        options: models
      }));
  }, [isViewMode ? availableModels : models]);

  // Custom group label format
  const formatGroupLabel = (data) => (
    <div className={styles.groupLabel}>
      <span>{data.label}</span>
    </div>
  );

  const extractTemplateVariables = (template) => {
    const regex = /\{\{([^}]+)\}\}/g;
    const matches = [...template.matchAll(regex)];
    return matches.map(match => match[1].trim());
  };

  const handleChange = (field, value) => {
    setFormData(prev => {
      if (field === 'selectedModels') {
        // Map selected models to include originalLabel
        const selectedModels = value.map(model => ({
          value: model.value,
          modelFamily: model.modelFamily,
          label: model.originalLabel || model.label
        }));

        return {
          ...prev,
          [field]: selectedModels
        };
      }

      if (field === 'promptTemplate') {
        const variables = extractTemplateVariables(value);
        const newVariableMapping = { ...prev.variableMapping };
        
        // Add new variables
        variables.forEach(variable => {
          if (!newVariableMapping[variable]) {
            newVariableMapping[variable] = '';
          }
        });

        // Remove variables that are no longer in the template
        Object.keys(newVariableMapping).forEach(key => {
          if (!variables.includes(key)) {
            delete newVariableMapping[key];
          }
        });

        return {
          ...prev,
          [field]: value,
          variableMapping: newVariableMapping
        };
      }
      return {
        ...prev,
        [field]: value
      };
    });
  };

  const handleVariableMappingChange = (variable, value) => {
    setFormData(prev => ({
      ...prev,
      variableMapping: {
        ...prev.variableMapping,
        [variable]: value
      }
    }));
  };

  const handleSave = () => {
    onSave({
      ...formData,
    });
    onClose();
  };

  const getDataObjectForDataset = async () => {
    try {
      const response = await axios.get(
        `${process.env.REACT_APP_DATA_MASTER_BACK_END_DOMAIN}api/prompt-interface/get-testing-data-records/${selectedDatasetId}`,
        {
          params: {
            page:1,
            limit:1
          }
        }
      );
      
      if (response.status === 200) {
        const { records } = response.data;
        const dataObject = records[0]?.dataObject;
        setDataObject(dataObject);
      }
    } catch (error) {
      console.error('Error fetching data record for dataset:', error);
      dispatch(newAlert({
        message: 'Failed to fetch data record for dataset',
        type: 'danger'
      }));
    }
  };

  const dataObjectKeys = useMemo(() => {
    if (!dataObject) return [];
    return Object.keys(dataObject);
  }, [dataObject]);

  useEffect(() => {
    if(!isViewMode) {
      getDataObjectForDataset();
    }
  }, [selectedDatasetId]);

  const isAllVariablesMapped = useMemo(() => {
    const variableMappings = formData.variableMapping;
    return Object.values(variableMappings).every(value => value !== '');
  }, [formData.variableMapping]);

  // Add existing models display
  const ExistingModels = () => {
    if (!existingTemplate?.models?.length) return null;
    
    return (
      <div className={styles.existingModels}>
        {existingTemplate.models.map(model => (
          <span key={model._id} className={styles.modelTag}>
            {model.model}
          </span>
        ))}
      </div>
    );
  };

  return (
    <div className={styles.modalOverlay}>
      <div className={styles.modal}>
        <h2>{isViewMode ? 'Add Models' : 'Prompt Template'}</h2>
        
        <div className={styles.formGroup}>
          <input
            id="templateName"
            type="text"
            value={formData.templateName}
            onChange={(e) => handleChange('templateName', e.target.value)}
            placeholder="Enter template name"
            readOnly={isViewMode}
            className={isViewMode ? styles.readOnly : ''}
          />
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="promptTemplate">Prompt Template</label>
          <textarea
            id="promptTemplate"
            value={formData.promptTemplate}
            onChange={(e) => handleChange('promptTemplate', e.target.value)}
            placeholder="The quick brown {{animal1}} jumps over the lazy {{animal2}}."
            rows={4}
            readOnly={isViewMode}
            className={isViewMode ? styles.readOnly : ''}
          />
          {!isViewMode && (
            <div className={styles.templateTip}>
              {`Tip: use the {{varname}} syntax to add variables to your prompt.`}
            </div>
          )}
        </div>

        {Object.keys(formData.variableMapping).length > 0 && (
          <div className={styles.formGroup}>
            <label>Template Variables</label>
            <div className={styles.variableMappings}>
              {Object.keys(formData.variableMapping).map((variable) => (
                <div key={variable} className={styles.variableMapping}>
                  <span className={styles.variableName}>{variable}:</span>
                  <Select
                    options={dataObjectKeys.map(key => ({ value: key, label: key }))}
                    value={formData.variableMapping[variable] ? 
                      { value: formData.variableMapping[variable], label: formData.variableMapping[variable] } : 
                      null
                    }
                    onChange={(selected) => handleVariableMappingChange(variable, selected?.value || '')}
                    className={styles.variableSelect}
                                        placeholder="Select field from dataset to populate"
                    isDisabled={isViewMode}
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        <div className={styles.formGroup}>
          <label>Models</label>
          {isViewMode && <ExistingModels />}
          <Select
            isMulti
            options={groupedModels}
            value={formData.selectedModels}
            onChange={(selected) => handleChange('selectedModels', selected)}
            className={styles.select}
            classNamePrefix="select"
            placeholder={isViewMode ? "Select additional models..." : "Select models..."}
            menuPlacement="top"
            maxMenuHeight={180}
            formatGroupLabel={formatGroupLabel}
            styles={{
              groupHeading: (base) => ({
                ...base,
                position: 'sticky',
                top: '-6px',
                borderRadius: '8px 8px 0px 0px',
                backgroundColor: '#fff',
                padding: '4px',
                margin: 0,
                zIndex: 1,
              }),
              group: (base) => ({
                ...base,
                padding: 0,
              }),
              option: (base) => ({
                ...base,
                paddingLeft: '20px',
              }),
              menu: (base) => ({
                ...base,
                paddingTop: 0,
                paddingBottom: 0,
              }),
            }}
          />
        </div>

        <div className={styles.modalFooter}>
          <button onClick={onClose} className={styles.cancelButton}>
            Cancel
          </button>
          <button 
            onClick={handleSave}
            className={styles.saveButton}
            disabled={
              (!isViewMode && (!formData.templateName || !formData.promptTemplate)) || 
              !formData.selectedModels.length ||
              (!isViewMode && !isAllVariablesMapped)
            }
          >
            Create Tasks
          </button>
        </div>
      </div>
    </div>
  );
};

export default AddPromptTemplateModal;
