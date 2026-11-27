import { useEffect, useState } from 'react'
import { ApiDocument, Benchmark, Evidence, GeneratedAnswer, SavedRun, SessionInfo, createBenchmark, generateAnswer, getDocumentDetails, getDocuments, getEvaluationRuns, getBenchmarks, getSessionInfo, runSavedBenchmark, search, signInToSave, signOut, uploadDocument } from '../lib/api'
import {
  Activity, ArrowRight, ArrowUpRight, BookOpen, Check,
  CircleHelp, Clock3, Command, Database, FileText, FlaskConical,
  Gauge, LayoutDashboard, Plus, Search, Settings2, ShieldCheck,
  Sparkles, UploadCloud, X,
} from 'lucide-react'

type Page = 'Overview' | 'Documents' | 'Compare' | 'Evaluations'
const navItems: { label: Page; icon: typeof LayoutDashboard }[] = [
  { label: 'Overview', icon: LayoutDashboard },
  { label: 'Documents', icon: FileText },
  { label: 'Compare', icon: FlaskConical },
  { label: 'Evaluations', icon: Gauge },
]


function App() {
  const [page, setPage] = useState<Page>('Overview')
  const [showUpload, setShowUpload] = useState(false)
  const [query, setQuery] = useState('How do we measure retrieval quality?')
  const [apiDocuments, setApiDocuments] = useState<ApiDocument[]>([])
  const [evaluationRuns, setEvaluationRuns] = useState<SavedRun[]>([])
  const [apiStatus, setApiStatus] = useState<'loading' | 'connected' | 'offline'>('loading')
  const [workspaceSession, setWorkspaceSession] = useState<SessionInfo | null>(null)
  const [toast, setToast] = useState('')
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)

  const notify = (message: string) => { setToast(message); window.setTimeout(() => setToast(''), 2600) }
  const refreshDashboardRuns = async () => {
    try { setEvaluationRuns((await getEvaluationRuns()).items) }
    catch { setEvaluationRuns([]) }
  }
  useEffect(() => {
    const refreshRuns = () => { void refreshDashboardRuns() }
    window.addEventListener('retrieval-lab-runs-updated', refreshRuns)
    return () => window.removeEventListener('retrieval-lab-runs-updated', refreshRuns)
  }, [])
  const beginUpload = () => { setShowUpload(true) }
  const refreshDocuments = async () => {
    try {
      const nextDocuments = await getDocuments()
      setApiDocuments(nextDocuments)
      setApiStatus('connected')
    }
    catch { setApiStatus('offline') }
  }
  const handleUploadFiles = async (files: File[]) => {
    setUploading(true)
    try {
      const failures: string[] = []
      for (const file of files) {
        try { await uploadDocument(file) }
        catch (error) { failures.push(`${file.name}: ${error instanceof Error ? error.message : 'Upload failed.'}`) }
      }
      await refreshDocuments()
      const successCount = files.length - failures.length
      if (successCount > 0) notify(`${successCount} document${successCount === 1 ? '' : 's'} uploaded and indexed.${failures.length ? ` ${failures.length} failed.` : ''}`)
      if (failures.length) notify(failures.join(' | ').slice(0, 220))
      if (failures.length === 0) setShowUpload(false)
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Upload failed.')
    } finally { setUploading(false) }
  }
  useEffect(() => {
    void refreshDocuments(); void refreshDashboardRuns()
    void getSessionInfo().then(setWorkspaceSession).catch(() => setWorkspaceSession(null))
  }, [])
  const pageTitle: Record<Page, string> = {
    Overview: 'Retrieval Lab overview', Documents: 'Your documents',
    Compare: 'Compare retrieval strategies', Evaluations: 'Evaluation runs',
  }

  return <div className="shell">
    <aside className="sidebar">
      <div className="brand"><div className="brand-mark"><Command size={18} strokeWidth={2.4} /></div><span>retrieval<span className="brand-light">lab</span></span></div>
      <div className="workspace-select"><div className="workspace-avatar">R</div><div className="workspace-copy"><strong>Retrieval Lab</strong><small>Local workspace</small></div></div>
      <div className="nav-label">WORKSPACE</div>
      <nav>{navItems.map(item => <button key={item.label} onClick={() => setPage(item.label)} className={`nav-item ${page === item.label ? 'active' : ''}`}><item.icon size={17} /><span>{item.label}</span>{item.label === 'Evaluations' && evaluationRuns.length > 0 && <span className="nav-count">{evaluationRuns.length}</span>}</button>)}</nav>
      <div className="sidebar-spacer" />
      <div className="sidebar-card"><div className="sidebar-card-icon"><Sparkles size={16} /></div><strong>Make your first benchmark</strong><p>Compare retrieval methods against questions you care about.</p><button onClick={() => setPage('Evaluations')}>Create evaluation <ArrowRight size={14} /></button></div>
      <div className="profile"><div className="profile-avatar">RL</div><div><strong>Retrieval Lab</strong><small>Local project</small></div></div>
    </aside>

    <main className="main-area">
      <header className="topbar"><div className="breadcrumbs"><span>Retrieval Lab</span><span className="crumb-slash">/</span><strong>{page}</strong></div><div className="top-actions"><div className="workspace-retention" title="Temporary documents and results are isolated to this browser and automatically deleted after the retention period."><ShieldCheck size={13}/>{workspaceSession?.authenticated ? 'Saved workspace' : workspaceSession ? `Temporary · ${workspaceSession.workspace_expires_in_hours}h` : 'Starting private workspace'}</div>{workspaceSession?.sign_in_available && !workspaceSession.authenticated && <button className="save-workspace-button" onClick={signInToSave}>Sign in to save</button>}{workspaceSession?.authenticated && <button className="save-workspace-button" onClick={() => void signOut()}>Sign out</button>}<div className={`connected-pill ${apiStatus === 'offline' ? 'offline' : ''}`}><span /> {apiStatus === 'connected' ? 'API connected' : apiStatus === 'loading' ? 'Connecting…' : 'API unavailable'}</div></div></header>
      <div className="page-wrap">
        <div className="page-heading"><div><div className="eyebrow">RETRIEVAL WORKSPACE</div><h1>{pageTitle[page]}<span className="wave">{page === 'Overview' ? ' ✦' : ''}</span></h1><p>{page === 'Overview' ? 'Here’s what’s happening in your retrieval workspace.' : page === 'Documents' ? 'Manage the knowledge sources behind your experiments.' : page === 'Compare' ? 'Run the same question through every retriever and compare the evidence.' : 'Measure retrieval quality against your labeled evidence.'}</p></div>{page === 'Documents' ? <button className="button primary" onClick={beginUpload}><Plus size={16} /> Add documents</button> : page === 'Evaluations' ? <button className="button primary" onClick={() => document.querySelector<HTMLInputElement>('.benchmark-builder input')?.focus()}><Plus size={16} /> New evaluation</button> : page === 'Compare' ? <div className={`connected-pill ${apiStatus === 'offline' ? 'offline' : ''}`}><span /> {apiStatus === 'connected' ? 'API connected' : apiStatus === 'loading' ? 'Connecting…' : 'API unavailable'}</div> : <button className="button secondary" onClick={() => setPage('Compare')}><FlaskConical size={16} /> Compare retrievers</button>}</div>

        {page === 'Overview' && <Overview documents={apiDocuments} runs={evaluationRuns} onPage={setPage} onUpload={beginUpload} />}
        {page === 'Documents' && <DocumentsLive documents={apiDocuments} onUpload={beginUpload} onRefresh={() => void refreshDocuments()} apiStatus={apiStatus} />}
        {page === 'Compare' && <Comparison query={query} setQuery={setQuery} documents={apiDocuments} apiStatus={apiStatus} notify={notify} />}
        {page === 'Evaluations' && <EvaluationWorkspace documents={apiDocuments} apiStatus={apiStatus} notify={notify} />}
      </div>
    </main>
    {showUpload && <UploadModal onClose={() => setShowUpload(false)} dragging={dragging} setDragging={setDragging} onUpload={handleUploadFiles} uploading={uploading} />}
    {toast && <div className="toast"><Check size={16} />{toast}</div>}
  </div>
}

