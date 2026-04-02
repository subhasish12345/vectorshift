// © 2025 Subhasish Nayak. All rights reserved.
// Unauthorized copying, modification, or distribution of this file is strictly prohibited.
// mergeNode.js
import { Position } from 'reactflow';
import { BaseNode } from './BaseNode';

export const MergeNode = ({ id }) => {

    // A Merge Node waits for data from multiple upstream execution runs 
    // and zips them into an array before passing it to the right.
    // E.g. [ {branch_A_data}, {branch_B_data} ]

    const handles = [
        { type: 'target', position: Position.Left, id: `${id}-input-1`, style: { top: '35%' } },
        { type: 'target', position: Position.Left, id: `${id}-input-2`, style: { top: '65%' } },
        { type: 'source', position: Position.Right, id: `${id}-output`, style: { top: '50%' } },
    ];

    return (
        <BaseNode id={id} label="Merge Data" handles={handles} style={{ minWidth: '220px', outline: '2px solid #00f0ff' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', alignItems: 'center', textAlign: 'center' }}>
                <div style={{ fontSize: '12px', color: '#00f0ff', fontWeight: 'bold' }}>
                    Zips Multiple Arrays
                </div>
                <div style={{ fontSize: '10px', color: '#888' }}>
                    Waits for both Branch 1 and Branch 2 to complete before combining outputs.
                </div>
            </div>
        </BaseNode>
    );
};
