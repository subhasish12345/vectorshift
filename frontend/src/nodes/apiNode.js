// © 2025 Subhasish Nayak. All rights reserved.
// Unauthorized copying, modification, or distribution of this file is strictly prohibited.
// apiNode.js
import { useState, useEffect, useRef } from 'react';
import { Position } from 'reactflow';
import { BaseNode } from './BaseNode';
import { useStore } from '../store';
import { ExpressionInput } from './ExpressionInput';

export const ApiNode = ({ id, data }) => {
    const updateNodeField = useStore((state) => state.updateNodeField);

    // Fallback to undefined checking like we did in Phase 3
    const [method, setMethod] = useState(data?.Method !== undefined ? data.Method : 'GET');
    const [url, setUrl] = useState(data?.URL !== undefined ? data.URL : 'https://api.example.com/data');
    const [headers, setHeaders] = useState(data?.Headers !== undefined ? data.Headers : '{\n  "Content-Type": "application/json"\n}');
    const [body, setBody] = useState(data?.Body !== undefined ? data.Body : '{\n  "key": "value"\n}');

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

    // Auto-resize textareas
    const headersRef = useRef(null);
    const bodyRef = useRef(null);

    const autoResize = (ref) => {
        if (ref.current) {
            ref.current.style.height = 'auto';
            ref.current.style.height = `${ref.current.scrollHeight}px`;
        }
    };

    useEffect(() => { autoResize(headersRef); }, [headers]);
    useEffect(() => { autoResize(bodyRef); }, [body]);

    // Handlers
    const handleMethodChange = (e) => {
        setMethod(e.target.value);
        updateNodeField(id, 'Method', e.target.value);
    };
    const handleUrlChange = (e) => {
        setUrl(e.target.value);
        updateNodeField(id, 'URL', e.target.value);
    };
    const handleHeadersChange = (e) => {
        setHeaders(e.target.value);
        updateNodeField(id, 'Headers', e.target.value);
    };
    const handleBodyChange = (e) => {
        setBody(e.target.value);
        updateNodeField(id, 'Body', e.target.value);
    };
    const handleCredentialChange = (e) => {
        setSelectedCredential(e.target.value);
        updateNodeField(id, 'CredentialId', e.target.value);
    };

    // Initialize Zustand store on mount
    useEffect(() => {
        updateNodeField(id, 'Method', method);
        updateNodeField(id, 'URL', url);
        updateNodeField(id, 'Headers', headers);
        updateNodeField(id, 'Body', body);
        updateNodeField(id, 'CredentialId', selectedCredential);
    }, []);

    const handles = [
        { type: 'target', position: Position.Left, id: 'url', style: { top: '30%' } },
        { type: 'target', position: Position.Left, id: 'headers', style: { top: '55%' } },
        { type: 'target', position: Position.Left, id: 'body', style: { top: '80%' } },
        { type: 'source', position: Position.Right, id: 'response' }
    ];

    return (
        <BaseNode id={id} label="API Request" handles={handles} style={{ width: 280 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    Authentication:
                    <select value={selectedCredential} onChange={handleCredentialChange} style={{ padding: '4px', borderRadius: '4px', background: 'rgba(0,0,0,0.2)', color: 'white', border: '1px solid #444' }}>
                        <option value="">-- None --</option>
                        {credentials.map(c => (
                            <option key={c.id} value={c.id}>{c.name} ({c.type})</option>
                        ))}
                    </select>
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    Method:
                    <select value={method} onChange={handleMethodChange}>
                        <option value="GET">GET</option>
                        <option value="POST">POST</option>
                        <option value="PUT">PUT</option>
                        <option value="DELETE">DELETE</option>
                    </select>
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    URL:
                    <input type="text" value={url} onChange={handleUrlChange} />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    Headers (JSON):
                    <ExpressionInput
                        value={headers}
                        onChange={handleHeadersChange}
                        nodeId={id}
                        style={{ width: '100%', minHeight: '40px', fontFamily: 'monospace', fontSize: '11px', padding: '4px', border: '1px solid #555', borderRadius: '4px', background: 'rgba(0,0,0,0.2)', color: 'white' }}
                    />
                </label>

                {(method === 'POST' || method === 'PUT') && (
                    <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        Body (JSON):
                        <ExpressionInput
                            value={body}
                            onChange={handleBodyChange}
                            nodeId={id}
                            style={{ width: '100%', minHeight: '40px', fontFamily: 'monospace', fontSize: '11px', padding: '4px', border: '1px solid #555', borderRadius: '4px', background: 'rgba(0,0,0,0.2)', color: 'white' }}
                        />
                    </label>
                )}
            </div>
        </BaseNode>
    );
};