function Overview({ documents, runs, onPage, onUpload }: { documents: ApiDocument[]; runs: SavedRun[]; onPage: (p: Page) => void; onUpload: () => void }) {
  const latestResults = runs[0]?.result.results ?? []
  const bestResult = [...latestResults].sort((a, b) => (b.recall_at_k['5'] ?? 0) - (a.recall_at_k['5'] ?? 0))[0]
  const formatDate = (value: string) => new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
  return <>
    <section className="stats-grid">
      <Stat label="DOCUMENTS" value={String(documents.length)} note={`${new Set(documents.map(item => item.filename.split('.').pop()?.toUpperCase())).size} file types`} icon={FileText} accent="violet" />
      <Stat label="EXTRACTED TEXT" value={documents.reduce((sum, item) => sum + item.character_count, 0).toLocaleString()} note="Characters indexed" icon={Database} accent="blue" />
      <Stat label="EVALUATION RUNS" value={String(runs.length).padStart(2, '0')} note="Saved runs" icon={Activity} accent="orange" />
      <Stat label="BEST RECALL @5" value={bestResult && bestResult.recall_at_k['5'] != null ? `${(bestResult.recall_at_k['5'] * 100).toFixed(1)}%` : '—'} note={bestResult?.strategy ?? 'Run a benchmark'} icon={Gauge} accent="green" />
    </section>
    <section className="content-grid overview-grid">
      <div className="panel recent-panel"><div className="panel-head"><div><h2>Recent documents</h2><p>Your latest knowledge sources</p></div><button className="text-button" onClick={() => onPage('Documents')}>View all <ArrowRight size={14} /></button></div><div className="table-wrap"><table><thead><tr><th>NAME</th><th>TEXT</th><th>ADDED</th><th></th></tr></thead><tbody>{documents.slice(0, 3).map(doc => <tr key={doc.id}><td><div className="doc-name"><div className="file-icon blue"><FileText size={17}/></div><div><strong>{doc.filename}</strong><small>{doc.media_type}</small></div></div></td><td className="tabular">{doc.character_count.toLocaleString()} chars</td><td className="date-cell">{formatDate(doc.uploaded_at)}</td><td><button className="icon-button" onClick={() => onPage('Documents')}><ArrowUpRight size={15}/></button></td></tr>)}</tbody></table>{documents.length === 0 && <div className="empty-filter">Upload a document to start your workspace.</div>}</div><button className="panel-bottom-link" onClick={() => onPage('Documents')}>Browse document library <ArrowRight size={14} /></button></div>
      <div className="panel runs-panel"><div className="panel-head"><div><h2>Latest benchmark</h2><p>{runs[0] ? `${runs[0].result.case_count} labeled questions · ${new Date(runs[0].created_at).toLocaleString()}` : "Run a benchmark to compare actual retrieval quality."}</p></div><button className="select-compact" onClick={() => onPage("Evaluations")}>View runs <ArrowRight size={13}/></button></div>{latestResults.length ? <div className="table-wrap"><table><thead><tr><th>STRATEGY</th><th>RECALL@5</th><th>MRR</th><th>NDCG@5</th><th>LATENCY</th></tr></thead><tbody>{latestResults.map(result => <tr key={result.strategy}><td><strong>{result.strategy}</strong></td><td>{((result.recall_at_k["5"] ?? 0) * 100).toFixed(1)}%</td><td>{result.mrr.toFixed(3)}</td><td>{(result.ndcg_at_k["5"] ?? 0).toFixed(3)}</td><td>{result.latency_ms_mean.toFixed(1)} ms</td></tr>)}</tbody></table></div> : <div className="history-empty">No benchmark results yet.</div>}<button className="panel-bottom-link" onClick={() => onPage("Evaluations")}>Open evaluation workspace <ArrowRight size={14}/></button></div>
    </section>
    <section className="bottom-grid"><div className="panel quick-panel"><div className="panel-head"><div><h2>Quick start</h2><p>Pick up where you left off</p></div></div><div className="quick-actions"><button onClick={onUpload}><div className="quick-icon violet-icon"><UploadCloud size={18} /></div><div><strong>Upload documents</strong><small>Add PDFs, Word docs, or Markdown</small></div><ArrowRight size={16} /></button><button onClick={() => onPage('Compare')}><div className="quick-icon blue-icon"><Search size={18} /></div><div><strong>Compare retrieval strategies</strong><small>Run one query through all methods</small></div><ArrowRight size={16} /></button><button onClick={() => onPage('Evaluations')}><div className="quick-icon orange-icon"><Gauge size={18} /></div><div><strong>Run an evaluation</strong><small>Compare benchmark metrics</small></div><ArrowRight size={16} /></button></div></div><div className="tip-card"><div className="tip-spark"><Sparkles size={17} /></div><div className="tip-overline">A NOTE ON YOUR RESULTS</div><h3>Compare methods on the same query</h3><p>Keep the question and document set fixed to see how each retrieval strategy ranks its evidence.</p><button onClick={() => onPage('Compare')}>Open comparison <ArrowUpRight size={15} /></button><div className="tip-orb orb-one"/><div className="tip-orb orb-two"/></div></section>
  </>
}

