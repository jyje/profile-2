import assert from 'node:assert/strict';
import {mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import * as yaml from 'js-yaml';
import {renderLighthouseSvg} from './audit-lighthouse.mjs';
import {buildImmutableImageUrl, mergeReleaseBody} from './lighthouse-markdown.mjs';
import {updateLighthouseReadme} from './update-lighthouse-readme.mjs';
import {updateLighthouseReleaseNotes} from './update-lighthouse-release.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');

function makeReport({performance = 1, accessibility = 1, bestPractices = 1, seo = 1, lcp = 520, runtimeError} = {}) {
  return {
    ...(runtimeError ? {runtimeError} : {}),
    categories: {
      performance: {score: performance},
      accessibility: {score: accessibility},
      'best-practices': {score: bestPractices},
      seo: {score: seo},
    },
    audits: {
      'largest-contentful-paint': {numericValue: lcp},
    },
  };
}

function writeFixtures(dir) {
  const fixtures = {
    'lighthouse-en-mobile': makeReport({performance: 0.99, accessibility: 1, bestPractices: 1, seo: 1, lcp: 1580}),
    'lighthouse-en-desktop': makeReport({performance: 1, accessibility: 1, bestPractices: 1, seo: 1, lcp: 510}),
    'lighthouse-ko-mobile': makeReport({performance: 1, accessibility: 1, bestPractices: 1, seo: 1, lcp: 1520}),
    'lighthouse-ko-desktop': makeReport({performance: 1, accessibility: 1, bestPractices: 1, seo: 1, lcp: 530}),
  };
  for (const [name, data] of Object.entries(fixtures)) {
    writeFileSync(path.join(dir, `${name}.report.json`), JSON.stringify(data));
  }
}

test('renderLighthouseSvg renders 4-gauge card with color thresholds and XML escaping', () => {
  const svg = renderLighthouseSvg({
    report: makeReport({performance: 0.99, accessibility: 0.89, bestPractices: 0.49, seo: 1}),
    language: 'en',
    device: 'mobile',
    label: 'v1.2.0',
    urlHref: 'https://jyje.github.io/profile-2/en/',
  });
  assert.match(svg, /Lighthouse · EN · mobile · v1\.2\.0/);
  assert.match(svg, /stroke="#187548"[^>]*stroke-dasharray="99 100"/);
  assert.match(svg, /stroke="#965400"[^>]*stroke-dasharray="89 100"/);
  assert.match(svg, /stroke="#bc2635"[^>]*stroke-dasharray="49 100"/);
  assert.match(svg, /stroke="#187548"[^>]*stroke-dasharray="100 100"/);

  assert.throws(() => renderLighthouseSvg({
    report: makeReport({runtimeError: {message: 'NO_FCP'}}),
    language: 'ko',
    device: 'desktop',
    label: 'v1.2.0',
    urlHref: 'https://jyje.github.io/profile-2/',
  }), /Lighthouse runtime error/);

  assert.throws(() => renderLighthouseSvg({
    report: makeReport({seo: null}),
    language: 'ko',
    device: 'desktop',
    label: 'v1.2.0',
    urlHref: 'https://jyje.github.io/profile-2/',
  }), /Invalid Lighthouse score/);
});

test('image URLs require immutable 40-char commit revisions and reject HEAD or moving refs', () => {
  const sha = 'a1b2c3d4e5'.repeat(4);
  assert.equal(
    buildImmutableImageUrl({repo: 'jyje/profile-2', imageRevision: sha, assetPrefix: 'releases/v1.0.0', filename: 'lighthouse-ko-mobile.svg'}),
    `https://raw.githubusercontent.com/jyje/profile-2/${sha}/releases/v1.0.0/lighthouse-ko-mobile.svg`,
  );
  for (const bad of ['HEAD', 'lighthouse-results', 'main', 'abc1234', sha.toUpperCase()]) {
    assert.throws(() => buildImmutableImageUrl({repo: 'jyje/profile-2', imageRevision: bad, filename: 'lighthouse-ko-mobile.svg'}), /40-character/);
  }
  assert.throws(() => buildImmutableImageUrl({repo: 'jyje/profile-2', imageRevision: sha, assetPrefix: '../escape', filename: 'a.svg'}), /Unsafe/);
});

