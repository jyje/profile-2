import {readFileSync} from 'node:fs';
import {join} from 'node:path';

export const DEFAULT_REPO = 'jyje/profile-2';
export const CATEGORIES = ['performance', 'accessibility', 'best-practices', 'seo'];
export const LANGUAGES = ['en', 'ko'];
export const DEVICES = ['mobile', 'desktop'];
export const HEADER = ['Device', 'Performance', 'Accessibility', 'Best Practices', 'SEO', 'LCP'];
export const DEVICE_LABELS = {mobile: 'Mobile', desktop: 'Desktop'};
export const LANGUAGE_LABELS = {en: 'English', ko: 'Korean'};

const COMMIT_SHA_PATTERN = /^[a-f0-9]{40}$/;
const SAFE_TAG_SEGMENT = /^[A-Za-z0-9._-]+$/;

export function assertCommitSha(revision) {
  if (!revision || !COMMIT_SHA_PATTERN.test(revision)) {
    throw new Error(`Expected an immutable 40-character lowercase commit SHA (never HEAD or a branch), got: ${revision}`);
  }
  return revision;
}

export function normalizeAssetPrefix(assetPrefix = '') {
  const trimmed = String(assetPrefix).replace(/^\/+|\/+$/g, '');
  if (!trimmed) return '';
  for (const segment of trimmed.split('/')) {
    if (!SAFE_TAG_SEGMENT.test(segment) || segment === '.' || segment === '..') {
      throw new Error(`Unsafe Lighthouse asset prefix: ${assetPrefix}`);
    }
  }
  return `${trimmed}/`;
}

export function assertReleaseTag(releaseTag) {
  if (!releaseTag || !SAFE_TAG_SEGMENT.test(releaseTag) || releaseTag === '.' || releaseTag === '..') {
    throw new Error(`Invalid release tag: ${releaseTag}`);
  }
  return releaseTag;
}

export function loadLighthouseReports(reportDirectory) {
  if (!reportDirectory) {
    throw new Error('Missing Lighthouse report directory');
  }

  const reports = new Map();
  for (const language of LANGUAGES) {
    const rows = DEVICES.map((device) => {
      const name = `lighthouse-${language}-${device}`;
      const report = JSON.parse(readFileSync(join(reportDirectory, `${name}.report.json`), 'utf8'));
      const scores = CATEGORIES.map((category) => report.categories?.[category]?.score);
      const lcp = report.audits?.['largest-contentful-paint']?.numericValue;
      if (
        report.runtimeError ||
        scores.some((score) => !Number.isFinite(score) || score < 0 || score > 1) ||
        !Number.isFinite(lcp) ||
        lcp < 0
      ) {
        throw new Error(`Invalid Lighthouse report: ${name}`);
      }
      return {
        device,
        scores: scores.map((score) => Math.round(score * 100)),
        lcp: (lcp / 1000).toFixed(2),
      };
    });
    reports.set(language, rows);
  }
  return reports;
}

export function buildImmutableImageUrl({repo, imageRevision, assetPrefix = '', filename}) {
  const sha = assertCommitSha(imageRevision);
  const prefix = normalizeAssetPrefix(assetPrefix);
  return `https://raw.githubusercontent.com/${repo}/${sha}/${prefix}${filename}`;
}

export function renderLocaleAuditBlock({language, rows, repo, imageRevision, assetPrefix = ''}) {
  const images = DEVICES.map((device) => {
    const filename = `lighthouse-${language}-${device}.svg`;
    const alt = `Lighthouse ${language.toUpperCase()} · ${DEVICE_LABELS[device]}`;
    const src = buildImmutableImageUrl({repo, imageRevision, assetPrefix, filename});
    return `<img width="420" alt="${alt}" src="${src}">`;
  });
  const gallery = ['<table>', '  <tr>', ...images.map((img) => `    <td>${img}</td>`), '  </tr>', '</table>'].join('\n');
  const tableRows = rows.map(({device, scores, lcp}) =>
    [DEVICE_LABELS[device], ...scores, `${lcp} s`].join(' | '),
  );
  const table = [HEADER.join(' | '), '--- | ---: | ---: | ---: | ---: | ---:', ...tableRows]
    .map((row) => `| ${row} |`)
    .join('\n');

  return `${gallery}\n\n${table}`;
}

export function renderReleaseAuditSection({reports, repo = DEFAULT_REPO, imageRevision, assetPrefix = '', releaseTag}) {
  assertCommitSha(imageRevision);
  const heading = releaseTag ? `## Lighthouse Audit (\`${assertReleaseTag(releaseTag)}\`)` : '## Lighthouse Audit';
  const sections = LANGUAGES.map((language) => {
    const block = renderLocaleAuditBlock({
      language,
      rows: reports.get(language),
      repo,
      imageRevision,
      assetPrefix,
    });
    return `### ${LANGUAGE_LABELS[language]}\n\n${block}`;
  });
  return [
    '<!-- lighthouse:release -->',
    heading,
    '',
    sections.join('\n\n'),
    '<!-- /lighthouse:release -->',
  ].join('\n');
}

export function mergeReleaseBody(existingBody, auditSection) {
  const base = String(existingBody ?? '');
  const region = /<!-- lighthouse:release -->[\s\S]*?<!-- \/lighthouse:release -->/g;
  const matches = [...base.matchAll(region)];
  if (matches.length > 1) {
    throw new Error('Expected at most one <!-- lighthouse:release --> region in release notes');
  }
  if (matches.length === 1) {
    return base.replace(region, () => auditSection);
  }
  const trimmed = base.trimEnd();
  return trimmed ? `${trimmed}\n\n${auditSection}\n` : `${auditSection}\n`;
}
