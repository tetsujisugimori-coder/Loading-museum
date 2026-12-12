import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdtemp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative, resolve } from 'node:path';
import { mathRepository, mountPrefix } from './public/state.mjs';

const source = import.meta.dirname;
const output = resolve(process.argv[2] ?? '.iphone-portal-dist');
const catalog = JSON.parse(await readFile(join(source, 'catalog.json'), 'utf8'));
const temporary = await mkdtemp(join(tmpdir(), 'loading-museum-'));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const task = (cwd, command, args) => new Promise((accept, reject) => {
  const child = spawn(command, args, { cwd, stdio: 'inherit', env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' } });
  child.on('error', reject);
  child.on('exit', status => status === 0 ? accept() : reject(new Error(`${command} ${args.join(' ')}: ${status}`)));
});
async function files(root, folder = root) {
  const result = {};
  for (const entry of (await readdir(folder, { withFileTypes: true })).sort((a, b) => a.name.localeCompare(b.name, 'en'))) {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) Object.assign(result, await files(root, path));
    else if (entry.isFile()) result[relative(root, path).split('\\').join('/')] = hash(await readFile(path));
    else throw Error(`Unsupported file: ${path}`);
  }
  return result;
}
async function build(target) {
  const isMath = target.repository === mathRepository;
  if (target.repository !== undefined && !isMath) throw Error(`Unknown repository: ${target.repository}`);
  const mathCheckout = process.env.PORTAL_MATH_ART_LAB;
  if (isMath && !mathCheckout) throw Error('Set PORTAL_MATH_ART_LAB to the Math-Art-Lab checkout');
  const gitArgs = isMath ? ['-C', resolve(mathCheckout)] : [];
  if (git(...gitArgs, 'rev-parse', `${target.head}^{tree}`) !== target.tree) throw Error(`Tree mismatch: #${target.pr}`);
  if (git(...gitArgs, 'merge-base', target.head, target.baseHead) !== target.baseHead) throw Error(`Base mismatch: #${target.pr}`);
  const checkout = join(temporary, target.id);
  await mkdir(checkout);
  const archive = join(temporary, target.id + '.tar');
  execFileSync('git', [...gitArgs, 'archive', '--output', archive, target.head]);
  execFileSync('tar', ['-xf', archive, '-C', checkout]);
  const prefix = mountPrefix(target);
  const dest = join(output, prefix);
  const buildLog = { node: process.version, sourceTree: target.tree };
  let built = join(checkout, 'docs/historical-motion-collections/phase2/alto-bitblt');
  if (isMath) {
    await task(checkout, 'npm', ['ci', '--no-audit', '--no-fund']);
    await task(checkout, 'npm', ['run', 'build', '--', '--base', `/${prefix}/`]);
    built = join(checkout, 'dist');
  } else if (target.id !== 'alto') {
    const configPath = join(checkout, 'next.config.ts');
    const original = await readFile(configPath, 'utf8');
    const line = 'const pagesBasePath = isProduction ? `/${repositoryName}` : "";';
    if (original.split(line).length !== 2) throw Error(`Updated Next configuration requires review: #${target.pr}`);
    const adapted = original.replace(line, `const pagesBasePath = isProduction ? "/${prefix}" : "";`);
    buildLog.nextConfig = { source: hash(original), mounted: hash(adapted) };
    await writeFile(configPath, adapted);
    const sharedModules = process.env.PORTAL_NODE_MODULES;
    if (sharedModules) {
      const cachedLock = await readFile(join(sharedModules, '..', 'package-lock.json'));
      if (hash(cachedLock) !== hash(await readFile(join(checkout, 'package-lock.json')))) throw Error('Dependency lock differs');
      execFileSync('cp', ['-a', sharedModules, join(checkout, 'node_modules')], { stdio: 'inherit' });
    } else await task(checkout, 'npm', ['ci', '--no-audit', '--no-fund']);
    await task(checkout, 'npm', ['run', 'build']);
    built = join(checkout, 'out');
  }
  await mkdir(dest, { recursive: true });
  await cp(built, dest, { recursive: true });
  const digests = await files(dest);
  const urls = [target.entry, ...target.cases.map(row => row[7]).filter(Boolean)];
  for (const url of urls) if (!digests[url.split('#')[0]]) throw Error(`Missing entry: ${url}`);
  const fileManifest = JSON.stringify(digests, null, 2) + '\n';
  await writeFile(join(dest, 'qa-files.json'), fileManifest);
  return { ...target, prefix, buildLog, manifestHash: hash(fileManifest), entries: Object.fromEntries(urls.map(url => [url.split('#')[0], digests[url.split('#')[0]]])) };
}

try {
  await mkdir(output, { recursive: false });
  const targets = [];
  for (const target of catalog.targets) targets.push(await build(target));
  await cp(join(source, 'public'), output, { recursive: true });
  await writeFile(join(output, 'targets.json'), JSON.stringify({ ...catalog, createdAt: new Date().toISOString(), targets }, null, 2) + '\n');
} finally {
  await rm(temporary, { recursive: true, force: true });
}