test('updateLighthouseReadme updates both locale regions with immutable revision URLs and release caption', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'profile2-lighthouse-'));
  try {
    const sha = 'b'.repeat(40);
    const readme = path.join(dir, 'README.md');
    writeFileSync(readme, readFileSync(path.join(ROOT, 'README.md'), 'utf8'));
    writeFixtures(dir);

    const updated = updateLighthouseReadme({
      reportDirectory: dir,
      imageRevision: sha,
      readmePath: readme,
      repo: 'jyje/profile-2',
      assetPrefix: 'releases/v1.0.0',
      releaseTag: 'v1.0.0',
    });
    assert.match(updated, new RegExp(`https://raw\\.githubusercontent\\.com/jyje/profile-2/${sha}/releases/v1\\.0\\.0/lighthouse-en-mobile\\.svg`));
    assert.match(updated, new RegExp(`https://raw\\.githubusercontent\\.com/jyje/profile-2/${sha}/releases/v1\\.0\\.0/lighthouse-ko-desktop\\.svg`));
    assert.match(updated, /Release \[`v1\.0\.0`\]\(https:\/\/github\.com\/jyje\/profile-2\/releases\/tag\/v1\.0\.0\)/);
    assert.match(updated, /\| Mobile \| 99 \| 100 \| 100 \| 100 \| 1\.58 s \|/);
    assert.match(updated, /\| Desktop \| 100 \| 100 \| 100 \| 100 \| 0\.53 s \|/);
    assert.doesNotMatch(updated, /\/HEAD\/|\/lighthouse-results\//);

    assert.throws(() => updateLighthouseReadme({reportDirectory: dir, imageRevision: 'HEAD', readmePath: readme}), /40-character/);
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('updateLighthouseReleaseNotes appends and idempotently replaces the Lighthouse release block', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'profile2-lighthouse-rel-'));
  try {
    const sha1 = '1'.repeat(40);
    const sha2 = '2'.repeat(40);
    writeFixtures(dir);
    const input = path.join(dir, 'in.md');
    const output = path.join(dir, 'out.md');
    writeFileSync(input, '## What changed\n\n- Self-hosted Pretendard Variable webfont\n');

    const first = updateLighthouseReleaseNotes({
      reportDirectory: dir,
      imageRevision: sha1,
      releaseTag: 'v1.0.0',
      inputPath: input,
      outputPath: output,
      repo: 'jyje/profile-2',
      assetPrefix: 'releases/v1.0.0',
    });
    assert.match(first, /^## What changed/);
    assert.match(first, /<!-- lighthouse:release -->/);
    assert.match(first, /## Lighthouse Audit \(`v1\.0\.0`\)/);
    assert.match(first, new RegExp(`https://raw\\.githubusercontent\\.com/jyje/profile-2/${sha1}/releases/v1\\.0\\.0/lighthouse-en-desktop\\.svg`));
    assert.doesNotMatch(first, /\/HEAD\/|\/lighthouse-results\//);

    // Re-running on an already-updated release body replaces only the managed section.
    writeFileSync(input, first);
    const second = updateLighthouseReleaseNotes({
      reportDirectory: dir,
      imageRevision: sha2,
      releaseTag: 'v1.0.0',
      inputPath: input,
      outputPath: output,
      repo: 'jyje/profile-2',
      assetPrefix: 'releases/v1.0.0',
    });
    assert.equal([...second.matchAll(/<!-- lighthouse:release -->/g)].length, 1);
    assert.match(second, new RegExp(sha2));
    assert.doesNotMatch(second, new RegExp(sha1));

    assert.throws(() => mergeReleaseBody('<!-- lighthouse:release --><!-- /lighthouse:release --><!-- lighthouse:release --><!-- /lighthouse:release -->', 'x'), /at most one/);
  } finally {
    rmSync(dir, {recursive: true, force: true});
  }
});

test('lighthouse workflow triggers only on published releases and CI validates Lighthouse contracts', () => {
  const workflow = yaml.load(readFileSync(path.join(ROOT, '.github/workflows/lighthouse.yaml'), 'utf8'));
  assert.equal(workflow.name, 'Lighthouse Audit');
  assert.deepEqual(workflow.on.release, {types: ['published']});
  assert.equal(workflow.on.workflow_run, undefined);
  assert.equal(workflow.on.push, undefined);
  assert.equal(workflow.jobs.audit['runs-on'], 'ubuntu-26.04-arm');
  assert.deepEqual(workflow.jobs.audit.permissions, {contents: 'write', pages: 'read', 'pull-requests': 'write'});

  const rawWorkflow = readFileSync(path.join(ROOT, '.github/workflows/lighthouse.yaml'), 'utf8');
  assert.match(rawWorkflow, /image_revision=\$\(git rev-parse HEAD\)/);
  assert.match(rawWorkflow, /git push origin "\$image_revision:refs\/heads\/lighthouse-results"/);
  assert.match(rawWorkflow, /gh release edit "\$RELEASE_TAG" --notes-file/);
  assert.match(rawWorkflow, /gh pr create --base main --head "\$pr_branch"/);

  const ci = readFileSync(path.join(ROOT, '.github/workflows/ci.yaml'), 'utf8');
  assert.match(ci, /npm run test:lighthouse/);

  const readme = readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  assert.equal([...readme.matchAll(/<!-- lighthouse:en -->[\s\S]*?<!-- \/lighthouse:en -->/g)].length, 1);
  assert.equal([...readme.matchAll(/<!-- lighthouse:ko -->[\s\S]*?<!-- \/lighthouse:ko -->/g)].length, 1);
});
