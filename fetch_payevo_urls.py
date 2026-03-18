
import urllib.request
import urllib.parse
import json
import re

url = "https://payevov2.readme.io/reference/introdução"
url = urllib.parse.quote(url, safe=":/?&=")
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
try:
    with urllib.request.urlopen(req) as response:
        html = response.read().decode('utf-8')
        
        # Look for API URLs
        urls = re.findall(r'https://api.payevo[^"\'<>\s]+', html)
        print("Found URLs:")
        for u in set(urls):
            print(u)
            
        # Try to find specific endpoint references like POST /v1/pix or similar
        print("Finding endpoints:")
        endpoints = re.findall(r'(?:POST|GET|PUT|DELETE)\s+/[a-zA-Z0-9/-_]+', html)
        for e in set(endpoints):
            print(e)
            
except Exception as e:
    print(f"Error: {e}")
