
import urllib.request
import urllib.parse
import re

url = "https://payevov2.readme.io/reference"
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
try:
    with urllib.request.urlopen(req) as response:
        html = response.read().decode('utf-8')
        links = re.findall(r'href="(/reference/[^"]+)"', html)
        print("Reference Links:")
        for l in set(links):
            print(l)
except Exception as e:
    print(f"Error: {e}")
