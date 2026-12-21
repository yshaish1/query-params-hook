import { oneOf, useQueryParams } from "query-params-hook";
import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { type Color, products, swatches } from "./products";
import "./style.css";

const filters = {
  q: "",
  color: [],
  sort: oneOf("newest", "price", "name"),
  stock: false,
  page: 1,
};

const PER_PAGE = 4;

// A separate component. It shares nothing with Shop except the URL.
function AddressBar() {
  useQueryParams(filters);
  const [copied, setCopied] = useState("");
  const entries = [...new URLSearchParams(window.location.search)];

  async function copy() {
    const done = await navigator.clipboard.writeText(window.location.href).then(
      () => "Copied",
      () => "Copy failed",
    );
    setCopied(done);
    setTimeout(() => setCopied(""), 1500);
  }

  return (
    <div className="bar">
      <code className="url">
        shop.dev/
        {entries.map(([key, value], index) => (
          <span key={`${key}=${value}`}>
            {index ? "&" : "?"}
            <wbr />
            <b className={`p-${key}`}>
              {key}={value}
            </b>
          </span>
        ))}
      </code>
      <div className="actions">
        <button type="button" onClick={() => window.history.back()}>
          Back
        </button>
        <button type="button" onClick={() => window.history.forward()}>
          Forward
        </button>
        <button type="button" onClick={copy}>
          <span aria-live="polite">{copied || "Copy link"}</span>
        </button>
      </div>
    </div>
  );
}

function Shop() {
  const [params, setParams] = useQueryParams(filters);
  const { q, color, sort, stock } = params;

  const found = products
    .filter((product) => product.name.toLowerCase().includes(q.trim().toLowerCase()))
    .filter((product) => !color.length || color.includes(product.color))
    .filter((product) => !stock || product.stock)
    .sort((a, b) =>
      sort === "price" ? a.price - b.price : sort === "name" ? a.name.localeCompare(b.name) : 0,
    );
  const pages = Math.max(1, Math.ceil(found.length / PER_PAGE));
  const page = Math.min(pages, Math.max(1, Math.trunc(params.page)));
  const goTo = (next: number) => setParams({ page: next }, { history: "push" });

  return (
    <>
      <section className="panel" aria-label="Filters">
        <label className="field search">
          <span className="label p-q">Search</span>
          <input
            type="search"
            value={q}
            placeholder="mug, planter, pot"
            onChange={(event) => setParams({ q: event.target.value, page: null })}
          />
        </label>

        <fieldset className="field">
          <legend className="label p-sort">Sort</legend>
          <div className="segments">
            {filters.sort.oneOf.map((option) => (
              <label key={option}>
                <input
                  type="radio"
                  name="sort"
                  checked={sort === option}
                  onChange={() => setParams({ sort: option, page: null }, { history: "push" })}
                />
                {option}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="field wide">
          <legend className="label p-color">Color</legend>
          <div className="chips">
            {(Object.keys(swatches) as Color[]).map((option) => (
              <label key={option}>
                <input
                  type="checkbox"
                  checked={color.includes(option)}
                  onChange={(event) =>
                    setParams(
                      {
                        color: event.target.checked
                          ? [...color, option]
                          : color.filter((item) => item !== option),
                        page: null,
                      },
                      { history: "push" },
                    )
                  }
                />
                <i style={{ background: swatches[option] }} />
                {option}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="last wide">
          <label className="switch">
            <input
              type="checkbox"
              role="switch"
              checked={stock}
              aria-checked={stock}
              onChange={(event) =>
                setParams({ stock: event.target.checked, page: null }, { history: "push" })
              }
            />
            <span className="p-stock">In stock only</span>
          </label>
          <button type="button" className="link" onClick={() => setParams(null, { history: "push" })}>
            Reset all
          </button>
        </div>
      </section>

      {found.length ? (
        <ul className="products">
          {found.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((product) => (
            <li key={product.name}>
              <i style={{ background: swatches[product.color] }} />
              <span className="name">{product.name}</span>
              <span className="note">{product.stock ? product.color : "sold out"}</span>
              <code>${product.price}</code>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty">No products match. Clear a filter or use Reset all.</p>
      )}

      <nav className="pager" aria-label="Pages">
        <span className="p-page">
          Page {page} of {pages}
        </span>
        <div className="actions">
          <button type="button" disabled={page === 1} onClick={() => goTo(page - 1)}>
            Previous
          </button>
          <button type="button" disabled={page === pages} onClick={() => goTo(page + 1)}>
            Next
          </button>
        </div>
      </nav>
    </>
  );
}

const code = `const [params, setParams] = useQueryParams({
  q: "",
  color: [],
  sort: oneOf("newest", "price", "name"),
  stock: false,
  page: 1,
});`;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <main>
      <h1>query-params-hook</h1>
      <p className="intro">
        Change a filter and watch the URL. Reload, go back or share the link, and the page comes back the
        same.
      </p>
      <AddressBar />
      <Shop />
      <pre>{code}</pre>
    </main>
  </StrictMode>,
);
