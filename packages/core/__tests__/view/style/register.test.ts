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

import {
  afterAll,
  afterEach,
  beforeEach,
  describe,
  expect,
  jest,
  test,
} from '@jest/globals';
import {
  EdgeStyle,
  type EdgeStyleFunction,
  type EdgeStyleMetaData,
  EdgeStyleRegistry,
  registerDefaultEdgeStyles,
  registerElbowEdgeStyle,
  registerEntityRelationEdgeStyle,
  registerLoopEdgeStyle,
  registerManhattanEdgeStyle,
  registerOrthogonalEdgeStyle,
  registerSegmentEdgeStyle,
  registerSideToSideEdgeStyle,
  registerTopToBottomEdgeStyle,
  unregisterAllEdgeStyles,
} from '../../../src';

interface RegisteredEdgeStyle {
  edgeStyle: EdgeStyleFunction | null;
  // Required: adding a property to EdgeStyleMetaData must break the compilation of this test until it is checked here
  metaData: Required<EdgeStyleMetaData>;
}

interface EdgeStyleRegistrationCase {
  register: () => void;
  name: string;
  expected: RegisteredEdgeStyle;
}

const getRegisteredEdgeStyle = (name: string): RegisteredEdgeStyle => {
  const edgeStyle = EdgeStyleRegistry.get(name);
  return {
    edgeStyle,
    metaData: {
      allowIntermediateHandles: EdgeStyleRegistry.allowsIntermediateHandles(edgeStyle),
      handlerKind: EdgeStyleRegistry.getHandlerKind(edgeStyle),
      isOrthogonal: EdgeStyleRegistry.isOrthogonal(edgeStyle),
    },
  };
};

// Expected values come from mxGraph 4.2.2, unchanged in draw.io: mxGraph.isOrthogonal, mxGraph.createEdgeHandler and
// mxEdgeHandler.isHandleVisible. The Manhattan connector only exists in maxGraph, it is handled like OrthConnector.
// These are the effective values: one equal to the registry default also passes when the register function omits it.
const edgeStyleRegistrationCases: EdgeStyleRegistrationCase[] = [
  {
    register: registerElbowEdgeStyle,
    name: 'elbowEdgeStyle',
    expected: {
      edgeStyle: EdgeStyle.ElbowConnector,
      metaData: {
        allowIntermediateHandles: true,
        handlerKind: 'elbow',
        isOrthogonal: true,
      },
    },
  },
  {
    register: registerEntityRelationEdgeStyle,
    name: 'entityRelationEdgeStyle',
    expected: {
      edgeStyle: EdgeStyle.EntityRelation,
      metaData: {
        allowIntermediateHandles: false,
        handlerKind: 'default',
        isOrthogonal: true,
      },
    },
  },
  {
    register: registerLoopEdgeStyle,
    name: 'loopEdgeStyle',
    expected: {
      edgeStyle: EdgeStyle.Loop,
      metaData: {
        allowIntermediateHandles: true,
        handlerKind: 'elbow',
        isOrthogonal: false,
      },
    },
  },
  {
    register: registerManhattanEdgeStyle,
    name: 'manhattanEdgeStyle',
    expected: {
      edgeStyle: EdgeStyle.ManhattanConnector,
      metaData: {
        allowIntermediateHandles: true,
        handlerKind: 'segment',
        isOrthogonal: true,
      },
    },
  },
  {
    register: registerOrthogonalEdgeStyle,
    name: 'orthogonalEdgeStyle',
    expected: {
      edgeStyle: EdgeStyle.OrthConnector,
      metaData: {
        allowIntermediateHandles: true,
        handlerKind: 'segment',
        isOrthogonal: true,
      },
    },
  },
  {
    register: registerSegmentEdgeStyle,
    name: 'segmentEdgeStyle',
    expected: {
      edgeStyle: EdgeStyle.SegmentConnector,
      metaData: {
        allowIntermediateHandles: true,
        handlerKind: 'segment',
        isOrthogonal: true,
      },
    },
  },
  {
    register: registerSideToSideEdgeStyle,
    name: 'sideToSideEdgeStyle',
    expected: {
      edgeStyle: EdgeStyle.SideToSide,
      metaData: {
        allowIntermediateHandles: true,
        handlerKind: 'elbow',
        isOrthogonal: true,
      },
    },
  },
  {
    register: registerTopToBottomEdgeStyle,
    name: 'topToBottomEdgeStyle',
    expected: {
      edgeStyle: EdgeStyle.TopToBottom,
      metaData: {
        allowIntermediateHandles: true,
        handlerKind: 'elbow',
        isOrthogonal: true,
      },
    },
  },
];

// WARNING the tests here involve global state, so they must not be run in parallel of other tests to prevent side effects
describe('register edge styles with their metadata', () => {
  beforeEach(() => {
    unregisterAllEdgeStyles();
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });
  afterAll(() => {
    unregisterAllEdgeStyles();
  });

  test.each(edgeStyleRegistrationCases)(
    '$register.name',
    ({ register, name, expected }) => {
      const addSpy = jest.spyOn(EdgeStyleRegistry, 'add');

      register();

      expect({
        registeredNames: addSpy.mock.calls.map(([registeredName]) => registeredName),
        ...getRegisteredEdgeStyle(name),
      }).toEqual({ registeredNames: [name], ...expected });
    }
  );

  const mapCasesByName = (
    toValue: (registrationCase: EdgeStyleRegistrationCase) => RegisteredEdgeStyle
  ): Record<string, RegisteredEdgeStyle> =>
    Object.fromEntries(
      edgeStyleRegistrationCases.map((registrationCase) => [
        registrationCase.name,
        toValue(registrationCase),
      ])
    );

  test('registerDefaultEdgeStyles', () => {
    registerDefaultEdgeStyles();

    expect(mapCasesByName(({ name }) => getRegisteredEdgeStyle(name))).toEqual(
      mapCasesByName(({ expected }) => expected)
    );
  });
});
