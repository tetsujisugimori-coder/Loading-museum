from pathlib import Path
p=Path(__file__).resolve().parent
s=(p/'portal.html').read_text()
pieces=[(p/'portal.js').read_text()]
h=p/'history.html'
if h.exists():
 s=s.replace('<!--HISTORY-->',h.read_text())
 pieces+=[(p/'history.js').read_text(),'setupHistory();']
pieces+=['setupConfirm();']
code='\n'.join(pieces)
assert '</script' not in code.lower()
(p/'Loading-FT-GG.html').write_text(s.replace('<!--BUNDLE-->','<script>'+code+'</script>'))
