import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { OLD_ORIGIN } from './old-origin';

const root = join(import.meta.dirname, '..', '..');

const legacyPaths = [
  '_config.yml',
  '_layouts',
  'index.html',
  'Gemfile',
  'Gemfile.lock',
  'script',
  'assets/css/index.scss',
  'sw.js',
  'CNAME',
  'sitemap.xml',
  'manifest.json',
  'robots.txt',
  'google07822d7b5554a80a.html',
];

const scannedRoots = [
  'src',
  'public',
  '.github',
  'scripts',
  'astro.config.mjs',
  'AGENTS.md',
  'README.md',
  'docs',
];
const binaryExtensions = new Set([
  '.ico',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.avif',
  '.woff',
  '.woff2',
]);

function listFiles(path: string): string[] {
  if (!existsSync(path)) return [];
  if (statSync(path).isFile()) return [path];
  return readdirSync(path).flatMap((entry) => listFiles(join(path, entry)));
}

function isBinary(path: string): boolean {
  const dot = path.lastIndexOf('.');
  return dot !== -1 && binaryExtensions.has(path.slice(dot).toLowerCase());
}

describe('legacy Jekyll site', () => {
  it.each(legacyPaths)('%s is gone', (path) => {
    expect(existsSync(join(root, path))).toBe(false);
  });

  it.each(['AGENTS.md', 'README.md', 'docs/README.md'])(
    '%s is scanned for the old origin',
    (path) => {
      expect(existsSync(join(root, path))).toBe(true);
    },
  );

  it('the Astro sources exist', () => {
    expect(existsSync(join(root, 'astro.config.mjs'))).toBe(true);
    expect(existsSync(join(root, 'src/pages/index.astro'))).toBe(true);
  });

  it('no source, public, workflow or docs file links to the GitHub Pages default host', () => {
    const offenders = scannedRoots
      .flatMap((entry) => listFiles(join(root, entry)))
      .filter((file) => !isBinary(file))
      .filter((file) => OLD_ORIGIN.test(readFileSync(file, 'utf8')))
      .map((file) => relative(root, file));
    expect(offenders).toEqual([]);
  });
});
