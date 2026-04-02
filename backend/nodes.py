import re
from typing import Dict, Any
import requests
import asyncio
import json
from database import SessionLocal, CredentialsDB
from security import decrypt

class BaseNodeHandler:
    def execute(self, node_data: Dict[str, Any], inputs: Dict[str, Any]) -> Any:
        raise NotImplementedError("Subclasses must implement execute()")

class InputNodeHandler(BaseNodeHandler):
    def execute(self, node_data: Dict[str, Any], inputs: Dict[str, Any]) -> Any:
        # ReactFlow stores the input value in node_data['Name'] based on our frontend component
        val = inputs.get('value', node_data.get('Name', ''))
        return val

class TextNodeHandler(BaseNodeHandler):
    def execute(self, node_data: Dict[str, Any], inputs: Dict[str, Any]) -> Any:
        # Frontend stores the text area value in 'Text'
        text = node_data.get('Text', '')
        
        # Replace {{variables}} with actual values from the inputs context
        pattern = r"{{(.*?)}}"
        matches = set(re.findall(pattern, text))
        
        for match in matches:
            var_name = match.strip()
            
            # Parse dot notation for JSON Paths (e.g., response.data.users.0.id)
            path_parts = var_name.split('.')
            base_var = path_parts[0]
            
            # 1. First get the base object (the connected wire's data)
            val = inputs.get(base_var)
            
            # 2. If not found by name, see if we just have one generic incoming value 
            if val is None and len(inputs) == 1:
                 val = list(inputs.values())[0]
                 
            # 3. Traverse the dot path if it exists
            if val is not None and len(path_parts) > 1:
                for part in path_parts[1:]:
                    if isinstance(val, dict):
                        val = val.get(part)
                    elif isinstance(val, list):
                        try:
                            # Handle array indices (e.g. users.0 instead of users[0] for simplicity right now)
                            val = val[int(part)]
                        except (ValueError, IndexError):
                            val = None
                    else:
                        val = None
                        
                    if val is None:
                        break
                 
            # 4. Default to empty string if path resolving failed
            if val is None:
                val = ""
                
            # Cast complex types to string (e.g., if extracting an entire dictionary object)
            if isinstance(val, (dict, list)):
                import json
                val = json.dumps(val, indent=2)
                
            text = text.replace("{{" + match + "}}", str(val))
            
        return text

class LLMNodeHandler(BaseNodeHandler):
    def execute(self, node_data: Dict[str, Any], inputs: Dict[str, Any]) -> Any:
        system_prompt = inputs.get('system', node_data.get('systemPrompt', 'You are a helpful assistant.'))
        prompt = inputs.get('prompt', '')
        
        # In a real app, you would call OpenAI here:
        # return openai.ChatCompletion.create(messages=[{"role": "system", "content": system_prompt}, {"role": "user", "content": prompt}])
        return f"[MOCK LLM RESPONSE] Processing prompt: '{prompt}' with system prompt: '{system_prompt}'"

class TransformNodeHandler(BaseNodeHandler):
    def execute(self, node_data: Dict[str, Any], inputs: Dict[str, Any]) -> Any:
        # The frontend stores the dropdown selection in 'Type'
        transform_type = node_data.get('Type', 'Uppercase')
        
        # The value comes from the upstream connected node via 'inputs'
        # Transform node typically only has one incoming edge, so we can grab the first available input if 'input' isn't explicitly named
        val = str(inputs.get('input', list(inputs.values())[0] if inputs else ''))
        
        if transform_type == 'Uppercase':
            return val.upper()
        elif transform_type == 'Lowercase':
            return val.lower()
        elif transform_type == 'Trim':
            return val.strip()
        return val

