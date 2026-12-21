import { act, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, expect, expectTypeOf, test, vi } from "vitest";
import { render } from "vitest-browser-react";
import { type Defaults, oneOf, type SetParams, useQueryParams } from "../src";

const start = window.location.href;
const go = (url: string) => window.history.replaceState(null, "", url);
const query = () => window.location.search;

beforeEach(() => go("/shop"));
afterEach(() => window.history.replaceState(null, "", start));

const defaults = {
  page: 1,
  q: "",
  stock: false,
  tags: ["new"],
  id: null,
  sort: oneOf("newest", "price"),
};

async function setup<D extends Defaults>(input: D, strict = false) {
  const seen = { renders: 0 } as { renders: number; params: any; set: SetParams<D> };
  function Probe() {
    // A new object every render, like inline defaults.
    [seen.params, seen.set] = useQueryParams({ ...input });
    seen.renders++;
    return <output>{JSON.stringify(seen.params)}</output>;
  }
  await render(strict ? <StrictMode children={<Probe />} /> : <Probe />);
  return seen;
}

test("types come from the defaults", () => {
  function Component() {
    const [params, setParams] = useQueryParams({
      page: 1,
      q: "",
      stock: false,
      tags: [],
      id: null,
      sort: oneOf("newest", "price"),
    });
    expectTypeOf(params).toEqualTypeOf<{
      page: number;
      q: string;
      stock: boolean;
      tags: string[];
      id: string | null;
      sort: "newest" | "price";
    }>();
    // @ts-expect-error wrong type
    () => setParams({ page: "2" });
    // @ts-expect-error unknown param
    () => setParams({ nope: 1 });
    // @ts-expect-error not an option
    () => setParams({ sort: "size" });
    return null;
  }
  expect(Component).toBeTypeOf("function");
  expectTypeOf<ReturnType<typeof useQueryParams>>().toBeAny();
});

test("uses the defaults when the URL is empty", async () => {
  const seen = await setup(defaults);
  expect(seen.params).toEqual({ page: 1, q: "", stock: false, tags: ["new"], id: null, sort: "newest" });
});

test("parses every type", async () => {
  go("/shop?page=-2.5&q=a%26b&stock=true&tags=a&tags=b&id=7&sort=price");
  const seen = await setup(defaults);
  expect(seen.params).toEqual({
    page: -2.5,
    q: "a&b",
    stock: true,
    tags: ["a", "b"],
    id: "7",
    sort: "price",
  });
});

test.each(["?page=abc", "?page=", "?page=Infinity", "?stock=maybe", "?sort=hack"])(
  "falls back to the default for %s",
  async (search) => {
    go(`/shop${search}`);
    const seen = await setup(defaults);
    expect(seen.params).toMatchObject({ page: 1, stock: false, sort: "newest" });
  },
);

test("merges, keeps other params and the hash, and leaves defaults out", async () => {
  go("/shop?utm=x&page=3#top");
  const seen = await setup(defaults);
  act(() => seen.set({ q: "mug", stock: true }));
  expect(query()).toBe("?utm=x&page=3&q=mug&stock=true");
  expect(window.location.hash).toBe("#top");
  expect(seen.params).toMatchObject({ page: 3, q: "mug", stock: true });
  act(() => seen.set({ page: 1, stock: false }));
  expect(query()).toBe("?utm=x&q=mug");
});

test("null resets one param, or all of this hook's params", async () => {
  go("/shop?utm=x&page=3&q=mug");
  const seen = await setup(defaults);
  act(() => seen.set({ page: null }));
  expect(query()).toBe("?utm=x&q=mug");
  act(() => seen.set(null));
  expect(query()).toBe("?utm=x");
  expect(seen.params.q).toBe("");
});

test("arrays: several items, and empty when the default is not", async () => {
  const seen = await setup(defaults);
  act(() => seen.set({ tags: ["a", "b"] }));
  expect(query()).toBe("?tags=a&tags=b");
  act(() => seen.set({ tags: [] }));
  expect(seen.params.tags).toEqual([]);
  act(() => seen.set({ tags: ["new"] }));
  expect(query()).toBe("");
});

test("an empty number input (NaN) resets the param", async () => {
  go("/shop?page=3");
  const seen = await setup(defaults);
  act(() => seen.set({ page: Number.NaN }));
  expect(query()).toBe("");
});

test("several updates in one event build on each other", async () => {
  const seen = await setup(defaults, true);
  act(() => {
    seen.set((prev) => ({ page: prev.page + 1 }));
    seen.set((prev) => ({ page: prev.page + 1 }));
    seen.set({ q: "x" });
  });
  expect(seen.params).toMatchObject({ page: 3, q: "x" });
});

test("replaces by default, pushes on request, and follows Back", async () => {
  const seen = await setup(defaults);
  window.history.replaceState({ keep: 1 }, "");
  const { length } = window.history;
  act(() => seen.set({ page: 2 }));
  expect(window.history.length).toBe(length);
  expect(window.history.state).toEqual({ keep: 1 });
  act(() => seen.set({ page: 3 }, { history: "push" }));
  expect(seen.params.page).toBe(3);
  window.history.back();
  await vi.waitFor(() => expect(seen.params.page).toBe(2));
});

test("an update that changes nothing adds no history entry", async () => {
  go("/shop?page=2");
  const seen = await setup(defaults);
  const push = vi.spyOn(window.history, "pushState");
  act(() => seen.set({ page: 2 }, { history: "push" }));
  expect(push).not.toHaveBeenCalled();
  push.mockRestore();
});

test("components stay in sync, and only re-render for their own params", async () => {
  const a = await setup({ page: 1 });
  const b = await setup({ page: 1 });
  const other = await setup({ q: "" });
  const before = other.renders;
  const { set } = a;
  act(() => a.set({ page: 5 }));
  expect(b.params.page).toBe(5);
  expect(other.renders).toBe(before);
  expect(a.set).toBe(set);
});

test.runIf("navigation" in window)("sees URL changes made by other code", async () => {
  const seen = await setup(defaults);
  await act(async () => window.history.pushState(null, "", "/shop?page=9"));
  await vi.waitFor(() => expect(seen.params.page).toBe(9));
});

test("server renders the defaults and hydrates without a mismatch", async () => {
  go("/shop?page=4");
  const App = () => <p>{useQueryParams({ page: 1 })[0].page}</p>;
  const host = document.createElement("div");
  host.innerHTML = renderToString(<App />);
  expect(host.textContent).toBe("1");
  const onRecoverableError = vi.fn();
  const root = hydrateRoot(host, <App />, { onRecoverableError });
  await vi.waitFor(() => expect(host.textContent).toBe("4"));
  expect(onRecoverableError).not.toHaveBeenCalled();
  root.unmount();
});
