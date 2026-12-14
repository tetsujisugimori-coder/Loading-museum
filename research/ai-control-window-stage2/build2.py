from pathlib import Path
p=Path(__file__).resolve().parent
def r(n): return (p/n).read_text(encoding='utf-8')
css='\n'.join(r(x) for x in ['hosts.css','scout.css','style.css'])
js='\n'.join(r(x) for x in ['hosts.js','lens.js','studio.js','scout.js','scout2.js','action.js','window2.js','app2.js'])
assert '</script' not in js.lower()
html=r('index.src.html').replace('/*CSS*/',css).replace('/*JS*/',js)
(p/'AI-Control-Window-v2.html').write_text(html,encoding='utf-8')
