import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '..', '..');

function read(path: string): string {
  const full = join(root, path);
  return existsSync(full) ? readFileSync(full, 'utf8') : '';
}

function section(markdown: string, heading: string): string {
  const start = markdown.indexOf(`\n## ${heading}\n`);
  if (start === -1) return '';
  const rest = markdown.slice(start + heading.length + 5);
  const end = rest.search(/\n## /);
  return end === -1 ? rest : rest.slice(0, end);
}

function tableRows(markdown: string): string[][] {
  return markdown
    .split('\n')
    .filter((line) => line.trim().startsWith('|'))
    .map((line) =>
      line
        .trim()
        .replace(/^\||\|$/g, '')
        .split('|')
        .map((cell) => cell.trim()),
    )
    .filter((cells) => !cells.every((cell) => /^:?-+:?$/.test(cell)));
}

function docFiles(): string[] {
  const docsDir = join(root, 'docs');
  const docs = existsSync(docsDir)
    ? readdirSync(docsDir)
        .filter((entry) => entry.endsWith('.md'))
        .map((entry) => `docs/${entry}`)
    : [];
  return ['AGENTS.md', 'README.md', ...docs];
}

describe('AGENTS.md commands table', () => {
  const pkg = JSON.parse(read('package.json')) as { scripts: Record<string, string> };
  const scripts = Object.keys(pkg.scripts);
  const documented = tableRows(section(read('AGENTS.md'), 'Commands'))
    .map((cells) => cells[0].match(/`npm (?:run )?([\w:-]+)`/)?.[1])
    .filter((name): name is string => Boolean(name));

  it('documents at least one command', () => {
    expect(documented.length).toBeGreaterThan(0);
  });

  it('only names scripts that exist in package.json', () => {
    expect(documented.filter((name) => !scripts.includes(name))).toEqual([]);
  });

  it('documents every package.json script', () => {
    expect(scripts.filter((name) => !documented.includes(name))).toEqual([]);
  });
});

describe('docs/README.md router', () => {
  const rows = tableRows(read('docs/README.md'));
  const header = rows[0] ?? [];
  const checkedColumns = ['Doc', 'Code', 'Tests'].map((name) => header.indexOf(name));

  it('has Area, Doc, Code and Tests columns', () => {
    expect(header).toEqual(['Area', 'Doc', 'Code', 'Tests']);
  });

  it('every listed path exists', () => {
    const paths = rows
      .slice(1)
      .flatMap((cells) => checkedColumns.map((index) => cells[index] ?? ''))
      .flatMap((cell) => [...cell.matchAll(/`([^`]+)`/g)].map((match) => match[1]));
    expect(paths.length).toBeGreaterThan(0);
    expect(paths.filter((path) => !existsSync(join(root, path)))).toEqual([]);
  });
});

describe('relative markdown links', () => {
  it.each(docFiles())('%s exists and its relative links resolve', (file) => {
    const markdown = read(file);
    expect(markdown).not.toBe('');
    const broken = [...markdown.matchAll(/\[[^\]]*\]\(([^)\s]+)\)/g)]
      .map((match) => match[1])
      .filter((target) => !/^[a-z]+:/i.test(target) && !target.startsWith('#'))
      .map((target) => target.split('#')[0])
      .filter((target) => !existsSync(resolve(join(root, dirname(file)), target)))
      .map((target) => relative(root, resolve(join(root, dirname(file)), target)));
    expect(broken).toEqual([]);
  });

  it('covers the contributor and design docs', () => {
    expect(docFiles()).toEqual(
      expect.arrayContaining([
        'AGENTS.md',
        'README.md',
        'docs/README.md',
        'docs/intro-animation.md',
        'docs/contact-form.md',
        'docs/seo-analytics.md',
        'docs/i18n.md',
      ]),
    );
  });
});
