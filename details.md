# VectorShift Assessment: Simple Beginner Notes

## 1. What is this project?
This is a small visual app where you build a pipeline using boxes (nodes) and lines (edges).  
You drag nodes onto a canvas, connect them, and submit the graph for validation.

## 2. What did VectorShift ask for?
They asked for 4 parts:
1. Create a reusable node abstraction and add 5 new nodes.
2. Improve styling (clean, unified UI).
3. Upgrade Text node:
   - auto-resize as text grows
   - create dynamic input handles for `{{variableName}}`
4. Connect frontend to backend:
   - send nodes + edges
   - backend returns `num_nodes`, `num_edges`, `is_dag`
   - show this in an alert

## 3. Are we doing the task correctly?
Mostly yes. Core logic is implemented and matches the assignment.

What is already done:
- `BaseNode` abstraction created and existing nodes refactored.
- 5 extra nodes added (`filter`, `transform`, `api`, `merge`, `timer`).
- Text node parses `{{variable}}` and creates dynamic left handles.
- Submit button sends graph to backend.
- Backend counts nodes/edges and checks DAG.

What still needs final polish:
- In `frontend/src/ui.js`, fix `100wv` to `100vw`.
- Ensure Text node also grows in width (not only height) to fully match wording.
- Final UI polish and consistent styling pass.
- Final demo recording and submission packaging.

## 4. How does the app work?
1. Frontend stores graph state (nodes, edges) using Zustand.
2. ReactFlow renders drag-drop canvas and connections.
3. On submit, frontend sends graph JSON to FastAPI backend.
4. Backend analyzes graph and returns counts + DAG validity.
5. Frontend shows a user-friendly alert with results.

## 5. Tech stack used
- Frontend: JavaScript, React, ReactFlow, Zustand, CSS
- Backend: Python, FastAPI

## 6. Expected quality (what they evaluate)
- Correct functionality
- Clean architecture (reusable components)
- Good UI consistency
- Clear code organization
- Working frontend-backend integration
- Professional walkthrough recording

## 7. Real-world use
- Building complex logic visually
- Data processing pipelines
- No-code/low-code automation builders

## 8. What to build next (immediate checklist)
1. Fix `100wv` typo.
2. Add width auto-resize behavior in Text node.
3. Finish UI styling polish.
4. Test both DAG and cyclic cases.
5. Record 3-5 minute walkthrough.
6. Zip code and submit with required filename format.

## 9. Run locally
Backend:
1. Open terminal in `backend`
2. Run `python -m uvicorn main:app --reload`

Frontend:
1. Open terminal in `frontend`
2. Run `npm start`
