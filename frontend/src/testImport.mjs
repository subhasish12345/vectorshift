import fs from 'fs';
import { importN8nTemplate } from './n8nImporter.js';

const file = 'd:/vector shift project/awesome-n8n-templates-main/awesome-n8n-templates-main/Gmail_and_Email_Automation/A Very Simple _Human in the Loop_ Email Response System Using AI and IMAP.json';

try {
    const json = JSON.parse(fs.readFileSync(file, 'utf8'));
    const { nodes, edges } = importN8nTemplate(json);
    console.log(`Success: ${nodes.length} nodes, ${edges.length} edges`);
    
    fs.writeFileSync('test_output.json', JSON.stringify({nodes, edges}, null, 2));
    console.log('Saved to test_output.json');
} catch (e) {
    console.error('Crash:', e);
}
