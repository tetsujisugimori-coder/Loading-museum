from pathlib import Path
p=Path(__file__).resolve().parent
def read(name):return (p/name).read_text()
source=read("shell.html")
css="\n".join(read(x) for x in ("shell.css","hosts.css","scout.css"))
js="\n".join(read(x) for x in ("hosts.js","lens.js","scout.js","app.js"))
assert "</script" not in js.lower()
page=source.replace("/*ACW-CSS*/",css).replace("/*ACW-JS*/",js)
for name,screen in (("AI-Control-Window.html","museum"),("Host-B-Workbench.html","workbench")):
 (p/name).write_text(page.replace("<body>","<body data-start-host=\""+screen+"\">"),encoding="utf-8")
