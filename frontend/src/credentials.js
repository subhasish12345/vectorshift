import { useState, useEffect } from 'react';

export const CredentialsOverlay = ({ onClose }) => {
    const [credentials, setCredentials] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    // Form state
    const [name, setName] = useState('');
    const [type, setType] = useState('api_key');
    const [secret, setSecret] = useState('');
    const [email, setEmail] = useState('');  // For gmail_app_password type

    const fetchCredentials = async () => {
        try {
            const res = await fetch('http://localhost:8000/credentials');
            const data = await res.json();
            setCredentials(data);
        } catch (e) {
            console.error("Failed to fetch credentials", e);
        }
    };

    useEffect(() => {
        fetchCredentials();
    }, []);

    const handleCreate = async (e) => {
        e.preventDefault();
        setIsLoading(true);
        try {
            await fetch('http://localhost:8000/credentials', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name,
                    type,
                    secret: type === 'gmail_app_password'
                        ? { "email": email, "key": secret }
                        : { "key": secret }
                })
            });
            setName('');
            setSecret('');
            setEmail('');
            fetchCredentials();
        } catch (err) {
            alert('Error creating credential');
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm("Delete this credential?")) return;
        try {
            await fetch(`http://localhost:8000/credentials/${id}`, { method: 'DELETE' });
            fetchCredentials();
        } catch (err) {
            alert('Error deleting credential');
        }
    };

    return (
        <div style={{
            position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
            backgroundColor: 'rgba(0,0,0,0.8)', zIndex: 1000, display: 'flex',
            justifyContent: 'center', alignItems: 'center'
        }}>
            <div style={{
                backgroundColor: '#1E1E2F', padding: '30px', borderRadius: '12px',
                width: '600px', boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
                color: 'white', fontFamily: 'sans-serif', maxHeight: '80vh', overflowY: 'auto'
            }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                    <h2 style={{ margin: 0, color: '#fca311' }}>🔐 Secure Credentials Vault</h2>
                    <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#888', cursor: 'pointer', fontSize: '20px' }}>&times;</button>
                </div>

                <form onSubmit={handleCreate} style={{ display: 'flex', gap: '10px', marginBottom: '30px', background: '#2B2B40', padding: '15px', borderRadius: '8px' }}>
                    <input
                        type="text" placeholder="Credential Name (e.g. My OpenAI)" required
                        value={name} onChange={e => setName(e.target.value)}
                        style={{ flex: 1, padding: '8px', borderRadius: '4px', border: 'none' }}
                    />
                    <select
                        value={type} onChange={e => setType(e.target.value)}
                        style={{ padding: '8px', borderRadius: '4px', border: 'none' }}
                    >
                        <option value="api_key">API Key</option>
                        <option value="bearer_token">Bearer Token</option>
                        <option value="gmail_app_password">📧 Gmail App Password</option>
                        <option value="google_oauth">Google OAuth</option>
                        <option value="slack_oauth">Slack OAuth</option>
                    </select>
                    {type === 'gmail_app_password' && (
                        <input
                            type="email" placeholder="Your Gmail address" required
                            value={email} onChange={e => setEmail(e.target.value)}
                            style={{ flex: 1, padding: '8px', borderRadius: '4px', border: 'none' }}
                        />
                    )}
                    <input
                        type="password" placeholder="Secret Key" required
                        value={secret} onChange={e => setSecret(e.target.value)}
                        style={{ flex: 1, padding: '8px', borderRadius: '4px', border: 'none' }}
                    />
                    <button disabled={isLoading} style={{ padding: '8px 16px', background: '#00ff88', color: '#000', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
                        {isLoading ? 'Saving...' : 'Vault It'}
                    </button>
                </form>

                <h3 style={{ borderBottom: '1px solid #444', paddingBottom: '10px' }}>Saved Credentials</h3>
                {credentials.length === 0 ? (
                    <p style={{ color: '#888', fontStyle: 'italic' }}>No credentials saved yet.</p>
                ) : (
                    <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '10px' }}>
                        <thead>
                            <tr style={{ borderBottom: '2px solid #444', textAlign: 'left', color: '#aaa' }}>
                                <th style={{ padding: '8px' }}>Name</th>
                                <th style={{ padding: '8px' }}>Type</th>
                                <th style={{ padding: '8px' }}>Secret</th>
                                <th style={{ padding: '8px' }}>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {credentials.map(c => (
                                <tr key={c.id} style={{ borderBottom: '1px solid #333' }}>
                                    <td style={{ padding: '12px 8px', fontWeight: 'bold' }}>{c.name}</td>
                                    <td style={{ padding: '12px 8px' }}><span style={{ background: '#444', padding: '4px 8px', borderRadius: '4px', fontSize: '12px' }}>{c.type}</span></td>
                                    <td style={{ padding: '12px 8px', color: '#00ff88', fontFamily: 'monospace' }}>••••••••••••</td>
                                    <td style={{ padding: '12px 8px' }}>
                                        <button onClick={() => handleDelete(c.id)} style={{ padding: '4px 8px', background: '#ff4444', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Delete</button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}

            </div>
        </div>
    );
};
