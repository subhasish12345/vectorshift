import fs from 'fs';
import { importN8nTemplate } from './n8nImporter.js';

const file = process.argv[2];
const json = JSON.parse(fs.readFileSync(file, 'utf8'));

try {
    const { nodes, edges } = importN8nTemplate(json);
    console.log(`Success: ${nodes.length} nodes, ${edges.length} edges`);
    // Check for edge issues
    for (const edge of edges) {
        const sourceNode = nodes.find(n => n.id === edge.source);
        const targetNode = nodes.find(n => n.id === edge.target);
        if (!sourceNode) console.error(`Edge ${edge.id} has invalid source ${edge.source}`);
        if (!targetNode) console.error(`Edge ${edge.id} has invalid target ${edge.target}`);
        console.log(`Edge: ${edge.source}[${edge.sourceHandle}] -> ${edge.target}[${edge.targetHandle}]`);
    }
} catch (e) {
    console.error('Crash:', e);
}
