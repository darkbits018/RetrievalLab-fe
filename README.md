# Retrieval Lab Frontend

React and TypeScript interface for comparing document retrieval and evaluation runs.

## Run locally

```powershell
npm install
$env:VITE_API_BASE_URL = "http://localhost:8000/api/v1"
npm run dev
```

The backend URL defaults to `http://localhost:8000/api/v1`. Start the backend and
configure its `CORS_ORIGINS` to include the Vite development origin, normally
`http://localhost:5173`.

The Documents page uploads PDF, DOCX, and Markdown files to the API. Compare
runs keyword, vector, and hybrid retrieval against the same query and selected
documents; answer mode compares generated answers, citations, and faithfulness
assessments. Evaluations lets you label source text, save reusable benchmark
datasets, rerun them, and inspect persisted retrieval metrics and run history.
