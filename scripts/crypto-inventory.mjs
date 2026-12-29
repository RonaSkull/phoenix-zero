#!/usr/bin/env node
/**
 * Generates the evidence table for docs/CRYPTO_INVENTORY.md by scanning the
 * source tree for cryptographic primitives. Read-only: prints Markdown to
 * stdout. Usage: node scripts/crypto-inventory.mjs
 */
import { readdir, readFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SCAN_DIRS = ['apps/web/src', 'apps/mobile', 'libs/phoenix-zero/src', 'scripts'];
const SKIP_DIRS = new Set(['node_modules', '.next', 'dist', '.expo']);
const EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.mjs']);

const PATTERNS = [
  ['Ed25519', /\bed25519\b/gi],
  ['SPHINCS+', /\bsphincs\b/gi],
  ['SHA-256', /sha-?256/gi],
  ['SHA-512', /sha-?512/gi],
  ['SHA-1', /sha-?1\b/gi],
  ['MD5', /\bmd5\b/gi],
  ['HMAC', /\bhmac\b|createHmac/gi],
  ['AES', /\baes\b|createCipheriv|createDecipheriv/gi],
  ['RSA', /\brsa\b/gi],
  ['ECDSA / secp256k1', /\becdsa\b|secp256k1/gi],
  ['PBKDF2 / scrypt / argon2', /\bpbkdf2\b|\bscrypt\b|\bargon2\b/gi],
  ['bcrypt', /bcrypt/gi],
  ['JWT', /\bjwt\b|jsonwebtoken/gi],
  ['CSPRNG (randomBytes/getRandomValues)', /randomBytes|getRandomValues|randomUUID/gi],
  ['timingSafeEqual', /timingSafeEqual/gi],
  ['createHash (node:crypto)', /createHash/g],
  ['WebCrypto subtle', /crypto\.subtle|subtle\.(sign|verify|digest|encrypt|decrypt)/g]
];

async function* walk(dir) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) yield* walk(join(dir, entry.name));
    } else if ([...EXTENSIONS].some((ext) => entry.name.endsWith(ext))) {
      yield join(dir, entry.name);
    }
  }
}

async function main() {
  const results = new Map(PATTERNS.map(([name]) => [name, { count: 0, files: new Set() }]));
  let scanned = 0;

  for (const scanDir of SCAN_DIRS) {
    for await (const file of walk(join(root, scanDir))) {
      if (file === fileURLToPath(import.meta.url)) continue; // don't count this scanner
      scanned += 1;
      const text = await readFile(file, 'utf8');
      for (const [name, pattern] of PATTERNS) {
        const matches = text.match(pattern);
        if (matches) {
          const entry = results.get(name);
          entry.count += matches.length;
          entry.files.add(relative(root, file));
        }
      }
    }
  }

  console.log(`Scanned ${scanned} source files under: ${SCAN_DIRS.join(', ')}`);
  console.log('');
  console.log('| Primitive | Occurrences | Files | Example files |');
  console.log('|---|---:|---:|---|');
  for (const [name, entry] of results) {
    const examples = [...entry.files].sort().slice(0, 3).join('<br>');
    console.log(`| ${name} | ${entry.count} | ${entry.files.size} | ${examples || '—'} |`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
