"""Verify the package, then serve it on loopback or an explicitly chosen LAN."""
import argparse
from functools import partial
import hashlib
import ipaddress
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
import re
from shutil import copyfileobj
from pathlib import Path, PurePosixPath


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def contained(parent, child):
    relative = PurePosixPath(child)
    if relative.is_absolute() or ".." in relative.parts or "\\" in child:
        raise ValueError("Invalid package path")
    path = parent.joinpath(*relative.parts).resolve()
    if not path.is_relative_to(parent):
        raise ValueError("Package path escapes its root")
    return path


def verify(root, *, require_browser_receipts=True):
    manifest = json.loads((root / "targets.json").read_bytes())
    stored = json.loads((root / "probe-receipts.json").read_bytes()) if require_browser_receipts else None
    identities = {}
    for target in manifest["targets"]:
        repository = target.get("repository")
        if repository not in (None, "tetsujisugimori-coder/Math-Art-Lab"):
            raise ValueError("Invalid exhibit repository")
        project = repository.split("/")[-1] if repository else "Loading-museum"
        prefix = f'fixed/{target["id"]}-{target["head"]}/{project}'
        if target["prefix"] != prefix:
            raise ValueError("Invalid exhibit prefix")
        mount = contained(root, prefix)
        checksums = mount / "qa-files.json"
        if digest(checksums) != target["manifestHash"]:
            raise ValueError(f'Invalid manifest for PR #{target["pr"]}')
        files = json.loads(checksums.read_bytes())
        actual = {
            file.relative_to(mount).as_posix()
            for file in mount.rglob("*") if file.is_file() and file != checksums
        }
        if actual != set(files):
            raise ValueError(f'Extra or missing files for PR #{target["pr"]}')
        for name, expected in files.items():
            if digest(contained(mount, name)) != expected:
                raise ValueError(f"Checksum error for {name}")
        fields = [str(target[field]) for field in ("pr", "head", "tree", "manifestHash")]
        if repository:
            fields.insert(0, repository)
        if "contractVersion" in target:
            contract = target["contractVersion"]
            if not isinstance(contract, str) or not re.fullmatch(r"[a-z0-9-]{1,64}", contract):
                raise ValueError("Invalid exhibit contract version")
            fields.append(contract)
        identity = ":".join(fields)
        if stored is not None:
            receipt = stored["targets"][target["id"]]
            if receipt["identity"] != identity or receipt["engines"] != {"chromium": "PASS", "webkit": "PASS"}:
                raise ValueError("Browser probe receipt differs from this version")
        identities[target["id"]] = identity
    return json.dumps({"targets": identities, "browserReceiptsRequired": require_browser_receipts}).encode()


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, binding, **kwargs):
        self.binding = binding
        super().__init__(*args, **kwargs)

    def do_GET(self):
        if self.path == "/verified-build.json":
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(self.binding)))
            self.end_headers()
            self.wfile.write(self.binding)
        else:
            super().do_GET()

    def list_directory(self, path):
        self.send_error(404)
        return None

    def copyfile(self, source, outputfile):
        # The Windows review transport stalled on large exports with the default
        # writes. Bound each write while keeping the already verified file bytes.
        copyfileobj(source, outputfile, length=4096)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    parser.add_argument("--bind", default="127.0.0.1")
    parser.add_argument("--port", default=8765, type=int)
    parser.add_argument("--ask-lan", action="store_true", help="ask for a trusted private IPv4 address")
    parser.add_argument("--preparation", action="store_true", help="verify local exhibit bytes without requiring browser acceptance receipts")
    options = parser.parse_args()
    if options.ask_lan:
        options.bind = input("PC private IPv4 (see ipconfig): ").strip()
    try:
        address = ipaddress.IPv4Address(options.bind)
    except ipaddress.AddressValueError:
        parser.error("Use 127.0.0.1 or a private IPv4 address from ipconfig.")
    private_ranges = ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")
    if str(address) != "127.0.0.1" and not any(address in ipaddress.ip_network(net) for net in private_ranges):
        parser.error("LAN verification accepts private IPv4 only; public and wildcard bind are blocked.")
    if not 1024 <= options.port <= 65535:
        parser.error("Use a port from 1024 to 65535.")
    root = options.root.resolve()
    binding = verify(root, require_browser_receipts=not options.preparation)
    mimetypes.add_type("text/javascript", ".mjs")
    factory = partial(Handler, directory=str(root), binding=binding)
    with ThreadingHTTPServer((options.bind, options.port), factory) as server:
        if options.preparation:
            print("Physical device test preparation. Local exhibit bytes checked. No browser acceptance claimed.", flush=True)
        print(f"http://{options.bind}:{server.server_port}/", flush=True)
        server.serve_forever()
