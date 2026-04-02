// © 2025 Subhasish Nayak. All rights reserved.
// Unauthorized copying, modification, or distribution of this file is strictly prohibited.
// outputNode.js

import { useState, useEffect } from 'react';
import { Position } from 'reactflow';
import { BaseNode } from './BaseNode';
import { useStore } from '../store';

export const OutputNode = ({ id, data }) => {
  const updateNodeField = useStore((state) => state.updateNodeField);
  const [currName, setCurrName] = useState(data?.Name !== undefined ? data.Name : id.replace('customOutput-', 'output_'));
  const [outputType, setOutputType] = useState(data?.Type !== undefined ? data.Type : 'Text');

  const handleNameChange = (e) => {
    setCurrName(e.target.value);
    updateNodeField(id, 'Name', e.target.value);
  };

  const handleTypeChange = (e) => {
    setOutputType(e.target.value);
    updateNodeField(id, 'Type', e.target.value);
  };

  // Set initial data in store on mount
  useEffect(() => {
    updateNodeField(id, 'Name', currName);
    updateNodeField(id, 'Type', outputType);
  }, []);

  const handles = [
    { type: 'target', position: Position.Left, id: 'value' },
    { type: 'source', position: Position.Right, id: 'out' }
  ];

  return (
    <BaseNode id={id} label="Output" handles={handles}>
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
        <select value={outputType} onChange={handleTypeChange}>
          <option value="Text">Text</option>
          <option value="File">Image</option>
        </select>
      </label>
    </BaseNode>
  );
}
