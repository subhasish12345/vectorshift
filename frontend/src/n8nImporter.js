// n8nImporter.js
// Converts n8n workflow JSON format into VectorShift ReactFlow nodes and edges.

// Maps n8n node type strings to VectorShift ReactFlow node types
const N8N_TYPE_MAP = {
    // Triggers
    'n8n-nodes-base.webhook': 'webhook',
    'n8n-nodes-base.scheduleTrigger': 'schedule',
    'n8n-nodes-base.emailReadImap': 'gmail',
    'n8n-nodes-base.formTrigger': 'webhook',

    // Data processing
    'n8n-nodes-base.httpRequest': 'api',
    'n8n-nodes-base.set': 'transform',
    'n8n-nodes-base.if': 'filter',
    'n8n-nodes-base.switch': 'switch',
    'n8n-nodes-base.merge': 'merge',
    'n8n-nodes-base.code': 'transform',
    'n8n-nodes-base.function': 'transform',

    // Apps
    'n8n-nodes-base.slack': 'slack',
    'n8n-nodes-base.gmail': 'gmail',
    'n8n-nodes-base.googleSheets': 'googleSheets',

    // AI / LLMs
    '@n8n/n8n-nodes-langchain.agent': 'llm',
    '@n8n/n8n-nodes-langchain.lmChatOpenAi': 'llm',
    '@n8n/n8n-nodes-langchain.lmChatGoogleGemini': 'llm',
    '@n8n/n8n-nodes-langchain.openAi': 'llm',
    '@n8n/n8n-nodes-langchain.chainLlm': 'llm',

    // Output / logging
    'n8n-nodes-base.respondToWebhook': 'customOutput',

    // SKIP these (visual-only n8n elements)
    'n8n-nodes-base.stickyNote': null,
};

/**
 * Extracts sensible initial node data from n8n node parameters.
 * This maps common n8n parameter keys to VectorShift field names.
 */
