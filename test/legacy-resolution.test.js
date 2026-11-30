import { existsSync, readFileSync } from 'node:fs';
import { join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PACKAGES = ['core', 'browser', 'react'];

const manifest = (path) => JSON.parse(readFileSync(path, 'utf8'));

// Webpack 4, older Jest and TypeScript's `"moduleResolution": "node"` ignore `exports`. For them a
// subpath such as `@tarjim/core/internal` only resolves through a `<subpath>/package.json` stub,
// which has to point at the same files the `exports` map names, and has to be published.
const subpaths = PACKAGES.flatMap((name) => {
  const dir = join(ROOT, 'packages', name);
  const pkg = manifest(join(dir, 'package.json'));
  return Object.entries(pkg.exports ?? {})
    .filter(([key]) => key !== '.')
    .map(([key, target]) => ({ name, dir, pkg, sub: key.slice(2), target }));
});

describe('subpath imports without an exports-aware resolver', () => {
  it('has subpaths to check', () => {
    expect(subpaths.map(({ name, sub }) => `${name}/${sub}`)).toEqual(['core/internal', 'browser/internal']);
  });

  it.each(subpaths.map((s) => [`@tarjim/${s.name}/${s.sub}`, s]))('%s resolves to the files its exports entry names', (_, { dir, sub, target }) => {
    const stubPath = join(dir, sub, 'package.json');
    expect(existsSync(stubPath), `${stubPath} is missing`).toBe(true);
    const stub = manifest(stubPath);
    const fromStub = (field) => normalize(join(dir, sub, stub[field]));
    const fromExports = (path) => normalize(join(dir, path));
    expect(fromStub('main')).toBe(fromExports(target.require.default));
    expect(fromStub('module')).toBe(fromExports(target.import.default));
    expect(fromStub('types')).toBe(fromExports(target.import.types));
  });

  it.each(subpaths.map((s) => [`@tarjim/${s.name}/${s.sub}`, s]))('%s ships its stub', (_, { pkg, sub }) => {
    expect(pkg.files).toContain(sub);
  });
});
