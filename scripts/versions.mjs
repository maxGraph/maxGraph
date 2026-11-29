/*
Copyright 2026-present The maxGraph project Contributors

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
*/

// Development versions of @maxgraph/core, see docs/adr/0004-give-main-a-development-version.md.
// Between two releases, main carries the next patch version of the latest release with the "-dev" suffix:
// 0.25.2 is followed by 0.25.3-dev.
//
// IMPORTANT: imported by update-versions.mjs, which runs in a GitHub workflow that does not install the dependencies of
// the project. So only use what the node runtime provides.
//
// Command line, run from the root of the repository:
//   node scripts/versions.mjs previous-release [version]
// prints the release a development version follows, by default the version of packages/core/package.json.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const DEVELOPMENT_SUFFIX = '-dev';

// Semantic Versioning without build metadata: no leading zero in numbers, no empty pre-release identifier.
const NUMBER = String.raw`0|[1-9]\d*`;
const PRE_RELEASE_IDENTIFIER = String.raw`(?:${NUMBER}|\d*[A-Za-z-][0-9A-Za-z-]*)`;
const VERSION_PATTERN = new RegExp(
  String.raw`^(${NUMBER})\.(${NUMBER})\.(${NUMBER})(?:-(${PRE_RELEASE_IDENTIFIER}(?:\.${PRE_RELEASE_IDENTIFIER})*))?$`
);

function parseVersion(version) {
  const match = VERSION_PATTERN.exec(version);
  if (!match) {
    throw new Error(
      `Invalid version '${version}', expected <major>.<minor>.<patch>[-<pre-release>]`
    );
  }
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    preRelease: match[4],
  };
}

/**
 * Returns the version unchanged, or throws when it is not <major>.<minor>.<patch>[-<pre-release>], a 'v' prefix included.
 */
export function assertValidVersion(version) {
  parseVersion(version);
  return version;
}

export function isDevelopmentVersion(version) {
  return parseVersion(version).preRelease === DEVELOPMENT_SUFFIX.slice(1);
}

/**
 * The version carried by main after the release of the given version: the next patch with the development suffix.
 */
export function computeNextDevelopmentVersion(releasedVersion) {
  const { major, minor, patch, preRelease } = parseVersion(releasedVersion);
  if (preRelease) {
    throw new Error(
      `'${releasedVersion}' is not a released version, it carries the pre-release '${preRelease}'`
    );
  }
  return `${major}.${minor}.${patch + 1}${DEVELOPMENT_SUFFIX}`;
}

/**
 * The release a development version follows: the inverse of computeNextDevelopmentVersion.
 */
export function computePreviousRelease(developmentVersion) {
  if (!isDevelopmentVersion(developmentVersion)) {
    throw new Error(
      `'${developmentVersion}' is not a development version, expected the '${DEVELOPMENT_SUFFIX}' suffix`
    );
  }
  const { major, minor, patch } = parseVersion(developmentVersion);
  if (patch === 0) {
    throw new Error(
      `'${developmentVersion}' follows no release, a development version is always a next patch`
    );
  }
  return `${major}.${minor}.${patch - 1}`;
}

export function readCorePackageVersion() {
  return JSON.parse(readFileSync('packages/core/package.json', 'utf8')).version;
}

function runCommandLine([command, version = readCorePackageVersion()]) {
  if (command !== 'previous-release') {
    console.error('Usage: node scripts/versions.mjs previous-release [version]');
    process.exit(2);
  }
  console.info(computePreviousRelease(version));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    runCommandLine(process.argv.slice(2));
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}
