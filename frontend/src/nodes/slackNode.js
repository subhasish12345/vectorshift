import { useState, useEffect } from 'react';
import { AppNode } from './appNode';
import { useStore } from '../store';
import { ExpressionInput } from './ExpressionInput';

export const SlackNode = ({ id, data }) => {
    const updateNodeField = useStore((state) => state.updateNodeField);

    const [channel, setChannel] = useState(data?.Channel || '');
    const [message, setMessage] = useState(data?.Message || '');

    useEffect(() => {
        updateNodeField(id, 'Channel', channel);
        updateNodeField(id, 'Message', message);
    }, []);

    return (
        <AppNode id={id} data={data} appName="Slack" color="#E01E5A" icon="💬">
            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                Channel (e.g., #general or U12345):
                <ExpressionInput
                    value={channel}
                    onChange={(e) => {
                        setChannel(e.target.value);
                        updateNodeField(id, 'Channel', e.target.value);
                    }}
                    nodeId={id}
                    style={{ padding: '4px', border: '1px solid #555', borderRadius: '4px', background: 'rgba(0,0,0,0.2)', color: 'white' }}
                />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                Message:
                <ExpressionInput
                    value={message}
                    onChange={(e) => {
                        setMessage(e.target.value);
                        updateNodeField(id, 'Message', e.target.value);
                    }}
                    nodeId={id}
                    style={{ width: '100%', minHeight: '60px', fontSize: '12px', padding: '4px', border: '1px solid #555', borderRadius: '4px', background: 'rgba(0,0,0,0.2)', color: 'white' }}
                />
            </label>
        </AppNode>
    );
};
