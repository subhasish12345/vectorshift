// © 2025 Subhasish Nayak. All rights reserved.
// Unauthorized copying, modification, or distribution of this file is strictly prohibited.
import { useState, useRef } from 'react';
import { CredentialsOverlay } from './credentials';
import { importN8nTemplate } from './n8nImporter';

import { shallow } from 'zustand/shallow';
import { useStore } from './store';

const selector = (state) => ({
    nodes: state.nodes,
    edges: state.edges,
    loadPipeline: state.loadPipeline,
    setExecutionTrace: state.setExecutionTrace,
    inspectData: state.inspectData,
    setInspectData: state.setInspectData,
});

export const SubmitButton = () => {
    const { nodes, edges, loadPipeline, setExecutionTrace, inspectData, setInspectData } = useStore(selector, shallow);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [showOverlay, setShowOverlay] = useState(false);
    const [submitResult, setSubmitResult] = useState(null);

    const [isExecuting, setIsExecuting] = useState(false);
    const [showExecutionOverlay, setShowExecutionOverlay] = useState(false);
    const [executionResult, setExecutionResult] = useState(null);
    const [showCredentials, setShowCredentials] = useState(false);
    const fileInputRef = useRef(null);

    const handleImport = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const json = JSON.parse(event.target.result);
                const { nodes, edges } = importN8nTemplate(json);
                if (nodes.length === 0) {
                    alert('No supported nodes found in this template. The template may use node types not yet supported by VectorShift.');
                    return;
                }
                console.log('n8n Importer Output Nodes:', JSON.stringify(nodes, null, 2));
                console.log('n8n Importer Output Edges:', JSON.stringify(edges, null, 2));
                loadPipeline(nodes, edges);
                alert(`✅ Imported "${json.name || file.name}" successfully!\n${nodes.length} nodes and ${edges.length} connections loaded onto the canvas.`);
            } catch (err) {
                alert('❌ Failed to parse n8n template: ' + err.message);
            }
        };
        reader.readAsText(file);
        // Reset file input so the same file can be re-imported
        e.target.value = null;
    };

    const handleLoadDemo = () => {
        const OPENROUTER_BODY = JSON.stringify({
            model: 'openrouter/auto',
            messages: [{
                role: 'user',
                content: `You are an email assistant. Summarize the following inbox emails.\n\nFor each email:\n- Start with the subject in BOLD\n- If it contains a deadline or action item, add 🚨 and put deadline in BOLD\n- If it's unimportant (newsletters, alerts, promos), keep it to 1 line\n- If important, list action items as bullet points\n\nHere are the emails:\n{{gmail-1}}`
            }]
        }, null, 2);

        const demoNodes = [
            {
                id: 'gmail-1',
                type: 'gmail',
                position: { x: 80, y: 250 },
                data: {
                    Operation: 'read',
                    MaxEmails: 5
                }
            },
            {
                id: 'api-1',
                type: 'api',
                position: { x: 460, y: 200 },
                data: {
                    Method: 'POST',
                    URL: 'https://openrouter.ai/api/v1/chat/completions',
                    Headers: JSON.stringify({
                        'Content-Type': 'application/json',
                        'HTTP-Referer': 'http://localhost:3000',
                        'X-Title': 'VectorShift'
                    }, null, 2),
                    Body: OPENROUTER_BODY
                }
            },
            {
                id: 'slack-1',
                type: 'slack',
                position: { x: 840, y: 250 },
                data: {
                    Channel: '#email-summaries',
                    Message: '📬 Inbox Summary:\n{{api-1.choices.0.message.content}}'
                }
            }
        ];

        const demoEdges = [
            { id: 'e1', source: 'gmail-1', target: 'api-1', type: 'custom', animated: true, style: { stroke: '#00ff88' } },
            { id: 'e2', source: 'api-1', target: 'slack-1', type: 'custom', animated: true, style: { stroke: '#00ff88' } },
        ];

        loadPipeline(demoNodes, demoEdges);
        alert('🚀 Gmail AI Pipeline loaded!\n\nGmail (Real Inbox) → OpenRouter AI → Slack\n\nThis will read your REAL emails, summarize them with AI, and send to Slack!\n\nClick "Run Pipeline" to go!');
    };

    const handleSubmit = async () => {
        setIsSubmitting(true);
        try {
            const response = await fetch('http://localhost:8000/pipelines/parse', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ nodes, edges })
            });
            const data = await response.json();
            setSubmitResult(data);
            setShowOverlay(true);
        } catch (error) {
            console.error(error);
            setSubmitResult({ error: 'Failed to submit pipeline error.' });
            setShowOverlay(true);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleExecute = async () => {
        setIsExecuting(true);
        try {
            const response = await fetch('http://localhost:8000/pipelines/execute', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ nodes, edges, inputs: {} }) // Could pass initial inputs if needed
            });
            const data = await response.json();
            setExecutionResult(data);
            setShowExecutionOverlay(true);
        } catch (error) {
            console.error(error);
            setExecutionResult({ status: 'error', message: 'Failed to execute pipeline.' });
            setShowExecutionOverlay(true);
        } finally {
            setIsExecuting(false);
        }
    };

    const [showHistoryOverlay, setShowHistoryOverlay] = useState(false);
    const [historyData, setHistoryData] = useState([]);

    const handleFetchHistory = async () => {
        try {
            const response = await fetch('http://localhost:8000/executions');
            const data = await response.json();
            setHistoryData(data);
            setShowHistoryOverlay(true);
        } catch (error) {
            console.error('Failed to fetch history', error);
            alert('Failed to fetch execution history.');
        }
    };

    const handleInspectFlow = async (log) => {
        // 1. Fetch the pipeline to load its graph
        if (log.pipeline_id && log.pipeline_id !== 'frontend-run') {
            try {
                const response = await fetch(`http://localhost:8000/pipelines/${log.pipeline_id}`);
                const data = await response.json();
                if (data.status === 'success') {
                    loadPipeline(data.nodes, data.edges);
                }
            } catch (e) {
                console.error("Could not load original pipeline graph", e);
            }
        }

        // 2. Inject the historical JSON trace into the UI state
        if (log.trace_json && log.trace_json.context) {
            setExecutionTrace(log.trace_json.context);
        }

        setShowHistoryOverlay(false);
        alert(`Loaded historical execution trace for run ${log.id}`);
    };

    const [isSaving, setIsSaving] = useState(false);

    const [showLoadOverlay, setShowLoadOverlay] = useState(false);
    const [availablePipelines, setAvailablePipelines] = useState([]);

    const handleFetchPipelines = async () => {
        try {
            const response = await fetch('http://localhost:8000/pipelines');
            const data = await response.json();
            setAvailablePipelines(data);
            setShowLoadOverlay(true);
        } catch (error) {
            console.error('Failed to fetch pipelines', error);
            alert('Failed to get saved pipelines list.');
        }
    };

    const handleLoadPipeline = async (pipeline_id) => {
        try {
            const response = await fetch(`http://localhost:8000/pipelines/${pipeline_id}`);
            const data = await response.json();
            if (data.status === 'success') {
                loadPipeline(data.nodes, data.edges);
                setShowLoadOverlay(false);
                alert(`Successfully loaded pipeline: ${pipeline_id}`);
            } else {
                alert(`Error: ${data.message}`);
            }
        } catch (error) {
            console.error('Failed to load', error);
            alert('Failed to load pipeline graph.');
        }
    };

    const handleSave = async () => {
        const pipelineId = prompt('Enter a unique name for this pipeline:', 'my-saved-pipeline');
        if (!pipelineId) return;

        setIsSaving(true);
        try {
            const response = await fetch('http://localhost:8000/pipelines/save', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ pipeline_id: pipelineId, nodes, edges })
            });

            if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Server returned ${response.status}: ${errorText}`);
            }

            const data = await response.json();
            alert(data.message);
        } catch (error) {
            console.error(error);
            alert('Save failed: ' + error.message);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="submit-container" style={{ display: 'flex', gap: '20px', justifyContent: 'center' }}>
            <button type="button" disabled={isSubmitting} onClick={handleSubmit} className="btn check-btn">
                <strong>{isSubmitting ? 'Checking...' : 'Check Pipeline'}</strong>
                <div id="container-stars">
                    <div id="btn-stars" />
                </div>
                <div id="glow">
                    <div className="circle" />
                    <div className="circle" />
                </div>
            </button>
            <button type="button" disabled={isSaving} onClick={handleSave} className="btn save-btn">
                <strong>{isSaving ? 'Saving...' : 'Save Pipeline'}</strong>
                <div id="container-stars">
                    <div id="btn-stars" />
                </div>
                <div id="glow">
                    <div className="circle" />
                    <div className="circle" />
                </div>
            </button>
            <button type="button" onClick={handleFetchPipelines} className="btn load-btn" style={{ background: '#555' }}>
                <strong>Load Pipeline</strong>
                <div id="container-stars">
                    <div id="btn-stars" />
                </div>
                <div id="glow">
                    <div className="circle" style={{ background: '#ccc' }} />
                    <div className="circle" style={{ background: '#ccc' }} />
                </div>
            </button>
            {/* Hidden file input for template import */}
            <input
                ref={fileInputRef}
                type="file"
                accept=".json"
                style={{ display: 'none' }}
                onChange={handleImport}
            />
            <button type="button" onClick={() => fileInputRef.current?.click()} className="btn" style={{ background: 'linear-gradient(135deg, #1a1a2e, #16213e)', border: '1px solid #00f0ff', color: '#00f0ff' }}>
                <strong>📥 Import n8n</strong>
                <div id="container-stars"><div id="btn-stars" /></div>
                <div id="glow"><div className="circle" style={{ background: '#00f0ff' }} /><div className="circle" style={{ background: '#00f0ff' }} /></div>
            </button>
            <button type="button" onClick={handleLoadDemo} className="btn" style={{ background: 'linear-gradient(135deg, #0d1b2a, #1b4332)', border: '1px solid #00ff88', color: '#00ff88' }}>
                <strong>🚀 Demo Pipeline</strong>
                <div id="container-stars"><div id="btn-stars" /></div>
                <div id="glow"><div className="circle" style={{ background: '#00ff88' }} /><div className="circle" style={{ background: '#00ff88' }} /></div>
            </button>
            <button type="button" disabled={isExecuting} onClick={handleExecute} className="btn execute-btn">
                <strong>{isExecuting ? 'Running...' : 'Run Pipeline'}</strong>
                <div id="container-stars">
                    <div id="btn-stars" />
                </div>
                <div id="glow">
                    <div className="circle" />
                    <div className="circle" />
                </div>
            </button>
            <button type="button" onClick={handleFetchHistory} className="btn" style={{ background: '#333' }}>
                <strong>Run History</strong>
                <div id="container-stars">
                    <div id="btn-stars" />
                </div>
                <div id="glow">
                    <div className="circle" style={{ background: '#aaa' }} />
                    <div className="circle" style={{ background: '#aaa' }} />
                </div>
            </button>
            <button type="button" onClick={() => setShowCredentials(true)} className="btn" style={{ background: '#fca311' }}>
                <strong>Credentials</strong>
                <div id="container-stars">
                    <div id="btn-stars" />
                </div>
                <div id="glow">
                    <div className="circle" style={{ background: '#ffa' }} />
                    <div className="circle" style={{ background: '#ffa' }} />
                </div>
            </button>

            {showCredentials && <CredentialsOverlay onClose={() => setShowCredentials(false)} />}

            {showLoadOverlay && (
                <div className="overlay-background">
                    <div className="overlay-card" style={{ maxWidth: '600px', width: '90%' }}>
                        <div className="overlay-header">
                            <h3>Load Saved Pipeline</h3>
                            <button className="overlay-close-btn" onClick={() => setShowLoadOverlay(false)}>×</button>
                        </div>
                        <div className="overlay-content" style={{ maxHeight: '60vh', overflowY: 'auto', textAlign: 'left' }}>
                            {availablePipelines.length === 0 ? (
                                <p>No pipelines saved yet.</p>
                            ) : (
                                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                                    {availablePipelines.map((p) => (
                                        <li key={p.id} style={{ padding: '12px', borderBottom: '1px solid #333', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <div>
                                                <strong>{p.id}</strong>
                                                <div style={{ fontSize: '10px', color: '#888' }}>Last Updated: {new Date(p.updated_at).toLocaleString()}</div>
                                            </div>
                                            <button onClick={() => handleLoadPipeline(p.id)} style={{ padding: '6px 12px', background: '#00ff88', color: '#000', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
                                                Load
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {showHistoryOverlay && (
                <div className="overlay-background">
                    <div className="overlay-card" style={{ maxWidth: '800px', width: '90%' }}>
                        <div className="overlay-header">
                            <h3>Execution History</h3>
                            <button className="overlay-close-btn" onClick={() => setShowHistoryOverlay(false)}>×</button>
                        </div>
                        <div className="overlay-content" style={{ maxHeight: '60vh', overflowY: 'auto', textAlign: 'left' }}>
                            {historyData.length === 0 ? (
                                <p>No executions found database.</p>
                            ) : (
                                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                                    <thead style={{ borderBottom: '1px solid #333' }}>
                                        <tr>
                                            <th style={{ padding: '8px', textAlign: 'left' }}>ID</th>
                                            <th style={{ padding: '8px', textAlign: 'left' }}>Pipeline</th>
                                            <th style={{ padding: '8px', textAlign: 'left' }}>Status</th>
                                            <th style={{ padding: '8px', textAlign: 'left' }}>Time (UTC)</th>
                                            <th style={{ padding: '8px', textAlign: 'left' }}>Action</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {historyData.map((log) => (
                                            <tr key={log.id} style={{ borderBottom: '1px solid #222' }}>
                                                <td style={{ padding: '8px' }}>{log.id}</td>
                                                <td style={{ padding: '8px' }}>{log.pipeline_id}</td>
                                                <td style={{ padding: '8px', color: log.status === 'error' ? '#ff4444' : '#00ff88' }}>
                                                    {log.status.toUpperCase()}
                                                </td>
                                                <td style={{ padding: '8px', color: '#888' }}>{new Date(log.created_at).toLocaleString()}</td>
                                                <td style={{ padding: '8px' }}>
                                                    <button onClick={() => handleInspectFlow(log)} style={{ padding: '4px 8px', background: '#00ff88', color: 'black', border: 'none', borderRadius: '4px', cursor: 'pointer', fontSize: '10px', fontWeight: 'bold' }}>
                                                        Inspect
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {showOverlay && (
                <div className="overlay-background">
                    <div className="overlay-card">
                        <div className="overlay-header">
                            <h3>Pipeline Analysis</h3>
                            <button className="overlay-close-btn" onClick={() => setShowOverlay(false)}>×</button>
                        </div>
                        <div className="overlay-content">
                            {submitResult.error ? (
                                <p className="error-text">{submitResult.error}</p>
                            ) : (
                                <ul>
                                    <li><span>Nodes Detected:</span> <strong>{submitResult.num_nodes}</strong></li>
                                    <li><span>Edges Connected:</span> <strong>{submitResult.num_edges}</strong></li>
                                    <li><span>Is Directed Acyclic Graph (DAG):</span>
                                        <strong className={submitResult.is_dag ? 'success' : 'error'}>
                                            {submitResult.is_dag ? ' True' : ' False'}
                                        </strong>
                                    </li>
                                </ul>
                            )}
                        </div>
                        <div className="overlay-footer">
                            <button className="overlay-ok-btn" onClick={() => setShowOverlay(false)}>Got it</button>
                        </div>
                    </div>
                </div>
            )}

            {showExecutionOverlay && (
                <div className="overlay-background">
                    <div className="overlay-card" style={{ maxWidth: '800px', width: '90%' }}>
                        <div className="overlay-header">
                            <h3>Execution Results</h3>
                            <button className="overlay-close-btn" onClick={() => setShowExecutionOverlay(false)}>×</button>
                        </div>
                        <div className="overlay-content" style={{ maxHeight: '60vh', overflowY: 'auto', textAlign: 'left' }}>
                            {executionResult?.status === 'error' ? (
                                <p className="error-text">Error: {executionResult.message}</p>
                            ) : (
                                <div>
                                    <h4 style={{ color: '#6aff6a', marginBottom: '10px' }}>Pipeline ran successfully</h4>

                                    <h5 style={{ color: '#fff', marginTop: '15px' }}>Final Output Results:</h5>
                                    <pre style={{ background: '#111', padding: '15px', borderRadius: '8px', color: '#0f0', overflowX: 'auto' }}>
                                        {JSON.stringify(executionResult?.results, null, 2)}
                                    </pre>

                                    <h5 style={{ color: '#fff', marginTop: '15px' }}>Full Execution Trace:</h5>
                                    <pre style={{ background: '#111', padding: '15px', borderRadius: '8px', color: '#aaa', overflowX: 'auto', fontSize: '12px' }}>
                                        {JSON.stringify(executionResult?.context, null, 2)}
                                    </pre>
                                </div>
                            )}
                        </div>
                        <div className="overlay-footer">
                            <button className="overlay-ok-btn" onClick={() => setShowExecutionOverlay(false)}>Close</button>
                        </div>
                    </div>
                </div>
            )}

            {inspectData && (
                <div className="overlay-background">
                    <div className="overlay-card" style={{ maxWidth: '600px', width: '90%' }}>
                        <div className="overlay-header">
                            <h3>Inspector: {inspectData.label} ({inspectData.id})</h3>
                            <button className="overlay-close-btn" onClick={() => setInspectData(null)}>×</button>
                        </div>
                        <div className="overlay-content" style={{ maxHeight: '60vh', overflowY: 'auto', textAlign: 'left', background: '#111', padding: '10px', borderRadius: '4px' }}>
                            <pre style={{ margin: 0, fontSize: '12px', color: '#00ff88', fontFamily: 'monospace', whiteSpace: 'pre-wrap' }}>
                                {typeof inspectData.data === 'object' ? JSON.stringify(inspectData.data, null, 2) : String(inspectData.data)}
                            </pre>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
