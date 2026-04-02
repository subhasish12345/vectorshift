import { useState, useEffect } from 'react';
import { Position } from 'reactflow';
import { BaseNode } from './BaseNode';
import { useStore } from '../store';

export const WebhookNode = ({ id, data }) => {
    const [webhookUrl, setWebhookUrl] = useState('');

    useEffect(() => {
        // Generate the webhook URL based on the current window location and node ID
        // In a real production app this would use a secure uuid, but node ID works for demo
        const baseUrl = 'http://localhost:8000';
        setWebhookUrl(`${baseUrl}/webhooks/my-saved-pipeline`);
    }, []);

    const handles = [
        { type: 'target', position: Position.Left, id: 'in' },
        { type: 'source', position: Position.Right, id: 'payload' }
    ];

    return (
        <BaseNode id={id} label="Webhook Trigger" handles={handles} style={{ width: 300 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <p style={{ margin: 0, fontSize: '11px', color: '#888' }}>
                    Triggers pipeline via HTTP POST request to this URL.
                </p>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    Test Webhook URL:
                    <input
                        type="text"
                        value={webhookUrl}
                        readOnly
                        style={{ backgroundColor: 'rgba(0,0,0,0.2)', color: '#00ff88', fontFamily: 'monospace', fontSize: '10px' }}
                    />
                </label>

                <p style={{ margin: 0, fontSize: '10px', color: '#666' }}>
                    Payload available at {"{{ webhook_1.body }}"}
                </p>
            </div>
        </BaseNode>
    );
};
