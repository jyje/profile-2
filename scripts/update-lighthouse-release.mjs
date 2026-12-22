#!/usr/bin/env node

/**
 * Updates a GitHub Release notes file with a revision-pinned Lighthouse Audit
 * section wrapped in <!-- lighthouse:release --> markers.
 *
 * Usage:
 *   node scripts/update-lighthouse-release.mjs <report-dir> <40-char-commit-sha> <release-tag> <input-notes-file> <output-notes-file> [asset-prefix]
 */

import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {
  DEFAULT_REPO,
  assertCommitSha,
  assertReleaseTag,
  loadLighthouseReports,
  mergeReleaseBody,
  renderReleaseAuditSection,
} from './lighthouse-markdown.mjs';

export function updateLighthouseReleaseNotes({
  reportDirectory,
  imageRevision,
  releaseTag,
  inputPath,
  outputPath,
  repo = process.env.GITHUB_REPOSITORY || DEFAULT_REPO,
  assetPrefix = '',
}) {
  if (!reportDirectory || !inputPath || !outputPath) {
    throw new Error('Usage: node scripts/update-lighthouse-release.mjs <report-dir> <40-char-commit-sha> <release-tag> <input-notes-file> <output-notes-file> [asset-prefix]');
  }
  assertCommitSha(imageRevision);
  assertReleaseTag(releaseTag);

  const reports = loadLighthouseReports(reportDirectory);
  const existingBody = readFileSync(inputPath, 'utf8');
  const section = renderReleaseAuditSection({
    reports,
    repo,
    imageRevision,
    assetPrefix,
    releaseTag,
  });
  const updated = mergeReleaseBody(existingBody, section);
  writeFileSync(outputPath, updated, 'utf8');
  return updated;
}

const isDirect = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (isDirect) {
  const [reportDirectory, imageRevision, releaseTag, inputPath, outputPath, assetPrefix = ''] = process.argv.slice(2);
  updateLighthouseReleaseNotes({reportDirectory, imageRevision, releaseTag, inputPath, outputPath, assetPrefix});
  console.log(`Prepared release notes for ${releaseTag} with Lighthouse commit ${imageRevision}`);
}