class ApiNodeHandler(BaseNodeHandler):
    def execute(self, node_data: Dict[str, Any], inputs: Dict[str, Any]) -> Any:
        import json
        import requests
        
        # UI fields usually come from node_data, Dynamic inputs come from inputs
        method = node_data.get('Method', 'GET').upper()
        url = inputs.get('url', node_data.get('URL', ''))
        
        # Handle stringified JSON headers
        raw_headers = inputs.get('headers', node_data.get('Headers', '{"Content-Type": "application/json"}'))
        headers = {}
        print(f"DEBUG: raw_headers type={type(raw_headers).__name__} value={repr(raw_headers[:200] if isinstance(raw_headers, str) else raw_headers)}")
        if raw_headers and isinstance(raw_headers, str):
            try:
                headers = json.loads(raw_headers)
                print(f"DEBUG: Parsed headers keys: {list(headers.keys())}")
            except json.JSONDecodeError as e:
                print(f"DEBUG: Header JSON parse FAILED: {e}")
                return {"error": f"Invalid JSON in Headers field: {str(e)}. Raw value: {repr(raw_headers[:100])}"}
        elif isinstance(raw_headers, dict):
            headers = raw_headers
                
        # Handle Credentials Injection
        # 1. Try the specific credential selected in the node's dropdown
        # 2. If no specific credential selected, find the first bearer_token in the vault as fallback
        credential_id = node_data.get('CredentialId')
        
        if not credential_id:
            print(f"DEBUG: No credential selected on node, will try auto-find bearer token")
            
        db = SessionLocal()
        try:
            cred = None
            if credential_id:
                cred = db.query(CredentialsDB).filter(CredentialsDB.id == credential_id).first()
                print(f"DEBUG: Found specific credential: {cred.name if cred else 'NOT FOUND'}")
            
            # Auto-inject: if no Authorization header is set yet, find ANY saved credential
            if not cred or not credential_id:
                if 'Authorization' not in headers:
                    # Try bearer_token first, then fall back to any api_key
                    cred = db.query(CredentialsDB).filter(
                        CredentialsDB.type.in_(['bearer_token', 'api_key'])
                    ).first()
                    if cred:
                        print(f"DEBUG: Auto-injecting credential: {cred.name} (type={cred.type})")
                    
            if cred:
                secret_dict = json.loads(decrypt(cred.secret_json))
                api_key = secret_dict.get('key', '')
                print(f"DEBUG: Injecting credential type={cred.type}, key length={len(api_key)}")
                # Always use Authorization: Bearer for modern APIs (OpenRouter, OpenAI, etc)
                # Also set x-api-key for backward compat
                headers['Authorization'] = f"Bearer {api_key}"
                if cred.type == 'api_key':
                    headers['x-api-key'] = api_key
        except Exception as e:
            print(f"DEBUG: Credential injection error: {e}")
            return {"error": f"Credential error: {str(e)}"}
        finally:
            db.close()
                
        # Handle stringified JSON body
        # Note: resolve_expressions may have already converted the Body JSON string
        # to a Python dict (to safely inject multiline text without breaking JSON).
        raw_body = inputs.get('body', node_data.get('Body', '{}'))
        body = {}
        if isinstance(raw_body, dict):
            body = raw_body   # Already parsed by resolve_expressions
        elif raw_body and isinstance(raw_body, str):
            try:
                body = json.loads(raw_body)
            except:
                pass
        
        if not url:
            return {"error": "No URL provided"}
            
        import time
        last_error = None
        for attempt in range(3):  # Retry up to 3 times for DNS/connection errors
            try:
                if attempt > 0:
                    print(f"DEBUG: Retry attempt {attempt+1}/3 after connection error...")
                    time.sleep(2)
                    
                if method == 'GET':
                    response = requests.get(url, headers=headers, timeout=120)
                elif method == 'POST':
                    response = requests.post(url, headers=headers, json=body, timeout=120)
                elif method == 'PUT':
                    response = requests.put(url, headers=headers, json=body, timeout=120)
                elif method == 'DELETE':
                    response = requests.delete(url, headers=headers, timeout=120)
                else:
                    return {"error": f"Unsupported method: {method}"}
                    
                # Success — return the response
                try:
                    return response.json()
                except json.JSONDecodeError:
                    return {"text": response.text}
                    
            except requests.exceptions.ConnectionError as e:
                last_error = str(e)
                print(f"DEBUG: Connection error on attempt {attempt+1}: {e}")
                continue  # Retry
            except Exception as e:
                return {"error": f"API Request Failed: {str(e)}"}
                
        return {"error": f"API Request Failed after 3 retries: {last_error}"}

class OutputNodeHandler(BaseNodeHandler):
    def execute(self, node_data: Dict[str, Any], inputs: Dict[str, Any]) -> Any:
        # Output node just returns whatever came into it
        return inputs.get('value', list(inputs.values())[0] if inputs else '')

class WebhookNodeHandler(BaseNodeHandler):
    def execute(self, node_data: Dict[str, Any], inputs: Dict[str, Any]) -> Any:
        # Return the payload that was injected by the FastAPI /webhooks route
        return inputs

