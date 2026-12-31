# `maxGraph` Change Log

All versions, breaking changes and behavior changes of [maxGraph](https://github.com/maxGraph/maxGraph) are documented here. We use [semantic versioning](http://semver.org/) for versions.

For more details on the contents of a release, see [the GitHub release page] (https://github.com/maxGraph/maxGraph/releases).


## Unreleased

_**Note:** Yet to be released breaking changes and behavior changes appear here._

## 0.25.4

Release date: `2026-12-30`

For more details, see the [0.25.4 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.25.4) on the GitHub release page.

This new version restores several mxGraph behaviors, in connection points, recursive resize and mouse interactions, and fixes the types of the graph methods for ESM projects using nodenext.

**Breaking Changes**: none.

**Behavior Changes**:
- The `anchorPointDirection` style property now defaults to `true` instead of `false`, which restores the `mxGraph` behavior already documented by its JSDoc, see [issue #1346](https://github.com/maxGraph/maxGraph/issues/1346).
  When it is not set, the fixed connection points of a vertex whose `direction` is `north`, `west` or `south` are now rotated with the vertex, as in `mxGraph` and draw.io. They were not rotated before.
  To keep the previous maxGraph behavior, set `anchorPointDirection: false` explicitly in the vertex style.
- For TypeScript users only, `AbstractGraph` no longer declares the `singleSelection`, `doneResource` and `updatingSelectionResource` properties. They were never implemented on the graph, so setting `graph.singleSelection` had no effect, and code using them no longer compiles. They remain available on `GraphSelectionModel`. To restrict the selection to a single cell, call `graph.getSelectionModel().setSingleSelection(true)`, see [issue #1210](https://github.com/maxGraph/maxGraph/issues/1210).
- When a parent is resized with `recursiveResize` enabled, a child whose style does not set `resizeWidth` (respectively `resizeHeight`) now has its width (respectively height) scaled with the parent, as in `mxGraph` and draw.io, respecting `aspect: 'fixed'`. Previously, an unset style behaved like `false`: the child was moved but kept its size. See [issue #1344](https://github.com/maxGraph/maxGraph/issues/1344).
  A child with a relative geometry still keeps its size, since such a vertex is locked by default. To keep the previous maxGraph behavior, set `resizeWidth: false` and `resizeHeight: false` in the style of the children.

## 0.25.3

Release date: `2026-12-15`

For more details, see the [0.25.3 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.25.3) on the GitHub release page.

This new version fixes the position of the overlays in the image export and keeps the stylesheet entries whose value is 0.

**Breaking Changes**: none.

**Other Changes**:
- `ImageExport` now paints each overlay between `canvas.save()` and `canvas.restore()`, as it already did for shapes and labels. This fixes the size and position of the overlays painted after the first one when `includeOverlays` is `true` and the view scale is not 1, see [issue #1339](https://github.com/maxGraph/maxGraph/issues/1339).
  The output of the export changes accordingly, which matters only to tests comparing it as text. With `XmlCanvas2D`, every overlay is now surrounded by `<save />` and `<restore />`, and writes its own fill and stroke colors instead of inheriting those left by the previous overlay.

## 0.25.2

Release date: `2026-11-20`

For more details, see the [0.25.2 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.25.2) on the GitHub release page.

This new version fixes several edge style behaviors that diverged from mxGraph, improving the rendering of diagrams imported from mxGraph and draw.io.

**Breaking Changes**: none.

**Behavior Changes**:
- `setCellStyles` (from `styleUtils`), and the `AbstractGraph.setCellStyles` method relying on it, now remove the key from the cell style when the value is `null` or `undefined`, as documented and as mxGraph did. Previously, the key was kept in the style with a `null` value. This fixes the orthogonal routing of an edge after reconnecting one of its terminals, see [issue #1087](https://github.com/maxGraph/maxGraph/issues/1087).
  As a consequence, setting a style property to `null` with this method now makes the cell fall back to the value of the stylesheet, as in mxGraph, whereas the `null` value previously overrode it.
  Code inspecting `cell.style` directly also sees the difference. For instance, an edge inserted with `insertEdge` no longer carries `sourcePort: null` and `targetPort: null` in its style.
- `GraphLayout.setEdgeStyleEnabled` and `GraphLayout.setOrthogonalEdge` now store a boolean in the `noEdgeStyle` and `orthogonal` styles, and their `value` parameter is typed as `boolean` instead of `any`. They previously stored the strings `'0'` and `'1'`, as mxGraph did. mxGraph parsed them back into numbers, but maxGraph reads them as they are, and both strings are truthy. So `setEdgeStyleEnabled(edge, true)` disabled the edge style, and `setOrthogonalEdge(edge, false)` made the edge orthogonal. The layouts of maxGraph only call these methods with the values that happened to work. Code calling them directly with the other values, or reading these styles in `cell.style`, sees the difference.
- For TypeScript users, the `value` parameter of `setCellStyles` (from `styleUtils`) and of `AbstractGraph.setCellStyles` must now match the type of the given key in `CellStateStyle`, or be `null` or `undefined`. A call passing another type, such as the string `'1'` for a boolean property, no longer compiles. Such calls were already wrong at runtime, since maxGraph reads these properties with their declared type, so fix the value rather than casting it.
- The `entryPerimeter` and `exitPerimeter` style properties now default to `true` instead of `false`, which restores the `mxGraph` behavior already documented by their JSDoc.
  The default only applies when a fixed connection point is set, that is when both `entryX` and `entryY` (respectively `exitX` and `exitY`) are defined. In that case, the connection point is now projected onto the perimeter of the terminal, as in `mxGraph`, instead of being placed at the exact relative position inside the shape.
  Diagrams imported from `mxGraph` or draw.io are the main beneficiaries. These tools only write `entryPerimeter=0` or `exitPerimeter=0` when the perimeter is disabled and rely on the default otherwise, so edges using fixed connection points were rendered differently by maxGraph.
  To keep the previous maxGraph behavior, set `entryPerimeter: false` or `exitPerimeter: false` explicitly in the edge style.

## 0.25.1

Release date: `2026-10-21`

For more details, see the [0.25.1 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.25.1) on the GitHub release page.

This new version is a maintenance release: bug fixes, code modernization reducing the bundle size, and documentation
improvements.

**Breaking Changes**: none.

## 0.25.0

Release date: `2026-10-06`

For more details, see the [0.25.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.25.0) on the GitHub release page.

This new version improves tree-shaking for applications that do not select cells, lets TypeScript applications declare
their own style properties, and adds task oriented guides.

**Breaking Changes**:
- The cell handler factory methods have been moved from `AbstractGraph` to the `SelectionCellsHandler` plugin. The following methods no longer exist on `AbstractGraph`, `Graph`, or `BaseGraph`: `createHandler`, `createEdgeHandler`, `createEdgeHandlerInstance`, `createElbowEdgeHandler`, `createEdgeSegmentHandler` and `createVertexHandler`.
  This keeps `AbstractGraph` free of any reference to `VertexHandler`, `EdgeHandler`, `ElbowEdgeHandler` and `EdgeSegmentHandler`, so `BaseGraph` consumers that do not register `SelectionCellsHandler` no longer bundle these classes. See [issue #762](https://github.com/maxGraph/maxGraph/issues/762).
- Customizing the handlers no longer requires subclassing the graph. `SelectionCellsHandler` exposes factory setters instead, which must be called on the plugin instance retrieved with `graph.getPlugin<SelectionCellsHandler>('SelectionCellsHandler')`:
  - `setVertexHandlerFactory(factory)` replaces an override of `createVertexHandler`.
  - `setEdgeHandlerFactory(handlerKind, factory)` replaces an override of `createEdgeHandlerInstance` (kind `'default'`), `createElbowEdgeHandler` (kind `'elbow'`) and `createEdgeSegmentHandler` (kind `'segment'`). It also accepts custom kinds registered in `EdgeStyleRegistry`, which was not possible before.
  - `setEdgeHandlerFactoryForAllKinds(factory)` sets a single factory for every kind, which is the equivalent of overriding `createEdgeHandler` to always return the same implementation.

  For example, migrate:
  ```typescript
  class MyGraph extends Graph {
    override createVertexHandler(state: CellState) {
      return new MyVertexHandler(state);
    }
  }
  ```
  to:
  ```typescript
  // Assume that the SelectionCellsHandler plugin has been registered on the graph. Then get it and set the factory:
  const selectionCellsHandler = graph.getPlugin<SelectionCellsHandler>('SelectionCellsHandler')!;
  selectionCellsHandler.setVertexHandlerFactory((state) => new MyVertexHandler(state));
  ```
- The dispatch methods `createHandler` and `createEdgeHandler` are now defined on `SelectionCellsHandler`. If you were overriding them to change the dispatch logic itself (and not only the instantiated class), extend `SelectionCellsHandler` and pass your subclass in the `plugins` option.

**Breaking Changes for TypeScript users**:
- `SelectionCellsHandler.createHandler` returns a non-nullable `CellHandler` (the new `EdgeHandler | VertexHandler` union type exported from the package), whereas `AbstractGraph.createHandler` was typed as nullable. TypeScript users can drop the now-useless null checks on the returned value.
- The minimum supported TypeScript version is now **3.9**, up from 3.8. Applications still on TypeScript 3.8 must upgrade to use this release.
  Module augmentation of the types exposed by the package silently does not work on TypeScript 3.8. TypeScript 3.9 fixes it.
  TypeScript 3.8 was released in February 2020, 3.9 in May 2020 and 4.0 in August 2020. Both 3.8 and 3.9 are more than six years old, and 3.9 was superseded three months after its release, so most applications already use a newer version and the impact of this change should be limited.

- `AbstractGraph.isIgnoreScrollbars` and `AbstractGraph.isTranslateToScrollPosition` are now regular methods instead of arrow function properties, following the move of the scrolling members to `PanningMixin`.
  Calling them on the graph is unaffected: `graph.isIgnoreScrollbars()` keeps working. Only detached references break, because the functions are no longer bound to their instance.
  If you pass one of them as a callback, for instance `someArray.some(graph.isIgnoreScrollbars)` or `const isIgnored = graph.isIgnoreScrollbars`, bind it explicitly with `graph.isIgnoreScrollbars.bind(graph)` or wrap it in an arrow function.
  Note that TypeScript does not report this, both forms have the same type, so the failure only appears at runtime.

**Other Changes**:
- The order of the child elements produced by the XML serialization of `<Graph>` and `<BaseGraph>` has changed: `pageFormat` and `warningImage` are now emitted right after `options`, instead of last.
  This is not a breaking change, decoding matches elements by their `as` attribute and is order-independent, so existing documents keep decoding identically and previously exported documents are still valid.
  It is mentioned here only for consumers comparing exported XML as text, for instance in golden-file tests.
- The object types exposed by the package are now declared with `interface` instead of `type`, in particular `CellStyle`, `CellStateStyle`, `EdgeParameters`, `VertexParameters`, `FitOptions`, `FitCenterOptions`, `EdgeStyleMetaData`, `UndoableChange`, `GraphFoldingOptions` and `GraphCollaboratorsOptions`. `CellStyle` in particular is now `interface CellStyle extends CellStateStyle` instead of an intersection.

  This unlocks a new extension point: unlike type aliases, interfaces support [module augmentation](https://www.typescriptlang.org/docs/handbook/declaration-merging.html#module-augmentation), so applications can now declare their own style properties instead of casting or widening the style objects. This requires TypeScript 3.9 or higher, see the breaking change above:
  ```typescript
  declare module '@maxgraph/core' {
    interface CellStateStyle {
      myCustomStyleProperty?: number;
    }
  }
  ```
  Since `CellStyle` extends `CellStateStyle`, the declaration above applies to both. Augment `CellStyle` directly when the property only makes sense on the style declared on a cell and not on the computed state style.

  This is not a breaking change for the vast majority of consumers, and JavaScript users are not impacted at all. The only TypeScript behavior that differs is that an interface has no implicit index signature, so a value typed with one of these interfaces is no longer implicitly assignable to `Record<string, unknown>` or to a similar index-signature type. Should you hit this, declare the intermediate variable with an explicit index signature or spread the object.

## 0.24.0

Release date: `2026-07-08`

For more details, see the [0.24.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.24.0) on the GitHub release page.

This new version continues improving modularity and tree-shaking: the image bundle feature moves to a dedicated plugin and
per-edge-style registration helpers are introduced.

**Breaking Changes**:
- `EdgeHandler.isHandleVisible()` now uses `EdgeStyleRegistry.allowsIntermediateHandles()` instead of checking against the `EdgeStyle.EntityRelation` function reference.
  If you register custom edge styles that should hide intermediate bend handles, you must now set `allowIntermediateHandles: false` in the `EdgeStyleMetaData` when calling `EdgeStyleRegistry.add()`.
  In particular, if you register `EdgeStyle.EntityRelation` yourself (e.g. when using `BaseGraph`), you must include `{ allowIntermediateHandles: false }` in the metadata to preserve the previous behavior. The simplest way to do so is to call the new `registerEntityRelationEdgeStyle()` function, which sets the correct metadata for you.
- `EdgeStyleRegistryInterface` has a new `allowsIntermediateHandles` method. If you implement this interface directly, you must add this method.
- `ImageMixin` has been converted to a new `ImageBundlePlugin` (id `'image-bundle'`). `AbstractGraph.addImageBundle`, `removeImageBundle`, `getImageFromBundles` and the `imageBundles` property no longer exist on `AbstractGraph`, `Graph`, or `BaseGraph`.
  Migrate mutating call sites from `graph.addImageBundle(bundle)` (and siblings) to `graph.getPlugin<ImageBundlePlugin>('image-bundle')!.addImageBundle(bundle)`. The non-null assertion is deliberate: if the plugin is not registered, the call must fail fast rather than silently drop the bundle registration. For read-only key resolution, use `graph.getPlugin<ImageBundlePlugin>('image-bundle')?.getImageFromBundles(key)`, which returns the resolved image path, `null` when no bundle matches, or `undefined` when the plugin is absent, matching the "no bundle matched" path already relied on by `CellsMixin.postProcessCellStyle`.
- `BaseGraph` no longer ships image-bundle support by default. Add `ImageBundlePlugin` to the `plugins` option to opt in. `Graph` continues to work unchanged because `ImageBundlePlugin` is part of `getDefaultPlugins()`.
- XML serialization of `<Graph>` and `<BaseGraph>` no longer emits `<Array as="imageBundles" />`. Existing XML documents containing that element still decode without error but the field is silently ignored. Consumers that persist bundles as part of the graph XML must now serialize the plugin state separately.
- `CellsMixin.postProcessCellStyle` silently skips bundle key resolution when `ImageBundlePlugin` is not registered — the raw `CellStateStyle.image` value is used as the image path. This matches the pre-existing "no bundle matched" behavior and is only relevant for `BaseGraph` consumers that do not add the plugin.

## 0.23.0

Release date: `2026-03-30`

For more details, see the [0.23.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.23.0) on the GitHub release page.

This new version improves modularity, fixes important memory leaks, and adds utilities for better configuration management.

**Breaking Changes**:
- The `getTooltip` and `getTooltipForCell` methods have been moved from `AbstractGraph` to the `TooltipHandler` plugin.
  If you were overriding these methods in a `AbstractGraph` subclass, you should now extend `TooltipHandler` instead.
- `xmlUtils.getViewXml` moved to `xmlViewUtils.getViewXml`. The impact should be limited as this function was not widely used (only in the Editor class in the maxGraph code).

## 0.22.0

Release date: `2025-12-11`

For more details, see the [0.22.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.22.0) on the GitHub release page.

This new version makes default style properties globally configurable and includes bug fixes for a smoother developer experience.

## 0.21.0

Release date: `2025-07-22`

For more details, see the [0.21.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.21.0) on the GitHub release page.

This release improves Webpack and Node.js compatibility, removes legacy code, and slightly reduces bundle size.

**Breaking Changes**:
- The `AbstractGraph.fit` method moved to `FitPlugin`, as well as the `minFitScale` and `maxFitScale` properties.
  The method now accepts a single parameter, mainly to minimize the need to pass many default values.
- The `Dictionary` class has been removed. The maxGraph API use the `Map` class instead, which is a standard JavaScript feature.
  If your code depends on the `Dictionary` class, you can use the `Map` class instead.
- The `arcSize` of rounded shapes was not always correctly computed in the past. The computation is now consistent everywhere in the code and matches the mxGraph behavior.
To have the same rendering as before for edges, you must multiply the `arcSize` by `2` in your styles.
- The `AbstractGraph.getPlugin` method now explicitly returns `undefined` when a plugin is not found.  
  TypeScript users must update their code to handle the `undefined` case when calling this method.
- The return types of some methods of EditorToolbar are now more precise.
  - addPrototype(): HTMLImageElement instead of HTMLImageElement | HTMLButtonElement
  - addCombo(): HTMLSelectElement instead of HTMLElement

## 0.20.0

Release date: `2025-05-16`

For more details, see the [0.20.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.20.0) on the GitHub release page.

This new version improves registry consistency, removes legacy enums, supports CommonJS, and enables tree-shaking optimizations.

**Breaking Changes**:
- Some enums have been removed. Use the string counterparts from related types:
  - `constants.ALIGN` --> `AlignValue` and `VAlignValue`
  - `constants.DIALECT` --> `DialectValue`
  - `constants.ARROW` --> `ArrowValue`
  - `constants.DIRECTION` --> `DirectionValue`
  - `constants.EDGESTYLE` --> `EdgeStyleValue`
  - `constants.ELBOW` --> `ElbowValue`
  - `constants.PERIMETER` --> `PerimeterValue`
  - `constants.RENDERING_HINT`: no replacement as it wasn't used
  - `constants.SHAPE` --> `ShapeValue`
  - `constants.TEXT_DIRECTION` --> `TextDirectionValue`
- The `constants.NODETYPE` enum has been removed and replaced by the `constants.NODE_TYPE` value object.
  The former `DOCUMENTTYPE` enum member has been renamed to `DOCUMENT_TYPE`.
- `constants.DIRECTION_MASK` is now read-only (types only).
- The `constants.FONT` enum has been removed and replaced by the `constants.FONT_STYLE_FLAG` value object.
- The `constants.CURSOR` enum has been removed. The values are now configurable and have been moved to:
  - `ConnectionHandler`
  - `EdgeHandlerConfig`
  - `HandleConfig`
  - `VertexHandlerConfig`
- All registries used to manage "styles" elements now derived from the `Registry` interface for consistency.
  So, they all share the same methods (add, get and clear) and their internal storage is no longer accessible.
- The `MarkerShape` registry has been renamed to `EdgeMarkerRegistry`.
- The Shapes are now registered in `ShapeRegistry` instead in `CellRenderer`.
- `StyleRegistry` has been removed. Use `EdgeStyleRegistry` and `PerimeterRegistry` instead.

## 0.19.0

Release date: `2025-04-30`

For more details, see the [0.19.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.19.0) on the GitHub release page.

This new version improves tree-shaking for `EdgeStyle` and `Perimeter`, updates the documentation, and fixes bugs.

**Breaking Changes**:
- `Perimeter` has been changed from a value object to a namespace. This has minimal impact for most applications that only read perimeter values.
  The only breaking change affects applications that modify Perimeter properties (add/update/remove values): this is no longer possible. Instead, create your own perimeter implementation and register it.
- `EdgeStyle` has been changed from a class with static properties to a namespace. This has minimal impact for most applications that only read edge style values.
  The breaking change only affects applications that modify EdgeStyle properties (add/update/remove values), which is no longer possible. Instead, create your own EdgeStyle implementation and register it.

## 0.18.0

Release date: `2025-04-26`

For more details, see the [0.18.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.18.0) on the GitHub release page.

This new version introduces `BaseGraph` for better control over loaded features, adds new utilities to register default style elements, and significantly reduces bundle size!

## 0.17.0

Release date: `2025-04-06`

For more details, see the [0.17.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.17.0) on the GitHub release page.

This new version improves graph fitting, makes i18n fully configurable, and reduces bundle size significantly.

**Breaking Changes**:
- `StylesheetCodec.allowEval` is now set to `false` by default to prevent unwanted use of the eval function, as it carries a possible security risk.
- `Utils.copyTextToClipboard` is no longer available. It was intended to be internal and had been made public by mistake.
- The built-in `Translations` class is no longer used by default. To use it, call `GlobalConfig.i18n = new TranslationsAsI18n()`
- Some functions are now accessible via a namespace:
  - `get`, `getAll`, `load`, `post`, `submit` via `requestUtils`
  - `error`, `popup` via `guiUtils`
- The `utils` namespace has been removed. The remaining properties associated to this namespace have been moved to the `guiUtils` namespace.
- The `cellArrayUtils.filterCells` function has been removed. Use the `Array.filter` function instead.

## 0.16.0

Release date: `2025-03-02`

For more details, see the [0.16.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.16.0) on the GitHub release page.

This new version enhances internationalization (i18n), improves connector configurations, and prepares for future updates with tree shaking optimizations.

**Breaking Changes**:
- The `utils.isNullish` and `utils.isNotNullish` functions are now marked as private.
They had been made public by mistake, and had been considered internal since their introduction.
- Some utility functions formerly used to retrieve default values for `CellStateStyle` and `CellStyle` properties, which were intended only for internal use, have been removed.
  - Use the [nullish coalescing operator (??)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Nullish_coalescing)
    and the [Optional chaining (?.)](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Optional_chaining) instead.
  - Removed functions:
    - `utils.getValue`
    - `stringUtils.getColor`
    - `stringUtils.getNumber`
    - `stringUtils.getStringValue`
- `Client.isBrowserSupported` has been removed. It didn't correctly validate all prerequisites required to know if the browser supports maxGraph.
So, remove it without replacement.
- `Client.VERSION` moved to `constants.VERSION`.
  - `VERSION` is supposed to be immutable as it represents the actual version of maxGraph.
  - When it was stored in `Client`, it was a static property that could be modified.
  - Moving it to the constants module ensures that it cannot be modified.
- All elements that were in `Client` to manage the configuration of `Translations` have moved to `TranslationsConfig`:
  - `Client.defaultLanguage` to `TranslationsConfig.getDefaultLanguage`
  - `Client.setDefaultLanguage` to `TranslationsConfig.setDefaultLanguage`
  - `Client.language` to `TranslationsConfig.getLanguage`
  - `Client.setLanguage` to `TranslationsConfig.setLanguage`
  - `Client.languages` to `TranslationsConfig.getLanguages`
  - `Client.setLanguages` to `TranslationsConfig.setLanguages`
- `ManhattanConnector` is now configured with the global `ManhattanConnectorConfig` object.
The following properties that were previously on `EdgeStyle` have moved to `ManhattanConnectorConfig`:
  - `MANHATTAN_END_DIRECTIONS` to `endDirections`
  - `MANHATTAN_MAX_ALLOWED_DIRECTION_CHANGE` to `maxAllowedDirectionChange`
  - `MANHATTAN_MAXIMUM_LOOPS` to `maxLoops`
  - `MANHATTAN_START_DIRECTIONS` to `startDirections`
  - `MANHATTAN_STEP` to `step`
- `OrthConnector` is now configured with the global `OrthogonalConnectorConfig` object.
The following properties that were previously on `EdgeStyle` have moved to `OrthogonalConnectorConfig`:
  - `orthBuffer` to `buffer`
  - `orthPointsFallback` to `pointsFallback`
- properties and utility methods previously exposed by `EdgeStyle` are now only internal.
  - The `getRoutePattern` method has been completely removed as it was not being used.
  - Nor was it used in the entire mxGraph and draw.io codebase.

## 0.15.1

Release date: `2025-02-13`

For more details, see the [0.15.1 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.15.1) on the GitHub release page.

This new version includes bug fixes and documentation improvements.

## 0.15.0

Release date: `2025-01-29`

For more details, see the [0.15.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.15.0) on the GitHub release page.

This new version offers more configuration options for edge handles (in particular, for virtual bends), and allows the "Entity Relation" connector to be globally configured.

**Breaking Changes**:
- Some properties have been removed from `EdgeHandler` as it was not possible to correctly change their value.
They are replaced by global configuration in `EdgeHandlerConfig`:
  - addEnabled --> addBendOnShiftClickEnabled
  - removeEnabled --> removeBendOnShiftClickEnabled
  - virtualBendOpacity
  - virtualBendsEnabled
- `domUtils.importNodeImplementation` has been removed:
  - This function was only used internally in `mxGraph` to support older versions of IE
  - It was not intended to be part of the public API
  - No migration steps are needed as the function was unused

## 0.14.0

Release date: `2024-11-27`

For more details, see the [0.14.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.14.0) on the GitHub release page.

This new version offers more configuration options for vertex and edge handles, and allows certain default style configurations to be globally replaced.

## 0.13.1

Release date: `2024-11-04`

For more details, see the [0.13.1 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.13.1) on the GitHub release page.

This release contains documentation improvements and bug fixes.

## 0.13.0

Release date: `2024-08-19`

For more details, see the [0.13.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.13.0) on the GitHub release page.

This new version improves the management of plugins and the overall documentation available in the website.

**Breaking Changes**
- In `Graph`, the properties related to the plugins are now private. This change should not impact users as these properties were not intended to be used directly.
Plugins are assumed to be initialized only by passing them to the `Graph` constructor and retrieved with the `getPlugin` method.

## 0.12.0

Release date: `2024-07-05`

For more details, see the [0.12.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.12.0) on the GitHub release page.

This release contains enhancements, documentation improvements and bug fixes.

**Breaking Changes**
- `VertexHandler.rotationEnabled` has been removed as it was not possible to correctly change its value.
Use `VertexHandlerConfig.rotationEnabled` to configure the rotation behavior globally or override the `VertexHandler.isRotationEnabled` method.

## 0.11.0

Release date: `2024-06-09`

For more details, see the [0.11.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.11.0) on the GitHub release page.

This release contains enhancements, documentation improvements and bug fixes.

**Breaking Changes**
- In `StencilShape`, the `allowEval` and `defaultLocalized` static properties have been removed. Configure these properties using `StencilShapeConfig`. 
- Logs are no longer sent to `MaxLog` by default. To restore the previous behavior, change maxGraph's global configuration with:
```js
GlobalConfig.logger = new MaxLogAsLogger();
```
- `MaxWindow.activeWindow` is no longer available; it was intended for internal use only, so there's no reason to make it public.
- The signature of `cellArrayUtils.getOpposites` has changed. It now returns an array and take an edges Cell array parameter.
Previously it was returning a function and this was an extra indirection. This is now simpler to use and match the signature of the mxGraph function.
- `cellArrayUtils.restoreClone` is no longer available. It was intended to be private.
- The signature of `cellArrayUtils.cloneCells` has changed. It now returns an array of Cells instead of a function. 
- The `GraphDataModel.cloneCell` function has been moved to the `cellArrayUtils` namespace. The function doesn't use any internal `GraphDataModel`
state, and moving it into `cellArrayUtils` is consistent with the `cloneCells` function already there.

## 0.10.3

Release date: `2024-05-29`

For more details, see the [0.10.3 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.10.3) on the GitHub release page.

This release contains bug fixes.

## 0.10.2

Release date: `2024-05-24`

For more details, see the [0.10.2 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.10.2) on the GitHub release page.

This release contains bug fixes.

## 0.10.1

Release date: `2024-04-23`

For more details, see the [0.10.1 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.10.1) on the GitHub release page.

This release contains documentation improvements and bug fixes.

## 0.10.0

Release date: `2024-04-19`

For more details, see the [0.10.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.10.0) on the GitHub release page.

This release contains enhancements, documentation improvements and bug fixes.

## 0.9.0

Release date: `2024-04-08`

For more details, see the [0.9.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.9.0) on the GitHub release page.

This release contains documentation improvements and bug fixes.

**Breaking Changes**
- it is no longer possible to pass a 'n' value for the `max` property of the `Multiplicity` class. Pass `null` instead to have the same effect.

## 0.8.0

Release date: `2024-02-14`

For more details, see the [0.8.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.8.0) on the GitHub release page.

This release contains new features and bug fixes.

**Breaking Changes**
They mainly impacts TypeScript users and impacts are limited:
- rename the `StyleArrayValue` type into `StyleArrowValue`.
This only has an impact on TypeScript users who use this type explicitly, which should happen rarely.
- `Perimeter` is no longer a class but a value object. This only impact users that had extended the
`Perimeter` class. Regular user that define perimeter style properties using function provided by
 `maxGraph` are not impacted by this change.
- `CellState.perimeter` no longer accept `Function`, but only the `PerimeterFunction`.
  - Passing an arbitrary `Function` was incorrect and always failed at runtime.
  - This change should not impact people using working implementation of perimeter function
  (including these provided by maxGraph) as they already have the right signature. Implementers of
  custom perimeter in TypeScript may have to slightly update their perimeter function declaration.
- `CellStateStyle.loopStyle` no longer accept `Function`, but only the `EdgeStyleFunction` (limited impacts like on the `perimeter` property) 
- `Graph.createEdgeHandler` only accepts `EdgeStyleFunction` for the `edgeStyle` parameter.
- `GraphView` signature method changes
  - `getPerimeterPoint` can now return `null`
  - `getPerimeterBounds` no longer accept null `CellState` and no longer returns `null`
- Some internal methods of `EdgeStyle` are no longer available:
  - `scaleCellState`
  - `scalePointArray`


## 0.7.0

Release date: `2024-01-20`

This release contains new features and bug fixes.

For more details, see the [0.7.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.7.0) on the GitHub release page.

## 0.6.0

Release date: `2023-12-22`

**Breaking Changes**
- Codecs supplied by `maxGraph` are no longer registered by default. They **MUST** be registered before performing an `encode` or `decode`.
You can use one of the following functions to register codecs: 
  - `registerAllCodecs`
  - `registerCoreCodecs`
  - `registerEditorCodecs`

To serialize the `maxGraph` model, you can use the `ModelXmlSerializer` class, which registers codecs under the hood.

For more details, see the [0.6.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.6.0) on the GitHub release page.

## 0.5.0

Release date: `2023-12-07`

This release contains new features, bug fixes and documentation improvements.

**Breaking Changes**
- the UMD bundle is no more provided in the npm package.

For more details, see the [0.5.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.5.0) on the GitHub release page.

## 0.4.1

Release date: `2023-10-30`

This release contains bug fixes and internal improvements.

For more details, see the [0.4.1 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.4.1) on
the GitHub release page.

## 0.4.0

Release date: `2023-09-14`

This release contains new features, bug fixes and documentation improvements.

**Major improvements**
- introduce the Manhattan connector

For more details, see the [0.4.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.4.0) on
the GitHub release page.

## 0.3.0

Release date: `2023-07-07`

This release contains new features, bug fixes and documentation improvements.

**Breaking Changes**
- types: `Stylesheet.getDefaultVertexStyle` and `Stylesheet.getDefaultEdgeStyle` no longer return `undefined`.
- remove the `CellMap` type. It was not used in the maxGraph code, which should have no impact.

For more details, see the [0.3.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.3.0) on
the GitHub release page.

## 0.2.1

Release date: `2023-06-08`

This is a bug fix release.

For more details, see the [0.2.1 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.2.1) on
the GitHub release page.

## 0.2.0

Release date: `2023-05-22`

This release contains bug fixes and documentation improvements.

**Breaking Changes**:
  - helper functions involving _style in the string form_ have been removed from `styleUtils`. Styles are defined using
  the `CellStateStyle` and it is no longer necessary to process strings. For more details, see [PR #173](https://github.com/maxGraph/maxGraph/pull/173) and commit [5ecfda6](https://github.com/maxGraph/maxGraph/commit/5ecfda6b2b326c86597a3e3a6c4fb0548d3666b8).
  - some types related to `CellStateStyle` have been renamed. For more details, see [PR #165](https://github.com/maxGraph/maxGraph/pull/165) and commit [ca1914b](https://github.com/maxGraph/maxGraph/commit/ca1914b5824eed253556df585337aa07d974e920).
  - some properties of `CellStateStyle` have changed (removed or renamed). The renamed properties better match the former `mxGraph` properties. For more details, see [PR #165](https://github.com/maxGraph/maxGraph/pull/165) and commit [ca1914b](https://github.com/maxGraph/maxGraph/commit/ca1914b5824eed253556df585337aa07d974e920).

For more details, see the [0.2.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.2.0) on
the GitHub release page.

## 0.1.0

Release date: `2022-11-22`

Initial `mxGraph` implementation. This is an **alpha** version.

Starting from the mxGraph 4.2.2 release, we
- moved code to ES9
- removed Internet Explorer specific code
- migrated to TypeScript, based on the work initiated in [typed-mxgraph](https://github.com/typed-mxgraph/typed-mxgraph)
- migrated the examples to [Storybook](https://storybook.js.org/)

For more details, see the [0.1.0 Changelog](https://github.com/maxGraph/maxGraph/releases/tag/v0.1.0) in the GitHub releases page.


## `mxGraph` Change Log

The `maxGraph`implementation is derived from `mxGraph` version `4.2.2`, released on `28-OCT-2020`.

The mxGraph change log can be found at the following addresses:
  - https://github.com/jgraph/mxgraph/blob/v4.2.2/ChangeLog
  - https://github.com/maxGraph/maxGraph/blob/f9d757548ea8fb924c1ac47117d1e5b05bc58a6b/ChangeLog

This repository previously stored the `mxGraph` tags, they have been removed to only keep the `maxGraph` tags. See discussions
in [#92](https://github.com/maxGraph/maxGraph/issues/92) for more details.

The former `mxGraph` tags can be found in https://github.com/jgraph/mxgraph, or you can find their related commit in the list below: 
- vpages-test-1700-24092012 09639c08cf28cb1b418bd1b05c9e6f93f61aaf88
- vdeployment_test 09639c08cf28cb1b418bd1b05c9e6f93f61aaf88
- v4.2.2 81dcd5cc86d48792c194ebaa3437a7ebb7a2f9d1
- v4.2.1 273779f744f4ff9012847a423bbb620839da58bb
- v4.2.0 aa11697fbd5ba9f4bb0fd28ee147689c3a75c226
- v4.1.1 25a2da3d752f17b659fdb9e9f5f8d428f5bd4889
- v4.1.0 c73f7a00cb28404427d1d24e2e31d4ce622beb75
- v4.0.6 51382db43061ac4f30a87c835d17e306378b1af4
- v4.0.5 44fb5af106bafabe120b065d0c8aa4545a526639
- v4.0.4 91c87f32d91b61e7d731c1a940cf0e9b9aaf4a77
- v4.0.3 12621211eed3495188c95bbc4b3020a1db451df5
- v4.0.2 47c035808ae7fa2e5ef072031ca79ca2d873ab59
- v4.0.1 7bb0ef2877d526fb68b45d754fe088af18758d7c
- v4.0.0 33911ed7e055c17b74d0367f5f1f6c9ee4b4fd44
- v3.9.12 62bca567b0c1eda8760f9834f0a40d8221ebce04
- v3.9.11 55d6851cb426ea53f79fa71f97f37ac81d38bc43
- v3.9.10 4f680fe27e9103af2aa83007b66ca963e6a45497
- v3.9.9 d5c1345ec946b9d55a9c2a8c1c5df0f154561edf
- v3.9.8 bc595336f93db1889158a45651ffa9b52009af0b
- v3.9.7 f4ec51f7049a725e32f71a5d1811790d92259716
- v3.9.6 e7f3573c91043840f2304bfa5b5986f719bfb394
- v3.9.5 641f6cca6679b1270dfbbb24029daac686ee75ec
- v3.9.4 e6a6ed657d004f6f17b3ec5b403c97ffa6e672ef
- v3.9.3 02112de29a26f8c575585b843e21c71d6d36acfa
- v3.9.2 5862280aa421e2a9448f32437906c80c4be7ce10
- v3.9.1 dd54a4dc85f68f22907f22d896fb121b39852118
- v3.9.0 ec3d5af0ee1152569a7cf4e4c99f764cca24b72e
- v3.8.0 58d19b2379444c92038f27345668a41d9cc16707
- v3.7.6 97b3718db64a6ca9afb3382de2926eb8da660052
- v3.7.5 8dea670d0aba25347900869c023bb1710832371d
- v3.7.4 0810c3895c0f29b2fe148ead8ad8f11bc567fc28
- v3.7.3 7a16775f676b83165fd331b900fbee7bc4402619
- v3.7.2 35d8571728de3a54f2ab3385a0df469d1d80c164
- v3.7.1 7314db0c7a8cb6dbfb18431e6ab574c804afdb22
- v3.7.0.1 9a8f5006221214622f36b5cc2d864e9344f18fb8
- v3.7.0.0 1b2e632c45f9d1a78491c2380ccd51a1acc73912
- v3.6.0.0 3c2d9429d70ded25c0db1c561d841935b275cefd
- v3.5.1.5 97fbbaf0fae7a9e008638d5d703d645810cd19ec
- v3.5.1.4 5d7331fd0104998a05d56e9d5edacb057b7a96b9
- v3.5.1.3 8da7d140ef0c08e87e72303915819498b816675d
- v3.5.1.2 cce977665879d224d9fdff58ca8a189401e385f6
- v3.5.1.1 01edf02ec1b151a6ddf6de51e6ff24e9da6d42c5
- v3.5.1.0 e409e12a8d150b64ce28416845ccbc4655c4f82c
- v3.5.0.0 7f4867f977574ad49362d9cdbc457ad310b8a59e
- v3.4.1.3 38bfe73d614944b61ba0a3fc6281b8db22104495
- v3.4.1.2 ee52fb9b1d2e499867bee55cd55546951f616dcc
- v3.4.1.1 d4fb237920b1a2fd6332034afee5176ee0e066c2
- v3.4.1.0 467fb7eb7988f5e9070aeef003e05158d3e02cfe
- v3.4.0.3 bc79dfc5e79061abb9fd64ac069bd2ddb172baac
- v3.4.0.2 dc938d3071e1b52984465ac4eead7f48d0c1f34e
- v3.4.0.1 0925f2fc9518bc4132e138a2c5b6090690176830
- v3.4.0.0 7815de6cb83a7d763b4b0504821dc81024384e96
- v3.3.1.1 b030680f823cccac556fce16aac1c43dca02eb01
- v3.3.1.0 4ac82539ccb9a76aabd478fdb5691ec19683c7a4
- v3.3.0.1 084abe9b46e164e962159998422ce33405c40aab
- v3.3.0.0 731bcee03bb50beb02c3a213a5432a558d49e849
- v3.2.0.0 83f392cc7d2e8a3b4e467a479cf0b803a219d042
- v3.1.3.0 74c7f9d5c45a67c6b6620fd1542e28872ae87808
- v3.1.2.2 59cd1add8d0f198c41d98c4c9d7dd613df38e57d
- v3.1.2.1 b2b4b59e7d7843349be2c50057f963d53220072b
- v3.1.2.0 f876b08e84ec8abddc95cea6a2618c89007ae0cc
- v3.1.1.1 5ec7d819c4cf1ebab532d53ac0369218d9752920
- v3.1.1.0 915cf660de4a981020821c66a2bf191db2c1b549
- v3.1.0.1 71bf3abcb8d836d54fb32498eb05f1fd32b15752
- v3.1.0.0 9213930db03e2a2f5d8b32695a6f9da77a29be6d
- v3.0.1.1 4733648ef2f9a26316f9eafc425763b749b5ac3a
- v3.0.1.0 f48087f82bbeb660abb2bd53407cb82924091307
- v3.0.0.0 828b939ea76aa4a252511476926b5d6b1bdbb0b5
- v2.9.0.1 c1501a882b2723f1568b53ba3a99a63779761bfa
- v2.9.0.0 45524e4eb78f8c77367fad78bab4dc1298397a67
- v2.8.2.0 cd22a58ab5312270b832d3e9bccd695d82a6ea5f
- v2.8.1.0 70a6743c34943139efbdf5b374c86cc37e53a866
- v2.8.0.0 ff6744c75439fd9d51f41b6978787abdb0e7d7cc
- v2.7.0.0 3182bec5475bade5ea757634ec14134842897526
- v2.6.0.0 fbd2e146d276d9fa22e9655c1c80f57a6dbf65bb
- v2.5.1.1 9f895151adec7c64ea71922acd31bf9b912bd62b
- v2.5.1.0 04b1c6d4877143e1763f6043a3e222ec62b9ff31
- v2.5.0.3 99fc49e85e8e8fbaf14cc6cb226e84b4dc48c637
- v2.5.0.2 088f3f4e25b1a991383ea906ac8753a2ad082813
- v2.5.0.1
- v2.5.0.0 1db5e92ac7833d36d39a009d85565eb42467a01e
- v2.4.1.0 85765d1b248ca9f06da8d0b19d63f5d91ebc3858
- v2.4.0.4 9fd84ceccade6a48573d7d49e6f7c65ac4264ff7
- v2.4.0.3 8df1a017d76b35ee48fd517ae8b7b177650a03ec
- v2.4.0.2 371344bad70a10cccb61c5ed7f31b8953795d91d
- v2.4.0.1 e264f196cc2d3aabff252dc3ae2279f7e8bacde0
- v2.4.0.0 138e53ebee947bc95446cb2515d604b52d696d9f
- v2.3.0.5 a425c3cd8abede042fd0b0aca9393a9a70e125a5
- v2.3.0.4 fb032c6f8c707c098bcaf902a1c33e6fbc86f946
- v2.3.0.3 ea516c51412ba5717b9e87c2d015746ff6d4adc8
- v2.3.0.2 310fd539558af5096b0c5924ac8013dc271d39a1
- v2.3.0.1 c9167b72ce562237405f135b78a8e4ec0a674d10
- v2.3.0.0 e42acd98f27f13740b030cfc61e61caa53606c49
- v2.2.0.5 4b9d6b563fc9746e69796a05781643aeadd62925
- v2.2.0.4 0b5417082707a719e3b351dc026de681e2ac0bda
- v2.2.0.3 ee658e6903d33e9a8080f29b7d507a378afefb3e
- v2.2.0.2 31001278bebc41cf96c935b5ebcc51bbb3e6f82b
- v2.2.0.1 6b00bd8ea0b02f86821841e09f57c3da4554b8e9
- v2.2.0.0 603a5f7e1e7ac9b10a019d231096ddf47ac0c19a
- v2.1.1.2 53b1f6acd266b36593a2d08c117635440337dec4
- v2.1.1.1 5baaf3e5c085333dc6b0dc3eb31b9acd4ecea093
- v2.1.1.0 ae6237648ddba4d01ffba21604a9e6d91cfe6f73
- v2.1.0.9 c1a511a0a0b0ce4cdce6433d1def6e5d971fd03c
- v2.1.0.8 952b29b9afcb754ceec398909cc1d48d54cd8eff
- v2.1.0.7 5d2641995eea1f8b714db0ee2516929541a79581
- v2.1.0.6 d6ace403d67ef5c6b4fab11f69ef752dd145e7de
- v2.1.0.5 1dd199a3ae51f7c5cf391fd7bc8e72c32598a8db
- v2.1.0.4 a7ce177fa30ab10dfff9a60325f84d6156035f46
- v2.1.0.3 fe2375924a3b54871ddc8e99ee7ea18cd40f44e0
- v2.1.0.2 8950dd8e88937b699d140ece8d6dd2cb3666d98b
- v2.1.0.1 4fe3144a9147a578bd5d673b8c5908a1a611fac7
- v2.1.0.0 8602a11f0f3abf67d7bbc1fa34018ab176af7ca3
- v2.0.0.1 5dc3a07195313fd134bf8b058f4ae1d660202e07
- v2.0.0.0 3bbcad7e0fd4c0c1a1000c56691d936426730c7a
- v1.14.0.2 3f2512fe8752c1300b50b07b315dff9dc4ccd975
- v1.13.0.17 34ee3371baead0aa91e40c3fbefce8576a3f1b7b
- v1.13.0.16 67eaf25c68418150d2b91786278a2b43ff762cdc
- v1.13.0.15 8d6d8504e9ff87e7783451f6ad507fb9bb2e1928
- v1.13.0.14 1f8163f8a5f32be44a621da7db448f1185bfb68f
- v1.13.0.13 1f8163f8a5f32be44a621da7db448f1185bfb68f
- v1.13.0.12 98b7a08be1f9bf957c1ce98e77cf26fc195b6578
- v1.13.0.11 edf8bacd109b1258abb00ad9485801be9dabdd1f
- v1.13.0.10 cfaf794b7a4cb4a751591c582c22a4fc647a9066
- v1.13.0.9 051ae6947eac69ee6c32aac37f79bdef1f920057
- v1.13.0.8 4a22fac6217268178b2a1544a6fdd28d612b24fe
- v1.13.0.7 09ed53864fe4b1c1ec61750840fc50ca13716731
- v1.13.0.6 f3f3ed6a2499de580344bed0b6fda2a646185988
- v1.13.0.5 3c12caa190a274df6bde6d4c8ed7e8e353b4c6f2
- v1.13.0.4 050668f1b1651f4e16a1e61e94ffc9336d614e86
- v1.13.0.3 3cf9ec35f1de12905dbfe24c2b0b93297145b343
- v1.13.0.2 27702057a3977f49ba30562f1bccbebacbe53c5b
- v1.13.0.1 95af718eda1f2fe61a1399a049b23601865e6eef
- v1.13.0.0 c11360842638913502a36c639c33bedc6eecebde
- v1.12.0.2 d2324715a1295ed67ed5a47b62e2837a984a679b
- v1.12.0.1 07a9c2b1be6a55383cb594f031a8789de2d97b5d
- v1.12.0.0 9138794c1f68124498aec9b77d02d26b214338a1
- v1.11.0.0 62d359a5e77def0e3b8f669a7e5343f62b14eaf6
- v1.10.4.3 bd324b6562dd695b1cfa27ea6b173aa477f7fb3e
- v1.10.4.2 980f7e558be6b71ff2abfc29682ed657309d6713
- v1.10.4.1 a607c0ffbd940208077148a7b37583e3f854661a
- v1.10.4.0 64fc90d13ed018d183a20340e1ff27b4bc00bbb7
- v1.10.3.2 a29646eaef5b886710f7fbc275ecbd2ac802bd6c
- v1.10.3.1 85e5b32551bcdab723077b79736cb7fa51de4a24
- v1.10.2.1 fbdb0b867332f924c4459830b3d330f34c2d6f4e
- v1.2.0.0 6ad8e6a083f1cf002945fe34e088236b19b8be3f
- test1 bf147d7bfab4bfc159605b4bdf66b5e80eee0819
- 1.10.3.0 78089c7d8754af7fbf2feee57ff210525913417d


