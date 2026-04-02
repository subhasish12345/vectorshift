// © 2025 Subhasish Nayak. All rights reserved.
// Unauthorized copying, modification, or distribution of this file is strictly prohibited.
// toolbar.js

import { DraggableNode } from './draggableNode';

export const PipelineToolbar = () => {

    return (
        <div className="toolbar-container">
            <div className="toolbar-flex">
                <DraggableNode type='customInput' label='Input' />
                <DraggableNode type='llm' label='LLM' />
                <DraggableNode type='customOutput' label='Output' />
                <DraggableNode type='text' label='Text' />
                <DraggableNode type='filter' label='Filter' />
                <DraggableNode type='transform' label='Transform' />
                <DraggableNode type='api' label='API' />
                <DraggableNode type='webhook' label='Webhook' />
                <DraggableNode type='switch' label='Switch' />
                <DraggableNode type='merge' label='Merge' />
                <DraggableNode type='timer' label='Timer' />
                <DraggableNode type='schedule' label='Schedule' />
                <DraggableNode type='googleSheets' label='Google Sheets' />
                <DraggableNode type='gmail' label='Gmail' />
                <DraggableNode type='slack' label='Slack' />
            </div>
        </div>
    );
};
