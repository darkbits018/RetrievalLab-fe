const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000/api/v1').replace(/\/$/, '')

export type ApiDocument = {
  id: string
  filename: string
  media_type: string
  size_bytes: number
  character_count: number
  uploaded_at: string
}

export type Evidence = {
  document_id: string
  filename: string
  chunk_index: number
  text: string
  score: number
  start_char: number
  end_char: number
  section_path: string[]
}

export type SearchResult = {
  query: string
  strategy: string
  results: Evidence[]
  total_chunks: number
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, init)
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    const detail = typeof body?.detail === 'string' ? body.detail : `Request failed (${response.status})`
    throw new Error(detail)
  }
  return response.json() as Promise<T>
}

export async function getDocuments(): Promise<ApiDocument[]> {
  const result = await request<{ items: ApiDocument[] }>('/documents')
  return result.items
}

export async function uploadDocument(file: File): Promise<ApiDocument> {
  const form = new FormData()
  form.append('file', file)
  return request<ApiDocument>('/documents', { method: 'POST', body: form })
}

export async function search(query: string, strategy: string, documentIds?: string[]): Promise<SearchResult> {
  return request<SearchResult>('/retrieval/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, strategy, top_k: 5, document_ids: documentIds?.length ? documentIds : null }),
  })
}

export const API_URL = API_BASE
