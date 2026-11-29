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

// Run from the root of the repository: npm run test:scripts
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

import {
  assertValidVersion,
  computeNextDevelopmentVersion,
  computePreviousRelease,
  isDevelopmentVersion,
} from './versions.mjs';

describe('assertValidVersion', () => {
  for (const version of [
    '0.26.0',
    '0.25.3-dev',
    '1.0.0-rc.1',
    '0.26.0-0',
    '0.26.0-x-1.0a',
  ]) {
    test(`accepts ${version}`, () => {
      assert.equal(assertValidVersion(version), version);
    });
  }

  for (const version of [
    'v0.26.0',
    '0.26',
    '0.26.0.1',
    '0.26.0-',
    '',
    '0.26.0-rc..1',
    '01.26.0',
    '0.26.0-rc.01',
  ]) {
    test(`rejects '${version}'`, () => {
      assert.throws(() => assertValidVersion(version), /Invalid version/);
    });
  }
});

describe('isDevelopmentVersion', () => {
  for (const [version, expected] of [
    ['0.25.3-dev', true],
    ['1.0.1-dev', true],
    ['0.25.2', false],
    ['0.26.0-beta.1', false],
    ['0.26.0-dev.1', false],
  ]) {
    test(`${version} is ${expected ? '' : 'not '}a development version`, () => {
      assert.equal(isDevelopmentVersion(version), expected);
    });
  }

  test('rejects an invalid version', () => {
    assert.throws(() => isDevelopmentVersion('0.25'), /Invalid version '0.25'/);
  });
});

describe('computeNextDevelopmentVersion', () => {
  for (const [released, expected] of [
    ['0.25.0', '0.25.1-dev'],
    ['0.25.2', '0.25.3-dev'],
    ['0.26.0', '0.26.1-dev'],
    ['1.0.0', '1.0.1-dev'],
    ['0.9.9', '0.9.10-dev'],
  ]) {
    test(`${released} is followed by ${expected}`, () => {
      assert.equal(computeNextDevelopmentVersion(released), expected);
    });
  }

  test('rejects a development version', () => {
    assert.throws(
      () => computeNextDevelopmentVersion('0.25.3-dev'),
      /'0.25.3-dev' is not a released version/
    );
  });

  test('rejects another pre-release', () => {
    assert.throws(
      () => computeNextDevelopmentVersion('0.26.0-rc.1'),
      /carries the pre-release 'rc.1'/
    );
  });
});

describe('computePreviousRelease', () => {
  for (const [development, expected] of [
    ['0.25.1-dev', '0.25.0'],
    ['0.25.3-dev', '0.25.2'],
    ['0.9.10-dev', '0.9.9'],
  ]) {
    test(`${development} follows ${expected}`, () => {
      assert.equal(computePreviousRelease(development), expected);
    });
  }

  test('is the inverse of computeNextDevelopmentVersion', () => {
    for (const released of ['0.25.0', '0.25.2', '0.26.0', '1.2.3']) {
      assert.equal(
        computePreviousRelease(computeNextDevelopmentVersion(released)),
        released
      );
    }
  });

  test('rejects a released version', () => {
    assert.throws(
      () => computePreviousRelease('0.25.2'),
      /'0.25.2' is not a development version/
    );
  });

  test('rejects a development version with patch 0, which follows no release', () => {
    assert.throws(
      () => computePreviousRelease('0.26.0-dev'),
      /'0.26.0-dev' follows no release/
    );
  });
});