function extractNodeData(n8nNode, vsType) {
    const p = n8nNode.parameters || {};
    const base = { label: n8nNode.name };

    switch (vsType) {
        case 'api': {
            // Parse the body to upgrade outdated AI model names
            let rawBody = p.jsonBody || p.body || '{}';
            // Remove n8n's leading "=" expression syntax if present
            if (rawBody.startsWith('=')) rawBody = rawBody.slice(1).trim();

            // Auto-upgrade discontinued OpenRouter model names
            const OUTDATED_MODELS = [
                'meta-llama/llama-3.1-70b-instruct:free',
                'meta-llama/llama-3-70b-instruct:free',
                'meta-llama/llama-2-70b-chat:free',
            ];
            let fixedBody = rawBody;
            for (const oldModel of OUTDATED_MODELS) {
                if (fixedBody.includes(oldModel)) {
                    fixedBody = fixedBody.replace(oldModel, 'openrouter/auto');
                    console.log(`[n8nImporter] Upgraded model ${oldModel} → openrouter/auto`);
                }
            }

            // ── Translate n8n expressions to VectorShift expressions ──────────
            // n8n uses {{ $json.fieldName }} and {{ encodeURIComponent($json.field) }}
            // VectorShift uses {{ nodeId.field }} or {{ nodeId }}
            // Strategy: find the upstream gmail/input node ID from the connections
            // and replace n8n variables with references to it.

            // Replace encodeURIComponent($json.X) → the plain value (VS handles encoding)
            fixedBody = fixedBody.replace(/encodeURIComponent\s*\(\s*\$json\.(\w+)\s*\)/g, (_, field) => {
                // We'll use a placeholder that the engine resolves via upstream node
                return `{{UPSTREAM_EMAIL.${field}}}`;
            });

            // Replace {{ $json.X }} → {{UPSTREAM_EMAIL.X}}
            fixedBody = fixedBody.replace(/\{\{\s*\$json\.(\w+)\s*\}\}/g, (_, field) => {
                return `{{UPSTREAM_EMAIL.${field}}}`;
            });

            // Replace bare $json.X → {{UPSTREAM_EMAIL.X}}
            fixedBody = fixedBody.replace(/\$json\.(\w+)/g, (_, field) => {
                return `{{UPSTREAM_EMAIL.${field}}}`;
            });

            if (fixedBody.includes('UPSTREAM_EMAIL')) {
                console.log('[n8nImporter] Translated n8n $json expressions → UPSTREAM_EMAIL placeholders (will be resolved to upstream node ID at edge-build time)');
            }
            // ─────────────────────────────────────────────────────────────────

            // Set correct headers for OpenRouter/AI API calls
            const isOpenRouterCall = (p.url || '').includes('openrouter.ai');
            const defaultHeaders = isOpenRouterCall
                ? '{\n  "Content-Type": "application/json",\n  "HTTP-Referer": "http://localhost:3000",\n  "X-Title": "VectorShift"\n}'
                : '{}';

            return {
                ...base,
                URL: p.url || '',
                Method: (p.method || 'GET').toUpperCase(),
                Headers: defaultHeaders,
                Body: fixedBody,
            };
        }
        case 'slack':
            return {
                ...base,
                Channel: p.channelId?.value || p.channel || '#general',
                Message: p.text || '',
            };
        case 'gmail':
            return {
                ...base,
                Operation: 'read',
                MaxEmails: 5,
            };
        case 'googleSheets':
            return {
                ...base,
                Operation: p.operation || 'append',
                SpreadsheetId: p.documentId?.value || '',
                SheetName: p.sheetName?.value || 'Sheet1',
            };
        case 'filter':
            return {
                ...base,
                Condition: p.conditions?.conditions?.[0]?.operation || 'Contains',
                CompareTo: p.conditions?.conditions?.[0]?.rightValue || '',
            };
        case 'transform':
            return { ...base, Type: 'Uppercase' };
        case 'llm':
            return {
                ...base,
                SystemPrompt: p.options?.systemMessage || 'You are a helpful assistant.',
                Prompt: p.text || p.query || '{{input}}',
                Model: 'gpt-3.5-turbo',
                Provider: 'openai',
            };
        case 'webhook':
            return { ...base, Path: p.path || 'my-saved-pipeline' };
        case 'customInput':
            return { ...base, Name: n8nNode.name, Type: 'Text' };
        default:
            return { ...base, Text: n8nNode.name };
    }
}

/**
 * Main function: Parses an n8n workflow JSON object and returns
 * ReactFlow-compatible { nodes, edges } arrays.
 */