function Stat({ label, value, note, icon: Icon, accent }: { label: string; value: string; note: React.ReactNode; icon: typeof Gauge; accent: string }) {
  return <div className="stat-card"><div className="stat-top"><span>{label}</span><div className={`stat-icon ${accent}`}><Icon size={17} /></div></div><div className="stat-value">{value}</div><div className="stat-note">{note}</div></div>
}

function DocumentsLive({ documents, onUpload, onRefresh, apiStatus }: { documents: ApiDocument[]; onUpload: () => void; onRefresh: () => void; apiStatus: 'loading' | 'connected' | 'offline' }) {
  const [filter, setFilter] = useState('All files')
  const [searchText, setSearchText] = useState('')
  const shown = documents.filter(doc => {
    const rawExtension = doc.filename.split('.').pop()?.toUpperCase() ?? ''
    const ext = rawExtension === 'MARKDOWN' ? 'MD' : rawExtension
    return (filter === 'All files' || ext === filter) && doc.filename.toLowerCase().includes(searchText.toLowerCase())
  })
  const formatSize = (bytes: number) => bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return <><div className="doc-toolbar"><div className="filter-tabs">{['All files', 'PDF', 'DOCX', 'MD'].map(tab => <button onClick={() => setFilter(tab)} className={filter === tab ? 'selected' : ''} key={tab}>{tab}{tab === 'All files' && <span>{documents.length}</span>}</button>)}</div><div className="toolbar-right"><label className="search-box"><Search size={15}/><input value={searchText} onChange={e => setSearchText(e.target.value)} placeholder="Search documents..."/></label><button className="icon-button filter-button" title="Refresh documents" onClick={onRefresh}><Settings2 size={17}/></button></div></div><div className="panel docs-panel"><div className="table-wrap"><table><thead><tr><th>DOCUMENT</th><th>TYPE</th><th>SIZE</th><th>EXTRACTED TEXT</th><th>DATE ADDED</th></tr></thead><tbody>{shown.map(doc => { const extension = doc.filename.split('.').pop()?.toUpperCase() ?? 'FILE'; const color = extension === 'PDF' ? 'blue' : extension === 'DOCX' ? 'purple' : 'green'; return <tr key={doc.id}><td><div className="doc-name"><div className={`file-icon ${color}`}><FileText size={17}/></div><div><strong>{doc.filename}</strong><small>{doc.id.slice(0, 8)}…</small></div></div></td><td><span className="type-pill">{extension}</span></td><td className="tabular">{formatSize(doc.size_bytes)}</td><td className="tabular">{doc.character_count.toLocaleString()} chars</td><td className="date-cell">{new Date(doc.uploaded_at).toLocaleString()}</td></tr> })}</tbody></table>{shown.length === 0 && <div className="empty-filter">{apiStatus === 'offline' ? 'Backend is unavailable. Start the API to load documents.' : apiStatus === 'loading' ? 'Loading documents…' : 'No matching documents. Upload a file to get started.'}</div>}</div><div className="docs-footer"><span>Showing <strong>{shown.length}</strong> of <strong>{documents.length}</strong> documents</span><button className="button primary" onClick={onUpload}><Plus size={14}/> Add documents</button></div></div><div className="storage-note"><ShieldCheck size={16}/><span>Documents are stored by the connected Retrieval Lab API.</span></div></>
}

