import React, { useState } from "react";
import axios from "./helpers/axiosInstance.js";
import { Form, Button, Container } from "react-bootstrap";

function finetuningAxolotl() {
  const [formData, setFormData] = useState({
    task_name: "",
    base_model: "",
    dataset_path: "",
    instruction: "",
    input: "",
    output: "",
    format: "",
    eval_size: "",
    seq_length: "",
    adapter: "",
    lora_r: "",
    lora_alpha: "",
    gradient_accumulation_step: "",
    micro_batch_size: "",
    num_epochs: "",
    lr_scheduler: "",
    learning_rate: "",
    train_on_input: false,
    warmup_step: "",
    max_steps: "",
    special_tokens: "",
    max_run_time_hours: "",
    max_run_time_minutes: "",
    hub_repo_name: ""
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prevState => ({
      ...prevState,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      console.log(formData);
      const response = await axios.post(
        "finetuning-axolotl-task", 
        formData
      );
      console.log('Finetuning request submitted:', response.data);
      alert('Finetuning request submitted successfully!');
    } catch (error) {
      console.error('Error submitting finetuning request:', error);
      alert('Error submitting finetuning request. Please try again.');
    }
  };

  return (
    <Container className="mt-4">
      <h2 className="mb-4">Finetuning Axolotl</h2>
      
      <Form onSubmit={handleSubmit}>
        <Form.Group className="mb-3">
          <Form.Label>Task Name:</Form.Label>
          <Form.Control
            type="text"
            name="task_name"
            value={formData.task_name}
            onChange={handleInputChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Base Model:</Form.Label>
          <Form.Control
            type="text"
            name="base_model"
            value={formData.base_model}
            onChange={handleInputChange}
            required
          />
        </Form.Group>


        <Form.Group className="mb-3">
          <Form.Label>Dataset Path:</Form.Label>
          <Form.Control
            type="text"
            name="dataset_path"
            value={formData.dataset_path}
            onChange={handleInputChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Instruction Column:</Form.Label>
          <Form.Control
            type="text"
            name="instruction"
            value={formData.instruction}
            onChange={handleInputChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Input Column:</Form.Label>
          <Form.Control
            type="text"
            name="input"
            value={formData.input}
            onChange={handleInputChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Output Column:</Form.Label>
          <Form.Control
            type="text"
            name="output"
            value={formData.output}
            onChange={handleInputChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Format:</Form.Label>
          <Form.Control
            as="textarea"
            name="format"
            value={formData.format}
            onChange={handleInputChange}
            rows={3}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Eval Size:</Form.Label>
          <Form.Control
            type="number"
            step="0.01"
            name="eval_size"
            value={formData.eval_size}
            onChange={handleInputChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Sequence Length:</Form.Label>
          <Form.Control
            type="number"
            name="seq_length"
            value={formData.seq_length}
            onChange={handleInputChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Adapter:</Form.Label>
          <Form.Control
            type="text"
            name="adapter"
            value={formData.adapter}
            onChange={handleInputChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>LoRA R:</Form.Label>
          <Form.Control
            type="number"
            name="lora_r"
            value={formData.lora_r}
            onChange={handleInputChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>LoRA Alpha:</Form.Label>
          <Form.Control
            type="number"
            name="lora_alpha"
            value={formData.lora_alpha}
            onChange={handleInputChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Gradient Accumulation Steps:</Form.Label>
          <Form.Control
            type="number"
            name="gradient_accumulation_step"
            value={formData.gradient_accumulation_step}
            onChange={handleInputChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Micro Batch Size:</Form.Label>
          <Form.Control
            type="number"
            name="micro_batch_size"
            value={formData.micro_batch_size}
            onChange={handleInputChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Number of Epochs:</Form.Label>
          <Form.Control
            type="number"
            name="num_epochs"
            value={formData.num_epochs}
            onChange={handleInputChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Learning Rate Scheduler:</Form.Label>
          <Form.Control
            type="text"
            name="lr_scheduler"
            value={formData.lr_scheduler}
            onChange={handleInputChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Learning Rate:</Form.Label>
          <Form.Control
            type="text"
            name="learning_rate"
            value={formData.learning_rate}
            onChange={handleInputChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Check
            type="checkbox"
            label="Train on Input"
            name="train_on_input"
            checked={formData.train_on_input}
            onChange={(e) => setFormData(prev => ({
              ...prev,
              train_on_input: e.target.checked
            }))}
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Warmup Steps:</Form.Label>
          <Form.Control
            type="number"
            name="warmup_step"
            value={formData.warmup_step}
            onChange={handleInputChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Max Steps:</Form.Label>
          <Form.Control
            type="number"
            name="max_steps"
            value={formData.max_steps}
            onChange={handleInputChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Special Tokens:</Form.Label>
          <Form.Control
            type="text"
            name="special_tokens"
            value={formData.special_tokens}
            onChange={handleInputChange}
            required
          />
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Max Run Time:</Form.Label>
          <div className="d-flex gap-3">
            <div>
              <Form.Control
                type="number"
                name="max_run_time_hours"
                value={formData.max_run_time_hours}
                onChange={handleInputChange}
                min="0"
                step="1"
                placeholder="Hours"
                required
              />
            </div>
            <div>
              <Form.Control
                type="number"
                name="max_run_time_minutes"
                value={formData.max_run_time_minutes}
                onChange={handleInputChange}
                min="0"
                max="59"
                step="1"
                placeholder="Minutes"
                required
              />
            </div>
          </div>
        </Form.Group>

        <Form.Group className="mb-3">
          <Form.Label>Hub Repository Name:</Form.Label>
          <Form.Control
            type="text"
            name="hub_repo_name"
            value={formData.hub_repo_name}
            onChange={handleInputChange}
            required
          />
        </Form.Group>

        <Button variant="primary" type="submit" className="mb-5">
          Submit Finetuning Request
        </Button>
      </Form>
    </Container>
  );
}

export default finetuningAxolotl; 