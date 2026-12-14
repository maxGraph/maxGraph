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
import { type CellStyle, InternalEvent, InternalMouseEvent } from '../../../src';
import { createGraphWithoutPlugins } from '../../utils';

describe('updateMouseEvent finds the transparent rectangles that native hit detection misses', () => {
  const moveMouseOverVertex = (style: CellStyle, isMouseDown = true) => {
    const graph = createGraphWithoutPlugins();
    const vertex = graph.insertVertex({ position: [10, 10], size: [80, 40], style });
    graph.isMouseDown = isMouseDown;
    const mouseEvent = new InternalMouseEvent(
      new MouseEvent('mousemove', { clientX: 50, clientY: 30 })
    );

    graph.updateMouseEvent(mouseEvent, InternalEvent.MOUSE_MOVE);

    return { mouseEvent, vertex };
  };

  test('finds a rectangle with no fill and pointerEvents false', () => {
    const { mouseEvent, vertex } = moveMouseOverVertex({
      fillColor: 'none',
      pointerEvents: false,
    });

    expect(mouseEvent.getCell()).toBe(vertex);
  });

  test.each<[string, CellStyle]>([
    ['pointerEvents is unset, so it defaults to true', { fillColor: 'none' }],
    ['pointerEvents is true', { fillColor: 'none', pointerEvents: true }],
    ['the rectangle is filled', { fillColor: 'red', pointerEvents: false }],
    [
      'the shape is not a rectangle',
      { shape: 'ellipse', fillColor: 'none', pointerEvents: false },
    ],
  ])(
    'ignores the vertex when %s, native hit detection finds it',
    (_description, style) => {
      const { mouseEvent } = moveMouseOverVertex(style);

      expect(mouseEvent.getCell()).toBeNull();
    }
  );

  test('ignores every vertex when the mouse is not down', () => {
    const { mouseEvent } = moveMouseOverVertex(
      { fillColor: 'none', pointerEvents: false },
      false
    );

    expect(mouseEvent.getCell()).toBeNull();
  });
});
