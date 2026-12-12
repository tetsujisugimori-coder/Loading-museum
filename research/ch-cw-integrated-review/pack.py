from argparse import ArgumentParser
from pathlib import Path
from shutil import copy2, copytree
from subprocess import run
from zipfile import ZIP_DEFLATED, ZipFile

SOURCE = Path(__file__).resolve().parent


def package(portal, runtime, archive, owner_portal=None):
    web = runtime / "web"
    web.mkdir(parents=True, exist_ok=True)
    for file in (SOURCE / "windows").iterdir():
        if file.is_file():
            copy2(file, runtime / file.name)
    build_command = ["python3", str(SOURCE / "build.py"), "runtime", str(web / "index.html")]
    if owner_portal:
        build_command.extend(["--owner-portal", owner_portal])
    run(build_command, check=True)
    for entry in portal.rglob("*"):
        if entry.is_symlink():
            raise ValueError(f"Link in portal sources: {entry.relative_to(portal)}")
    copytree(portal, runtime / "portal", dirs_exist_ok=True)

    with ZipFile(archive, "w", compression=ZIP_DEFLATED, compresslevel=6) as output:
        for file in sorted(runtime.rglob("*")):
            if file.is_symlink():
                raise ValueError(f"Link in package: {file.relative_to(runtime)}")
            if file.is_file():
                output.write(file, file.relative_to(runtime))
    with ZipFile(archive) as output:
        invalid = output.testzip()
        if invalid:
            raise ValueError(f"ZIP CRC failure: {invalid}")
        print(f"{len(output.infolist())} entries, ZIP CRC verified")


if __name__ == "__main__":
    parser = ArgumentParser()
    parser.add_argument("portal", type=Path)
    parser.add_argument("runtime", type=Path)
    parser.add_argument("archive", type=Path)
    parser.add_argument("--owner-portal")
    args = parser.parse_args()
    package(args.portal, args.runtime, args.archive, args.owner_portal)
