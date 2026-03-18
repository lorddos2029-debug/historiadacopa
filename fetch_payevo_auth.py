
import urllib.request
import urllib.parse
import json
import re

url = "https://payevov2.readme.io/reference/criar-transação"
url = urllib.parse.quote(url, safe=":/?&=")
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
try:
    with urllib.request.urlopen(req) as response:
        html = response.read().decode('utf-8')
        
        # Look for headers
        headers = re.findall(r'"name":"Authorization"[^}]+', html)
        print("Auth headers configs:", headers)
        
        # Look for "Bearer" or "Basic" or other auth
        auth_types = re.findall(r'"type":"(bearer|basic|apiKey|oauth2)"', html, re.IGNORECASE)
        print("Auth types found:", set(auth_types))

except Exception as e:
    print(f"Error: {e}")
