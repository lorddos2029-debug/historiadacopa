
import urllib.request
import urllib.parse
import json

url = "https://payevov2.readme.io/reference/criar-transação"
url = urllib.parse.quote(url, safe=":/?&=")
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json'})
try:
    with urllib.request.urlopen(req) as response:
        html = response.read().decode('utf-8')
        
        # In readme.io docs, the schema is often in a script tag with id="readme-data" or similar
        import re
        match = re.search(r'id="readme-data"[^>]*>([^<]+)</script>', html)
        if match:
            print("Found readme-data")
            # We don't want to print all of it, it's huge. Let's save it to a file.
            with open("payevo_schema.json", "w", encoding="utf-8") as f:
                f.write(match.group(1))
        else:
            print("Could not find readme-data")
except Exception as e:
    print(f"Error: {e}")
