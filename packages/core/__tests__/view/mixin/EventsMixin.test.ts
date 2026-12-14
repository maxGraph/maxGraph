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

const transparentRectangleStyle: CellStyle = { fillColor: 'none', pointerEvents: false };

describe('updateMouseEvent finds the transparent rectangles that native hit detection misses', () => {
  const moveMouseOverVertex = (
    style: CellStyle,
    {
      isMouseDown = true,
      eventName = InternalEvent.MOUSE_MOVE,
      removeShape = false,
    }: { isMouseDown?: boolean; eventName?: string; removeShape?: boolean } = {}
  ) => {
    const graph = createGraphWithoutPlugins();
    const vertex = graph.insertVertex({ position: [10, 10], size: [80, 40], style });
    if (removeShape) {
      graph.view.getState(vertex)!.shape = null;
    }
    graph.isMouseDown = isMouseDown;
    const mouseEvent = new InternalMouseEvent(
      new MouseEvent('mousemove', { clientX: 50, clientY: 30 })
    );

    graph.updateMouseEvent(mouseEvent, eventName);

    return { mouseEvent, vertex };
  };

  test('finds a rectangle with no fill and pointerEvents false', () => {
    const { mouseEvent, vertex } = moveMouseOverVertex(transparentRectangleStyle);

    expect(mouseEvent.getCell()).toBe(vertex);
  });

  test.each<[string, CellStyle]>([
    ['pointerEvents is unset, so it defaults to true', { fillColor: 'none' }],
    ['pointerEvents is true', { fillColor: 'none', pointerEvents: true }],
    ['the rectangle is filled', { fillColor: 'red', pointerEvents: false }],
    ['the shape is not a rectangle', { ...transparentRectangleStyle, shape: 'ellipse' }],
  ])(
    'ignores the vertex when %s, native hit detection finds it',
    (_description, style) => {
      const { mouseEvent } = moveMouseOverVertex(style);

      expect(mouseEvent.getCell()).toBeNull();
    }
  );

  test.each<[string, Parameters<typeof moveMouseOverVertex>[1]]>([
    ['the mouse is not down', { isMouseDown: false }],
    ['the event is not a mouse move', { eventName: InternalEvent.MOUSE_DOWN }],
    ['its state has no shape', { removeShape: true }],
  ])('ignores the transparent rectangle when %s', (_description, options) => {
    const { mouseEvent } = moveMouseOverVertex(transparentRectangleStyle, options);

    expect(mouseEvent.getCell()).toBeNull();
  });
});
