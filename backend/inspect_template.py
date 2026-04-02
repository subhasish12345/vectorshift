import json
path = r'd:\vector shift project\awesome-n8n-templates-main\awesome-n8n-templates-main\Gmail_and_Email_Automation\Summarize your emails with A.I. (via Openrouter) and send to Line messenger.json'
data = json.load(open(path, encoding='utf-8'))
for n in data['nodes']:
    print(f"TYPE: {n['type']}")
    print(f"NAME: {n['name']}")
    print(f"PARAMS: {list(n.get('parameters',{}).keys())}")
    print()
