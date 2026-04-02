from apscheduler.schedulers.asyncio import AsyncIOScheduler
import json
import logging
from sqlalchemy.orm import Session
from database import SessionLocal, PipelineDB, ExecutionLogDB
from engine import ExecutionEngine

logger = logging.getLogger(__name__)

# Global scheduler instance
scheduler = AsyncIOScheduler()

def execute_pipeline_job(pipeline_id: str):
    """Job function that executes a pipeline from the DB by ID."""
    db = SessionLocal()
    try:
        pipeline = db.query(PipelineDB).filter(PipelineDB.id == pipeline_id).first()
        if not pipeline:
            logger.error(f"Scheduled pipeline {pipeline_id} not found in DB.")
            return

        nodes = json.loads(pipeline.nodes_json)
        edges = json.loads(pipeline.edges_json)

        engine = ExecutionEngine(nodes, edges)
        engine.get_execution_order()

        # Build initial inputs to identify it as a scheduled run
        initial_inputs = {}
        schedule_node_id = None
        for node in nodes:
            if node.get("type") == "schedule":
                schedule_node_id = node.get("id")
                break
        
        if schedule_node_id:
             initial_inputs[schedule_node_id] = {"trigger": "scheduled"}

        result = engine.run(initial_inputs=initial_inputs)

        # Log execution
        log = ExecutionLogDB(
            pipeline_id=pipeline_id,
            status=result.get("status", "error"),
            trace_json=json.dumps(result)
        )
        db.add(log)
        db.commit()
        logger.info(f"Scheduled pipeline {pipeline_id} executed with status {result.get('status')}")

    except Exception as e:
        logger.error(f"Error executing scheduled pipeline {pipeline_id}: {str(e)}")
        log = ExecutionLogDB(
            pipeline_id=pipeline_id,
            status="error",
            trace_json=json.dumps({"error": str(e)})
        )
        db.add(log)
        db.commit()
    finally:
        db.close()

def sync_pipelines_to_scheduler():
    """Reads all pipelines from DB, finds schedule nodes, and updates APScheduler."""
    scheduler.remove_all_jobs()
    db = SessionLocal()
    try:
        pipelines = db.query(PipelineDB).all()
        for p in pipelines:
            nodes = json.loads(p.nodes_json)
            for node in nodes:
                # Find all schedule nodes
                if node.get("type") == "schedule":
                    data = node.get("data", {})
                    interval_type = data.get("intervalType", "minutes")
                    interval_value = int(data.get("intervalValue", 5))
                    
                    job_id = f"pipeline_{p.id}_{node.get('id')}"
                    
                    if interval_type == "seconds":
                        scheduler.add_job(execute_pipeline_job, 'interval', seconds=interval_value, id=job_id, replace_existing=True, args=[p.id])
                    elif interval_type == "minutes":
                        scheduler.add_job(execute_pipeline_job, 'interval', minutes=interval_value, id=job_id, replace_existing=True, args=[p.id])
                    elif interval_type == "hours":
                        scheduler.add_job(execute_pipeline_job, 'interval', hours=interval_value, id=job_id, replace_existing=True, args=[p.id])
                    elif interval_type == "days":
                        scheduler.add_job(execute_pipeline_job, 'interval', days=interval_value, id=job_id, replace_existing=True, args=[p.id])
                    
                    logger.info(f"Scheduled pipeline {p.id} every {interval_value} {interval_type}")
    except Exception as e:
         logger.error(f"Failed to sync schedules: {str(e)}")
    finally:
        db.close()
