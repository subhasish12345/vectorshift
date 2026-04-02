import re

class ExecutionEngine:
    def __init__(self, nodes, edges):
        self.nodes = {node.id: node for node in nodes}
        self.edges = edges
        self.adj = {node.id: [] for node in nodes}
        self.in_degree = {node.id: 0 for node in nodes}
        
        # Build adjacency list and in-degrees
        for edge in edges:
            if edge.source in self.adj and edge.target in self.adj:
                self.adj[edge.source].append(edge.target)
                self.in_degree[edge.target] += 1
                
    def get_execution_order(self):
        """Topological sort using Kahn's algorithm, with tie-breaking by node type to ensure Outputs run last."""
        queue = [node_id for node_id, degree in self.in_degree.items() if degree == 0]
        order = []
        
        while queue:
            # Sort the queue so that output nodes process last when there are topological ties
            queue.sort(key=lambda nid: 1 if self.nodes[nid].type == 'customOutput' else 0)
            
            current = queue.pop(0)
            order.append(current)
            
            for target in self.adj[current]:
                self.in_degree[target] -= 1
                if self.in_degree[target] == 0:
                    queue.append(target)
                    
        if len(order) != len(self.nodes):
            raise ValueError("Cycle detected in pipeline graph. Execution halted.")
            
        return order
        
    @staticmethod
    def resolve_expressions(data, context):
        """Recursively parses a dictionary/string looking for {{nodeId}} or {{nodeId.path.to.field}} and replacing it with the context value."""
        import json as _json
        
        if isinstance(data, str):
            # ── KEY FIX ──────────────────────────────────────────────────────
            # If the string looks like a JSON object/array, parse it first and
            # resolve expressions INSIDE the parsed structure.
            # This prevents multiline text values from breaking JSON syntax
            # when injected into a body template like:
            #   '{"messages": [{"content": "Summarize:\n\n{{text-1}}"}]}'
            stripped = data.strip()
            if stripped.startswith(('{', '[')):
                try:
                    parsed = _json.loads(stripped)
                    if isinstance(parsed, (dict, list)):
                        return ExecutionEngine.resolve_expressions(parsed, context)
                except (_json.JSONDecodeError, ValueError):
                    pass  # Not valid JSON, fall through to normal string handling
            # ─────────────────────────────────────────────────────────────────

            # Find all {{something}} patterns
            matches = re.finditer(r'\{\{([^}]+)\}\}', data)
            new_str = data
            for match in matches:
                full_match = match.group(0)   # e.g. {{api-1.choices.0.message.content}}
                var_expr = match.group(1).strip()  # e.g. api-1.choices.0.message.content

                # Support dot-notation path traversal: split on '.' but be careful with node IDs like 'api-1'
                # Strategy: the first segment that exists in context is the node ID, rest is the path
                val = None
                found = False
                
                # Try increasingly longer prefixes to find the node ID
                parts = var_expr.split('.')
                for i in range(len(parts), 0, -1):
                    node_id = '.'.join(parts[:i])
                    if node_id in context:
                        val = context[node_id]
                        path_parts = parts[i:]
                        # Traverse the remaining path
                        for key in path_parts:
                            if isinstance(val, dict) and key in val:
                                val = val[key]
                            elif isinstance(val, list):
                                try:
                                    val = val[int(key)]
                                except (ValueError, IndexError):
                                    val = None
                                    break
                            else:
                                val = None
                                break
                        found = True
                        break
                
                if not found:
                    continue
                    
                if val is None:
                    val = ""
                    
                # If entire string is just this expression, preserve type
                if data.strip() == full_match:
                    return val
                    
                # Cast complex types to string for inline injection
                if isinstance(val, (dict, list)):
                    val = _json.dumps(val, indent=2)
                    
                new_str = new_str.replace(full_match, str(val))
            return new_str

            
        elif isinstance(data, dict):
            return {k: ExecutionEngine.resolve_expressions(v, context) for k, v in data.items()}
        elif isinstance(data, list):
            return [ExecutionEngine.resolve_expressions(item, context) for item in data]
        else:
            return data
            
    def run(self, initial_inputs: dict):
        """Execute the DAG topologically, passing data along edges."""
        from nodes import NODE_HANDLERS
        
        order = self.get_execution_order()
        
        # execution_context[node_id] = node_output
        execution_context = {}
        skipped_nodes = set()
        
        for node_id in order:
            if node_id in skipped_nodes:
                continue

            node = self.nodes[node_id]
            handler = NODE_HANDLERS.get(node.type)
            
            if not handler:
                execution_context[node_id] = f"No handler implemented for type {node.type}"
                continue
                
            # Collect inputs for this node from incoming edges
            node_inputs = {}
            should_skip = False
            
            for edge in self.edges:
                if edge.target == node_id:
                     # 1. If parent was skipped, we must be skipped (cascade halting)
                     if edge.source in skipped_nodes:
                         should_skip = True
                         break
                         
                     source_output = execution_context.get(edge.source)
                     
                     # 2. Branch Halting Logic: If parent output is a dict of branches (e.g. from IF/Switch node)
                     if isinstance(source_output, dict) and edge.sourceHandle:
                         # ReactFlow sourceHandle has format "nodeId-branchKey" (e.g. "switch-1-branch_0")
                         # Strip the nodeId prefix to get just the branch key (e.g. "branch_0")
                         raw_handle = edge.sourceHandle
                         # Remove the "node_id-" prefix if present so we can look up in the output dict
                         branch_key = raw_handle.replace(f"{edge.source}-", "", 1)
                         
                         if branch_key in source_output:
                             branch_value = source_output[branch_key]
                             if branch_value is None:
                                 # This specific branch evaluated to false/inactive. Halt down this path.
                                 should_skip = True
                                 break
                             else:
                                 # The branch is active, pass only this branch's value forward
                                 source_output = branch_value
                     
                     # Extract handle injection name
                     handle_name = edge.targetHandle
                     if handle_name:
                         if '-' in handle_name:
                             handle_name = handle_name.split('-', 1)[1]
                         node_inputs[handle_name] = source_output
                     else:
                         node_inputs[f"default_{edge.source}"] = source_output
                                 
            if should_skip:
                skipped_nodes.add(node_id)
                execution_context[node_id] = "[SKIPPED]"
                continue

            # Also overlay any user-provided initial inputs
            if node_id in initial_inputs:
                node_inputs.update(initial_inputs[node_id])
                
            # Execute node logic
            try:
                print(f"--- EXECUTING NODE {node_id} ---")
                
                # Check for Array Iteration (List Items) from upstream graph edges
                is_iterating = False
                max_items = 0
                for edge_val in node_inputs.values():
                    if isinstance(edge_val, list):
                        is_iterating = True
                        max_items = max(max_items, len(edge_val))
                
                if is_iterating and max_items > 0:
                    print(f"DETECTED ARRAY INPUT. Iterating {max_items} times.")
                    node_outputs = []
                    for i in range(max_items):
                        # Construct a flat scope for this specific iteration
                        # 1. Slice the edge inputs
                        iter_inputs = {}
                        for k, v in node_inputs.items():
                            if isinstance(v, list):
                                iter_inputs[k] = v[i] if i < len(v) else v[-1]
                            else:
                                iter_inputs[k] = v
                                
                        # 2. Slice the global context so {{node-id}} resolves to the single item, not the whole array
                        iter_context = execution_context.copy()
                        for k, v in iter_context.items():
                            if isinstance(v, list):
                                iter_context[k] = v[i] if i < len(v) else v[-1]
                        
                        resolved_data = self.resolve_expressions(node.data, iter_context)
                        out = handler.execute(resolved_data, iter_inputs)
                        node_outputs.append(out)
                        
                    execution_context[node_id] = node_outputs
                    print(f"NODE ARRAY OUTPUT PRODUCED: {node_outputs}\n")
                
                else:
                    print(f"NODE INPUTS RECIEVED: {node_inputs}")
                    # RECURSIVELY TEMPLATE ALL VISUAL DATA PARAMS
                    resolved_data = self.resolve_expressions(node.data, execution_context)
                    
                    output = handler.execute(resolved_data, node_inputs)
                    print(f"NODE OUTPUT PRODUCED: {output}\n")
                    execution_context[node_id] = output
            except Exception as e:
                execution_context[node_id] = f"Error: {str(e)}"
                
        # Collect final results (anything from an Output node)
        final_results = {}
        for node_id, output in execution_context.items():
            if self.nodes[node_id].type == 'customOutput':
                final_results[node_id] = output
                
        return {
             "status": "success",
             "context": execution_context,
             "results": final_results
        }