class FilterNodeHandler(BaseNodeHandler):
    def execute(self, node_data: Dict[str, Any], inputs: Dict[str, Any]) -> Any:
        # Extracted value from upstream edge
        val = inputs.get('input', '')
        
        # User defined logic in the UI
        condition = node_data.get('Condition', 'Contains')
        compare_to = node_data.get('CompareTo', '')
        
        val_str = str(val).lower()
        compare_str = str(compare_to).lower()
        
        result = False
        if condition == 'Contains':
            result = compare_str in val_str
        elif condition == 'Equals':
            result = val_str == compare_str
        elif condition == 'Greater Than':
            try:
                result = float(val) > float(compare_to)
            except:
                result = False
        elif condition == 'Less Than':
            try:
                result = float(val) < float(compare_to)
            except:
                result = False
                
        if result:
            return {"true": val, "false": None}
        else:
            return {"true": None, "false": val}

class SwitchNodeHandler(BaseNodeHandler):
    def execute(self, node_data: Dict[str, Any], inputs: Dict[str, Any]) -> Any:
        # Evaluate multiple user defined rules
        value_to_eval = node_data.get('valueToEvaluate', '')
        rules = node_data.get('rules', [])
        
        # We will return a dictionary of { "branch_0": val_if_hit, "branch_1": None, "branch_fallback": None }
        # Only ONE branch can win in a standard switch router. The rest output None (halting them).
        out = {}
        for i in range(len(rules)):
            out[f"branch_{i}"] = None
        out["branch_fallback"] = None

        val_str = str(value_to_eval).lower()
        
        matched_any = False
        for rule in rules:
            idx = rule.get('index', 0)
            op = rule.get('operator', '==')
            comp = rule.get('value', '')
            comp_str = str(comp).lower()
            
            result = False
            if op == '==': result = val_str == comp_str
            elif op == '!=': result = val_str != comp_str
            elif op == 'contains': result = comp_str in val_str
            elif op == '>':
                try: result = float(value_to_eval) > float(comp)
                except: result = False
            elif op == '<':
                try: result = float(value_to_eval) < float(comp)
                except: result = False
                
            if result:
                # First match wins
                out[f"branch_{idx}"] = value_to_eval
                matched_any = True
                break
                
        if not matched_any:
            out["branch_fallback"] = value_to_eval
            
        return out

class MergeNodeHandler(BaseNodeHandler):
    def execute(self, node_data: Dict[str, Any], inputs: Dict[str, Any]) -> Any:
        # A merge node takes output from all upstream connections
        # and simply zips them into an array to pass forward.
        # e.g inputs = {"input-1": {data}, "input-2": {data}} -> [{data}, {data}]
        return list(inputs.values())

