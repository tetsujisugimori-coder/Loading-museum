import { copyFileSync, existsSync, readFileSync } from 'node:fs';

const args = process.argv.slice(2);
if (args.length && (args.length !== 1 || args[0] !== '--write')) {
  throw new Error('Usage: node scripts/sync-alto-guide.mjs [--write]');
}

const source = new URL('../public/exhibit-guide/', import.meta.url);
const alto = new URL('../docs/historical-motion-collections/phase2/alto-bitblt/', import.meta.url);

for (const name of ['exhibit-guide.mjs', 'exhibit-guide.css']) {
  const original = new URL(name, source);
  const packaged = new URL(name, alto);
  if (args[0] === '--write') copyFileSync(original, packaged);
  if (!existsSync(packaged) || !readFileSync(original).equals(readFileSync(packaged))) {
    console.error(`Missing or stale Alto asset: ${name}. Run node scripts/sync-alto-guide.mjs --write`);
    process.exitCode = 1;
  }
}
