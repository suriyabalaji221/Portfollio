import urllib.request
import urllib.parse
import time
import os

files_to_download = {
    "fish": "Coat_of_arms_of_House_Tully_of_Riverrun.svg",
    "harpy": "Coa_Illustration_Elements_Harpy_Rising_Wings_Displayed.svg",
    "kraken": "Coat_of_arms_of_House_Greyjoy_of_Pyke.svg",
    "raven": "Coa_Illustration_Elements_Animal_Raven.svg",
    "stag": "Coat_of_arms_of_House_Baratheon_of_Storm's_End.svg",
    "sun": "Coat_of_arms_of_House_Nymeros_Martell_of_Sunspear.svg"
}

output_dir = "public/sigils"
os.makedirs(output_dir, exist_ok=True)

headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) GotPortfolioSigilGenerator/2.0 (balaji@student.portfolio.edu; Antigravity Pair Programmer)"
}

for name, filename in files_to_download.items():
    encoded_filename = urllib.parse.quote(filename)
    url = f"https://commons.wikimedia.org/wiki/Special:FilePath/{encoded_filename}"
    print(f"Downloading {name} from {url}...")
    
    try:
        req = urllib.request.Request(url, headers=headers)
        with urllib.request.urlopen(req) as response:
            content = response.read()
            # If the content starts with <!DOCTYPE html, it redirected to an error or wiki page instead of raw SVG
            if content.strip().startswith(b"<!DOCTYPE html"):
                print(f"  [Error] Received HTML page instead of raw SVG for {name}. Checking redirect...")
                # Let's write the HTML page for debugging
                debug_path = f"{output_dir}/{name}_debug.html"
                with open(debug_path, "wb") as f:
                    f.write(content)
            else:
                out_path = f"{output_dir}/{name}.svg"
                with open(out_path, "wb") as f:
                    f.write(content)
                print(f"  [Success] Saved to {out_path} ({len(content)} bytes)")
    except Exception as e:
        print(f"  [Failed] Error downloading {name}: {e}")
        
    print("Sleeping for 6 seconds to respect rate limits...")
    time.sleep(6)

print("Sigils download process completed.")
