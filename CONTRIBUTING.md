# Contributing

Needs Node 24.

```bash
npm install
npm install --prefix tests/react18
npx playwright install
npm run dev
```

| Command | |
| --- | --- |
| `npm run dev` | The demo |
| `npm test` | Tests in Chromium, Firefox and WebKit |
| `BROWSER=firefox npm test` | One browser |
| `npm run test:react18` | The same tests on React 18 |
| `npm run format` | Format and lint |
| `npm run build` | Build the package |
| `npm run size` | Check the 1.5 kB limit |

`tests/compat.test.tsx` is the 1.x contract. It runs against the published 1.0.0 too. If a change breaks it, the change needs a major version.

Please open an issue before starting on a large feature. The package stays small and without dependencies on purpose.
