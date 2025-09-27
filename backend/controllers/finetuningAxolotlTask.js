const path = require("path");
const fs = require('fs').promises;
const { spawn } = require('child_process');
const FinetuningAxolotlTaskModel = require("../schemas/finetuning_axolotl_task");
const FinetuningAxolotlExecutionModel = require("../schemas/finetuning_axolotl_execution");
const templatePath = path.join(__dirname, '../finetuningAxolotlTemplate/finetuneAxolotlBaseScript.py');

const finetuningAxolotlControler = {
  generatePythonScript: async (modelData) => {
    try {
      // Read the template file
      let template = await fs.readFile(templatePath, 'utf8');

      // Replace all placeholders with actual values
      const replacements = {
        '{{base_model}}': modelData.base_model,
        '{{dataset_path}}': modelData.dataset_path,
        '{{format}}': modelData.format,
        '{{eval_size}}': modelData.eval_size,
        '{{seq_length}}': modelData.seq_length,
        '{{adapter}}': modelData.adapter,
        '{{lora_r}}': modelData.lora_r,
        '{{lora_alpha}}': modelData.lora_alpha,
        '{{gradient_accumulation_step}}': modelData.gradient_accumulation_step,
        '{{micro_batch_size}}': modelData.micro_batch_size,
        '{{num_epochs}}': modelData.num_epochs,
        '{{lr_scheduler}}': modelData.lr_scheduler,
        '{{learning_rate}}': modelData.learning_rate,
        '{{train_on_input}}': modelData.train_on_input,
        '{{warmup_step}}': modelData.warmup_step,
        '{{max_steps}}': modelData.max_steps,
        '{{special_tokens}}': modelData.special_tokens,
        '{{task_name}}': modelData.task_name,
        '{{hub_repo_name}}': modelData.hub_repo_name
      };

      Object.keys(replacements).forEach(key => {
        template = template.replace(new RegExp(key, 'g'), replacements[key]);
      });

      // Store the generated script in MongoDB
      await FinetuningAxolotlTaskModel.findOneAndUpdate(
        { task_name: modelData.task_name },
        { 
          $set: { 
            python_script: template,
            script_generated_at: new Date()
          } 
        }
      );

      // console.log(template);

      return template;
    } catch (error) {
      console.error('Error generating Python script:', error);
      throw error;
    }
  },

  executePythonScript: async (taskName) => {
    try {
      // Get the script from MongoDB
      const task = await FinetuningAxolotlTaskModel.findOne({ task_name: taskName });
      if (!task || !task.python_script) {
        throw new Error('Script not found for task: ' + taskName);
      }

      console.log(`Starting execution for task: ${taskName}`);

      // Create a temporary directory for this execution
      const tempDir = path.join('/home/daksh/Desktop/tmp', `finetuning_${taskName}_${Date.now()}`);
      await fs.mkdir(tempDir, { recursive: true });
      console.log(`Created temporary directory: ${tempDir}`);
      
      // Write the script to a temporary file
      const scriptPath = path.join(tempDir, 'script.py');
      await fs.writeFile(scriptPath, task.python_script);
      console.log(`Written Python script to: ${scriptPath}`);

      // Create new execution record
      const execution = await FinetuningAxolotlExecutionModel.findOneAndUpdate(
        {
          task_name: taskName,
        },
        {
          $set: {
            execution_status: 'running',
            start_time: new Date()
          }
        },
        { upsert: true, new: true }
      );
      console.log(`Created execution record with ID: ${execution._id}`);

      // Path to the virtual environment
      const venvPath = '/home/daksh/Desktop/ax2t/myenv';
      const venvBinPath = path.join(venvPath, 'bin');
      
      // Spawn the Python process with modified environment
      const pythonProcess = spawn('/bin/bash', [], {
        cwd: tempDir,
        env: {
          PATH: `${venvBinPath}:/usr/local/bin:/usr/bin:/bin`,
          VIRTUAL_ENV: venvPath,
          PYTHONPATH: venvPath
        }
      });

      // Send commands to activate venv and run script
      pythonProcess.stdin.write(`set -e\n`);  // Exit on error
      pythonProcess.stdin.write(`source "${venvBinPath}/activate"\n`);
      pythonProcess.stdin.write(`which python\n`);  // Debug: check which python is being used
      pythonProcess.stdin.write(`python script.py\n`);
      pythonProcess.stdin.end();

      console.log('Python process spawned with virtual environment');

      let stdout = '';
      let stderr = '';

      pythonProcess.stdout.on('data', (data) => {
        const newData = data.toString();
        stdout += newData;
        console.log(`Python stdout: ${newData}`);
        // Update execution record with new stdout
        FinetuningAxolotlExecutionModel.findByIdAndUpdate(
          execution._id,
          { $set: { stdout: stdout } },
          { new: true }
        ).catch(console.error);
      });

      pythonProcess.stderr.on('data', (data) => {
        const newData = data.toString();
        stderr += newData;
        console.error(`Python stderr: ${newData}`);
        // Update execution record with new stderr
        FinetuningAxolotlExecutionModel.findByIdAndUpdate(
          execution._id,
          { $set: { stderr: stderr } },
          { new: true }
        ).catch(console.error);
      });

      pythonProcess.on('close', async (code) => {
        console.log(`Python process exited with code: ${code}`);
        const status = code === 0 ? 'completed' : 'failed';
        
        // Update execution record
        await FinetuningAxolotlExecutionModel.findByIdAndUpdate(
          execution._id,
          {
            $set: {
              execution_status: status,
              end_time: new Date(),
              error_message: code !== 0 ? `Process exited with code ${code}` : null
            }
          }
        );
        console.log(`Updated execution status to: ${status}`);

        // Update task status
        await FinetuningAxolotlTaskModel.findOneAndUpdate(
          { task_name: taskName },
          { $set: { status: status } }
        );

        // Clean up temporary directory
        // fs.rm(tempDir, { recursive: true, force: true })
        //   .then(() => console.log(`Cleaned up temporary directory: ${tempDir}`))
        //   .catch(console.error);
      });

      return execution._id;
    } catch (error) {
      console.error('Error executing Python script:', error);
      throw error;
    }
  },

  handleFinetuningTask: async (req, res) => {
    try {
      const {
        task_name,
        base_model,
        dataset_path,
        instruction,
        input,
        output,
        format,
        eval_size,
        seq_length,
        adapter,
        lora_r,
        lora_alpha,
        gradient_accumulation_step,
        micro_batch_size,
        num_epochs,
        lr_scheduler,
        learning_rate,
        train_on_input,
        warmup_step,
        max_steps,
        special_tokens,
        max_run_time_hours,
        max_run_time_minutes,
        hub_repo_name
      } = req.body;

      const criteria = {
        task_name: task_name 
      };

      const updateData = {
        task_name,
        base_model,
        dataset_path,
        instruction,
        input,
        output,
        format,
        eval_size,
        seq_length,
        adapter,
        lora_r,
        lora_alpha,
        gradient_accumulation_step,
        micro_batch_size,
        num_epochs,
        lr_scheduler,
        learning_rate,
        train_on_input,
        warmup_step,
        max_steps,
        special_tokens,
        max_run_time_hours,
        max_run_time_minutes,
        hub_repo_name,
        status: "pending"
      };

      const model = await FinetuningAxolotlTaskModel.findOneAndUpdate(
        criteria,
        { $set: updateData },
        { new: true, upsert: true }
      );

      // Generate the Python script and store it in MongoDB
      const scriptContent = await finetuningAxolotlControler.generatePythonScript(model);

      // Start script execution asynchronously
      finetuningAxolotlControler.executePythonScript(model.task_name)
        .catch(error => console.error('Error starting execution:', error));

      res.status(200).json({ 
        success: true, 
        message: "Finetuning task created successfully",
        data: model,
        script_content: scriptContent
      });
    } catch (error) {
      console.error("Error in handleFinetuning:", error);
      return res.status(500).json({ 
        success: false, 
        message: "Server error", 
        error: error.message 
      });
    }
  }
};

module.exports = finetuningAxolotlControler;
