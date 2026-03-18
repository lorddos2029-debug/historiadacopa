
import urllib.request
import urllib.parse
import re

url = "https://payevov2.readme.io/reference/criar-transação"
url = urllib.parse.quote(url, safe=":/?&=")
req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
try:
    with urllib.request.urlopen(req) as response:
        html = response.read().decode('utf-8')
        
        # Look for API URLs
        urls = re.findall(r'https://api.[a-zA-Z0-9.\-]+/[a-zA-Z0-9/.\-]+', html)
        print("Found API URLs:")
        for u in set(urls):
            print(u)
            
        # Try to find JSON payload examples
        # We can extract text between { and } or just look for 'pix'
        print("\nSearching for payload keys:")
        keys = re.findall(r'"([a-zA-Z0-9_]+)"\s*:', html)
        from collections import Counter
        print(Counter(keys).most_common(20))
        
        # Also look for the actual domain:
        domains = re.findall(r'https://[a-zA-Z0-9.-]+\.com\.br', html)
        print("\nFound Domains:")
        for d in set(domains):
            print(d)

except Exception as e:
    print(f"Error: {e}")
