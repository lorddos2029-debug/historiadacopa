
import re

filename = r"c:\Users\Administrator\Downloads\fute2\js\index-BDGtBzKr.js"

try:
    with open(filename, "r", encoding="utf-8") as f:
        content = f.read()
        
    # Regex to find src="..." or src: "..." with image extensions
    matches = re.findall(r'src\s*[:=]\s*["\']([^"\']+\.(?:jpg|png|webp|jpeg|svg))["\']', content)
    
    unique_matches = sorted(list(set(matches)))
    
    print(f"Found {len(unique_matches)} unique image references:")
    for match in unique_matches:
        print(match)
        
except Exception as e:
    print(f"Error: {e}")
