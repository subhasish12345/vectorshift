// © 2025 Subhasish Nayak. All rights reserved.
// Unauthorized copying, modification, or distribution of this file is strictly prohibited.
// textNode.js

import { useState, useRef, useEffect } from 'react';
import { Position } from 'reactflow';
import { BaseNode } from './BaseNode';
import { useStore } from '../store';

export const TextNode = ({ id, data }) => {
  const updateNodeField = useStore((state) => state.updateNodeField);
  const [currText, setCurrText] = useState(data?.Text !== undefined ? data.Text : '{{input}}');
  const textareaRef = useRef(null);

  const handleTextChange = (e) => {
    setCurrText(e.target.value);
    updateNodeField(id, 'Text', e.target.value);
  };

  // Initialize store on mount
  useEffect(() => {
    updateNodeField(id, 'Text', currText);
  }, []);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;

      textareaRef.current.style.width = '100%';
      // Setting explicit width based on scrollWidth, limited by reasonable mins/maxs
      const newWidth = Math.max(200, textareaRef.current.scrollWidth);
      textareaRef.current.style.width = `${newWidth}px`;
    }
  }, [currText]);

  // Extract variables
  // Extract variables, parsing dot-notation paths down to their base object
  const getVariables = (text) => {
    const regex = /\{\{\s*([^}]+)\s*\}\}/g;
    const matches = [...text.matchAll(regex)];
    // Extract base variable (e.g. response.data.users[0] -> response)
    const baseVars = matches.map(m => m[1].trim().split('.')[0]);
    return [...new Set(baseVars)];
  };

  const variables = getVariables(currText);

  const handles = [
    { type: 'target', position: Position.Left, id: 'in' }, // Always have a default input handle for basic sequence flow
    ...variables.map(v => ({ type: 'target', position: Position.Left, id: v })),
    { type: 'source', position: Position.Right, id: 'output' }
  ];

  return (
    <BaseNode id={id} label="Text" handles={handles}>
      <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        Text:
        <textarea
          ref={textareaRef}
          value={currText}
          onChange={handleTextChange}
          style={{ width: '100%', minHeight: '40px', resize: 'none', overflow: 'hidden', padding: '4px', boxSizing: 'border-box' }}
        />
      </label>
    </BaseNode>
  );
}
