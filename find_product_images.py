
import re

filename = r"c:\Users\Administrator\Downloads\fute2\js\index-BDGtBzKr.js"

try:
    with open(filename, "r", encoding="utf-8") as f:
        content = f.read()
        
    # Regex to find image: "..." or img: "..." 
    matches = re.findall(r'(?:image|img)\s*:\s*["\']([^"\']+)["\']', content)
    
    unique_matches = sorted(list(set(matches)))
    
    print(f"Found {len(unique_matches)} unique image/img property values:")
    for match in unique_matches:
        if match.startswith("http") or match.startswith("/") or match.startswith("."):
             print(match)
        
except Exception as e:
    print(f"Error: {e}")
