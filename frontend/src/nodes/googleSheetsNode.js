import { useState, useEffect } from 'react';
import { AppNode } from './appNode';
import { useStore } from '../store';
import { ExpressionInput } from './ExpressionInput';

export const GoogleSheetsNode = ({ id, data }) => {
    const updateNodeField = useStore((state) => state.updateNodeField);

    const [operation, setOperation] = useState(data?.Operation || 'append');
    const [spreadsheetId, setSpreadsheetId] = useState(data?.SpreadsheetId || '');
    const [sheetName, setSheetName] = useState(data?.SheetName || 'Sheet1');
    const [rowJSON, setRowJSON] = useState(data?.RowJSON || '{\n  "Column A": "Value 1"\n}');

    const handleOpChange = (e) => {
        setOperation(e.target.value);
        updateNodeField(id, 'Operation', e.target.value);
    };

    useEffect(() => {
        updateNodeField(id, 'Operation', operation);
        updateNodeField(id, 'SpreadsheetId', spreadsheetId);
        updateNodeField(id, 'SheetName', sheetName);
        updateNodeField(id, 'RowJSON', rowJSON);
    }, []);

    return (
        <AppNode id={id} data={data} appName="Google Sheets" color="#0F9D58" icon="📊">
            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                Operation:
                <select value={operation} onChange={handleOpChange}>
                    <option value="append">Append Row</option>
                    <option value="read">Read Row(s)</option>
                </select>
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                Spreadsheet ID:
                <input type="text" value={spreadsheetId} onChange={(e) => {
                    setSpreadsheetId(e.target.value);
                    updateNodeField(id, 'SpreadsheetId', e.target.value);
                }} placeholder="1BxiMVs0XRY..." />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                Sheet Name:
                <input type="text" value={sheetName} onChange={(e) => {
                    setSheetName(e.target.value);
                    updateNodeField(id, 'SheetName', e.target.value);
                }} />
            </label>

            {operation === 'append' && (
                <label style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    Row Data (JSON):
                    <ExpressionInput
                        value={rowJSON}
                        onChange={(e) => {
                            setRowJSON(e.target.value);
                            updateNodeField(id, 'RowJSON', e.target.value);
                        }}
                        nodeId={id}
                        style={{ width: '100%', minHeight: '60px', fontFamily: 'monospace', fontSize: '11px', padding: '4px', border: '1px solid #555', borderRadius: '4px', background: 'rgba(0,0,0,0.2)', color: 'white' }}
                    />
                </label>
            )}
        </AppNode>
    );
};
