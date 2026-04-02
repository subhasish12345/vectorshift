from pydantic import BaseModel
from typing import List, Dict, Any, Optional

class Edge(BaseModel):
    id: str
    source: str
    target: str
    sourceHandle: Optional[str] = None
    targetHandle: Optional[str] = None

class Node(BaseModel):
    id: str
    type: str # 'customInput', 'llm', 'customOutput', 'text', 'filter', etc.
    position: Dict[str, float]
    data: Dict[str, Any]

class PipelineExecuteRequest(BaseModel):
    nodes: List[Node]
    edges: List[Edge]
    inputs: Optional[Dict[str, Any]] = None # e.g. { "node-id-1": { "value": "my input" } }

class PipelineSaveRequest(BaseModel):
    pipeline_id: str
    nodes: List[Node]
    edges: List[Edge]

class CredentialCreate(BaseModel):
    name: str
    type: str
    secret: Dict[str, str]

class CredentialResponse(BaseModel):
    id: int
    name: str
    type: str
