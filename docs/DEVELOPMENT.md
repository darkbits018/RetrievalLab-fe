# Frontend development guide

## Stack and project map

- React 18 and TypeScript, built and served by Vite.
- `src/app/App.tsx` contains the workspace pages and their local interaction state.
- `src/lib/api.ts` contains API types, base URL selection, request error handling, and endpoint functions.
- `src/main.tsx` and the CSS files provide the entry point and visual styles.

## Local development

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

`VITE_API_BASE_URL` must include the API version prefix, for example `http://localhost:8000/api/v1`. Vite exposes `VITE_` variables to browser code at build time; never put secrets or LLM API keys in frontend environment variables. Provider credentials belong only in the backend environment.

The backend must allow the browser origin via `CORS_ORIGINS`. The Vite development origin is normally `http://localhost:5173`.

## Build

```powershell
npm run build
npm run preview
```

`npm run build` runs TypeScript project checks before producing `dist/`. The frontend currently has no dedicated unit or browser test script.

## API behavior

The API client handles JSON error responses and surfaces backend validation messages. Documents, benchmarks, and evaluation history are loaded from the API; the frontend does not own persistent storage. The same comparison inputs are submitted to the three retrieval strategies. Answer comparisons submit one generation request per strategy, so provider latency and cost scale with the number of strategies.

When adding UI that needs backend support, update the typed models and functions in `src/lib/api.ts` alongside the relevant page. Keep the backend's OpenAPI schema and the API types aligned. See the backend repository's API guide for route payloads.
