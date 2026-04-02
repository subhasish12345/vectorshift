"""
Clean test: use openrouter/free model (auto-selects best free model) to test email summarization
"""
import json
import requests
import sys, os
sys.path.insert(0, os.path.dirname(__file__))

from database import SessionLocal, CredentialsDB
from security import decrypt

# Get the key
db = SessionLocal()
test_key = None
for c in db.query(CredentialsDB).all():
    secret_dict = json.loads(decrypt(c.secret_json))
    key = secret_dict.get('key', '')
    if key.startswith('sk-or-'):
        test_key = key
        print(f"Found key: {c.name}")
        break
db.close()

url = "https://openrouter.ai/api/v1/chat/completions"
headers = {
    "Authorization": f"Bearer {test_key}",
    "Content-Type": "application/json",
    "HTTP-Referer": "http://localhost:3000",
    "X-Title": "VectorShift"
}

# Use openrouter/auto which picks the best available free model
body = {
    "model": "openrouter/auto",
    "messages": [
        {
            "role": "user",
            "content": "Summarize this email in 2 sentences: Subject: Meeting Tomorrow. Hi team, please be prepared for our standup at 9am. We will discuss project deadlines and assign new tasks. Bring your updates!"
        }
    ]
}

print(f"Calling OpenRouter with model: {body['model']}")
response = requests.post(url, headers=headers, json=body, timeout=30)
print(f"Status: {response.status_code}")
result = response.json()

if 'choices' in result:
    ai_response = result['choices'][0]['message']['content']
    model_used = result.get('model', 'unknown')
    print(f"\nModel used: {model_used}")
    print(f"\n===== AI SUMMARY =====")
    print(ai_response)
    print("======================")
else:
    print(f"Error: {json.dumps(result, indent=2)}")
