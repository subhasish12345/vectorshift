// © 2025 Subhasish Nayak. All rights reserved.
// Unauthorized copying, modification, or distribution of this file is strictly prohibited.
// filterNode.js
import { useState, useEffect } from 'react';
import { Position } from 'reactflow';
import { BaseNode } from './BaseNode';
import { useStore } from '../store';

export const FilterNode = ({ id, data }) => {
    const updateNodeField = useStore((state) => state.updateNodeField);
    const [condition, setCondition] = useState(data?.Condition || 'Equals');
    const [compareTo, setCompareTo] = useState(data?.CompareTo || '');

    useEffect(() => {
        updateNodeField(id, 'Condition', condition);
    }, [condition, id, updateNodeField]);

    useEffect(() => {
        updateNodeField(id, 'CompareTo', compareTo);
    }, [compareTo, id, updateNodeField]);

    const handles = [
        { type: 'target', position: Position.Left, id: 'input' },
        { type: 'source', position: Position.Right, id: 'true', style: { top: '30%', backgroundColor: '#00ff88' } },
        { type: 'source', position: Position.Right, id: 'false', style: { top: '70%', backgroundColor: '#ff4444' } }
    ];

    return (
        <BaseNode id={id} label="IF / ELSE Logic" handles={handles} style={{ width: 250 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <p style={{ margin: 0, fontSize: '11px', color: '#888' }}>
                    Routes flow based on conditions.
                </p>
                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    Value to compare:
                    <span style={{ fontSize: '10px', color: '#666' }}>Connect line to left dot</span>
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    Logic Rule:
                    <select value={condition} onChange={(e) => setCondition(e.target.value)} className="nodrag">
                        <option value="Equals">Equals (==)</option>
                        <option value="Contains">Contains (...) </option>
                        <option value="Greater Than">Greater Than (&gt;)</option>
                        <option value="Less Than">Less Than (&lt;)</option>
                    </select>
                </label>
                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    Compare to:
                    <input
                        type="text"
                        value={compareTo}
                        onChange={(e) => setCompareTo(e.target.value)}
                        placeholder="Expected value..."
                        className="nodrag"
                    />
                </label>
            </div>

            {/* Visual labels for the right side handle dots */}
            <div style={{ position: 'absolute', right: '-45px', top: '30%', fontSize: '10px', color: '#00ff88', transform: 'translateY(-50%)' }}>True</div>
            <div style={{ position: 'absolute', right: '-48px', top: '70%', fontSize: '10px', color: '#ff4444', transform: 'translateY(-50%)' }}>False</div>
        </BaseNode>
    );
};
