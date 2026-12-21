// The 1.x contract. Every check runs against the published 1.0.0 and against this version.
import published from "query-params-hook-v1";
import { afterEach, describe, expect, test } from "vitest";
import current, { useQueryParams } from "../src";

// Depending on the bundler, the CommonJS default import is the hook or `{ default: hook }`.
const old: () => any = (published as any).default ?? published;

const start = window.location.href;
afterEach(() => window.history.replaceState(null, "", start));

describe.each([
  ["1.0.0", old],
  ["default export", current as () => any],
  ["named export", useQueryParams as () => any],
  ["Node ESM .default", current.default as () => any],
])("%s", (_, read) => {
  test("reads params as strings, outside a component", () => {
    window.history.replaceState(null, "", "?param1=this%20is+1&param2=2&empty=&twice=a&twice=b");
    const { param1, param2, empty, twice, missing } = read();
    expect({ param1, param2, empty, twice, missing }).toEqual({
      param1: "this is 1",
      param2: "2",
      empty: "",
      twice: "a",
      missing: null,
    });
  });

  test("names that exist on URLSearchParams are still params", () => {
    window.history.replaceState(null, "", "?size=xl");
    const params = read();
    expect(params.size).toBe("xl");
    expect(params.get).toBeNull();
  });

  test("is a snapshot", () => {
    window.history.replaceState(null, "", "?a=1");
    const params = read();
    window.history.replaceState(null, "", "?a=2");
    expect(params.a).toBe("1");
    expect(read().a).toBe("2");
  });
});
