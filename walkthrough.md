# VectorShift Submission Walkthrough

This repository contains the completed frontend and backend for the VectorShift Assessment, architected and built exclusively by Subhasish Nayak!

## Features Implemented

1. **Frontend React Flow Architecture**: 
   - We modularized the node structures by creating a powerful `BaseNode` abstraction.
   - It seamlessly handles node padding, flex layouts, dynamic UI scaling, and auto-spacing multiple handles dynamically along the left and right borders of the node.
   - 5 brand new node types were implemented mapping against this base component (`FilterNode`, `TransformNode`, `ApiNode`, `MergeNode`, `TimerNode`).

2. **Dynamic TextNode Auto-Scaling & Variable Processing**: 
   - The `<TextNode>` acts responsively, dynamically adjusting tracking width and height based on inner element values.
   - Variable parsing via standard regex (`/\{\{\s*([a-zA-Z_$][a-zA-Z0-9_$]*)\s*\}\}/g`) processes real-time user input and automatically adds React Flow target handles for each valid JavaScript variable extracted.

3. **Backend DAG Validation**: 
   - The Python `main.py` backend was refactored with CORS headers to parse pipeline payloads.
   - We iterate the nodes map to validate structurally safe dictionaries from the UI request block.
   - Finally, we run Depth-First Search array verification on graphs to detect Directed Acyclic Graph (DAG) cycles and safely return the values.

4. **Premium UI/UX Polish**: 
   - Replaced basic app CSS with a gorgeous Animated Space Background and glowing star patterns.
   - Refactored all basic UI nodes into highly detailed Glassmorphism aesthetic cards with interactive gradients, bespoke typography, and integrated dark-themed input boxes.
   - Replaced the basic browser `alert()` with a custom styling fluid React modal to display the backend analysis results gracefully.
   - Designed a polished space-themed animated glowing submit button.
   - Added Node Deletion capability directly from the UI header mapping Zustand filter logic.
   - Re-themed HTML scrollbars and React Flow edge SVGs to match the deep-dark glow theme.
   - Created a breathtaking Glassmorphism Introduction Landing Page attributing the architecture explicitly to Subhasish Nayak, serving as a gateway to the main logic application.

## Architecture

We moved all CSS rules over to the central `<index.css>`, eliminating inline styling technical debt and keeping components thin constraints. State maps the central global React Context efficiently leveraging `zustand`. To prevent UX looping, async promises on the Submit execution now temporarily disable form re-submissions.

Thank you for your time reviewing the approach!
