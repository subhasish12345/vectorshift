// © 2025 Subhasish Nayak. All rights reserved.
// Unauthorized copying, modification, or distribution of this file is strictly prohibited.
// transformNode.js
import { useState, useEffect } from 'react';
import { Position } from 'reactflow';
import { BaseNode } from './BaseNode';
import { useStore } from '../store';

export const TransformNode = ({ id, data }) => {
    const updateNodeField = useStore((state) => state.updateNodeField);
    const [transformType, setTransformType] = useState(data?.Type !== undefined ? data.Type : 'Uppercase');

    // Set initial data in store on mount
    useEffect(() => {
        updateNodeField(id, 'Type', transformType);
    }, []);

    const handles = [
        { type: 'target', position: Position.Left, id: 'input' },
        { type: 'source', position: Position.Right, id: 'output' }
    ];

    return (
        <BaseNode id={id} label="Transform" handles={handles}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                Type:
                <select value={transformType} onChange={(e) => {
                    setTransformType(e.target.value);
                    updateNodeField(id, 'Type', e.target.value);
                }}>
                    <option value="Uppercase">Uppercase</option>
                    <option value="Lowercase">Lowercase</option>
                    <option value="Trim">Trim</option>
                </select>
            </label>
        </BaseNode>
    );
};
