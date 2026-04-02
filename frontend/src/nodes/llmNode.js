// © 2025 Subhasish Nayak. All rights reserved.
// Unauthorized copying, modification, or distribution of this file is strictly prohibited.
// llmNode.js

import { useState, useEffect } from 'react';
import { Position } from 'reactflow';
import { BaseNode } from './BaseNode';
import { useStore } from '../store';

export const LLMNode = ({ id, data }) => {
  const updateNodeField = useStore((state) => state.updateNodeField);
  const [credentials, setCredentials] = useState([]);
  const [selectedCredential, setSelectedCredential] = useState(data?.CredentialId || '');

  useEffect(() => {
    const fetchCreds = async () => {
      try {
        const res = await fetch('http://localhost:8000/credentials');
        const d = await res.json();
        setCredentials(d);
      } catch (e) {
        console.error(e);
      }
    };
    fetchCreds();
  }, []);

  const handleCredentialChange = (e) => {
    setSelectedCredential(e.target.value);
    updateNodeField(id, 'CredentialId', e.target.value);
  };

  useEffect(() => {
    updateNodeField(id, 'CredentialId', selectedCredential);
  }, []);

  const handles = [
    { type: 'target', position: Position.Left, id: 'system', style: { top: '33%' } },
    { type: 'target', position: Position.Left, id: 'prompt', style: { top: '66%' } },
    { type: 'source', position: Position.Right, id: 'response' }
  ];

  return (
    <BaseNode id={id} label="LLM (OpenAI)" handles={handles} style={{ width: 220 }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px' }}>
          Authentication:
          <select value={selectedCredential} onChange={handleCredentialChange} className="nodrag" style={{ padding: '4px', borderRadius: '4px', background: 'rgba(0,0,0,0.2)', color: 'white', border: '1px solid #444' }}>
            <option value="">-- None --</option>
            {credentials.map(c => (
              <option key={c.id} value={c.id}>{c.name} ({c.type})</option>
            ))}
          </select>
        </label>
      </div>
    </BaseNode>
  );
}
