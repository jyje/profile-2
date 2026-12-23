#!/usr/bin/env node

/**
 * Updates the <!-- lighthouse:en --> and <!-- lighthouse:ko --> sections in
 * README.md with revision-pinned 4-gauge SVG galleries and summary tables.
 *
 * Usage:
 *   node scripts/update-lighthouse-readme.mjs <report-dir> <40-char-commit-sha> [readme-path] [asset-prefix] [release-tag]
 */

import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {
  DEFAULT_REPO,
  LANGUAGES,
  assertCommitSha,
  assertReleaseTag,
  loadLighthouseReports,
  renderLocaleAuditBlock,
} from './lighthouse-markdown.mjs';

const DEFAULT_README_PATH = 'README.md';

export function updateLighthouseReadme({
  reportDirectory,
  imageRevision,
  readmePath = DEFAULT_README_PATH,
  repo = process.env.GITHUB_REPOSITORY || DEFAULT_REPO,
  assetPrefix = '',
  releaseTag = '',
}) {
  if (!reportDirectory) {
    throw new Error('Usage: node scripts/update-lighthouse-readme.mjs <report-dir> <40-char-commit-sha> [readme-path] [asset-prefix] [release-tag]');
  }
  assertCommitSha(imageRevision);
  if (releaseTag) assertReleaseTag(releaseTag);

  const reports = loadLighthouseReports(reportDirectory);
  let content = readFileSync(readmePath, 'utf8');

  for (const language of LANGUAGES) {
    const region = new RegExp(`(<!-- lighthouse:${language} -->)[\\s\\S]*?(<!-- /lighthouse:${language} -->)`, 'g');
    if ([...content.matchAll(region)].length !== 1) {
      throw new Error(`Expected exactly one <!-- lighthouse:${language} --> region in ${readmePath}`);
    }

    const block = renderLocaleAuditBlock({
      language,
      rows: reports.get(language),
      repo,
      imageRevision,
      assetPrefix,
    });
    const caption = releaseTag
      ? `Release [\`${releaseTag}\`](https://github.com/${repo}/releases/tag/${releaseTag})\n\n`
      : '';
    content = content.replace(region, (_, start, end) => `${start}\n\n${caption}${block}\n\n${end}`);
  }

  writeFileSync(readmePath, content, 'utf8');
  return content;
}

const isDirect = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isDirect) {
  const [reportDirectory, imageRevision, readmePath = DEFAULT_README_PATH, assetPrefix = '', releaseTag = ''] = process.argv.slice(2);
  updateLighthouseReadme({reportDirectory, imageRevision, readmePath, assetPrefix, releaseTag});
  console.log(`Updated ${readmePath} with Lighthouse commit ${imageRevision}${releaseTag ? ` (${releaseTag})` : ''}`);
}