export function importN8nTemplate(workflowJson) {
    const n8nNodes = workflowJson.nodes || [];
    const n8nConnections = workflowJson.connections || {};

    // Step 1: Build a NAME -> ID map for looking up connections
    // n8n connections use node NAMES, but ReactFlow uses node IDs
    const nameToId = {};
    const vsNodes = [];
    let nodeCounter = {};

    for (const n8nNode of n8nNodes) {
        const vsType = N8N_TYPE_MAP[n8nNode.type];

        // Skip unsupported nodes (stickyNote etc)
        if (vsType === null) continue;

        // Assign a VectorShift-style ID
        const type = vsType || 'text';
        nodeCounter[type] = (nodeCounter[type] || 0) + 1;
        const newId = `${type}-${nodeCounter[type]}`;

        nameToId[n8nNode.name] = newId;

        // Get position from n8n (scale factor for our canvas)
        const x = (n8nNode.position?.[0] || 0) * 0.6 + 100;
        const y = (n8nNode.position?.[1] || 0) * 0.6 + 100;

        vsNodes.push({
            id: newId,
            type: type,
            position: { x, y },
            data: extractNodeData(n8nNode, type),
        });
    }

    // Normalize positions so the template always spawns starting at (100, 100) in the top-left
    if (vsNodes.length > 0) {
        const minX = Math.min(...vsNodes.map(n => n.position.x));
        const minY = Math.min(...vsNodes.map(n => n.position.y));
        vsNodes.forEach(node => {
            node.position.x = (node.position.x - minX) + 100;
            node.position.y = (node.position.y - minY) + 100;
        });
    }

    // Step 2: Convert n8n connections to ReactFlow edges
    const vsEdges = [];
    let edgeCounter = 0;

    for (const [sourceName, connectionGroups] of Object.entries(n8nConnections)) {
        const sourceId = nameToId[sourceName];
        if (!sourceId) continue;

        // n8n connection format: { main: [[{ node: "Target", type: "main", index: 0 }]] }
        const mainOutputs = connectionGroups.main || [];
        mainOutputs.forEach((outputGroup, outputIndex) => {
            if (!Array.isArray(outputGroup)) return;
            outputGroup.forEach((conn) => {
                const targetId = nameToId[conn.node];
                if (!targetId) return;

                const targetNode = vsNodes.find(n => n.id === targetId);
                const sourceNode = vsNodes.find(n => n.id === sourceId);

                const getSourceHandle = (t, node_id, idx) => {
                    if (t === 'filter') return idx === 0 ? 'true' : 'false';
                    if (t === 'switch') return `${node_id}-branch_${idx}`;
                    if (t === 'merge') return `${node_id}-output`;
                    if (t === 'llm' || t === 'api') return 'response';
                    if (t === 'webhook') return 'payload';
                    if (t === 'schedule') return 'trigger';
                    if (t === 'gmail' || t === 'slack' || t === 'googleSheets') return 'result';
                    if (t === 'input' || t === 'customInput') return 'value';
                    if (t === 'output' || t === 'customOutput') return 'out';
                    return 'output'; // text, transform, timer
                };

                const getTargetHandle = (t, node_id, connIdx) => {
                    if (t === 'switch') return `${node_id}-input`;
                    if (t === 'merge') return `${node_id}-input-${(connIdx || 0) + 1}`;
                    if (t === 'llm') return 'prompt';
                    if (t === 'api') return 'url';
                    if (t === 'filter' || t === 'transform') return 'input';
                    if (t === 'output' || t === 'customOutput') return 'value';
                    if (t === 'gmail' || t === 'slack' || t === 'googleSheets' || t === 'timer') return 'trigger';
                    return 'in'; // text, input, schedule, webhook
                };

                edgeCounter++;
                vsEdges.push({
                    id: `e${edgeCounter}`,
                    source: sourceId,
                    target: targetId,
                    sourceHandle: sourceNode ? getSourceHandle(sourceNode.type, sourceNode.id, outputIndex) : 'output',
                    targetHandle: targetNode ? getTargetHandle(targetNode.type, targetNode.id, conn.index) : 'in',
                    type: 'custom',
                    animated: true,
                    style: { stroke: '#00ff88' },
                });
            });
        });
    }

    // Step 3: Post-process — resolve UPSTREAM_EMAIL placeholders to actual upstream node IDs.
    // When the api node's body has {{UPSTREAM_EMAIL.from}}, replace UPSTREAM_EMAIL with
    // the ID of the node that feeds into it (e.g. customInput-1 or gmail-1).
    for (const node of vsNodes) {
        const body = node.data.Body || '';
        if (typeof body === 'string' && body.includes('UPSTREAM_EMAIL')) {
            // Find the edge(s) whose target is this node
            const incomingEdge = vsEdges.find(e => e.target === node.id);
            if (incomingEdge) {
                const upstreamId = incomingEdge.source;
                node.data.Body = body.replace(/UPSTREAM_EMAIL/g, upstreamId);
                console.log(`[n8nImporter] Resolved UPSTREAM_EMAIL → ${upstreamId} in ${node.id}`);
            } else {
                // No upstream edge — fall back to a generic placeholder
                node.data.Body = body.replace(/UPSTREAM_EMAIL/g, 'gmail-1');
            }
        }
    }

    return { nodes: vsNodes, edges: vsEdges };
}