function Comparison({ query, setQuery, documents, apiStatus, notify }: { query: string; setQuery: (s: string) => void; documents: ApiDocument[]; apiStatus: 'loading' | 'connected' | 'offline'; notify: (s: string) => void }) {
  const [mode, setMode] = useState<'evidence' | 'answers'>('evidence')
  const [documentId, setDocumentId] = useState('all')
  const [topK, setTopK] = useState(5)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [runs, setRuns] = useState<Record<string, { evidence: Evidence[]; elapsed: number }>>({})
  const [completedQuery, setCompletedQuery] = useState('')
  if (mode === 'answers') return <AnswerComparison query={query} setQuery={setQuery} documents={documents} documentId={documentId} setDocumentId={setDocumentId} topK={topK} setTopK={setTopK} apiStatus={apiStatus} notify={notify} onBack={() => setMode('evidence')} />
  const strategies = [
    { id: 'keyword', title: 'Keyword search', subtitle: 'BM25 · lexical matching', color: 'keyword' },
    { id: 'vector', title: 'Vector search', subtitle: 'Dense · semantic similarity', color: 'vector' },
    { id: 'hybrid', title: 'Hybrid search', subtitle: 'BM25 + vector · RRF fusion', color: 'hybrid' },
  ]
  const runComparison = async () => {
    const cleanQuery = query.trim()
    if (!cleanQuery) { setError('Enter a question to compare retrieval strategies.'); return }
    if (apiStatus !== 'connected') { setError('The backend API is unavailable. Start the backend and retry.'); return }
    setLoading(true); setError(''); setRuns({})
    const selected = documentId === 'all' ? undefined : [documentId]
    const responses = await Promise.allSettled(strategies.map(async method => {
      const started = performance.now()
      const result = await search(cleanQuery, method.id, selected, topK)
      return { id: method.id, evidence: result.results, elapsed: performance.now() - started }
    }))
    const next: Record<string, { evidence: Evidence[]; elapsed: number }> = {}
    const failures: string[] = []
    responses.forEach((response, index) => {
      if (response.status === 'fulfilled') next[response.value.id] = { evidence: response.value.evidence, elapsed: response.value.elapsed }
      else failures.push(`${strategies[index].title}: ${response.reason instanceof Error ? response.reason.message : 'request failed'}`)
    })
    setRuns(next); setCompletedQuery(cleanQuery); setLoading(false)
    if (failures.length) setError(failures.join(' · '))
    if (Object.keys(next).length === strategies.length) notify('All three strategies finished for the same query.')
  }
  const bestLatency = Object.values(runs).length ? Math.min(...Object.values(runs).map(run => run.elapsed)) : 0
  return <div className="compare-page">
    <div className="compare-mode-switch"><button className="selected" onClick={() => setMode('evidence')}><Search size={14}/> Evidence ranking</button><button onClick={() => setMode('answers')}><Sparkles size={14}/> Generated answers</button></div>
    <div className="panel compare-query-panel"><div className="compare-query-top"><div><div className="small-overline">ONE QUESTION · THREE RETRIEVERS</div><p>Same query, same source documents, side-by-side ranked evidence.</p></div><span className="same-input-badge"><Check size={13}/> Fixed inputs</span></div><textarea value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') void runComparison() }} placeholder="Ask a question about your documents…" rows={2}/><div className="compare-controls"><label><span>DOCUMENT SET</span><select value={documentId} onChange={event => setDocumentId(event.target.value)}><option value="all">All uploaded documents ({documents.length})</option>{documents.map(document => <option value={document.id} key={document.id}>{document.filename}</option>)}</select></label><label className="topk-control"><span>RESULTS PER STRATEGY</span><select value={topK} onChange={event => setTopK(Number(event.target.value))}><option value={3}>Top 3</option><option value={5}>Top 5</option><option value={10}>Top 10</option></select></label><button className="button primary compare-run" onClick={() => void runComparison()} disabled={loading || apiStatus !== 'connected'}>{loading ? <><span className="spinner"/> Running 3 searches…</> : <><FlaskConical size={15}/> Compare all 3</>}</button></div>{error && <div className="compare-error"><CircleHelp size={14}/>{error}</div>}{apiStatus === 'connected' && documents.length === 0 && <div className="compare-empty-note">No documents uploaded yet. Add a PDF, DOCX, or Markdown file to start comparing.</div>}</div>
    <div className="comparison-section-head"><div><h2>{runs.hybrid || runs.vector || runs.keyword ? 'Head-to-head results' : 'Your comparison will appear here'}</h2><p>{completedQuery ? <>Query: <strong>“{completedQuery}”</strong></> : 'Run a query once to see how every retriever ranks the evidence.'}</p></div>{Object.keys(runs).length > 0 && <button className="button secondary" onClick={() => { setRuns({}); setCompletedQuery('') }}><X size={14}/> Clear results</button>}</div>
    {!Object.keys(runs).length && !loading ? <div className="compare-empty panel"><div className="compare-empty-graphic"><div className="empty-node node-left"><Search size={17}/></div><div className="empty-lines"><i/><i/><i/></div><div className="empty-node node-center"><Database size={18}/></div><div className="empty-lines"><i/><i/><i/></div><div className="empty-stack"><span/><span/><span/></div></div><h3>One query. Three perspectives.</h3><p>Keyword catches exact terms. Vector finds related meaning. Hybrid blends both. Compare their evidence on the same question and document set.</p><div className="empty-methods"><span><i className="strategy-dot keyword-dot"/> Keyword</span><span><i className="strategy-dot vector-dot"/> Vector</span><span><i className="strategy-dot hybrid-dot"/> Hybrid</span></div></div> : <div className="compare-columns">{strategies.map(method => { const run = runs[method.id]; return <section className={`panel compare-card ${method.color}`} key={method.id}><div className="compare-card-head"><div className="compare-title"><i className={`strategy-dot ${method.color}-dot`}/><div><h3>{method.title}</h3><p>{method.subtitle}</p></div></div><span className={`method-tag ${method.color}`}>{method.id === 'hybrid' ? 'FUSED' : method.id.toUpperCase()}</span></div>{loading && !run ? <div className="compare-loading"><span className="spinner"/>Searching documents…</div> : run ? <><div className="compare-kpis"><div><small>ROUND TRIP</small><strong>{run.elapsed < 1000 ? `${Math.round(run.elapsed)} ms` : `${(run.elapsed / 1000).toFixed(2)} s`}</strong>{run.elapsed === bestLatency && <em>FASTEST</em>}</div><div><small>RESULTS</small><strong>{run.evidence.length}<span> / {topK}</span></strong></div></div><div className="ranked-evidence">{run.evidence.length ? run.evidence.map((item, index) => <article className="ranked-item" key={`${item.document_id}-${item.chunk_index}`}><div className="ranked-item-top"><span className="rank-number">{String(index + 1).padStart(2, '0')}</span><div className="ranked-doc"><FileText size={14}/><strong title={item.filename}>{item.filename}</strong></div><span className="rank-score">{item.score.toFixed(3)}</span></div>{(item.section_path.length > 0 || item.source_pages.length > 0) && <div className="rank-section">{[item.section_path.join(' / '), item.source_pages.length ? `Page${item.source_pages.length > 1 ? 's' : ''} ${item.source_pages.join(', ')}` : ''].filter(Boolean).join(' · ')}</div>}<p>{item.text}</p><div className="ranked-item-foot"><span>Chunk {item.chunk_index + 1}</span><span>Chars {item.start_char}–{item.end_char}</span></div></article>) : <div className="no-evidence"><Search size={17}/> No matching passages found for this query.</div>}</div></> : <div className="compare-pending"><div className="pending-icon"><Clock3 size={17}/></div><strong>Waiting to run</strong><span>This strategy will receive the same query and document selection.</span></div>}</section> })}</div>}
    <div className="fairness-note"><ShieldCheck size={15}/><span>Fair comparison: the query, document selection, chunking settings, and result count are identical across all strategies.</span></div>
  </div>
}

