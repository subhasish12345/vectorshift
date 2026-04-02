import { useState, useEffect } from 'react';
import { Position } from 'reactflow';
import { BaseNode } from './BaseNode';
import { useStore } from '../store';

export const ScheduleNode = ({ id, data }) => {
    const updateNodeField = useStore((state) => state.updateNodeField);
    const [intervalType, setIntervalType] = useState(data?.intervalType || 'minutes');
    const [intervalValue, setIntervalValue] = useState(data?.intervalValue || 5);

    useEffect(() => {
        updateNodeField(id, 'intervalType', intervalType);
    }, [intervalType, id, updateNodeField]);

    useEffect(() => {
        updateNodeField(id, 'intervalValue', intervalValue);
    }, [intervalValue, id, updateNodeField]);

    const handles = [
        { type: 'target', position: Position.Left, id: 'in' },
        { type: 'source', position: Position.Right, id: 'trigger', style: { top: '50%', backgroundColor: '#00ff88' } }
    ];

    return (
        <BaseNode id={id} label="Schedule Trigger" handles={handles} style={{ width: 250 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <p style={{ margin: 0, fontSize: '11px', color: '#888' }}>
                    Runs this pipeline automatically on an interval.
                </p>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    Run every:
                    <div style={{ display: 'flex', gap: '8px' }}>
                        <input
                            type="number"
                            min="1"
                            value={intervalValue}
                            onChange={(e) => setIntervalValue(parseInt(e.target.value) || 1)}
                            className="nodrag"
                            style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.2)', color: '#fff', border: '1px solid #444', padding: '4px', borderRadius: '4px' }}
                        />
                        <select
                            value={intervalType}
                            onChange={(e) => setIntervalType(e.target.value)}
                            className="nodrag"
                            style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.2)', color: '#fff', border: '1px solid #444', padding: '4px', borderRadius: '4px' }}
                        >
                            <option value="seconds">Seconds</option>
                            <option value="minutes">Minutes</option>
                            <option value="hours">Hours</option>
                            <option value="days">Days</option>
                        </select>
                    </div>
                </label>
            </div>
        </BaseNode>
    );
};
