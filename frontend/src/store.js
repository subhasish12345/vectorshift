// © 2025 Subhasish Nayak. All rights reserved.
// Unauthorized copying, modification, or distribution of this file is strictly prohibited.
// store.js

import { create } from "zustand";
import {
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  MarkerType,
} from 'reactflow';

export const useStore = create((set, get) => ({
  nodes: [],
  edges: [],
  nodeIDs: {},
  inspectData: null,
  setInspectData: (data) => set({ inspectData: data }),
  getNodeID: (type) => {
    const newIDs = { ...get().nodeIDs };
    if (newIDs[type] === undefined) {
      newIDs[type] = 0;
    }
    newIDs[type] += 1;
    set({ nodeIDs: newIDs });
    return `${type}-${newIDs[type]}`;
  },
  addNode: (node) => {
    set({
      nodes: [...get().nodes, node]
    });
  },
  removeNode: (nodeId) => {
    set({
      nodes: get().nodes.filter((n) => n.id !== nodeId),
      // Also clean up any edges connected to this node
      edges: get().edges.filter((e) => e.source !== nodeId && e.target !== nodeId)
    });
  },
  removeEdge: (edgeId) => {
    set({
      edges: get().edges.filter((e) => e.id !== edgeId)
    });
  },
  onNodesChange: (changes) => {
    set({
      nodes: applyNodeChanges(changes, get().nodes),
    });
  },
  onEdgesChange: (changes) => {
    set({
      edges: applyEdgeChanges(changes, get().edges),
    });
  },
  onConnect: (connection) => {
    set({
      edges: addEdge({ ...connection, type: 'custom', animated: true, markerEnd: { type: MarkerType.Arrow, height: '20px', width: '20px' } }, get().edges),
    });
  },
  updateNodeField: (nodeId, fieldName, fieldValue) => {
    set({
      nodes: get().nodes.map((node) => {
        if (node.id === nodeId) {
          node.data = { ...node.data, [fieldName]: fieldValue };
        }
        return node;
      }),
    });
  },
  loadPipeline: (nodes, edges) => {
    set({ nodes, edges });
  },
  setExecutionTrace: (context) => {
    // context is a dictionary: { "node_id": output_json }
    set({
      nodes: get().nodes.map((node) => {
        const trace = context[node.id];
        let status = 'pending';
        if (trace) {
          if (typeof trace === 'string' && trace.startsWith('Error')) status = 'error';
          else if (trace === '[SKIPPED]') status = 'skipped';
          else status = 'success';
        }

        node.data = {
          ...node.data,
          executionStatus: status,
          executionData: trace
        };
        return node;
      }),
    });
  }
}));
