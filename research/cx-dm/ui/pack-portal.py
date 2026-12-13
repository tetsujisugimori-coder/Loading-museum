"""Assemble the local DN–EC review package from pinned source exports."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
from shutil import copy2, copytree
from subprocess import run
from zipfile import ZIP_DEFLATED, ZipFile

UI = Path(__file__).resolve().parent
PORTAL = UI.parents[2] / 'tools' / 'iphone-portal'
CATALOG = json.loads((PORTAL / 'catalog.json').read_text(encoding='utf-8'))


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def save(path, data):
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + '\n', encoding='utf-8')


def mount(target, source, work, web):
    head = target['head']
    prefix = f"fixed/{target['id']}-{head}/Loading-museum"
    output = web / prefix
    if target['id'] == 'alto':
        built = source / 'docs/historical-motion-collections/phase2/alto-bitblt'
        if not output.exists():
            copytree(built, output)
    elif not output.exists():
        checkout = work / f"mount-{target['id']}"
        checkout.mkdir()
        for name in ('app', 'public'):
            copytree(source / name, checkout / name)
        for name in ('package.json', 'package-lock.json', 'next-env.d.ts', 'tsconfig.json'):
            path = source / name
            if path.exists():
                copy2(path, checkout / name)
        config = (source / 'next.config.ts').read_text(encoding='utf-8')
        line = 'const pagesBasePath = isProduction ? `/${repositoryName}` : "";'
        if config.count(line) != 1:
            raise ValueError(f'Check export configuration for {head}')
        (checkout / 'next.config.ts').write_text(config.replace(line, f'const pagesBasePath = isProduction ? "/{prefix}" : "";'), encoding='utf-8')
        (checkout / 'next-env.d.ts').touch()
        with (work / f"mount-{target['id']}.log").open('wb') as log:
            run(['cmd.exe', '/d', '/c', 'npm.cmd', 'run', 'build'], cwd=checkout, stdout=log, stderr=log, check=True)
        copytree(checkout / 'out', output)
    files = {file.relative_to(output).as_posix(): digest(file) for file in sorted(output.rglob('*')) if file.is_file() and file.name != 'qa-files.json'}
    entries = {entry.split('#')[0] for entry in [target['entry'], *(row[7] for row in target['cases'] if len(row) > 7 and row[7])]}
    save(output / 'qa-files.json', files)
    return {**target, 'prefix': prefix, 'manifestHash': digest(output / 'qa-files.json'), 'entries': {entry: files[entry] for entry in sorted(entries)}}


def mac_variant(head, tree, old_head, candidate):
    previous = next(target for target in CATALOG['targets'] if target['id'] == 'mac-fixed')
    trials = [
        ['DN01', '初回のタイトルドラッグ', '初回の押下と点線を確認する', '試行ごとに展示を開き直します。「ウィンドウ操作」が見えたら、前面の窓のタイトル中央をつかみ、ゆっくり斜めへ動かします。', '指を離す前に点線が見え、離した後で窓が動きます。押し直さず、初回の失敗をそのまま記録します。', 3],
        ['DN02', '初回の閉じる操作', '最初のタップが閉じるボックスに届くか確かめる', '試行ごとに展示を開き直し、「ウィンドウ操作」までスクロールします。前面の窓の左上を1回だけタップします。', '前面の窓が消え、もう一方が前面になると説明されます。押し直しや別の部品の反応は失敗として記録します。', 3],
        ['DN03', 'スクロール直後と動き軽減', '動き設定とスクロールの影響を記録する', '通常の動きと視差効果を減らす設定でそれぞれ開き直し、上からスクロールして最初のドラッグを試します。', '両方の設定で点線が指を離す前に出ます。備考に設定、幅、スクロール中か直後かを記録します。', 2, '通常・動き軽減を各1回'],
    ]
    base = 'review/cxdm-exhibit-audit-20261213' if candidate else 'macintosh-window-guide'
    label = 'DN〜EC修正候補' if candidate else 'DN〜EC修正前'
    return {**previous, 'id': 'mac-dnec' if candidate else 'mac-prior', 'pr': 123 if candidate else 121, 'title': f'Macintosh／ウィンドウ操作（{label}）', 'contractVersion': 'dnec-mac-first-v1', 'head': head, 'tree': tree, 'base': base, 'baseHead': old_head, 'cases': trials + previous['cases']}


def package(work, delivery, refs, baseline_only):
    runtime = work / 'windows-runtime'
    web = runtime / 'web'
    web.mkdir(parents=True, exist_ok=True)
    for file in (UI / 'windows').iterdir():
        if file.is_file():
            copy2(file, runtime / file.name)
    copytree(PORTAL / 'public', web, dirs_exist_ok=True)
    prior = mac_variant(refs['old']['head'], refs['old']['tree'], refs['old']['base'], False)
    jobs = [(target, work / name) for name in ('alto', 'bbs', 'apple') for target in CATALOG['targets'] if target['id'] == name]
    jobs.append((prior, work / 'old'))
    if not baseline_only and 'fixed' in refs:
        fixed = mac_variant(refs['fixed']['head'], refs['fixed']['tree'], refs['old']['head'], True)
        jobs.append((fixed, work / 'fixed'))
    with ThreadPoolExecutor(max_workers=2) as pool:
        futures = [pool.submit(mount, target, source, work, web) for target, source in jobs]
        targets = [future.result() for future in futures]
    if baseline_only:
        return
    save(web / 'targets.json', {'schema': 1, 'targets': targets, 'common': CATALOG['common'], 'createdAt': datetime.now(timezone.utc).isoformat()})
    copy2(delivery / 'Loading-Museum-DN-EC.html', web / 'research.html')
    copy2(delivery / 'iPhone試験票.md', runtime / 'iPhone試験票.md')
    copy2(web / 'targets.json', delivery / 'iPhone-portal-targets.json')
    with ZipFile(delivery / 'Loading-Museum-DN-EC-Windows.zip', 'w', compression=ZIP_DEFLATED, compresslevel=4) as archive:
        for path in sorted(runtime.rglob('*')):
            if path.is_file():
                archive.write(path, path.relative_to(runtime))
    with ZipFile(delivery / 'Loading-Museum-DN-EC-Windows.zip') as archive:
        if bad := archive.testzip():
            raise ValueError(f'ZIP CRC failed for {bad}')
        print(f'{len(archive.namelist())} files, ZIP CRC verified')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('work', type=Path)
    parser.add_argument('delivery', type=Path)
    parser.add_argument('refs', type=Path)
    parser.add_argument('--baseline-only', action='store_true')
    args = parser.parse_args()
    package(args.work.resolve(), args.delivery.resolve(), json.loads(args.refs.read_bytes()), args.baseline_only)
