# Retrieval Lab frontend workflows

The frontend is a client for the Retrieval Lab API. Keep the backend running in a separate terminal while using the workspace.

## 1. Start the services

Start the backend first, configure Cloudflare account 1 for embeddings and account 2 for LLM generation in its `.env`, and confirm its health endpoint responds at `http://localhost:8000/api/v1/health`. Then start the frontend with `npm run dev`. The status pill in the frontend header shows whether the API can be reached.

If the frontend uses another host or port, configure `VITE_API_BASE_URL` in `.env` and add the frontend's exact origin to backend `CORS_ORIGINS`. Restart both development servers after changing environment values.

## 2. Upload documents

Open **Documents**, choose **Add documents**, and select or drop one or more PDF, DOCX, or Markdown files. Each file is uploaded to the backend; the page refreshes from the document list endpoint. The default backend upload limit is 20 MiB per file. PDF scanned-page OCR depends on the backend OCR configuration and installed runtime.

## 3. Compare retrieval strategies

Open **Compare**, enter a question, choose documents, and set top-k. Run the comparison to retrieve evidence through keyword, vector, and hybrid strategies with the same inputs. Review passages, scores, source section/page details, and timing. The evidence view measures retrieval behavior; it does not call an answer model.

Switch to answer comparison to ask the backend to generate an answer for each strategy. This requires `LLM_BASE_URL` and `LLM_MODEL` on the backend. Compare answer text, verified citations, evidence coverage, faithfulness claim assessments, and timing. Model calls can incur provider costs and the judge score is an automated estimate.

## 4. Create and rerun a benchmark

Open **Evaluations**:

1. Give the benchmark a descriptive name.
2. Enter a question and select a document.
3. Select the relevant answer passage in the extracted text shown by the workspace.
4. Add the labeled question. Repeat for additional cases.
5. Choose **Save & run benchmark** to persist the dataset and execute keyword, vector, and hybrid retrieval.

The selected character offsets refer to the backend's extracted document text, with the end offset excluded. Keep source documents unchanged after labeling, since replacing extracted text can make labels stale. Benchmark definitions and run history persist in the backend's local data directory.

## Interpreting results

Use Recall@k, Precision@k, MRR, and nDCG@k together: each captures a different aspect of retrieval quality. Latency depends on the machine, model cache, and provider/runtime conditions. Inspect per-query results and keep the corpus, labels, cutoffs, and model settings fixed when comparing changes. For precise definitions and cautions, see the backend [metrics guide](https://github.com/darkbits018/RetrievalLab-be/blob/feature/backend-foundation/docs/METRICS.md).
