import os
from cryptography.fernet import Fernet

KEY_FILE = os.path.join(os.path.dirname(__file__), ".secret_key")

def get_or_create_key():
    if os.path.exists(KEY_FILE):
        with open(KEY_FILE, "rb") as f:
            return f.read()
    else:
        key = Fernet.generate_key()
        with open(KEY_FILE, "wb") as f:
            f.write(key)
        return key

FERNET_KEY = get_or_create_key()
cipher_suite = Fernet(FERNET_KEY)

def encrypt(data: str) -> str:
    return cipher_suite.encrypt(data.encode('utf-8')).decode('utf-8')

def decrypt(token: str) -> str:
    return cipher_suite.decrypt(token.encode('utf-8')).decode('utf-8')
