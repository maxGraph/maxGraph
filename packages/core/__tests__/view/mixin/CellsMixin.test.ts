/*
Copyright 2024-present The maxGraph project Contributors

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
import {
  createBaseGraph,
  createCellWithStyle,
  createGraphWithoutPlugins,
  expectGeometryBounds,
} from '../../utils';
import {
  BaseGraph,
  Cell,
  type CellStateStyle,
  type CellStyle,
  ImageBundle,
  ImageBundlePlugin,
  Rectangle,
} from '../../../src';
import { FONT_STYLE_MASK } from '../../../src/util/Constants';

test('setCellStyles on vertex', () => {
  const graph = createGraphWithoutPlugins();

  const style: CellStyle = { align: 'right', fillColor: 'red' };
  const cell = graph.insertVertex({
    value: 'a value',
    x: 10,
    y: 20,
    size: [110, 120],
    style,
  });
  expect(cell.style).toStrictEqual(style);

  graph.setCellStyles('fillColor', 'blue', [cell]);
  expect(cell.style.fillColor).toBe('blue');
  expect(graph.getView().getState(cell)?.style?.fillColor).toBe('blue');
});

test('setCellStyles only accepts a value matching the type of the key', () => {
  const graph = createGraphWithoutPlugins();
  const cell = graph.insertVertex({ position: [0, 0], size: [10, 10] });

  // @ts-expect-error the value of a boolean key cannot be a string
  graph.setCellStyles('orthogonal', '1', [cell]);
  // @ts-expect-error the value of a numeric key cannot be a string
  graph.setCellStyles('labelWidth', '100', [cell]);

  graph.setCellStyles('orthogonal', true, [cell]);
  graph.setCellStyles('labelWidth', 100, [cell]);
  expect(cell.style).toStrictEqual({ orthogonal: true, labelWidth: 100 });
});

test('setCellStyleFlags on vertex', () => {
  const graph = createGraphWithoutPlugins();

  const style: CellStyle = { fontStyle: 3, fillColor: 'red' };
  const cell = graph.insertVertex({
    value: 'a value',
    x: 10,
    y: 20,
    size: [110, 120],
    style,
  });
  expect(cell.style).toStrictEqual(style);

  graph.setCellStyleFlags('fontStyle', FONT_STYLE_MASK.UNDERLINE, null, [cell]);
  expect(cell.style.fontStyle).toBe(7);
  expect(graph.getView().getState(cell)?.style?.fontStyle).toBe(7);
});

describe('isAutoSizeCell', () => {
  test('Using defaults', () => {
    expect(createGraphWithoutPlugins().isAutoSizeCell(new Cell())).toBeFalsy();
  });

  test('Using Cell with the "autoSize" style property set to "true"', () => {
    expect(
      createGraphWithoutPlugins().isAutoSizeCell(createCellWithStyle({ autoSize: true }))
    ).toBeTruthy();
  });

  test('Using Cell with the "autoSize" style property set to "false"', () => {
    expect(
      createGraphWithoutPlugins().isAutoSizeCell(createCellWithStyle({ autoSize: false }))
    ).toBeFalsy();
  });

  test('Cells not "autoSize" in Graph', () => {
    const graph = createGraphWithoutPlugins();
    graph.setAutoSizeCells(false);
    expect(graph.isAutoSizeCell(new Cell())).toBeFalsy();
  });

  test('Cells "autoSize" in Graph', () => {
    const graph = createGraphWithoutPlugins();
    graph.setAutoSizeCells(true);
    expect(graph.isAutoSizeCell(new Cell())).toBeTruthy();
  });
});

describe('isCellBendable', () => {
  test('Using defaults', () => {
    expect(createGraphWithoutPlugins().isCellBendable(new Cell())).toBeTruthy();
  });

  test('Using Cell with the "bendable" style property set to "true"', () => {
    expect(
      createGraphWithoutPlugins().isCellBendable(createCellWithStyle({ bendable: true }))
    ).toBeTruthy();
  });

  test('Using Cell with the "bendable" style property set to "false"', () => {
    expect(
      createGraphWithoutPlugins().isCellBendable(createCellWithStyle({ bendable: false }))
    ).toBeFalsy();
  });

  test('Cells not "bendable" in Graph', () => {
    const graph = createGraphWithoutPlugins();
    graph.setCellsBendable(false);
    expect(graph.isCellBendable(new Cell())).toBeFalsy();
  });

  test('Cells locked in Graph', () => {
    const graph = createGraphWithoutPlugins();
    graph.setCellsLocked(true);
    expect(graph.isCellBendable(new Cell())).toBeFalsy();
  });
});

describe('isCellCloneable', () => {
  test('Using defaults', () => {
    expect(createGraphWithoutPlugins().isCellCloneable(new Cell())).toBeTruthy();
  });

  test('Using Cell with the "cloneable" style property set to "true"', () => {
    expect(
      createGraphWithoutPlugins().isCellCloneable(
        createCellWithStyle({ cloneable: true })
      )
    ).toBeTruthy();
  });

  test('Using Cell with the "cloneable" style property set to "false"', () => {
    expect(
      createGraphWithoutPlugins().isCellCloneable(
        createCellWithStyle({ cloneable: false })
      )
    ).toBeFalsy();
  });

  test('Cells not "cloneable" in Graph', () => {
    const graph = createGraphWithoutPlugins();
    graph.setCellsCloneable(false);
    expect(graph.isCellCloneable(new Cell())).toBeFalsy();
  });
});

describe('isCellDeletable', () => {
  test('Using defaults', () => {
    expect(createGraphWithoutPlugins().isCellDeletable(new Cell())).toBeTruthy();
  });

  test('Using Cell with the "deletable" style property set to "true"', () => {
    expect(
      createGraphWithoutPlugins().isCellDeletable(
        createCellWithStyle({ deletable: true })
      )
    ).toBeTruthy();
  });

  test('Using Cell with the "deletable" style property set to "false"', () => {
    expect(
      createGraphWithoutPlugins().isCellDeletable(
        createCellWithStyle({ deletable: false })
      )
    ).toBeFalsy();
  });

  test('Cells not "deletable" in Graph', () => {
    const graph = createGraphWithoutPlugins();
    graph.setCellsDeletable(false);
    expect(graph.isCellDeletable(new Cell())).toBeFalsy();
  });
});

describe('isCellMovable', () => {
  test('Using defaults', () => {
    expect(createGraphWithoutPlugins().isCellMovable(new Cell())).toBeTruthy();
  });

  test('Using Cell with the "movable" style property set to "true"', () => {
    expect(
      createGraphWithoutPlugins().isCellMovable(createCellWithStyle({ movable: true }))
    ).toBeTruthy();
  });

  test('Using Cell with the "movable" style property set to "false"', () => {
    expect(
      createGraphWithoutPlugins().isCellMovable(createCellWithStyle({ movable: false }))
    ).toBeFalsy();
  });

  test('Cells not "movable" in Graph', () => {
    const graph = createGraphWithoutPlugins();
    graph.setCellsMovable(false);
    expect(graph.isCellMovable(new Cell())).toBeFalsy();
  });

  test('Cells locked in Graph', () => {
    const graph = createGraphWithoutPlugins();
    graph.setCellsLocked(true);
    expect(graph.isCellMovable(new Cell())).toBeFalsy();
  });
});

describe('isCellResizable', () => {
  test('Using defaults', () => {
    expect(createGraphWithoutPlugins().isCellResizable(new Cell())).toBeTruthy();
  });

  test('Using Cell with the "resizable" style property set to "true"', () => {
    expect(
      createGraphWithoutPlugins().isCellResizable(
        createCellWithStyle({ resizable: true })
      )
    ).toBeTruthy();
  });

  test('Using Cell with the "resizable" style property set to "false"', () => {
    expect(
      createGraphWithoutPlugins().isCellResizable(
        createCellWithStyle({ resizable: false })
      )
    ).toBeFalsy();
  });

  test('Cells not "resizable" in Graph', () => {
    const graph = createGraphWithoutPlugins();
    graph.setCellsResizable(false);
    expect(graph.isCellResizable(new Cell())).toBeFalsy();
  });

  test('Cells locked in Graph', () => {
    const graph = createGraphWithoutPlugins();
    graph.setCellsLocked(true);
    expect(graph.isCellResizable(new Cell())).toBeFalsy();
  });
});

describe('isCellRotatable', () => {
  test('Using defaults', () => {
    expect(createGraphWithoutPlugins().isCellRotatable(new Cell())).toBeTruthy();
  });

  test('Using Cell with the "rotatable" style property set to "true"', () => {
    expect(
      createGraphWithoutPlugins().isCellRotatable(
        createCellWithStyle({ rotatable: true })
      )
    ).toBeTruthy();
  });

  test('Using Cell with the "rotatable" style property set to "false"', () => {
    expect(
      createGraphWithoutPlugins().isCellRotatable(
        createCellWithStyle({ rotatable: false })
      )
    ).toBeFalsy();
  });
});

function configureParentChild(parent: Cell, child: Cell) {
  child.setParent(parent);
  parent.children.push(child);
}

describe('isValidAncestor', () => {
  test('Parent is the direct parent of the Cell, recurse: false', () => {
    const parent = new Cell();
    const cell = new Cell();
    cell.setParent(parent);
    expect(createGraphWithoutPlugins().isValidAncestor(cell, parent)).toBeTruthy();
  });

  test('Cell is direct child of parent but does not declare it as parent, and recurse: false', () => {
    const cell = new Cell();
    const parent = new Cell();
    parent.children.push(cell);
    expect(createGraphWithoutPlugins().isValidAncestor(cell, parent)).toBeFalsy();
  });

  test('Cell is direct child of parent, recurse: true', () => {
    const cell = new Cell();
    const intermediateParent = new Cell();
    configureParentChild(intermediateParent, cell);
    const parent = new Cell();
    configureParentChild(parent, intermediateParent);
    expect(createGraphWithoutPlugins().isValidAncestor(cell, parent, true)).toBeTruthy();
  });

  test.each([true, false])(
    'Cell does not match parent, recurse: %s',
    (recurse: boolean) => {
      expect(
        createGraphWithoutPlugins().isValidAncestor(new Cell(), new Cell(), recurse)
      ).toBeFalsy();
    }
  );

  test.each([true, false])('null Cell, recurse: %s', (recurse: boolean) => {
    expect(
      createGraphWithoutPlugins().isValidAncestor(null, new Cell(), recurse)
    ).toBeFalsy();
  });
});

describe('postProcessCellStyle', () => {
  const createGraph = (): BaseGraph => createBaseGraph({ plugins: [ImageBundlePlugin] });

  const registerBundle = (
    graph: BaseGraph,
    entries: Array<{ key: string; value: string; fallback?: string }>
  ): ImageBundle => {
    const bundle = new ImageBundle();
    for (const { key, value, fallback } of entries) {
      bundle.putImage(key, value, fallback ?? `${key}-fallback`);
    }
    graph.getPlugin<ImageBundlePlugin>('image-bundle')!.addImageBundle(bundle);
    return bundle;
  };

  describe('early return when style.image is falsy', () => {
    test('style.image is undefined: returns style untouched', () => {
      const graph = createGraph();
      const style: CellStateStyle = {};

      const result = graph.postProcessCellStyle(style);

      expect(result).toBe(style);
      expect(result.image).toBeUndefined();
    });

    test('style.image is an empty string: returns style untouched', () => {
      const graph = createGraph();
      const style: CellStateStyle = { image: '' };

      const result = graph.postProcessCellStyle(style);

      expect(result).toBe(style);
      expect(result.image).toBe('');
    });
  });

  describe('bundle resolution without data-URI normalization', () => {
    test('plain key, plugin not registered on the graph: style.image unchanged', () => {
      const graph = createBaseGraph();
      const style: CellStateStyle = { image: 'myKey' };

      const result = graph.postProcessCellStyle(style);

      expect(result.image).toBe('myKey');
    });

    test('plain key, plugin registered without bundles: style.image unchanged', () => {
      const graph = createGraph();
      const style: CellStateStyle = { image: 'myKey' };

      const result = graph.postProcessCellStyle(style);

      expect(result.image).toBe('myKey');
    });

    test('plain key, bundle registered but key does not match: style.image unchanged', () => {
      const graph = createGraph();
      registerBundle(graph, [{ key: 'otherKey', value: 'http://example.com/other.png' }]);
      const style: CellStateStyle = { image: 'myKey' };

      const result = graph.postProcessCellStyle(style);

      expect(result.image).toBe('myKey');
    });

    test('key matches a bundle returning a plain URL: style.image replaced', () => {
      const graph = createGraph();
      registerBundle(graph, [{ key: 'myKey', value: 'http://example.com/img.png' }]);
      const style: CellStateStyle = { image: 'myKey' };

      const result = graph.postProcessCellStyle(style);

      expect(result.image).toBe('http://example.com/img.png');
    });
  });

  describe('data-URI normalization', () => {
    test('bundle returns data:image/svg+xml with literal "<": body URL-encoded after position 19', () => {
      const graph = createGraph();
      const svgBody = '<svg xmlns="http://www.w3.org/2000/svg"><rect/></svg>';
      const bundleValue = `data:image/svg+xml,${svgBody}`;
      registerBundle(graph, [{ key: 'svgKey', value: bundleValue }]);
      const style: CellStateStyle = { image: 'svgKey' };

      const result = graph.postProcessCellStyle(style);

      expect(result.image).toBe(`data:image/svg+xml,${encodeURIComponent(svgBody)}`);
    });

    test('bundle returns already-encoded data:image/svg+xml,%3C...: unchanged', () => {
      const graph = createGraph();
      const encoded =
        'data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%3E%3Crect%2F%3E%3C%2Fsvg%3E';
      registerBundle(graph, [{ key: 'svgKey', value: encoded }]);
      const style: CellStateStyle = { image: 'svgKey' };

      const result = graph.postProcessCellStyle(style);

      expect(result.image).toBe(encoded);
    });

    test('bundle returns data:image/png,xyz without ";base64,": infix injected', () => {
      const graph = createGraph();
      registerBundle(graph, [{ key: 'pngKey', value: 'data:image/png,xyz' }]);
      const style: CellStateStyle = { image: 'pngKey' };

      const result = graph.postProcessCellStyle(style);

      expect(result.image).toBe('data:image/png;base64,xyz');
    });

    test('bundle returns data:image/png;base64,xyz already base64: unchanged', () => {
      const graph = createGraph();
      const alreadyBase64 = 'data:image/png;base64,iVBORw0KGgo=';
      registerBundle(graph, [{ key: 'pngKey', value: alreadyBase64 }]);
      const style: CellStateStyle = { image: 'pngKey' };

      const result = graph.postProcessCellStyle(style);

      expect(result.image).toBe(alreadyBase64);
    });

    test('style.image is itself a data URI without ";base64,", no bundle lookup match: transform still applies', () => {
      const graph = createGraph();
      const style: CellStateStyle = { image: 'data:image/gif,abc' };

      const result = graph.postProcessCellStyle(style);

      expect(result.image).toBe('data:image/gif;base64,abc');
    });

    test('"data:image/" with no comma: unchanged (comma guard prevents injection)', () => {
      const graph = createGraph();
      const style: CellStateStyle = { image: 'data:image/' };

      const result = graph.postProcessCellStyle(style);

      expect(result.image).toBe('data:image/');
    });
  });

  describe('bundle ordering', () => {
    test('two bundles both containing the key: first match wins', () => {
      const graph = createGraph();
      registerBundle(graph, [
        { key: 'sharedKey', value: 'http://first.example/img.png' },
      ]);
      registerBundle(graph, [
        { key: 'sharedKey', value: 'http://second.example/img.png' },
      ]);
      const style: CellStateStyle = { image: 'sharedKey' };

      const result = graph.postProcessCellStyle(style);

      expect(result.image).toBe('http://first.example/img.png');
    });
  });
});

// https://github.com/maxGraph/maxGraph/issues/1045
describe('cellsAdded', () => {
  const parentBounds = { x: 0, y: 0, width: 100, height: 100 };

  /**
   * Creates a graph with a `100x100` parent vertex and a child vertex that is not in the parent yet.
   * The caller adds the child to the parent with the `constrain` and `extend` values under test.
   */
  const createGraphWithVertices = (childBounds: {
    x: number;
    y: number;
    width: number;
    height: number;
  }) => {
    const graph = createGraphWithoutPlugins();
    const parent = graph.insertVertex({
      value: 'parent',
      position: [parentBounds.x, parentBounds.y],
      size: [parentBounds.width, parentBounds.height],
    });
    const child = graph.insertVertex({
      value: 'child',
      position: [childBounds.x, childBounds.y],
      size: [childBounds.width, childBounds.height],
    });
    const addChildToParent = (constrain?: boolean, extend?: boolean): void => {
      graph.cellsAdded(
        [child],
        parent,
        parent.getChildCount(),
        null,
        null,
        false,
        constrain,
        extend
      );
    };
    return { graph, parent, child, addChildToParent };
  };

  describe('constrain', () => {
    // A child at negative coordinates fits in the parent bounds, so `extendParent` never triggers and
    // only `constrainChild` can change the child geometry.
    const childBounds = { x: -50, y: -50, width: 80, height: 40 };
    const constrainedBounds = { ...childBounds, x: 0, y: 0 };

    test.each([
      ['not set, defaults to true', undefined, constrainedBounds],
      ['true', true, constrainedBounds],
      ['false', false, childBounds],
    ])('%s', (_title, constrain, expectedChildBounds) => {
      const { parent, child, addChildToParent } = createGraphWithVertices(childBounds);

      addChildToParent(constrain);

      expectGeometryBounds(child, expectedChildBounds);
      expectGeometryBounds(parent, parentBounds);
    });
  });

  describe('extend', () => {
    // A child larger than the parent triggers `extendParent`. `constrain` is always disabled here, as
    // `constrainChild` runs after `extendParent` and would otherwise hide its effect.
    const childBounds = { x: 50, y: 50, width: 200, height: 200 };
    const extendedParentBounds = { ...parentBounds, width: 250, height: 250 };

    test.each([
      ['not set, defaults to true', undefined, extendedParentBounds],
      ['true', true, extendedParentBounds],
      ['false', false, parentBounds],
    ])('%s', (_title, extend, expectedParentBounds) => {
      const { parent, child, addChildToParent } = createGraphWithVertices(childBounds);

      addChildToParent(false, extend);

      expectGeometryBounds(parent, expectedParentBounds);
      expectGeometryBounds(child, childBounds);
    });
  });
});

