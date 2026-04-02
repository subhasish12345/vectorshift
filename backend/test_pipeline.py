"""
Test with hardcoded Authorization header to isolate if the API call itself works.
"""
import json, sys, importlib
sys.path.insert(0, 'd:\\vector shift project\\backend')

# Force reload
for mod_name in ['nodes', 'engine', 'database', 'security']:
    if mod_name in sys.modules:
        importlib.reload(sys.modules[mod_name])

import nodes as nodes_module
import engine as engine_module
importlib.reload(nodes_module)
importlib.reload(engine_module)

from pydantic import BaseModel
from typing import Optional
from database import SessionLocal, CredentialsDB
from security import decrypt

# Get the actual API key from DB
db = SessionLocal()
test_key = None
for c in db.query(CredentialsDB).all():
    secret_dict = json.loads(decrypt(c.secret_json))
    key = secret_dict.get('key', '')
    print(f"DB Credential: name={c.name}, type={c.type}, key={key[:20]}...")
    if key.startswith('sk-or-'):
        test_key = key
db.close()

if not test_key:
    print("ERROR: No OpenRouter key in DB!")
    exit(1)

class Node(BaseModel):
    id: str
    type: str
    data: dict = {}
    position: dict = {}

class Edge(BaseModel):
    id: str
    source: str
    target: str
    sourceHandle: Optional[str] = None
    targetHandle: Optional[str] = None

# Hardcode the Authorization header directly so we bypass the credential injection
headers_with_auth = json.dumps({
    "Content-Type": "application/json",
    "HTTP-Referer": "http://localhost:3000",
    "X-Title": "VectorShift",
    "Authorization": f"Bearer {test_key}"
})

nodes = [
    Node(id="api-1", type="api", data={
        "Method": "POST",
        "URL": "https://openrouter.ai/api/v1/chat/completions",
        "Headers": headers_with_auth,
        "Body": json.dumps({
            "model": "openrouter/auto",
            "messages": [{"role": "user", "content": "Say hello in exactly 5 words."}]
        })
    }),
    Node(id="output-1", type="customOutput", data={})
]

edges = [Edge(id="e1", source="api-1", target="output-1")]

print("\nRunning engine with hardcoded Authorization header...")
ExecutionEngine = engine_module.ExecutionEngine
engine = ExecutionEngine(nodes, edges)
result = engine.run(initial_inputs={})

ai_output = result['context'].get('api-1', {})
if isinstance(ai_output, dict) and 'choices' in ai_output:
    text = ai_output['choices'][0]['message']['content']
    model = ai_output.get('model', '')
    print(f"\n✅ SUCCESS! Model: {model}")
    print(f"\nAI says: {text}")
else:
    print(f"\n❌ Still failing with hardcoded header: {json.dumps(ai_output, indent=2)}")
    print("\nThis means the engine's HTTP request itself has an issue.")
