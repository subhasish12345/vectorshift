// © 2025 Subhasish Nayak. All rights reserved.
// Unauthorized copying, modification, or distribution of this file is strictly prohibited.
// BaseNode.js

import { Handle, Position } from 'reactflow';
import { useStore } from '../store';
import { shallow } from 'zustand/shallow';

export const BaseNode = ({ id, label, children, handles = [], style = {} }) => {
  const removeNode = useStore(state => state.removeNode);
  const nodeData = useStore(state => state.nodes.find(n => n.id === id)?.data || {});
  const setInspectData = useStore(state => state.setInspectData);
  const { executionStatus, executionData } = nodeData;

  const leftHandles = handles.filter(h => h.position === Position.Left);
  const rightHandles = handles.filter(h => h.position === Position.Right);

  const renderHandles = (handleGroup) => {
    return handleGroup.map((h, i) => {
      const topOffset = h.style?.top ? h.style.top : `${((i + 1) * 100) / (handleGroup.length + 1)}%`;
      return (
        <Handle
          key={h.id}
          type={h.type}
          position={h.position}
          id={h.id}
          style={{ ...h.style, top: topOffset }}
        />
      );
    });
  };

  let borderStyle = '1px solid #333';
  if (executionStatus === 'success') borderStyle = '2px solid #00ff88';
  if (executionStatus === 'error') borderStyle = '2px solid #ff4444';
  if (executionStatus === 'skipped') borderStyle = '2px solid #ff5e5e';

  return (
    <div className="card" style={{ ...style, border: borderStyle, transition: 'border 0.3s ease' }}>
      <div className="card-top">
        <div className="glass" />

        {/* Buttons positioned absolutely in the top right so they do not push layout */}
        <div style={{ position: 'absolute', right: '15px', top: '15px', zIndex: 100, display: 'flex', gap: '10px', alignItems: 'center' }}>
          {executionData && (
            <button
              onClick={(e) => { e.stopPropagation(); setInspectData({ id, label, data: executionData }); }}
              style={{ background: 'rgba(0,0,0,0.4)', border: '1px solid rgba(255,255,255,0.3)', borderRadius: '4px', color: '#fff', cursor: 'pointer', fontSize: '11px', padding: '3px 6px', display: 'flex', alignItems: 'center' }}
              title="Inspect JSON">
              🔍 Inspect
            </button>
          )}
          <button className="node-close-btn" style={{ position: 'relative', margin: 0 }} onClick={(e) => { e.stopPropagation(); removeNode(id); }} title="Delete Node">
            ×
          </button>
        </div>

        {/* Meta text kept strictly on the left */}
        <div className="meta" style={{ display: 'flex', justifyContent: 'flex-start', gap: '4px' }}>
          <span>VectorShift</span>
          <span>Node</span>
        </div>
        <div className="user">
          <div className="avatar">
            <span className="avatar-initial">{label.charAt(0)}</span>
          </div>
          <div className="info">
            <div className="name">{label}</div>
            <div className="status">
              <span className="dot" />
              Active
            </div>
          </div>
        </div>
      </div>
      {/* The handles must be direct children of the relative card container */}
      {renderHandles(leftHandles)}
      {renderHandles(rightHandles)}
      <div className="card-expand">
        <div className="section">
          {children}
        </div>
      </div>
    </div>
  );
};