describe('resizeCell with recursive resize', () => {
  const doubledParentSize = { width: 400, height: 400 };

  /**
   * Resizes a 200x200 parent containing a 50x50 child, and returns the child.
   *
   * @param options.relative gives the child a relative geometry.
   * @param options.unlockCells disables the lock that `isCellLocked` puts on a vertex with a relative geometry, which
   * otherwise prevents the resize of its size whatever its style.
   */
  const resizeParentWithChild = (
    childStyle: CellStyle,
    newParentSize = doubledParentSize,
    options: { relative?: boolean; unlockCells?: boolean } = {}
  ): Cell => {
    const { relative = false, unlockCells = false } = options;
    const graph = createGraphWithoutPlugins();
    if (unlockCells) {
      graph.isCellLocked = () => false;
    }
    const parent = graph.insertVertex({ position: [0, 0], size: [200, 200] });
    const child = graph.insertVertex({
      parent,
      position: relative ? [0.1, 0.1] : [20, 20],
      size: [50, 50],
      style: childStyle,
      relative,
    });

    graph.resizeCell(
      parent,
      new Rectangle(0, 0, newParentSize.width, newParentSize.height),
      true
    );
    return child;
  };

  describe('absolute geometry', () => {
    test.each([
      ['not set, scales the child', {}, { x: 40, y: 40, width: 100, height: 100 }],
      [
        'true, scales the child',
        { resizeWidth: true, resizeHeight: true },
        { x: 40, y: 40, width: 100, height: 100 },
      ],
      [
        'false, keeps the size of the child',
        { resizeWidth: false, resizeHeight: false },
        { x: 40, y: 40, width: 50, height: 50 },
      ],
      [
        'resizeWidth false only, keeps the width of the child',
        { resizeWidth: false },
        { x: 40, y: 40, width: 50, height: 100 },
      ],
      [
        'resizeHeight false only, keeps the height of the child',
        { resizeHeight: false },
        { x: 40, y: 40, width: 100, height: 50 },
      ],
    ])('resizeWidth and resizeHeight %s', (_title, childStyle, expectedChildBounds) => {
      const child = resizeParentWithChild(childStyle);

      expectGeometryBounds(child, expectedChildBounds);
    });

    test('resizeWidth 0 and resizeHeight 1, as read from XML, keep the width and scale the height', () => {
      // The XML deserialization converts the '0' and '1' values of mxGraph and draw.io files to numbers
      const childStyle = { resizeWidth: 0, resizeHeight: 1 } as unknown as CellStyle;

      const child = resizeParentWithChild(childStyle);

      expectGeometryBounds(child, { x: 40, y: 40, width: 50, height: 100 });
    });

    test('aspect fixed and resize styles not set, keeps the ratio of the child', () => {
      const child = resizeParentWithChild(
        { aspect: 'fixed' },
        { width: 400, height: 300 }
      );

      expectGeometryBounds(child, { x: 40, y: 30, width: 75, height: 75 });
    });
  });

  describe('relative geometry', () => {
    test('locked by default, keeps the size of the child even when resizeWidth and resizeHeight are true', () => {
      const child = resizeParentWithChild(
        { resizeWidth: true, resizeHeight: true },
        doubledParentSize,
        { relative: true }
      );

      expectGeometryBounds(child, { x: 0.1, y: 0.1, width: 50, height: 50 });
    });

    test.each([
      [
        'not set, keeps the size of the child',
        {},
        { x: 0.1, y: 0.1, width: 50, height: 50 },
      ],
      [
        'true, scales the child',
        { resizeWidth: true, resizeHeight: true },
        { x: 0.1, y: 0.1, width: 100, height: 100 },
      ],
      [
        'false, keeps the size of the child',
        { resizeWidth: false, resizeHeight: false },
        { x: 0.1, y: 0.1, width: 50, height: 50 },
      ],
      [
        'resizeWidth true only, scales the width of the child',
        { resizeWidth: true },
        { x: 0.1, y: 0.1, width: 100, height: 50 },
      ],
    ])(
      'unlocked, resizeWidth and resizeHeight %s',
      (_title, childStyle, expectedChildBounds) => {
        const child = resizeParentWithChild(childStyle, doubledParentSize, {
          relative: true,
          unlockCells: true,
        });

        expectGeometryBounds(child, expectedChildBounds);
      }
    );
  });
});
