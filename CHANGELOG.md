# Changelog

## 2.0.0

A full rewrite. Existing 1.x code keeps working without changes.

### Added

- `useQueryParams(defaults)`: typed params that update the component, and `setParams` to change the URL.
- `oneOf()` for params with a fixed set of values.
- `{ history: "push" }` to add a history entry.
- An ES module build next to CommonJS.

### Changed

- React is a peer dependency. It used to be a dependency, which could install a second copy of React.
- The published code is ES2017. It was ES5, but it already needed `Proxy` and `URLSearchParams`.

### Unchanged

- `useQueryParams()` without defaults, the default export and `query-params-hook/lib/index.js`.
