from argparse import ArgumentParser
from html import escape
from pathlib import Path
from urllib.parse import urlsplit

PARTS = Path(__file__).resolve().parent / "parts"
ROOMS = (
    ("history", "歴史展示室"),
    ("selection", "Selection研究室"),
    ("progress", "Progress研究室"),
    ("storage", "保存状態研究室"),
    ("tests", "故障実験室"),
    ("iphone", "実機試験室"),
    ("evidence", "証拠閲覧室"),
)


def content(name, extension):
    return (PARTS / f"{name}.{extension}").read_text(encoding="utf-8")


def optional_content(name, extension):
    path = PARTS / f"{name}.{extension}"
    return path.read_text(encoding="utf-8") if path.exists() else ""


def build(mode, included=None, owner_portal=None):
    rooms = [(room, label) for room, label in ROOMS if included is None or room in included]
    room_names = [room for room, _ in rooms]
    links = "".join(
        f'<li><a data-lm-room="{name}" href="#{name}">{escape(label)}</a></li>'
        for name, label in rooms
    )
    css = "\n".join(optional_content(name, "css") for name in ["shell", *room_names])
    sections = "\n".join(content(name, "html") for name in room_names)
    owner_link = "既存の所有者限定ポータルは従来の案内から開けます"
    if owner_portal:
        address = urlsplit(owner_portal)
        if address.scheme != "https" or not address.hostname or address.username or address.password:
            raise ValueError("The owner portal must be an HTTPS URL")
        owner_link = f'<a href="{escape(owner_portal, quote=True)}">既存の所有者限定ポータルを開く</a>'
    sections = sections.replace("<!-- owner portal -->", owner_link)
    js = "\n".join(optional_content(name, "js") for name in [*room_names, "shell"])
    if "</script" in js.lower() or "</style" in css.lower():
        raise ValueError("Part contains an unsafe inline tag boundary")
    mode_label = {
        "standalone": "単体HTML確認版。研究操作をその場で試せます。固定展示とブラウザー実保存には実動作版を使います。",
        "runtime": "実動作版。固定展示と隔離されたブラウザー保存を試せます。",
        "research": "研究用ソース確認版。固定展示アセットは付属の実動作版から開きます。",
    }[mode]
    storage_mode = "" if mode == "runtime" else ' data-storage-mode="synthetic"'
    return f"""<!doctype html>
<html lang="ja" data-lm-mode="{mode}"{storage_mode}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data:; frame-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'">
<title>Loading Museum 統合確認室</title>
<style>{css}</style>
</head>
<body>
<a class="lm-skip" href="#lm-main">内容へ移動</a>
<header class="lm-mast"><div class="lm-mast-inner">
<p class="lm-wordmark">Loading Museum</p>
<h1>統合確認室</h1>
<p>{escape(mode_label)}</p>
</div></header>
<div class="lm-layout">
<nav class="lm-nav" aria-label="研究室"><ul>{links}</ul></nav>
<main class="lm-main" id="lm-main" tabindex="-1">
<noscript><p>研究操作にはJavaScriptが必要です。説明と証拠リンクは閲覧できます。</p></noscript>
{sections}
</main>
</div>
<footer class="lm-footer"><p>CH–CW 研究候補版</p></footer>
<script>
{js}
</script>
</body></html>
"""


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("mode", choices=("standalone", "runtime", "research"))
    parser.add_argument("output", type=Path)
    parser.add_argument("--room", action="append", choices=[room for room, _ in ROOMS])
    parser.add_argument("--owner-portal")
    args = parser.parse_args()
    args.output.write_text(build(args.mode, args.room, args.owner_portal), encoding="utf-8")
