// © 2025 Subhasish Nayak. All rights reserved.
// Unauthorized copying, modification, or distribution of this file is strictly prohibited.
// inputNode.js

import { useState, useEffect } from 'react';
import { Position } from 'reactflow';
import { BaseNode } from './BaseNode';
import { useStore } from '../store';

export const InputNode = ({ id, data }) => {
  const updateNodeField = useStore((state) => state.updateNodeField);
  const [currName, setCurrName] = useState(data?.Name !== undefined ? data.Name : id.replace('customInput-', 'input_'));
  const [inputType, setInputType] = useState(data?.Type !== undefined ? data.Type : 'Text');

  const handleNameChange = (e) => {
    setCurrName(e.target.value);
    updateNodeField(id, 'Name', e.target.value);
  };

  const handleTypeChange = (e) => {
    setInputType(e.target.value);
    updateNodeField(id, 'Type', e.target.value);
  };

  // Set initial data in store on mount
  useEffect(() => {
    updateNodeField(id, 'Name', currName);
    updateNodeField(id, 'Type', inputType);
  }, []);

  const handles = [
    { type: 'target', position: Position.Left, id: 'in' },
    { type: 'source', position: Position.Right, id: 'value' }
  ];

  return (
    <BaseNode id={id} label="Input" handles={handles}>
      <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        Name:
        <input
          type="text"
          value={currName}
          onChange={handleNameChange}
        />
      </label>
      <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        Type:
        <select value={inputType} onChange={handleTypeChange}>
          <option value="Text">Text</option>
          <option value="File">File</option>
        </select>
      </label>
    </BaseNode>
  );
}
