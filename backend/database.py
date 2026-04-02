from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime, ForeignKey
from sqlalchemy.orm import declarative_base, sessionmaker, relationship
from datetime import datetime

# Initialize SQLite database file in the backend directory
SQLALCHEMY_DATABASE_URL = "sqlite:///./vectorshift.db"

engine = create_engine(
    SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()

class PipelineDB(Base):
    __tablename__ = "pipelines"

    id = Column(String, primary_key=True, index=True)
    nodes_json = Column(Text, nullable=False)
    edges_json = Column(Text, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    executions = relationship("ExecutionLogDB", back_populates="pipeline")

class ExecutionLogDB(Base):
    __tablename__ = "execution_logs"

    id = Column(Integer, primary_key=True, index=True)
    pipeline_id = Column(String, ForeignKey("pipelines.id"), nullable=False)
    status = Column(String, nullable=False)  # "success" or "error"
    trace_json = Column(Text, nullable=False) # Full execution trace
    created_at = Column(DateTime, default=datetime.utcnow)

    pipeline = relationship("PipelineDB", back_populates="executions")

class CredentialsDB(Base):
    __tablename__ = "credentials"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True, nullable=False)
    type = Column(String, nullable=False)
    secret_json = Column(Text, nullable=False) # Encrypted JSON string
    created_at = Column(DateTime, default=datetime.utcnow)

# Create the tables
Base.metadata.create_all(bind=engine)

# Dependency to get the DB session
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
