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
import { createContainer, createGraph } from '../../utils';

const transparentRectangleStyle: CellStyle = { fillColor: 'none', pointerEvents: false };

describe('updateMouseEvent finds the transparent rectangles that native hit detection misses', () => {
  const moveMouseOverVertex = (
    style: CellStyle,
    {
      isMouseDown = true,
      eventName = InternalEvent.MOUSE_MOVE,
      removeShape = false,
      panDx = 0,
      mouseX = 50,
      withScrollbars = false,
      useScrollbarsForPanning = true,
    }: {
      isMouseDown?: boolean;
      eventName?: string;
      removeShape?: boolean;
      panDx?: number;
      mouseX?: number;
      withScrollbars?: boolean;
      useScrollbarsForPanning?: boolean;
    } = {}
  ) => {
    const container = createContainer({});
    if (withScrollbars) {
      container.style.overflow = 'auto';
      document.body.appendChild(container);
    }
    const graph = createGraph(container, undefined, []);
    graph.useScrollbarsForPanning = useScrollbarsForPanning;
    const vertex = graph.insertVertex({ position: [10, 10], size: [80, 40], style });
    if (removeShape) {
      graph.view.getState(vertex)!.shape = null;
    }
    if (withScrollbars && useScrollbarsForPanning) {
      // What PanningManager does while it autoscrolls a container with scrollbars: the content is scrolled, not shifted
      graph.setPanDx(panDx);
    } else {
      graph.panGraph(panDx, 0);
    }
    graph.isMouseDown = isMouseDown;
    const mouseEvent = new InternalMouseEvent(
      new MouseEvent('mousemove', { clientX: mouseX, clientY: 30 })
    );

    graph.updateMouseEvent(mouseEvent, eventName);

    return { mouseEvent, vertex };
  };

  test('finds a rectangle with no fill and pointerEvents false', () => {
    const { mouseEvent, vertex } = moveMouseOverVertex(transparentRectangleStyle);

    expect(mouseEvent.getCell()).toBe(vertex);
  });

  // The vertex spans x 10 to 90: a pan of 100 that shifts the display shows it from 110 to 190, while an autoscroll
  // of a container with scrollbars only records the scrolled distance in the pan offset
  test.each<[string, Parameters<typeof moveMouseOverVertex>[1]]>([
    ['where it is displayed while the graph is panned', { panDx: 100, mouseX: 150 }],
    [
      'under the mouse while a container with scrollbars is autoscrolled',
      { panDx: -100, withScrollbars: true },
    ],
    [
      'where it is displayed when a container with scrollbars is panned without them',
      { panDx: 100, mouseX: 150, withScrollbars: true, useScrollbarsForPanning: false },
    ],
  ])('finds the rectangle %s', (_description, options) => {
    const { mouseEvent, vertex } = moveMouseOverVertex(
      transparentRectangleStyle,
      options
    );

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
    ['the pan moved it away from the mouse', { panDx: 100, mouseX: 50 }],
    [
      'the autoscroll of a container with scrollbars did not bring it under the mouse',
      { panDx: 100, mouseX: 150, withScrollbars: true },
    ],
  ])('ignores the transparent rectangle when %s', (_description, options) => {
    const { mouseEvent } = moveMouseOverVertex(transparentRectangleStyle, options);

    expect(mouseEvent.getCell()).toBeNull();
  });
});
