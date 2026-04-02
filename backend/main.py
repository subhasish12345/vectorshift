from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from scheduler import scheduler, sync_pipelines_to_scheduler
import logging

logging.basicConfig(level=logging.INFO)

app = FastAPI()

@app.on_event("startup")
async def startup_event():
    scheduler.start()
    sync_pipelines_to_scheduler()
    logging.info("APScheduler started and sync complete.")

@app.on_event("shutdown")
async def shutdown_event():
    scheduler.shutdown()
    logging.info("APScheduler shutdown.")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000", "http://localhost:3001", "http://localhost:3002",
        "http://127.0.0.1:3000", "http://127.0.0.1:3001", "http://127.0.0.1:3002"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get('/')
def read_root():
    return {'Ping': 'Pong'}

@app.post('/pipelines/parse')
async def parse_pipeline(request: Request):
    data = await request.json()
    nodes = data.get('nodes', [])
    edges = data.get('edges', [])
    
    valid_edges = []
    for edge in edges:
        if isinstance(edge, dict) and 'source' in edge and 'target' in edge:
            valid_edges.append(edge)
    edges = valid_edges

    num_nodes = len(nodes)
    num_edges = len(edges)
    
    # Check if Directed Acyclic Graph (DAG)
    adj = {node.get('id'): [] for node in nodes if isinstance(node, dict) and 'id' in node}
    for edge in edges:
        source = edge['source']
        target = edge['target']
        if source in adj:
            adj[source].append(target)
            
    visited = {}
    
    def is_cyclic(node_id):
        if visited.get(node_id) == 'visiting':
            return True
        if visited.get(node_id) == 'visited':
            return False
            
        visited[node_id] = 'visiting'
        for neighbor in adj.get(node_id, []):
            if is_cyclic(neighbor):
                return True
        visited[node_id] = 'visited'
        return False
        
    is_dag = True
    for node in nodes:
        if node['id'] not in visited:
            if is_cyclic(node['id']):
                is_dag = False
                break
                
    return {'num_nodes': num_nodes, 'num_edges': num_edges, 'is_dag': is_dag}

from models import PipelineExecuteRequest, PipelineSaveRequest, Node, Edge, CredentialCreate, CredentialResponse
from engine import ExecutionEngine
from sqlalchemy.orm import Session
from fastapi import Depends
import json
from database import get_db, PipelineDB, ExecutionLogDB, CredentialsDB
from security import encrypt, decrypt
from typing import List

@app.post('/pipelines/save')
async def save_pipeline(request: PipelineSaveRequest, db: Session = Depends(get_db)):
    try:
        nodes_json = json.dumps([n.dict() for n in request.nodes])
        edges_json = json.dumps([e.dict() for e in request.edges])

        pipeline = db.query(PipelineDB).filter(PipelineDB.id == request.pipeline_id).first()
        if pipeline:
            pipeline.nodes_json = nodes_json
            pipeline.edges_json = edges_json
        else:
            pipeline = PipelineDB(
                id=request.pipeline_id,
                nodes_json=nodes_json,
                edges_json=edges_json
            )
            db.add(pipeline)
        
        db.commit()
        sync_pipelines_to_scheduler()
        return {"status": "success", "message": f"Pipeline {request.pipeline_id} saved successfully."}
    except Exception as e:
        db.rollback()
        return {"status": "error", "message": str(e)}

