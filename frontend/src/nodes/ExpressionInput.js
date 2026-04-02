import { useState, useRef, useEffect } from 'react';
import { useStore } from '../store';

export const ExpressionInput = ({ value, onChange, placeholder, style, nodeId }) => {
    const [showPopup, setShowPopup] = useState(false);
    const [cursorPos, setCursorPos] = useState(0);
    const [options, setOptions] = useState([]);
    const textAreaRef = useRef(null);
    const [popupStyle, setPopupStyle] = useState({});

    // Zustand selector to get edges and nodes to calculate upstream variables
    const edges = useStore((state) => state.edges);
    const nodes = useStore((state) => state.nodes);

    const getUpstreamNodes = (currentNodeId) => {
        const upstream = [];
        const checked = new Set();

        const traverse = (nId) => {
            if (checked.has(nId)) return;
            checked.add(nId);
            const incomingEdges = edges.filter(e => e.target === nId);
            for (const edge of incomingEdges) {
                const sourceNode = nodes.find(n => n.id === edge.source);
                if (sourceNode && !upstream.includes(sourceNode)) {
                    upstream.push(sourceNode);
                    traverse(sourceNode.id);
                }
            }
        };
        traverse(currentNodeId);
        return upstream;
    };

    const handleInput = (e) => {
        onChange(e);
        const text = e.target.value;
        const cPos = e.target.selectionStart;
        setCursorPos(cPos);

        // Check if user just typed {{
        if (text.substring(cPos - 2, cPos) === '{{') {
            const upstream = getUpstreamNodes(nodeId);
            const availableVars = upstream.map(n => n.id);
            setOptions(availableVars);
            setShowPopup(true);

            // Calculate basic popup position
            setPopupStyle({
                top: e.target.offsetTop + e.target.offsetHeight,
                left: e.target.offsetLeft
            });
        } else {
            setShowPopup(false);
        }
    };

    const insertVariable = (varName) => {
        const before = value.substring(0, cursorPos);
        const after = value.substring(cursorPos);

        // We already have {{ inserted by the user, just append varName and closing braces
        const newText = before + varName + '}}' + after;

        onChange({ target: { value: newText } });
        setShowPopup(false);

        if (textAreaRef.current) {
            textAreaRef.current.focus();
        }
    };

    return (
        <div style={{ position: 'relative', width: '100%' }}>
            <textarea
                ref={textAreaRef}
                value={value}
                onChange={handleInput}
                onClick={e => setCursorPos(e.target.selectionStart)}
                onKeyUp={e => setCursorPos(e.target.selectionStart)}
                placeholder={placeholder}
                style={{ ...style, width: '100%', boxSizing: 'border-box' }}
            />
            {showPopup && options.length > 0 && (
                <div style={{
                    position: 'absolute',
                    ...popupStyle,
                    zIndex: 1000,
                    background: '#2B2B40',
                    border: '1px solid #fca311',
                    borderRadius: '4px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.5)',
                    maxHeight: '150px',
                    overflowY: 'auto',
                    width: '100%'
                }}>
                    <div style={{ padding: '6px', fontSize: '11px', color: '#888', borderBottom: '1px solid #444' }}>Upstream Variables</div>
                    {options.map((opt, i) => (
                        <div
                            key={i}
                            onClick={() => insertVariable(opt)}
                            style={{
                                padding: '6px 10px',
                                cursor: 'pointer',
                                fontSize: '12px',
                                fontFamily: 'monospace',
                                color: '#00ff88'
                            }}
                            onMouseOver={(e) => e.target.style.background = '#fca311'}
                            onMouseOut={(e) => e.target.style.background = 'transparent'}
                        >
                            {opt}
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};
