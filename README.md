<div align="center">

# query-params-hook

**Typed URL state for React apps without a router.<br />No provider, no schema, no dependencies.**

[![npm version](https://img.shields.io/npm/v/query-params-hook.svg?style=flat-square)](https://www.npmjs.com/package/query-params-hook)
[![CI](https://img.shields.io/github/actions/workflow/status/yshaish1/query-params-hook/ci.yml?branch=main&style=flat-square)](https://github.com/yshaish1/query-params-hook/actions)

<img src="https://raw.githubusercontent.com/yshaish1/query-params-hook/main/media/demo.gif" width="720" alt="Changing the search, color and page of a product list updates the URL, and Back restores the earlier state" />

[**Try it on StackBlitz**](https://stackblitz.com/github/yshaish1/query-params-hook/tree/main/playground?file=main.tsx)

</div>

```tsx
import { useQueryParams } from "query-params-hook";

const [params, setParams] = useQueryParams({ page: 1, q: "" });

params.page;           // number, from ?page=2
setParams({ page: 3 }); // updates the URL and every component that uses it
```

It works like `useState`, but the state lives in the URL. Reload, Back and shared links just work.

## Why this exists

React has no hook for query params. Routers have one, and [nuqs](https://nuqs.dev) is a great choice for large apps, but it needs an adapter around your app. **If you have a plain React app, such as Vite without a router, this is the small option: install it and call the hook.**

| Your app | Use |
| --- | --- |
| **React without a router: Vite, widgets, embedded pages, internal tools** | **query-params-hook** |
| React Router or TanStack Router | The router's own search params hook |
| Next.js, or you need custom parsers and throttling | [nuqs](https://nuqs.dev) |

Do not mix it with a router for the same params. The router does not always notice URL changes made outside it.

- **Typed from your defaults.** `page: 1` gives you a `number`. No schema.
- **Safe.** `?page=abc` gives you the default, not `NaN`.
- **In sync.** Every component using the hook updates, also on Back and Forward.
- **Clean URLs.** Defaults are left out. Other params and the hash are kept.
- **Small.** Under 1 kB gzipped, zero dependencies.

## Install

```bash
npm install query-params-hook
```

`useQueryParams(defaults)` needs React 18 or newer.

## Usage

### Types

```tsx
import { oneOf, useQueryParams } from "query-params-hook";

const [params, setParams] = useQueryParams({
  q: "",                          // string
  page: 1,                        // number
  stock: false,                   // boolean
  color: [],                      // string[], as ?color=blue&color=clay
  sort: oneOf("newest", "price"), // "newest" | "price", the first is the default
  id: null,                       // string | null, when there is no default
});
```

### Update

```tsx
setParams({ page: 2 });                          // changes page, keeps the rest
setParams((current) => ({ page: current.page + 1 }));
setParams({ q: "mug", page: null });             // null resets a param to its default
setParams(null);                                 // resets all params of this hook
```

### Back button

Updates replace the current history entry, so typing in a search field does not fill the history. To let Back return to the earlier state, push:

```tsx
setParams({ page: 2 }, { history: "push" });
```

### Search field

```tsx
<input value={params.q} onChange={(event) => setParams({ q: event.target.value, page: null })} />
```

### Share params between components

Put the defaults in one place and call the hook wherever you need it.

```tsx
export const useFilters = () => useQueryParams({ q: "", page: 1 });
```

## Good to know

- **Server rendering:** the server and the first client render use the defaults. The real values follow right after hydration.
- **Sliders and dragging:** browsers limit how often a page may change its URL, and Safari throws an error above the limit. Update when the user lets go, not on every move.
- **Changes from other code:** `history.pushState()` calls outside the hook are picked up in browsers with the [Navigation API](https://developer.mozilla.org/docs/Web/API/Navigation_API). Back, Forward and `setParams` work everywhere.
- **Empty items:** empty strings inside a list are dropped.

## Upgrading from 1.x

**Nothing to change.** `useQueryParams()` without defaults works exactly as before, on every React version it worked on:

```tsx
import useQueryParams from "query-params-hook";

const { param1, param2 } = useQueryParams(); // strings, or null when missing
```

It is a read-only snapshot and does not update by itself. Pass defaults when you want types, updates and `setParams`.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Run `npm run dev` for the demo.

## License

[MIT](LICENSE)
