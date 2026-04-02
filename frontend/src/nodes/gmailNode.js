import { useState, useEffect } from 'react';
import { AppNode } from './appNode';
import { useStore } from '../store';
import { ExpressionInput } from './ExpressionInput';

export const GmailNode = ({ id, data }) => {
    const updateNodeField = useStore((state) => state.updateNodeField);

    const [operation, setOperation] = useState(data?.Operation || 'send');
    const [to, setTo] = useState(data?.To || '');
    const [subject, setSubject] = useState(data?.Subject || '');
    const [bodyText, setBodyText] = useState(data?.BodyText || '');

    const handleOpChange = (e) => {
        setOperation(e.target.value);
        updateNodeField(id, 'Operation', e.target.value);
    };

    useEffect(() => {
        updateNodeField(id, 'Operation', operation);
        updateNodeField(id, 'To', to);
        updateNodeField(id, 'Subject', subject);
        updateNodeField(id, 'BodyText', bodyText);
    }, []);

    return (
        <AppNode id={id} data={data} appName="Gmail" color="#EA4335" icon="📧">
            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                Operation:
                <select value={operation} onChange={handleOpChange}>
                    <option value="send">Send Email</option>
                    <option value="read">Read Emails</option>
                </select>
            </label>

            {operation === 'send' && (
                <>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        To (Email):
                        <input type="email" value={to} onChange={(e) => {
                            setTo(e.target.value);
                            updateNodeField(id, 'To', e.target.value);
                        }} placeholder="user@domain.com" />
                    </label>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        Subject:
                        <ExpressionInput
                            value={subject}
                            onChange={(e) => {
                                setSubject(e.target.value);
                                updateNodeField(id, 'Subject', e.target.value);
                            }}
                            nodeId={id}
                            style={{ padding: '4px', border: '1px solid #555', borderRadius: '4px', background: 'rgba(0,0,0,0.2)', color: 'white' }}
                        />
                    </label>
                    <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        Body (Plain text or {'{{context}}'}):
                        <ExpressionInput
                            value={bodyText}
                            onChange={(e) => {
                                setBodyText(e.target.value);
                                updateNodeField(id, 'BodyText', e.target.value);
                            }}
                            nodeId={id}
                            style={{ width: '100%', minHeight: '60px', fontSize: '12px', padding: '4px', border: '1px solid #555', borderRadius: '4px', background: 'rgba(0,0,0,0.2)', color: 'white' }}
                        />
                    </label>
                </>
            )}
        </AppNode>
    );
};
