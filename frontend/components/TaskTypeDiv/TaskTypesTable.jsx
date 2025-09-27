import React from 'react';
import { Table, Button } from 'react-bootstrap';

const TaskTypesTable = ({ taskTypes, onSelect }) => {
  return (
    <Table striped bordered>
      <thead>
        <tr>
          <th>Task Type Name</th>
          <th>Parent Task Type Name</th>
          <th>Show In Parent Search</th>
          <th>Metric Calculation File Name</th>
          <th>Select</th>
        </tr>
      </thead>
      <tbody>
        {taskTypes.length === 0 ? (
          <tr>
            <td colSpan="5" className="text-center">No match found</td>
          </tr>
        ) : (
          taskTypes.map((taskType) => (
            <tr key={taskType._id}>
              <td>{taskType.taskTypeName}</td>
              <td>{taskType.parentTaskType?.taskTypeName}</td>
              <td>{taskType.fShowInParentSearch ? 'Yes' : 'No'}</td>
              <td>{taskType.metricCalculationFile}</td>
              <td>
                <Button onClick={() => onSelect(taskType)}>Select</Button>
              </td>
            </tr>
          ))
        )}
      </tbody>
    </Table>
  );
};

export default TaskTypesTable;
