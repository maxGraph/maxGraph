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
import { Cell, CompactTreeLayout } from '../../../src';
import { createGraphWithoutContainer } from '../../utils';
import { getPositions, insertCells } from './utils';

describe('execute', () => {
  // prettier-ignore
  test.each<[string, string, string[], boolean, ReturnType<typeof getPositions>]>([
    ['a tree', 'rabcd', ['ra', 'rb', 'ac', 'ad'], true, {
      r: [0, 75], a: [70, 30], b: [70, 120], c: [140, 0], d: [140, 60],
      ra: [[40, 80], [44, 80], [44, 40]],
      rb: [[40, 90], [48, 90], [48, 130]],
      ac: [[110, 35], [114, 35], [114, 10]],
      ad: [[110, 45], [118, 45], [118, 70]],
    }],
    ['a subtree deeper than the previous one', 'rabcde', ['ra', 'rb', 'bc', 'cd', 'ce'], true, {
      r: [0, 30], a: [70, 0], b: [70, 60], c: [140, 60], d: [210, 30], e: [210, 90],
      ra: [[40, 35], [44, 35], [44, 10]],
      rb: [[40, 45], [48, 45], [48, 70]],
      bc: [[110, 70], [114, 70], [114, 70]],
      cd: [[180, 65], [184, 65], [184, 40]],
      ce: [[180, 75], [188, 75], [188, 100]],
    }],
    ['a tree from top to bottom', 'rabc', ['ra', 'rb', 'ac'], false, {
      r: [40, 0], a: [0, 50], b: [80, 50], c: [0, 100],
      ra: [[52.5, 20], [52.5, 24], [20, 24]],
      rb: [[67.5, 20], [67.5, 28], [100, 28]],
      ac: [[20, 70], [20, 74], [20, 74]],
    }],
    ['more than two siblings', 'rabcd', ['ra', 'rb', 'rc', 'bd'], true, {
      r: [0, 60], a: [70, 0], b: [70, 60], c: [70, 120], d: [140, 60],
      ra: [[40, 63.33], [44, 63.33], [44, 10]],
      rb: [[40, 70], [48, 70], [48, 70]],
      rc: [[40, 76.67], [52, 76.67], [52, 130]],
      bd: [[110, 70], [114, 70], [114, 70]],
    }],
    ['siblings after a subtree deeper than theirs', 'rabcde', ['ra', 'rb', 'ac', 'rd', 'ae'], true, {
      r: [0, 105], a: [70, 30], b: [70, 120], c: [140, 0], d: [70, 180], e: [140, 60],
      ra: [[40, 108.33], [44, 108.33], [44, 40]],
      rb: [[40, 115], [48, 115], [48, 130]],
      ac: [[110, 35], [114, 35], [114, 10]],
      rd: [[40, 121.67], [52, 121.67], [52, 190]],
      ae: [[110, 45], [118, 45], [118, 70]],
    }],
    ['more than two siblings from top to bottom', 'rabcd', ['ra', 'rb', 'rc', 'bd'], false, {
      r: [80, 0], a: [0, 50], b: [80, 50], c: [160, 50], d: [80, 100],
      ra: [[85, 20], [85, 24], [20, 24]],
      rb: [[95, 20], [95, 28], [100, 28]],
      rc: [[105, 20], [105, 32], [180, 32]],
      bd: [[100, 70], [100, 74], [100, 74]],
    }],
  ])('places every vertex and routes every edge of %s', (
    _description, vertices, edges, horizontal, expectedPositions
  ) => {
    const graph = createGraphWithoutContainer();
    insertCells(graph, vertices, edges);

    graph.batchUpdate(() => {
      new CompactTreeLayout(graph, horizontal).execute(graph.getDefaultParent());
    });

    expect(getPositions(graph)).toEqual(expectedPositions);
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

  test.each([true, false])(
    'ignores a root without connection, alignRanks: %s',
    (alignRanks) => {
      const graph = createGraphWithoutContainer();
      const isolatedVertex = graph.insertVertex({ position: [10, 20], size: [40, 20] });
      insertCells(graph, 'ra', ['ra']);
      const layout = new CompactTreeLayout(graph);
      layout.alignRanks = alignRanks;
      const positionsBefore = getPositions(graph);

      layout.execute(graph.getDefaultParent(), isolatedVertex);

      expect(layout.node).toBeNull();
      expect(getPositions(graph)).toEqual(positionsBefore);
    }
  );
});

type TreeNode = ReturnType<CompactTreeLayout['createNode']>;

const createNode = (
  height: number,
  links: Pick<TreeNode, 'child' | 'next'> = {}
): TreeNode => ({
  cell: new Cell(),
  x: 0,
  y: 0,
  width: 0,
  height,
  offsetX: 0,
  offsetY: 0,
  contour: {},
  ...links,
});

describe('rank heights', () => {
  test.each([
    [
      'the maximum of each rank, including 0',
      createNode(0, {
        child: createNode(20, { next: createNode(50, { next: createNode(30) }) }),
      }),
      [0, 50],
    ],
    // No vertex has a negative height in practice, but only a negative one tells a rank of height 0 from a missing rank
    [
      'a height of 0 rather than a lower one',
      createNode(10, { child: createNode(0, { next: createNode(-5) }) }),
      [10, 0],
    ],
  ])('findRankHeights keeps %s', (_description, root, expectedHeights) => {
    const layout = new CompactTreeLayout(createGraphWithoutContainer());

    layout.findRankHeights(root, 0);

    expect(layout.maxRankHeight).toEqual(expectedHeights);
  });

  test('setCellHeights raises the nodes to the height of their rank, including 0', () => {
    const layout = new CompactTreeLayout(createGraphWithoutContainer());
    const lowest = createNode(-5);
    const highest = createNode(0, { next: lowest });
    const root = createNode(10, { child: highest });
    layout.findRankHeights(root, 0);

    layout.setCellHeights(root, 0);

    expect([root.height, highest.height, lowest.height]).toEqual([10, 0, 0]);
  });

  test('setCellHeights keeps the height of the nodes of a missing rank', () => {
    const layout = new CompactTreeLayout(createGraphWithoutContainer());
    layout.findRankHeights(createNode(40), 0);
    const child = createNode(-5);
    const root = createNode(10, { child });

    layout.setCellHeights(root, 0);

    expect([root.height, child.height]).toEqual([40, -5]);
  });
});
