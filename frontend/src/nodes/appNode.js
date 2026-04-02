import { useState, useEffect } from 'react';
import { Position } from 'reactflow';
import { BaseNode } from './BaseNode';
import { useStore } from '../store';

// A foundational React component that specific apps (Gmail, Sheets) can pass children to
export const AppNode = ({ id, data, appName, color, icon, children }) => {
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
        { type: 'target', position: Position.Left, id: 'trigger', style: { top: '50%' } },
        { type: 'source', position: Position.Right, id: 'result' }
    ];

    return (
        <BaseNode id={id} label={`${icon} ${appName}`} handles={handles} style={{ width: 300, borderTop: `4px solid ${color}` }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '11px', color: '#ccc' }}>
                    Credential to connect with:
                    <select value={selectedCredential} onChange={handleCredentialChange} className="nodrag" style={{ padding: '6px', borderRadius: '4px', background: 'rgba(0,0,0,0.3)', color: 'white', border: '1px solid #555' }}>
                        <option value="">-- Select Credential --</option>
                        {credentials.map(c => (
                            <option key={c.id} value={c.id}>{c.name} ({c.type})</option>
                        ))}
                    </select>
                </label>

                <hr style={{ border: 'none', borderTop: '1px solid #333', margin: '0' }} />

                {children}
            </div>
        </BaseNode>
    );
};
