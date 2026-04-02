import { useState, useEffect } from 'react';
import { Handle, Position } from 'reactflow';
import { BaseNode } from './BaseNode';
import { useStore } from '../store';
import { ExpressionInput } from './ExpressionInput';

export const SwitchNode = ({ id, data }) => {
    const updateNodeField = useStore((state) => state.updateNodeField);

    // Initial state: One default branch
    const [rules, setRules] = useState(data?.rules || [{ index: 0, operator: '==', value: '' }]);
    const [valueToEvaluate, setValueToEvaluate] = useState(data?.valueToEvaluate || '');

    useEffect(() => {
        updateNodeField(id, 'rules', rules);
        updateNodeField(id, 'valueToEvaluate', valueToEvaluate);
    }, []);

    const addRule = () => {
        const newRules = [...rules, { index: rules.length, operator: '==', value: '' }];
        setRules(newRules);
        updateNodeField(id, 'rules', newRules);
    };

    const updateRule = (i, field, value) => {
        const newRules = [...rules];
        newRules[i][field] = value;
        setRules(newRules);
        updateNodeField(id, 'rules', newRules);
    };

    const removeRule = (idx) => {
        // Must keep at least one rule for UI sanity
        if (rules.length <= 1) return;
        const newRules = rules.filter((_, i) => i !== idx);
        // re-index
        newRules.forEach((r, i) => r.index = i);
        setRules(newRules);
        updateNodeField(id, 'rules', newRules);
    };

    // Dynamically generate right-side output handles based on the number of rules!
    const dynamicHandles = [
        { type: 'target', position: Position.Left, id: `${id}-input` },
    ];

    rules.forEach((rule, i) => {
        dynamicHandles.push({
            type: 'source',
            position: Position.Right,
            id: `${id}-branch_${i}`,
            style: { top: `${35 + (i * 25)}%`, right: '-6px' }
        });
    });

    // Add one final handle for "Fallback/Default" (if no rules match)
    const fallbackIndex = rules.length;
    dynamicHandles.push({
        type: 'source',
        position: Position.Right,
        id: `${id}-branch_fallback`,
        style: { top: `${35 + (fallbackIndex * 25)}%`, right: '-6px', background: '#888' }
    });

    return (
        <BaseNode id={id} label="Switch Router" handles={dynamicHandles} style={{ minWidth: '300px', outline: '2px solid #a855f7' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '11px', color: '#a855f7', fontWeight: 'bold' }}>Multi-Branch Logic Router</div>

                <label className="base-node-field">
                    Value to Evaluate:
                    <ExpressionInput
                        value={valueToEvaluate}
                        onChange={(e) => {
                            setValueToEvaluate(e.target.value);
                            updateNodeField(id, 'valueToEvaluate', e.target.value);
                        }}
                        nodeId={id}
                    />
                    <span style={{ fontSize: '9px', color: '#a855f7', marginTop: '2px' }}>
                        💡 Type {'{{'}  to pick the upstream node ID from the popup
                    </span>
                </label>

                <div style={{ width: '100%', borderTop: '1px solid #333', margin: '8px 0' }}></div>

                {rules.map((rule, index) => (
                    <div key={index} style={{ display: 'flex', gap: '6px', alignItems: 'center', background: 'rgba(255,255,255,0.05)', padding: '6px', borderRadius: '4px' }}>
                        <span style={{ fontSize: '10px', color: '#888', width: '15px' }}>{index}</span>
                        <select
                            value={rule.operator}
                            onChange={(e) => updateRule(index, 'operator', e.target.value)}
                            className="base-node-input"
                            style={{ padding: '4px', width: '80px', height: 'auto' }}
                        >
                            <option value="==">==</option>
                            <option value="!=">!=</option>
                            <option value=">">&gt;</option>
                            <option value="<">&lt;</option>
                            <option value="contains">Contains</option>
                        </select>

                        <ExpressionInput
                            value={rule.value}
                            onChange={(e) => updateRule(index, 'value', e.target.value)}
                            nodeId={id}
                            style={{ flex: 1, padding: '4px' }}
                        />

                        <button onClick={() => removeRule(index)} style={{ background: 'transparent', border: 'none', color: '#ff5e5e', cursor: 'pointer', padding: '0 4px' }}>×</button>
                    </div>
                ))}

                <button
                    onClick={addRule}
                    style={{ background: '#a855f7', color: '#fff', border: 'none', padding: '6px', borderRadius: '4px', cursor: 'pointer', fontSize: '11px', fontWeight: 'bold', marginTop: '4px' }}
                >
                    + Add Routing Rule
                </button>

                <div style={{ fontSize: '10px', color: '#888', marginTop: '4px', textAlign: 'center' }}>
                    * Bottom grey handle is the Default/Fallback path
                </div>
            </div>
        </BaseNode>
    );
};
