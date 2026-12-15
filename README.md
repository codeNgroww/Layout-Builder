# Layout Builder

A drag-and-drop page builder in React and TypeScript. Add blocks from a palette, drag them into
place on a 12-column grid, edit the selected block in a properties panel, and save, export or
import the layout as JSON.

## Run it

Requires Node 20.19+, 22.12+ or 24+.

```bash
npm install
npm run dev        # http://localhost:5173
```

| Command                             | Purpose                        |
| ----------------------------------- | ------------------------------ |
| `npm run build` / `npm run preview` | Type-check, build, serve build |
| `npm test`                          | Unit and integration tests     |
| `npm run lint` / `npm run format`   | Oxlint / Prettier              |

There is nothing to configure: no environment variables, keys or backend. `.npmrc` sets
`legacy-peer-deps` because npm 10 crashes while resolving Vitest 4's optional peers. Every peer the
project needs is listed in `package.json`.

## Using it

- **Add:** drag a block from the palette, or click it. A click adds into the selected container, or
  after the selected block.
- **Move:** drag a block. On touch screens, tap it and drag the labelled handle, so that swiping
  still scrolls. Escape cancels a drag or a resize.
- **Resize:** drag the handle on the right edge of the selected block. Widths snap to columns.
- **Preview:** shows the finished page, with working links, at desktop, tablet or mobile width.

| Key (block focused)                 | Action                    |
| ----------------------------------- | ------------------------- |
| Enter                               | Select                    |
| Alt + ↑ / ↓                         | Move within its list      |
| Alt + → / ←                         | Into / out of a container |
| Ctrl/⌘ + D, Delete                  | Duplicate, delete         |
| Ctrl/⌘ + Z, Shift + Z, S (anywhere) | Undo, redo, save          |

## Architecture

```
src/
├── components/   UI only: Canvas, BlockList, Block, Palette, PropertiesPanel, Toolbar, ...
│   ├── blocks/   How each block type renders
│   └── fields/   One control per kind of property
├── config/       Block definitions (the schema) and limits
├── dnd/          Drag engine, free of React: geometry, drop targets, the drag session
├── hooks/        Connect components to the stores and services
├── state/        Stores: layout + history + selection, and notices
├── services/     localStorage and file access
├── utils/        Pure functions: layout operations, serialize, validate, sanitize
└── dev/          Stress layout for profiling (development only)
```

**One source of truth.** The layout is an immutable tree stored by id (`{ rootIds, blocks }`), and
the canvas is rendered from it. Every change is a pure function in `utils/layout.ts` that returns a
new layout, or the same object if nothing changed. Undo history is a list of earlier layouts, which
share all unchanged blocks.

**One schema.** `config/blockDefinitions.ts` describes each block type's properties. The palette,
the properties panel, defaults, export and validation are all driven by it. A new block type needs
a props type, a definition, a renderer and an icon.

**A grid rather than free x/y positions.** Absolute positions do not adapt to smaller screens. With
a grid, position is order plus width, so reordering, nesting and snapping follow from it, and
container queries stack the blocks when the page is narrow.

### Dependencies

React and React DOM are the only runtime dependencies.

- **Drag and drop is custom** (about 400 lines in `dnd/`). Libraries such as dnd-kit share drag state
  through context, so draggable components render when a drag starts and when its target changes.
  Here nothing on the canvas renders until the drop.
- **The store is custom** (about 40 lines over `useSyncExternalStore`). It offers the per-component
  subscriptions that plain context does not.

## Performance

- **No block renders during a drag.** Drag state has its own store, which only `DragLayer` reads.
  The ghost is moved by writing its transform directly.
- **At most one update per frame.** Pointer events only record a position. One
  `requestAnimationFrame` loop finds the drop target with `elementFromPoint`, rather than measuring
  every block.
- **Each block subscribes to its own data.** `Block` is memoized and takes only an `id`, so an edit
  renders that block and nothing else.
- **One set of canvas listeners** serves all blocks, so there are no handler props to keep stable.
- **Offscreen content is skipped** by the browser through `content-visibility`. It gives most of the
  benefit of virtualizing and keeps find-in-page, focus order and nested drop targets working.

Measured in headless Chrome on a development build, dragging in circles over the canvas for 240
pointer moves:

| Blocks | DOM changes to blocks while dragging | Median frame | 95th percentile | Longest frame at drop |
| ------ | ------------------------------------ | ------------ | --------------- | --------------------- |
| 200    | 0                                    | 16.7 ms      | 16.7 ms         | 17 ms                 |
| 1000   | 0                                    | 16.7 ms      | 16.7 ms         | 33 ms                 |
| 2000   | 0                                    | 16.7 ms      | 16.8 ms         | 67 ms                 |

To reproduce, open `http://localhost:5173/?stress=1000` in development and record a drag in the
Performance or React Profiler tab. A test in `App.test.tsx` also asserts that the canvas renders zero
times during a drag and once on drop.

## Security

- **Text** is rendered as text nodes. `dangerouslySetInnerHTML` is not used anywhere.
- **URLs** are parsed, then allowed by protocol: http(s), mailto and tel for links, http(s) for
  images. This stops `javascript:` in any casing or with embedded whitespace. URLs containing
  credentials are rejected. They are checked when entered and again when rendered.
- **Style values** are hex colours, numbers within a range, or options from a list, so nothing
  like `url(...)` can be injected.
- **Imports** are limited in size, block count and nesting, then rebuilt field by field from
  recognised values. Unusable documents are rejected. Unusable blocks are skipped or repaired, and
  the dialog lists what changed before anything is applied. Data from localStorage gets the same
  treatment.
- **Exports** contain only properties named in the schema.
- **Production builds** include a Content Security Policy that blocks inline and third-party scripts.
  It is left out in development because Vite's hot reload needs inline scripts. Image requests send
  no referrer.

## Edge cases

| Case                                   | Behaviour                                            |
| -------------------------------------- | ---------------------------------------------------- |
| Drop outside the canvas                | Nothing changes, and a message says so               |
| Container dropped into itself          | Ignored                                              |
| More than 3 levels of containers       | Refused, with a message                              |
| Release before the next frame          | The final position is worked out on release          |
| Window loses focus during a drag       | The drag is cancelled                                |
| Saved layout is corrupt                | Starts empty with a message; the stored copy is kept |
| Browser storage is full or unavailable | A message suggests exporting instead                 |
| Clear, import or load saved by mistake | One undo restores the previous layout                |
| Closing with unsaved changes           | The browser asks first                               |

## Limitations

- Layouts are saved in one browser; there is no server. Use export and import to move them.
- Images are loaded from URLs and cannot be uploaded.
- There is no React error boundary, because React only supports them as class components and the
  brief excludes those.