@app.post('/webhooks/{pipeline_id}')
@app.get('/webhooks/{pipeline_id}')
async def trigger_webhook(pipeline_id: str, request: Request, db: Session = Depends(get_db)):
    pipeline_db = db.query(PipelineDB).filter(PipelineDB.id == pipeline_id).first()
    if not pipeline_db:
        return {"status": "error", "message": "Pipeline not found. Please click 'Save Pipeline' first."}
        
    try:
        nodes_raw = json.loads(pipeline_db.nodes_json)
        edges_raw = json.loads(pipeline_db.edges_json)
        nodes = [Node(**n) for n in nodes_raw]
        edges = [Edge(**e) for e in edges_raw]
    except Exception as e:
        return {"status": "error", "message": f"Corrupt pipeline data: {str(e)}"}
    
    # Extract query params and JSON body to pass into the Webhook Node
    query_params = dict(request.query_params)
    body = {}
    if request.method == "POST":
        try:
            body = await request.json()
        except:
            pass
            
    # Find the Webhook node's ID so we can inject these inputs
    webhook_node_id = None
    for node in nodes:
        if node.type == "webhook":
            webhook_node_id = node.id
            break
            
    initial_inputs = {}
    if webhook_node_id:
        initial_inputs[webhook_node_id] = {
            "query": query_params,
            "body": body,
            "method": request.method
        }
        
    try:
        engine = ExecutionEngine(nodes, edges)
        engine.get_execution_order() 
        result = engine.run(initial_inputs=initial_inputs)

        # Save to execution log
        log = ExecutionLogDB(
            pipeline_id=pipeline_id,
            status=result.get("status", "error"),
            trace_json=json.dumps(result)
        )
        db.add(log)
        db.commit()

        return {"status": "executed", "result": result}
    except Exception as e:
        # Save error to execution log
        log = ExecutionLogDB(
            pipeline_id=pipeline_id,
            status="error",
            trace_json=json.dumps({"error": str(e)})
        )
        db.add(log)
        db.commit()
        return {"status": "error", "message": str(e)}

@app.post('/pipelines/execute')
async def execute_pipeline(request: PipelineExecuteRequest, db: Session = Depends(get_db)):
    try:
        engine = ExecutionEngine(request.nodes, request.edges)
        
        # Optionally perform DAG validation before execution
        engine.get_execution_order() 
        
        # Run execution
        result = engine.run(initial_inputs=request.inputs or {})

        # Save to execution log as an ad-hoc run
        log = ExecutionLogDB(
            pipeline_id="frontend-run",
            status=result.get("status", "error"),
            trace_json=json.dumps(result)
        )
        db.add(log)
        db.commit()
        
        return result
    except Exception as e:
        log = ExecutionLogDB(
            pipeline_id="frontend-run",
            status="error",
            trace_json=json.dumps({"error": str(e)})
        )
        db.add(log)
        db.commit()
        return {"status": "error", "message": str(e)}

@app.get('/executions')
def get_executions(db: Session = Depends(get_db)):
    logs = db.query(ExecutionLogDB).order_by(ExecutionLogDB.created_at.desc()).limit(50).all()
    return [
        {
            "id": log.id,
            "pipeline_id": log.pipeline_id,
            "status": log.status,
            "trace_json": json.loads(log.trace_json),
            "created_at": log.created_at.isoformat()
        }
        for log in logs
    ]

@app.post('/credentials', response_model=CredentialResponse)
def create_credential(cred: CredentialCreate, db: Session = Depends(get_db)):
    secret_str = json.dumps(cred.secret)
    encrypted_secret = encrypt(secret_str)
    
    db_cred = CredentialsDB(
        name=cred.name,
        type=cred.type,
        secret_json=encrypted_secret
    )
    db.add(db_cred)
    db.commit()
    db.refresh(db_cred)
    return db_cred

@app.get('/credentials', response_model=List[CredentialResponse])
def get_credentials(db: Session = Depends(get_db)):
    creds = db.query(CredentialsDB).order_by(CredentialsDB.created_at.desc()).all()
    # Pydantic will auto-map this to CredentialResponse, safely ignoring `secret_json`
    return creds

@app.delete('/credentials/{cred_id}')
def delete_credential(cred_id: int, db: Session = Depends(get_db)):
    cred = db.query(CredentialsDB).filter(CredentialsDB.id == cred_id).first()
    if cred:
        db.delete(cred)
        db.commit()
        return {"status": "success"}
    return {"status": "error", "message": "Not found"}

@app.get('/pipelines')
def get_pipelines(db: Session = Depends(get_db)):
    pipelines = db.query(PipelineDB).order_by(PipelineDB.updated_at.desc()).all()
    return [{"id": p.id, "updated_at": p.updated_at.isoformat()} for p in pipelines]

@app.get('/pipelines/{pipeline_id}')
def get_pipeline(pipeline_id: str, db: Session = Depends(get_db)):
    pipeline = db.query(PipelineDB).filter(PipelineDB.id == pipeline_id).first()
    if not pipeline:
        return {"status": "error", "message": "Pipeline not found"}
    return {
        "status": "success",
        "id": pipeline.id,
        "nodes": json.loads(pipeline.nodes_json),
        "edges": json.loads(pipeline.edges_json)
    }
