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

import { describe, expect, test } from '@jest/globals';
import { type Cell, StackLayout } from '../../../src';
import { createGraphWithoutContainer } from '../../utils';
import { getPositions, insertCells } from './utils';

const getGeometries = (parent: Cell) =>
  parent.children.map(({ geometry }) => [
    geometry!.x,
    geometry!.y,
    geometry!.width,
    geometry!.height,
  ]);

describe('execute', () => {
  test('stacks every child of the parent', () => {
    const graph = createGraphWithoutContainer();
    insertCells(graph, 'abc', []);

    graph.batchUpdate(() => {
      new StackLayout(graph).execute(graph.getDefaultParent());
    });

    expect(getPositions(graph)).toEqual({ a: [0, 0], b: [40, 0], c: [80, 0] });
  });

  test('fills a swimlane parent without its title area', () => {
    const graph = createGraphWithoutContainer();
    const parent = graph.insertVertex({
      value: 'p',
      size: [200, 100],
      style: { shape: 'swimlane', startSize: 20, horizontal: true },
    });
    insertCells(graph, 'ab', [], parent);
    const layout = new StackLayout(graph, true);
    layout.fill = true;

    graph.batchUpdate(() => {
      layout.execute(parent);
    });

    expect(getGeometries(parent)).toEqual([
      [0, 20, 40, 80],
      [40, 20, 40, 80],
    ]);
  });

  test('applies a fill value of 0 when the margins take the whole height', () => {
    const graph = createGraphWithoutContainer();
    const parent = graph.insertVertex({ value: 'p', size: [200, 20] });
    insertCells(graph, 'ab', [], parent);
    const layout = new StackLayout(graph, true);
    layout.fill = true;
    layout.marginTop = 10;
    layout.marginBottom = 10;

    graph.batchUpdate(() => {
      layout.execute(parent);
    });

    // 0 is a size to fill with, not a missing one: the children of height 20 are flattened
    expect(getGeometries(parent)).toEqual([
      [0, 10, 40, 0],
      [40, 10, 40, 0],
    ]);
  });
});

test.each([
  ['default', undefined, true],
  ['false', false, false],
])('horizontal: %s', (_title, horizontal, expectedHorizontal) => {
  expect(new StackLayout(createGraphWithoutContainer(), horizontal).horizontal).toBe(
    expectedHorizontal
  );
});
