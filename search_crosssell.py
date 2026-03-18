
filename = r"c:\Users\Administrator\Downloads\fute2\js\index-BDGtBzKr.js"
search_term = "/products/minibolas-crosssell.jpg"
context_len = 1000

try:
    with open(filename, "r", encoding="utf-8") as f:
        content = f.read()
        
    index = content.find(search_term)
    if index != -1:
        start = max(0, index - context_len)
        end = min(len(content), index + len(search_term) + context_len)
        print(f"Found at index {index}")
        print("Context:")
        print(content[start:end])
    else:
        print("Not found")
except Exception as e:
    print(f"Error: {e}")
