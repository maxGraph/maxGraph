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

import { describe, expect, jest, test } from '@jest/globals';
import { EventObject, InternalEvent, PanningHandler } from '../../../src';
import type { AbstractGraph } from '../../../src';
import { createBaseGraph } from '../../utils';

const createGraphWithPanningHandler = (): {
  graph: AbstractGraph;
  panningHandler: PanningHandler;
} => {
  // The container has no overflow style, so the graph considers it has no scrollbars
  const graph = createBaseGraph({
    container: document.createElement('div'),
    plugins: [PanningHandler],
  });
  return { graph, panningHandler: graph.getPlugin<PanningHandler>('PanningHandler')! };
};

const fireGestureEvent = (
  graph: AbstractGraph,
  type: 'gesturestart' | 'gestureend'
): void => {
  // a scale of 1 keeps the current zoom, so the pinch does not change the view
  const event = { type, scale: 1 };
  graph.fireEvent(new EventObject(InternalEvent.GESTURE, { event }));
};

describe('onDestroy', () => {
  test('PanningManager.destroy() is called when PanningHandler is destroyed', () => {
    const graph = createBaseGraph({ plugins: [PanningHandler] });
    const panningHandler = graph.getPlugin<PanningHandler>('PanningHandler')!;
    const destroyMock = jest.fn(panningHandler.panningManager.destroy);
    panningHandler.panningManager.destroy = destroyMock;

    panningHandler.onDestroy();

    expect(destroyMock).toHaveBeenCalledTimes(1);
  });

  test('clears eventListeners', () => {
    const graph = createBaseGraph({ plugins: [PanningHandler] });
    const panningHandler = graph.getPlugin<PanningHandler>('PanningHandler')!;
    panningHandler.addListener('testEvent', () => {});
    expect(panningHandler.eventListeners.length).toBeGreaterThan(0);

    panningHandler.onDestroy();

    expect(panningHandler.eventListeners).toHaveLength(0);
  });

  test('PanningManager.stop() is called during destroy to clear interval timer', () => {
    const graph = createBaseGraph({ plugins: [PanningHandler] });
    const panningHandler = graph.getPlugin<PanningHandler>('PanningHandler')!;
    const stopMock = jest.fn(panningHandler.panningManager.stop);
    panningHandler.panningManager.stop = stopMock;

    panningHandler.onDestroy();

    expect(stopMock).toHaveBeenCalledTimes(1);
  });
});

describe('isActive', () => {
  test('returns false when neither panning nor pinching', () => {
    const { panningHandler } = createGraphWithPanningHandler();

    expect(panningHandler.isActive()).toBe(false);
  });

  test('returns true while panning', () => {
    const { panningHandler } = createGraphWithPanningHandler();
    panningHandler.active = true;

    expect(panningHandler.isActive()).toBe(true);
  });

  test('returns true during a pinch gesture', () => {
    const { graph, panningHandler } = createGraphWithPanningHandler();

    fireGestureEvent(graph, 'gesturestart');

    expect(panningHandler.isActive()).toBe(true);
  });

  test('returns false once the pinch gesture ends', () => {
    const { graph, panningHandler } = createGraphWithPanningHandler();
    fireGestureEvent(graph, 'gesturestart');

    fireGestureEvent(graph, 'gestureend');

    expect(panningHandler.isActive()).toBe(false);
  });
});

describe('auto panning in scrollPointToVisible', () => {
  const mockPanTo = (
    panningHandler: PanningHandler
  ): jest.Mock<(x: number, y: number) => void> => {
    const panToMock = jest.fn<(x: number, y: number) => void>();
    panningHandler.getPanningManager().panTo = panToMock;
    return panToMock;
  };

  test('pans the graph when auto panning is allowed and the handler is not active', () => {
    const { graph, panningHandler } = createGraphWithPanningHandler();
    graph.allowAutoPanning = true;
    const panToMock = mockPanTo(panningHandler);

    graph.scrollPointToVisible(500, 300);

    expect(panToMock).toHaveBeenCalledWith(500, 300);
  });

  test.each([
    [
      'panning',
      (_graph: AbstractGraph, panningHandler: PanningHandler): void => {
        panningHandler.active = true;
      },
    ],
    [
      'a pinch gesture',
      (graph: AbstractGraph): void => fireGestureEvent(graph, 'gesturestart'),
    ],
  ])('does not pan the graph while %s is in progress', (_name, startInteraction) => {
    const { graph, panningHandler } = createGraphWithPanningHandler();
    graph.allowAutoPanning = true;
    startInteraction(graph, panningHandler);
    const panToMock = mockPanTo(panningHandler);

    graph.scrollPointToVisible(500, 300);

    expect(panToMock).not.toHaveBeenCalled();
  });
});
