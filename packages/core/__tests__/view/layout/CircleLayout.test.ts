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
import { CircleLayout } from '../../../src';
import { createGraphWithoutContainer } from '../../utils';
import { getPositions, insertCells } from './utils';

describe('execute', () => {
  test('places the vertices on a circle starting from their top left corner', () => {
    const graph = createGraphWithoutContainer();
    const vertices = insertCells(graph, 'abc', []);
    const positions: Record<string, [number, number]> = {
      a: [50, 70],
      b: [30, 90],
      c: [80, 40],
    };
    for (const [value, [x, y]] of Object.entries(positions)) {
      vertices.get(value)!.geometry!.x = x;
      vertices.get(value)!.geometry!.y = y;
    }

    graph.batchUpdate(() => {
      new CircleLayout(graph).execute(graph.getDefaultParent());
    });

    expect(getPositions(graph)).toEqual({ a: [130, 240], b: [217, 90], c: [43, 90] });
  });
});
