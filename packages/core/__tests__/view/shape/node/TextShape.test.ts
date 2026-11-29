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
import { createGraph } from '../../../utils';

describe('updateBoundingBox', () => {
  test('an HTML label measured 0x0 keeps its bounds as bounding box', () => {
    // jsdom does no layout: offsetWidth and offsetHeight are always 0, as in a hidden container of a browser
    const graph = createGraph(document.createElement('div'));
    graph.setHtmlLabels(true);
    const vertex = graph.insertVertex({
      value: 'label',
      position: [10, 20],
      size: [80, 40],
      style: { html: true },
    });

    const text = graph.getView().getState(vertex)!.text!;
    expect(text.node.firstChild?.firstChild?.nodeName).toBe('foreignObject');

    const boundingBox = text.boundingBox!;
    expect(boundingBox.width).toBe(text.bounds!.width);
    expect(boundingBox.height).toBe(text.bounds!.height);
    expect(boundingBox.width).toBeGreaterThan(0);
  });
});
