"""人間ドック・InBodyの数字（JSON）を、公開鍵で暗号にして body.enc に書く。
使い方: python3 scripts/body_encrypt.py 数字.json 公開鍵(base64) > body.enc
元のJSONはリポジトリに入れない（公開のため）。解く鍵は洋平さんのログインでしか読めない行にある。"""
import base64, json, os, sys
from cryptography.hazmat.primitives import serialization, hashes
from cryptography.hazmat.primitives.asymmetric import padding
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

src, pub = sys.argv[1], sys.argv[2]
data = open(src, 'rb').read()
json.loads(data)  # 形のチェック
pk = serialization.load_der_public_key(base64.b64decode(pub))
k = AESGCM.generate_key(bit_length=256)
iv = os.urandom(12)
ct = AESGCM(k).encrypt(iv, data, None)
wk = pk.encrypt(k, padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None))
b = lambda x: base64.b64encode(x).decode()
print(json.dumps({'v': 1, 'k': b(wk), 'iv': b(iv), 'ct': b(ct)}))
