from pathlib import Path
from html import escape
root=Path(__file__).resolve().parent
body=(root/'template.html').read_text()
model=(root/'intent-model.mjs').read_text().replace('export const','const').replace('export function','function')
application=(root/'lab.js').read_text()
assert '</script' not in model.lower()+application.lower()
(root/'Loading-ER-FE.html').write_text(body.replace('<!-- SCRIPT -->', '<script>\n'+model+'\n'+application+'\n</script>'), encoding='utf-8')
(root/'Loading-ER-FE-Static.html').write_text((root/'static-template.html').read_text(),encoding='utf-8')
