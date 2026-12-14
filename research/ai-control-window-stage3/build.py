"""Build UTF-8 self-contained page; no network or dependencies."""
from pathlib import Path
import sys
src=Path(__file__).resolve().parent
code='\n;\n'.join((src/p).read_text(encoding='utf-8') for p in ('aib.js','hosts.js','lens3.js','app.js'))
assert '</script' not in code.lower()
html=(src/'page.html').read_text(encoding='utf-8')
assert html.count('/*@CODE@*/')==1
Path(sys.argv[1]).write_text(html.replace('/*@CODE@*/',code),encoding='utf-8',newline='\n')
