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
import { CompactTreeLayout } from '../../../src';
import { createGraphWithoutContainer } from '../../utils';
import { getPositions, insertCells } from './utils';

describe('execute', () => {
  test('lays out every vertex of the tree, and routes every edge', () => {
    const graph = createGraphWithoutContainer();
    insertCells(graph, 'rabcd', ['ra', 'rb', 'ac', 'ad']);

    graph.batchUpdate(() => {
      new CompactTreeLayout(graph).execute(graph.getDefaultParent());
    });

    // prettier-ignore
    expect(getPositions(graph)).toEqual({
      r: [0, 75], a: [70, 30], b: [70, 120], c: [140, 0], d: [140, 60],
      ra: [[40, 80], [44, 80], [44, 40]],
      rb: [[40, 90], [48, 90], [48, 130]],
      ac: [[110, 35], [114, 35], [114, 10]],
      ad: [[110, 45], [118, 45], [118, 70]],
    });
  });

  test.each([
    // c and d are on the same rank: aligned, d starts where the wide vertex a ends, like c
    [true, [220, 100]],
    [false, [140, 100]],
  ])('alignRanks: %s', (alignRanks, expectedPositionOfD) => {
    const graph = createGraphWithoutContainer();
    const vertices = insertCells(graph, 'rabcd', ['ra', 'rb', 'ac', 'bd']);
    vertices.get('a')!.geometry!.width = 120;
    vertices.get('a')!.geometry!.height = 60;
    const layout = new CompactTreeLayout(graph);
    layout.alignRanks = alignRanks;

    graph.batchUpdate(() => {
      layout.execute(graph.getDefaultParent());
    });

    expect(getPositions(graph).d).toEqual(expectedPositionOfD);
  });

  test.each<[boolean, [number, number], number[]]>([
    [true, [100, 50], [100, 50, 130, 100]],
    // a coordinate of 0 is a location to maintain, not a missing one
    [true, [0, 50], [0, 50, 130, 100]],
    [true, [100, 0], [100, 0, 130, 100]],
    [false, [100, 50], [90, 40, 130, 100]],
  ])(
    'maintainParentLocation: %s, parent at %j',
    (maintainParentLocation, position, expectedParentGeometry) => {
      const graph = createGraphWithoutContainer();
      const parent = graph.insertVertex({ value: 'p', position, size: [300, 300] });
      insertCells(graph, 'rab', ['ra', 'rb'], parent);
      const layout = new CompactTreeLayout(graph);
      layout.maintainParentLocation = maintainParentLocation;

      graph.batchUpdate(() => {
        layout.execute(parent);
      });

      // The parent is resized to its children in both cases, and keeps its position only when asked
      const { x, y, width, height } = parent.geometry!;
      expect([x, y, width, height]).toEqual(expectedParentGeometry);
    }
  );
});