function AnswerComparison({ query, setQuery, documents, documentId, setDocumentId, topK, setTopK, apiStatus, notify, onBack }: { query: string; setQuery: (s: string) => void; documents: ApiDocument[]; documentId: string; setDocumentId: (id: string) => void; topK: number; setTopK: (k: number) => void; apiStatus: 'loading' | 'connected' | 'offline'; notify: (s: string) => void; onBack: () => void }) {
  const [answers, setAnswers] = useState<Record<string, { result: GeneratedAnswer; elapsed: number }>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const strategies = [{ id: 'keyword', label: 'Keyword / BM25' }, { id: 'vector', label: 'Vector' }, { id: 'hybrid', label: 'Hybrid' }]
  const run = async () => {
    if (!query.trim()) { setError('Enter a question to compare answers.'); return }
    if (apiStatus !== 'connected') { setError('Backend API is unavailable.'); return }
    setLoading(true); setError(''); setAnswers({})
    const ids = documentId === 'all' ? undefined : [documentId]
    const responses = await Promise.allSettled(strategies.map(async strategy => {
      const start = performance.now()
      const result = await generateAnswer(query.trim(), strategy.id, ids, topK)
      return { strategy: strategy.id, result, elapsed: performance.now() - start }
    }))
    const next: typeof answers = {}
    const failures: string[] = []
    responses.forEach((response, index) => {
      if (response.status === 'fulfilled') next[response.value.strategy] = { result: response.value.result, elapsed: response.value.elapsed }
      else failures.push(`${strategies[index].label}: ${response.reason instanceof Error ? response.reason.message : 'request failed'}`)
    })
    setAnswers(next); setError(failures.join(' · ')); setLoading(false)
    if (Object.keys(next).length === strategies.length) notify('Three generated answers compared using the same inputs.')
  }
  return <div className="compare-page">
    <div className="compare-mode-switch"><button onClick={onBack}><Search size={14}/> Evidence ranking</button><button className="selected"><Sparkles size={14}/> Generated answers</button></div>
    <div className="panel compare-query-panel"><div className="compare-query-top"><div><div className="small-overline">SAME QUESTION · THREE GROUNDED ANSWERS</div><p>Each retriever supplies its own evidence to the same generation model.</p></div><span className="same-input-badge"><Check size={13}/> Controlled comparison</span></div><textarea value={query} onChange={event => setQuery(event.target.value)} onKeyDown={event => { if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') void run() }} rows={2} placeholder="Ask one question to compare three grounded answers…"/><div className="compare-controls"><label><span>DOCUMENT SET</span><select value={documentId} onChange={event => setDocumentId(event.target.value)}><option value="all">All uploaded documents ({documents.length})</option>{documents.map(document => <option key={document.id} value={document.id}>{document.filename}</option>)}</select></label><label className="topk-control"><span>EVIDENCE PER ANSWER</span><select value={topK} onChange={event => setTopK(Number(event.target.value))}><option value={3}>Top 3</option><option value={5}>Top 5</option><option value={10}>Top 10</option></select></label><button className="button primary compare-run" disabled={loading || apiStatus !== 'connected'} onClick={() => void run()}>{loading ? <><span className="spinner"/> Generating 3 answers…</> : <><Sparkles size={15}/> Compare answers</>}</button></div>{error && <div className="compare-error"><CircleHelp size={14}/>{error}</div>}</div>
    <div className="comparison-section-head"><div><h2>Generated answer comparison</h2><p>{Object.keys(answers).length ? <>Question: <strong>“{query}”</strong></> : 'The same model answers from evidence retrieved by each strategy.'}</p></div></div>
    {Object.keys(answers).length === 0 ? <div className="compare-empty panel"><div className="compare-empty-graphic"><div className="empty-node node-left"><Sparkles size={17}/></div><div className="empty-lines"><i/><i/><i/></div><div className="empty-node node-center"><Database size={18}/></div></div><h3>Compare answers and their citations</h3><p>Run all three retrieval paths with one generation model. Inspect each answer, latency, citation verification, and retrieved evidence coverage.</p></div> : <div className="compare-columns answer-columns">{strategies.map(strategy => { const run = answers[strategy.id]; return <section className="panel compare-card" key={strategy.id}><div className="compare-card-head"><div className="compare-title"><i className={`strategy-dot ${strategy.id}-dot`}/><div><h3>{strategy.label}</h3><p>{run ? run.result.model : 'No result'}</p></div></div></div>{!run ? <div className="compare-loading">No answer returned.</div> : <><div className="answer-compare-kpis"><div><small>TOTAL TIME</small><strong>{(run.elapsed / 1000).toFixed(2)}s</strong></div><div><small>CITATION PRECISION</small><strong>{(run.result.citation_precision * 100).toFixed(0)}%</strong></div><div><small>EVIDENCE COVERAGE</small><strong>{(run.result.evidence_coverage * 100).toFixed(0)}%</strong></div><div><small>FAITHFULNESS</small><strong>{run.result.faithfulness_score == null ? '—' : `${(run.result.faithfulness_score * 100).toFixed(0)}%`}</strong></div></div><div className="answer-compare-body"><div className="answer-compare-copy">{run.result.answer}</div>{run.result.faithfulness_claims?.length ? <div className="faithfulness-claims"><div className="answer-citations-title">CLAIM CHECK · {run.result.faithfulness_judge_model}</div>{run.result.faithfulness_claims.map((claim, index) => <div className="faithfulness-claim" key={`${index}-${claim.claim}`}><span className={claim.supported ? 'claim-supported' : 'claim-unsupported'}>{claim.supported ? 'Supported' : 'Unsupported'}</span><span>{claim.claim}</span></div>)}</div> : null}<div className="answer-token-row"><span><Clock3 size={12}/> Retrieval {(run.result.retrieval_latency_ms / 1000).toFixed(2)}s</span><span><Activity size={12}/> Generation {(run.result.generation_latency_ms / 1000).toFixed(2)}s</span>{run.result.output_tokens != null && <span>{run.result.output_tokens} output tokens</span>}</div><div className="answer-citations-title">CITATIONS · {run.result.citations.length}</div>{run.result.citations.map((citation, index) => <div className="answer-citation" key={`${citation.document_id}-${citation.chunk_index}-${index}`}><div><FileText size={12}/><strong>{citation.filename}{citation.source_pages?.length ? ` · p. ${citation.source_pages.join(', ')}` : ''}</strong><span className={citation.verified ? 'citation-verified' : 'citation-unverified'}>{citation.verified ? 'Verified' : 'Unverified'}</span></div><blockquote>“{citation.quote}”</blockquote></div>)}{run.result.citations.length === 0 && <div className="no-evidence">No citations returned.</div>}</div></>}</section> })}</div>}
    <div className="fairness-note"><ShieldCheck size={15}/><span>Same question, document set, top‑k, and generation model across all three strategies.</span></div>
  </div>
}

function EvaluationWorkspace({ documents, apiStatus, notify }: { documents: ApiDocument[]; apiStatus: 'loading' | 'connected' | 'offline'; notify: (s: string) => void }) {
  const [benchmarks, setBenchmarks] = useState<Benchmark[]>([])
  const [runs, setRuns] = useState<SavedRun[]>([])
  const [activeBenchmark, setActiveBenchmark] = useState('')
  const [activeRun, setActiveRun] = useState<SavedRun | null>(null)
  const [name, setName] = useState('My retrieval benchmark')
  const [queryText, setQueryText] = useState('')
  const [documentId, setDocumentId] = useState('')
  const [documentText, setDocumentText] = useState('')
  const [selection, setSelection] = useState<{ start: number; end: number; quote: string } | null>(null)
  const [cases, setCases] = useState<{ id: string; query: string; relevant_passages: { document_id: string; start_char: number; end_char: number }[]; quote: string }[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const refresh = async () => {
    try { const [savedBenchmarks, savedRunList] = await Promise.all([getBenchmarks(), getEvaluationRuns()]); setBenchmarks(savedBenchmarks); setRuns(savedRunList.items) }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not load evaluation history.') }
  }
  useEffect(() => { if (apiStatus === 'connected') void refresh() }, [apiStatus])
  const loadDocument = async (id: string) => {
    setDocumentId(id); setDocumentText(''); setSelection(null)
    if (!id) return
    try { setDocumentText((await getDocumentDetails(id)).text) }
    catch (reason) { setError(reason instanceof Error ? reason.message : 'Could not load document text.') }
  }
  const addCase = () => {
    if (!queryText.trim() || !documentId || !selection) { setError('Enter a question, choose a document, then select the relevant passage in its text.'); return }
    const nextId = `case-${crypto.randomUUID()}`
    setCases([...cases, { id: nextId, query: queryText.trim(), relevant_passages: [{ document_id: documentId, start_char: selection.start, end_char: selection.end }], quote: selection.quote }])
    setQueryText(''); setSelection(null); setError('')
  }
  const createAndRun = async () => {
    if (cases.length === 0) { setError('Add at least one labeled question before running the benchmark.'); return }
    setBusy(true); setError('')
    let createdBenchmark: Benchmark | null = null
    try {
      const benchmark = await createBenchmark({ name, strategies: ['keyword', 'vector', 'hybrid'], cutoffs: [1, 3, 5], cases: cases.map(({ id, query, relevant_passages }) => ({ id, query, relevant_passages })) })
      createdBenchmark = benchmark
      setActiveBenchmark(benchmark.id)
      await refresh()
      const result = await runSavedBenchmark(benchmark.id)
      const latestRuns = await getEvaluationRuns()
      const nextRun = latestRuns.items.find(item => item.id === result.run_id)
      setRuns(latestRuns.items)
      window.dispatchEvent(new Event('retrieval-lab-runs-updated'))
      if (nextRun) setActiveRun(nextRun)
      notify('Benchmark saved and all three strategies evaluated.')
    } catch (reason) {
      if (createdBenchmark) {
        await refresh()
        const detail = reason instanceof Error ? reason.message : 'Unknown run error.'
        setError(`Benchmark “${createdBenchmark.name}” was saved, but its run failed: ${detail}`)
      } else setError(reason instanceof Error ? reason.message : 'Could not save benchmark.')
    }
    finally { setBusy(false) }
  }
  const runBenchmark = async (benchmarkId: string) => {
    setBusy(true); setError('')
    try {
      const result = await runSavedBenchmark(benchmarkId)
      const updated = await getEvaluationRuns(); setRuns(updated.items); setActiveBenchmark(benchmarkId)
      window.dispatchEvent(new Event('retrieval-lab-runs-updated'))
      setActiveRun(updated.items.find(item => item.id === result.run_id) ?? null)
      notify('Saved benchmark completed.')
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Benchmark run failed.') }
    finally { setBusy(false) }
  }
  const chosen = benchmarks.find(item => item.id === activeBenchmark)
  return <div className="evaluation-workspace">
    {apiStatus !== 'connected' && <div className="compare-error"><CircleHelp size={14}/>{apiStatus === 'loading' ? 'Connecting to backend…' : 'Backend unavailable. Start the API to create benchmarks and load saved runs.'}</div>}
    <div className="evaluation-live-grid"><section className="panel benchmark-builder"><div className="panel-head"><div><h2>Build a benchmark</h2><p>Label the passage that should answer each question.</p></div><BookOpen size={17} className="subtle-icon"/></div><div className="builder-form"><label>BENCHMARK NAME<input value={name} onChange={event => setName(event.target.value)} placeholder="e.g. Product support questions"/></label><label>QUESTION<textarea rows={2} value={queryText} onChange={event => setQueryText(event.target.value)} placeholder="Ask a question your documents can answer"/></label><label>DOCUMENT<select value={documentId} onChange={event => void loadDocument(event.target.value)}><option value="">Choose a document…</option>{documents.map(document => <option key={document.id} value={document.id}>{document.filename}</option>)}</select></label>{documentText && <><div className="passage-help">Select the relevant answer passage in the text below. Character offsets are captured for repeatable scoring.</div><textarea className="source-text-select" value={documentText} readOnly onSelect={event => { const target = event.currentTarget; if (target.selectionEnd > target.selectionStart) setSelection({ start: target.selectionStart, end: target.selectionEnd, quote: target.value.slice(target.selectionStart, target.selectionEnd) }) }}/>{selection && <div className="selected-span"><Check size={13}/> Selected {selection.end - selection.start} characters · offsets {selection.start}–{selection.end}</div>}</>}
      {cases.length > 0 && <div className="labeled-cases"><div className="labeled-cases-head">LABELED QUESTIONS <span>{cases.length}</span></div>{cases.map((item, index) => <div key={item.id} className="labeled-case"><span>{index + 1}</span><div><strong>{item.query}</strong><small>{item.quote.slice(0, 100)}{item.quote.length > 100 ? '…' : ''}</small></div><button className="icon-button" onClick={() => setCases(cases.filter(entry => entry.id !== item.id))}><X size={14}/></button></div>)}</div>}
      {error && <div className="compare-error"><CircleHelp size={14}/>{error}</div>}
      <div className="builder-actions"><button className="button secondary" onClick={addCase}><Plus size={14}/> Add labeled question</button><button className="button primary" disabled={busy || cases.length === 0 || apiStatus !== 'connected'} onClick={() => void createAndRun()}>{busy ? <><span className="spinner"/> Running…</> : <><FlaskConical size={14}/> Save & run benchmark</>}</button></div></div></section>
      <section className="panel saved-benchmarks"><div className="panel-head"><div><h2>Saved benchmarks</h2><p>Reusable labeled question sets</p></div><span className="saved-count">{benchmarks.length}</span></div>{benchmarks.length ? benchmarks.map(benchmark => <div key={benchmark.id} className={`saved-benchmark ${activeBenchmark === benchmark.id ? 'active' : ''}`}><button className="benchmark-open" onClick={() => { setActiveBenchmark(benchmark.id); setActiveRun(null) }}><div className="benchmark-icon"><BookOpen size={16}/></div><div><strong>{benchmark.name}</strong><small>{benchmark.cases.length} questions · {new Date(benchmark.created_at).toLocaleDateString()}</small></div></button><button className="run-saved-button" disabled={busy} onClick={() => { setActiveBenchmark(benchmark.id); void runBenchmark(benchmark.id) }}><FlaskConical size={13}/> Run</button></div>) : <div className="history-empty">No saved benchmarks yet. Add labeled questions to create your first set.</div>}</section></div>
    <section className="panel run-history"><div className="panel-head"><div><h2>Evaluation run history</h2><p>{chosen ? `Selected benchmark: ${chosen.name}` : 'Runs are saved automatically and can be reopened here.'}</p></div><span className="saved-count">{runs.length}</span></div>{runs.length ? <div className="table-wrap"><table><thead><tr><th>RUN</th><th>BENCHMARK</th><th>QUESTIONS</th><th>BEST MRR</th><th>BEST RECALL@5</th><th>COMPLETED</th></tr></thead><tbody>{runs.map(run => { const best = [...run.result.results].sort((a,b) => b.mrr - a.mrr)[0]; const recall = Math.max(...run.result.results.map(item => item.recall_at_k['5'] ?? 0)); return <tr key={run.id} className="history-row" onClick={() => { setActiveRun(run); setActiveBenchmark(run.benchmark_id ?? '') }}><td><code>{run.id.slice(0, 8)}</code></td><td>{benchmarks.find(item => item.id === run.benchmark_id)?.name ?? 'Ad hoc evaluation'}</td><td>{run.result.case_count}</td><td>{best ? best.mrr.toFixed(3) : '—'}</td><td>{(recall * 100).toFixed(1)}%</td><td>{new Date(run.created_at).toLocaleString()}</td></tr> })}</tbody></table></div> : <div className="history-empty">No runs recorded yet.</div>}</section>
    {activeRun && <section className="panel live-results"><div className="panel-head"><div><h2>Results · {activeRun.id.slice(0, 8)}</h2><p>{activeRun.result.case_count} labeled questions · {new Date(activeRun.created_at).toLocaleString()}</p></div><span className="type-pill">Recall@k · MRR · nDCG · Latency</span></div><div className="table-wrap"><table><thead><tr><th>STRATEGY</th><th>RECALL@5</th><th>PRECISION@5</th><th>MRR</th><th>NDCG@5</th><th>AVG LATENCY</th></tr></thead><tbody>{activeRun.result.results.map(result => <tr key={result.strategy}><td><strong>{result.strategy}</strong></td><td>{((result.recall_at_k['5'] ?? 0) * 100).toFixed(1)}%</td><td>{((result.precision_at_k['5'] ?? 0) * 100).toFixed(1)}%</td><td>{result.mrr.toFixed(3)}</td><td>{(result.ndcg_at_k['5'] ?? 0).toFixed(3)}</td><td>{result.latency_ms_mean.toFixed(1)} ms</td></tr>)}</tbody></table></div></section>}
  </div>
}

function UploadModal({ onClose, dragging, setDragging, onUpload, uploading }: { onClose: () => void; dragging: boolean; setDragging: (value: boolean) => void; onUpload: (files: File[]) => Promise<void>; uploading: boolean }) {
  const [files, setFiles] = useState<File[]>([])
  const addFiles = (incoming: FileList | null) => {
    if (incoming) setFiles(current => [...current, ...Array.from(incoming)])
  }
  return <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget && !uploading) onClose() }}>
    <div className="upload-modal"><div className="modal-head"><div><h2>Add documents</h2><p>Upload files to your Retrieval Lab workspace.</p></div><button className="icon-button" disabled={uploading} onClick={onClose}><X size={18}/></button></div>
      <label className={`dropzone ${dragging ? 'dragging' : ''}`} onDragOver={event => { event.preventDefault(); setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); addFiles(event.dataTransfer.files) }}><input type="file" multiple accept=".pdf,.docx,.md,.markdown" onChange={event => { addFiles(event.target.files); event.currentTarget.value = '' }}/><div className="drop-icon"><UploadCloud size={22}/></div><strong>Drop files here or <span>browse</span></strong><small>PDF, DOCX, or Markdown · up to 20 MB each</small></label>
      {files.length > 0 && <div className="upload-file-list">{files.map((file, index) => <div key={`${file.name}-${index}`}><FileText size={16}/><span>{file.name}<small>{(file.size / 1024).toFixed(0)} KB</small></span><button disabled={uploading} onClick={() => setFiles(current => current.filter((_, itemIndex) => itemIndex !== index))}><X size={14}/></button></div>)}</div>}
      <div className="modal-foot"><span><ShieldCheck size={14}/> Files are sent to your configured Retrieval Lab API</span><div><button className="button secondary" disabled={uploading} onClick={onClose}>Cancel</button><button className="button primary" disabled={files.length === 0 || uploading} onClick={() => void onUpload(files)}>{uploading ? 'Uploading…' : `Upload ${files.length || ''} ${files.length === 1 ? 'file' : 'files'}`} <ArrowRight size={14}/></button></div></div>
    </div>
  </div>
}

export default App
