// A namespace import, so 1.x style calls still load on React 16 and 17 and in server components.
import * as React from "react";

export interface OneOf<T extends string> {
  readonly oneOf: readonly [T, ...T[]];
}

export type Defaults = Record<string, string | number | boolean | null | readonly string[] | OneOf<string>>;

type Value<D> =
  D extends OneOf<infer T>
    ? T
    : D extends readonly string[]
      ? string[]
      : D extends string
        ? string
        : D extends number
          ? number
          : D extends boolean
            ? boolean
            : string | null;

export type Params<D extends Defaults> = { [K in keyof D]: Value<D[K]> };

export type Update<D extends Defaults> = { [K in keyof D]?: Value<D[K]> | null };

export interface SetOptions {
  /** `"replace"` (default) keeps the current history entry. `"push"` adds one, so Back returns to it. */
  history?: "replace" | "push";
}

export type SetParams<D extends Defaults> = (
  /** Params to change, or a function that returns them. `null` resets one param, or all of them. */
  update: Update<D> | null | ((current: Params<D>) => Update<D> | null),
  options?: SetOptions,
) => void;

/** A param that accepts only these values. The first one is the default. */
export const oneOf = <T extends string>(...values: [T, ...T[]]): OneOf<T> => ({ oneOf: values });

const has = (object: object, key: string) => Object.hasOwn(object, key);

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  // The Navigation API also reports URL changes made by other code. Older browsers only get popstate.
  const { navigation } = window as { navigation?: EventTarget };
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  navigation?.addEventListener("currententrychange", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
    navigation?.removeEventListener("currententrychange", listener);
  };
}

function parse(fallback: Defaults[string], raw: string[]) {
  const [first] = raw;
  if (Array.isArray(fallback)) return first === undefined ? [...fallback] : raw.filter(Boolean);
  if (fallback !== null && typeof fallback === "object") {
    const { oneOf: values } = fallback as OneOf<string>;
    return values.find((value) => value === first) ?? values[0];
  }
  if (first === undefined) return fallback;
  if (typeof fallback === "number") {
    const number = first.trim() ? Number(first) : Number.NaN;
    return Number.isFinite(number) ? number : fallback;
  }
  if (typeof fallback === "boolean") return first === "true" || (first !== "false" && fallback);
  return first;
}

function read<D extends Defaults>(defaults: D, search: URLSearchParams) {
  return Object.fromEntries(
    Object.entries(defaults).map(([key, fallback]) => [key, parse(fallback, search.getAll(key))]),
  ) as Params<D>;
}

/** The 1.x behavior, kept as it was: a snapshot of the URL that uses no React hooks, so it works anywhere. */
function snapshot(): any {
  if (typeof window === "undefined") return {};
  return new Proxy(new URLSearchParams(window.location.search), {
    get: (target, key) => target.get(key as string),
  });
}

/** Read and write URL query params like `useState`. Types and fallbacks come from the defaults. */
export function useQueryParams<D extends Defaults>(defaults: D): [Params<D>, SetParams<D>];
/** Without defaults: the 1.x form. Read-only strings that do not update by themselves. */
export function useQueryParams(): any;
export function useQueryParams<D extends Defaults>(defaults?: D): [Params<D>, SetParams<D>] {
  if (!defaults) return snapshot();
  if (!React.useSyncExternalStore) {
    throw new Error("query-params-hook: useQueryParams(defaults) needs React 18 or newer");
  }

  // Inline defaults are a new object on every render, so compare them by content.
  const id = JSON.stringify(defaults);
  const stable = React.useMemo(() => defaults, [id]);

  // Only this hook's params, so other params changing does not re-render the component.
  const search = React.useSyncExternalStore(
    subscribe,
    () => {
      const all = [...new URLSearchParams(window.location.search)];
      return new URLSearchParams(all.filter(([key]) => has(stable, key))).toString();
    },
    () => "",
  );

  const params = React.useMemo(() => read(stable, new URLSearchParams(search)), [stable, search]);

  const setParams = React.useCallback<SetParams<D>>(
    (update, { history = "replace" } = {}) => {
      const url = new URL(window.location.href);
      const query = url.searchParams;
      const changes = typeof update === "function" ? update(read(stable, query)) : update;

      for (const [key, fallback] of Object.entries(stable)) {
        if (changes && !has(changes, key)) continue;
        const value = changes?.[key] ?? null;
        const [first = "", ...rest] = Array.isArray(value) ? value : [String(value)];
        query.set(key, first);
        for (const item of rest) query.append(key, item);
        // Defaults stay out of the URL. So do values that would read back as the default, like NaN.
        const isDefault =
          JSON.stringify(parse(fallback, query.getAll(key))) === JSON.stringify(parse(fallback, []));
        if (value === null || isDefault) query.delete(key);
      }

      if (url.href === window.location.href) return;
      if (history === "push") window.history.pushState(null, "", url);
      else window.history.replaceState(window.history.state, "", url);
      for (const listener of [...listeners]) listener();
    },
    [stable],
  );

  return [params, setParams];
}

// In Node ESM, 1.x had to be called as `imported.default()`.
export default Object.assign(useQueryParams, { default: useQueryParams });
