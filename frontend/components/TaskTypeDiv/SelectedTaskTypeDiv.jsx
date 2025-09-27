import React from 'react';

const SelectedTaskTypeDiv = ({ taskType }) => {
  return (
    <div>
      <span style={{display:"flex"}}>
      <h5>
      Selected TaskType:
      </h5>
      <p style={{marginLeft:"5px"}}>
      {taskType}
      </p>
      </span>
    </div>
  );
};

export default SelectedTaskTypeDiv;