class GmailNodeHandler(BaseNodeHandler):
    def execute(self, node_data: Dict[str, Any], inputs: Dict[str, Any]) -> Any:
        import imaplib, email as email_lib
        from email.header import decode_header
        
        operation = node_data.get('Operation', 'read')
        max_emails = int(node_data.get('MaxEmails', 5))

        if operation == 'read':
            # --- Get Gmail credentials from vault ---
            credential_id = node_data.get('CredentialId', '')
            gmail_user = None
            gmail_app_password = None

            db = SessionLocal()
            try:
                cred = None
                if credential_id:
                    cred = db.query(CredentialsDB).filter(CredentialsDB.id == credential_id).first()
                if not cred:
                    # Auto-find a google_oauth or gmail-type credential
                    cred = db.query(CredentialsDB).filter(
                        CredentialsDB.type.in_(['google_oauth', 'gmail_app_password'])
                    ).first()
                if cred:
                    secret = json.loads(decrypt(cred.secret_json))
                    gmail_user = secret.get('email') or secret.get('username', '')
                    gmail_app_password = secret.get('key') or secret.get('password', '')
            finally:
                db.close()

            if not gmail_user or not gmail_app_password:
                return {
                    "error": "No Gmail credential found. Go to Credentials → add a 'gmail_app_password' credential with your Gmail address and App Password.",
                    "setup_guide": "1. Enable 2FA on Google Account → 2. Go to myaccount.google.com/apppasswords → 3. Create App Password for 'Mail' → 4. Save it in VectorShift Credentials as type 'gmail_app_password' with fields: email + key"
                }

            # --- Connect via IMAP ---
            try:
                mail = imaplib.IMAP4_SSL('imap.gmail.com', 993)
                mail.login(gmail_user, gmail_app_password)
                mail.select('inbox')

                # Search for latest N emails
                status, messages = mail.search(None, 'ALL')
                if status != 'OK':
                    return {"error": "Failed to search inbox"}

                email_ids = messages[0].split()
                latest_ids = email_ids[-max_emails:][::-1]  # Most recent first

                emails = []
                for eid in latest_ids:
                    _, msg_data = mail.fetch(eid, '(RFC822)')
                    raw = msg_data[0][1]
                    msg = email_lib.message_from_bytes(raw)

                    # Decode subject
                    subj_raw, enc = decode_header(msg.get('Subject', ''))[0]
                    subject = subj_raw.decode(enc or 'utf-8') if isinstance(subj_raw, bytes) else str(subj_raw)

                    # Decode sender
                    sender = msg.get('From', '')

                    # Extract body
                    body = ''
                    if msg.is_multipart():
                        for part in msg.walk():
                            ct = part.get_content_type()
                            cd = str(part.get('Content-Disposition', ''))
                            if ct == 'text/plain' and 'attachment' not in cd:
                                try:
                                    body = part.get_payload(decode=True).decode(part.get_content_charset() or 'utf-8', errors='replace')
                                    break
                                except:
                                    pass
                    else:
                        try:
                            body = msg.get_payload(decode=True).decode(msg.get_content_charset() or 'utf-8', errors='replace')
                        except:
                            body = str(msg.get_payload())

                    emails.append({
                        'from': sender,
                        'subject': subject,
                        'body': body.strip(),
                        'date': msg.get('Date', ''),
                        'to': msg.get('To', '')
                    })

                mail.logout()
                return {'emails': emails, 'count': len(emails), 'account': gmail_user}

            except imaplib.IMAP4.error as e:
                return {"error": f"IMAP login failed: {str(e)}. Make sure you are using an App Password, not your regular Gmail password."}
            except Exception as e:
                return {"error": f"Gmail read failed: {str(e)}"}

        elif operation == 'send':
            to_email = node_data.get('To', '')
            subject = node_data.get('Subject', '')
            body_text = node_data.get('BodyText', '')
            return {
                "status": "success",
                "message": f"MOCKED: Sent email to {to_email}",
                "simulated_api_call": {
                    "method": "POST",
                    "url": "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
                    "payload": {"to": to_email, "subject": subject, "body": body_text}
                }
            }
        return {"error": "Invalid operation. Use 'read' or 'send'."}

class GoogleSheetsNodeHandler(BaseNodeHandler):
    def execute(self, node_data: Dict[str, Any], inputs: Dict[str, Any]) -> Any:
        operation = node_data.get('Operation', 'append')
        spreadsheet_id = node_data.get('SpreadsheetId', '')
        sheet_name = node_data.get('SheetName', 'Sheet1')
        row_json_str = node_data.get('RowJSON', '{}')
        
        row_data = {}
        try:
            row_data = json.loads(row_json_str)
        except:
            row_data = {"raw": row_json_str}

        if operation == 'append':
            return {
                "status": "success", 
                "message": f"MOCKED: Appended to {spreadsheet_id} -> {sheet_name}",
                "simulated_api_call": {
                    "method": "POST",
                    "url": f"https://sheets.googleapis.com/v4/spreadsheets/{spreadsheet_id}/values/{sheet_name}:append",
                    "payload": row_data
                }
            }
        elif operation == 'read':
            return {"rows": [{"A": "Data1", "B": "Data2"}], "status": "mocked"}
        return {"error": "Invalid operation"}

class SlackNodeHandler(BaseNodeHandler):
    def execute(self, node_data: Dict[str, Any], inputs: Dict[str, Any]) -> Any:
        channel = node_data.get('Channel', '')
        message = node_data.get('Message', '')
        
        return {
            "status": "success",
            "message": f"MOCKED: Sent Slack message to {channel}",
            "simulated_api_call": {
                "method": "POST",
                "url": "https://slack.com/api/chat.postMessage",
                "payload": {
                    "channel": channel,
                    "text": message
                }
            }
        }

# Registration map mapping frontend node types to backend handlers
NODE_HANDLERS = {
    'customInput': InputNodeHandler(),
    'text': TextNodeHandler(),
    'customText': TextNodeHandler(),   # Frontend uses 'customText', alias it here
    'llm': LLMNodeHandler(),
    'transform': TransformNodeHandler(),
    'api': ApiNodeHandler(),
    'customOutput': OutputNodeHandler(),
    'webhook': WebhookNodeHandler(),
    'filter': FilterNodeHandler(),
    'googleSheets': GoogleSheetsNodeHandler(),
    'gmail': GmailNodeHandler(),
    'slack': SlackNodeHandler(),
    'switch': SwitchNodeHandler(),
    'merge': MergeNodeHandler(),
}
