// ============================================
// CognifyOS – Page Modules (Part 2)
// ============================================

// ---- DASHBOARD ----
function DashboardPage() {
  const stats = Store.get('stats');
  const decisions = Store.get('decisions') || [];
  const sessions = Store.get('sessions') || [];
  const rd = decisions.slice(-3).reverse();
  const rs = sessions.slice(-3).reverse();
  const cl = stats.cognitiveLoad;
  const circ = 2 * Math.PI * 54;
  const off = circ - (cl / 100) * circ;
  const clr = cl > 75 ? '#f43f5e' : cl > 50 ? '#fbbf24' : cl > 25 ? '#6366f1' : '#34d399';

  // Onboarding Check
  const settings = Store.get('settings') || {};
  if (!settings.onboardingComplete) {
    requestAnimationFrame(() => {
      if (typeof showOnboarding === 'function') showOnboarding();
    });
  }

  return `<div class="page-header"><div class="page-header-left"><h1 class="page-title">Dashboard</h1><p class="page-subtitle">Your cognitive command center</p></div>
    <div class="page-header-actions"><button class="btn btn-secondary btn-sm" data-route="decision-lab">⚡ Quick Decision</button><button class="btn btn-primary btn-sm" data-route="deep-work">🎯 Start Focus</button></div></div>
    <div class="page-body">
    <div class="grid grid-4 stagger-children" style="margin-bottom:var(--space-xl);">
      <div class="card stat-card card-glow-primary animate-fade-in-up"><div class="stat-card-icon primary">🎯</div><div class="stat-card-value">${stats.totalDecisions}</div><div class="stat-card-label">Decisions Made</div></div>
      <div class="card stat-card card-glow-cyan animate-fade-in-up"><div class="stat-card-icon cyan">⏱️</div><div class="stat-card-value">${formatDuration(stats.totalFocusMinutes)}</div><div class="stat-card-label">Focus Time</div></div>
      <div class="card stat-card card-glow-emerald animate-fade-in-up"><div class="stat-card-icon emerald">📊</div><div class="stat-card-value">${stats.avgDecisionQuality}%</div><div class="stat-card-label">Decision Quality</div></div>
      <div class="card stat-card card-glow-primary animate-fade-in-up"><div class="stat-card-icon amber">🧠</div><div class="stat-card-value">${stats.activeBiases}</div><div class="stat-card-label">Active Biases</div></div>
    </div>
    <div class="grid grid-3" style="margin-bottom:var(--space-xl);">
      <div class="card card-glow-primary animate-fade-in-up"><div class="card-header"><h4>Cognitive Load</h4><span class="tag tag-${cl > 60 ? 'rose' : cl > 30 ? 'amber' : 'emerald'}">${cl > 60 ? 'High' : cl > 30 ? 'Medium' : 'Low'}</span></div>
        <div class="card-body" style="display:flex;justify-content:center;"><div class="cognitive-gauge"><svg width="140" height="140" viewBox="0 0 120 120"><circle cx="60" cy="60" r="54" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="8"/><circle cx="60" cy="60" r="54" fill="none" stroke="${clr}" stroke-width="8" stroke-dasharray="${circ}" stroke-dashoffset="${off}" stroke-linecap="round" transform="rotate(-90 60 60)" style="transition:stroke-dashoffset 1s ease;filter:drop-shadow(0 0 6px ${clr}40)"/><text x="60" y="55" text-anchor="middle" fill="${clr}" font-size="28" font-weight="700" font-family="var(--font-sans)">${cl}</text><text x="60" y="72" text-anchor="middle" fill="var(--text-tertiary)" font-size="10" font-family="var(--font-sans)">COGNITIVE LOAD</text></svg></div></div></div>
      <div class="card animate-fade-in-up"><div class="card-header"><h4>Recent Decisions</h4><button class="btn btn-ghost btn-sm" data-route="decision-lab">View All →</button></div><div class="card-body">
        ${rd.length > 0 ? rd.map(d => `<div class="recent-item"><div class="recent-item-icon" style="color:var(--accent-primary)">◈</div><div class="recent-item-content"><div class="recent-item-title">${d.title || 'Untitled'}</div><div class="recent-item-meta">${formatRelativeTime(d.createdAt)} · ${d.criteria?.length || 0} criteria</div></div><span class="tag tag-${d.status === 'completed' ? 'emerald' : 'primary'}">${d.status}</span></div>`).join('') : '<div class="empty-state" style="padding:var(--space-lg) 0;"><div class="empty-state-icon" style="font-size:32px;">🎯</div><p class="empty-state-desc">No decisions yet</p></div>'}</div></div>
      <div class="card animate-fade-in-up"><div class="card-header"><h4>Focus Sessions</h4><button class="btn btn-ghost btn-sm" data-route="deep-work">View All →</button></div><div class="card-body">
        ${rs.length > 0 ? rs.map(s => `<div class="recent-item"><div class="recent-item-icon" style="color:var(--accent-cyan)">◉</div><div class="recent-item-content"><div class="recent-item-title">${s.tag || 'Focus Session'}</div><div class="recent-item-meta">${formatDuration(s.duration || 0)} · ${formatRelativeTime(s.startTime)}</div></div><span class="tag tag-cyan">${s.energy || '—'}/10</span></div>`).join('') : '<div class="empty-state" style="padding:var(--space-lg) 0;"><div class="empty-state-icon" style="font-size:32px;">⏱️</div><p class="empty-state-desc">No sessions yet</p></div>'}</div></div>
    </div>
    <div class="card animate-fade-in-up"><div class="card-header"><h4>Quick Actions</h4></div><div class="card-body"><div class="quick-actions-grid">
      <button class="quick-action-btn" data-route="decision-lab"><span class="quick-action-icon" style="background:rgba(99,102,241,0.12);color:var(--accent-primary);">⚖️</span><span class="quick-action-label">New Decision</span><span class="quick-action-shortcut">D</span></button>
      <button class="quick-action-btn" data-route="deep-work"><span class="quick-action-icon" style="background:rgba(34,211,238,0.12);color:var(--accent-cyan);">🎯</span><span class="quick-action-label">Focus Session</span><span class="quick-action-shortcut">F</span></button>
      <button class="quick-action-btn" data-route="thought-graph"><span class="quick-action-icon" style="background:rgba(52,211,153,0.12);color:var(--accent-emerald);">🕸️</span><span class="quick-action-label">Thought Map</span><span class="quick-action-shortcut">T</span></button>
      <button class="quick-action-btn" data-route="insights"><span class="quick-action-icon" style="background:rgba(251,191,36,0.12);color:var(--accent-amber);">📊</span><span class="quick-action-label">View Insights</span><span class="quick-action-shortcut">I</span></button>
    </div></div></div></div>`;
}

// ---- DECISION LAB ----
let currentDecision = null;
function createEmptyDecision() {
  return { id: gid(), title: '', description: '', deadline: '', status: 'active', criteria: [], options: [], scores: {}, notes: '', qualityScore: 0, aiInsights: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
}
function calcScores(decision) {
  if (!decision.criteria.length || !decision.options.length) return {};
  const tw = decision.criteria.reduce((s, c) => s + c.weight, 0); const r = {};
  decision.options.forEach(o => { let ws = 0; decision.criteria.forEach(c => { ws += (c.weight / tw) * (decision.scores[`${o.id}_${c.id}`] || 0); }); r[o.id] = Math.round(ws * 10) / 10; });
  return r;
}
function renderRadar(d, scores) {
  const cr = d.criteria; if (cr.length < 3) return '<p style="color:var(--text-tertiary);text-align:center;padding:20px;">Add 3+ criteria for radar</p>';
  const cx = 150, cy = 150, r = 110, n = cr.length, as = 2 * Math.PI / n;
  let grid = '', axes = '', labels = '';
  for (let ring = 1; ring <= 5; ring++) { const rr = r * ring / 5; let pts = ''; for (let i = 0; i < n; i++) { const a = i * as - Math.PI / 2; pts += `${cx + rr * Math.cos(a)},${cy + rr * Math.sin(a)} `; } grid += `<polygon points="${pts}" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="1"/>`; }
  for (let i = 0; i < n; i++) { const a = i * as - Math.PI / 2; axes += `<line x1="${cx}" y1="${cy}" x2="${cx + r * Math.cos(a)}" y2="${cy + r * Math.sin(a)}" stroke="rgba(255,255,255,0.08)"/>`; const lx = cx + (r + 20) * Math.cos(a), ly = cy + (r + 20) * Math.sin(a); labels += `<text x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="middle" fill="var(--text-tertiary)" font-size="10">${cr[i].name.substring(0, 12)}</text>`; }
  const colors = ['99,102,241', '34,211,238', '52,211,153', '251,191,36', '244,63,94']; let dp = '';
  d.options.forEach((o, oi) => { let pts = ''; for (let i = 0; i < n; i++) { const a = i * as - Math.PI / 2, sc = d.scores[`${o.id}_${cr[i].id}`] || 0, rv = r * sc / 10; pts += `${cx + rv * Math.cos(a)},${cy + rv * Math.sin(a)} `; } const c = colors[oi % colors.length]; dp += `<polygon points="${pts}" fill="rgba(${c},0.15)" stroke="rgba(${c},0.8)" stroke-width="2"/>`; });
  return `<svg width="300" height="300" viewBox="0 0 300 300" style="display:block;margin:0 auto;">${grid}${axes}${dp}${labels}</svg><div class="radar-legend">${d.options.map((o, i) => `<span class="radar-legend-item"><span class="radar-legend-dot" style="background:rgba(${colors[i % colors.length]},0.8)"></span>${o.name}</span>`).join('')}</div>`;
}
function renderBarChart(d, scores) {
  if (!d.options.length) return '';
  const colors = ['var(--accent-primary)', 'var(--accent-cyan)', 'var(--accent-emerald)', 'var(--accent-amber)', 'var(--accent-rose)'];
  return `<div class="bar-chart">${d.options.map((o, i) => { const sc = scores[o.id] || 0, w = (sc / 10) * 100; return `<div class="bar-row"><span class="bar-label">${o.name}</span><div class="bar-track"><div class="bar-fill" style="width:${w}%;background:${colors[i % colors.length]};transition:width 0.6s ease;"></div></div><span class="bar-value">${sc.toFixed(1)}</span></div>`; }).join('')}</div>`;
}

function DecisionLabPage() {
  const decisions = Store.get('decisions') || [];
  return `<div class="page-header"><div class="page-header-left"><h1 class="page-title">Decision Lab</h1><p class="page-subtitle">Analyze decisions with weighted criteria scoring</p></div><div class="page-header-actions"><button class="btn btn-primary" id="btn-new-decision"><span>+</span> New Decision</button></div></div>
  <div class="page-body"><div id="decision-list-view">
  ${decisions.length > 0 ? `<div class="grid grid-auto stagger-children">${decisions.map(d => { const sc = calcScores(d); const best = d.options.reduce((b, o) => { const s = sc[o.id] || 0; return s > (b.score || 0) ? { name: o.name, score: s } : b; }, { name: '—', score: 0 }); return `<div class="card card-glow-primary decision-card animate-fade-in-up" data-decision-id="${d.id}"><div class="card-header"><h4 style="font-size:var(--text-base);">${d.title || 'Untitled'}</h4><span class="tag tag-${d.status === 'completed' ? 'emerald' : 'primary'}">${d.status}</span></div><div class="card-body"><p style="font-size:var(--text-sm);color:var(--text-tertiary);margin-bottom:12px;">${d.description || 'No description'}</p><div style="display:flex;gap:16px;font-size:var(--text-xs);color:var(--text-muted);"><span>📋 ${d.criteria.length} criteria</span><span>🔀 ${d.options.length} options</span><span>⭐ Best: ${best.name} (${best.score.toFixed(1)})</span></div></div><div class="card-footer"><span style="font-size:var(--text-xs);color:var(--text-muted);">${formatDate(d.createdAt)}</span><button class="btn btn-ghost btn-sm btn-open-decision" data-id="${d.id}">Open →</button></div></div>`; }).join('')}</div>` : `<div class="empty-state"><div class="empty-state-icon">⚖️</div><h3 class="empty-state-title">No decisions yet</h3><p class="empty-state-desc">Create your first decision to start analyzing.</p><button class="btn btn-primary" id="btn-empty-new-decision">Create Decision</button></div>`}
  </div><div id="decision-editor-view" style="display:none;"></div></div>`;
}

function renderDecisionEditor(d) {
  const scores = calcScores(d);
  return `<div class="decision-editor animate-fade-in"><div style="display:flex;align-items:center;gap:12px;margin-bottom:var(--space-xl);"><button class="btn btn-ghost btn-sm" id="btn-back-to-list">← Back</button><span class="tag tag-${d.status === 'completed' ? 'emerald' : 'primary'}">${d.status}</span></div>
  <div class="grid grid-2" style="gap:var(--space-xl);"><div>
    <div class="card" style="margin-bottom:var(--space-lg);"><div class="card-body"><div class="form-group" style="margin-bottom:16px;"><label class="form-label">Decision Title</label><input class="form-input" id="decision-title" value="${d.title}" placeholder="What decision are you making?"></div><div class="form-group" style="margin-bottom:16px;"><label class="form-label">Description</label><textarea class="form-input" id="decision-desc" placeholder="Describe the context...">${d.description}</textarea></div><div class="form-group"><label class="form-label">Deadline</label><input type="date" class="form-input" id="decision-deadline" value="${d.deadline}"></div></div></div>
    <div class="card" style="margin-bottom:var(--space-lg);"><div class="card-header"><h4>Criteria</h4><button class="btn btn-secondary btn-sm" id="btn-add-criterion">+ Add</button></div><div class="card-body" id="criteria-list">${d.criteria.map(c => `<div class="criterion-item" data-criterion-id="${c.id}"><input class="form-input criterion-name" value="${c.name}" placeholder="Criterion name" style="flex:1;"><div class="slider-container" style="flex:1;"><div class="slider-header"><span class="slider-label">Weight</span><span class="slider-value">${c.weight}</span></div><input type="range" class="criterion-weight" min="1" max="10" value="${c.weight}"></div><button class="btn btn-ghost btn-sm btn-remove-criterion" data-id="${c.id}">✕</button></div>`).join('')}${d.criteria.length === 0 ? '<p style="color:var(--text-muted);font-size:var(--text-sm);">Add criteria to evaluate options</p>' : ''}</div></div>
    <div class="card" style="margin-bottom:var(--space-lg);"><div class="card-header"><h4>Options</h4><button class="btn btn-secondary btn-sm" id="btn-add-option">+ Add</button></div><div class="card-body" id="options-list">${d.options.map(o => `<div class="option-item" data-option-id="${o.id}"><input class="form-input option-name" value="${o.name}" placeholder="Option name" style="flex:1;"><button class="btn btn-ghost btn-sm btn-remove-option" data-id="${o.id}">✕</button></div>`).join('')}${d.options.length === 0 ? '<p style="color:var(--text-muted);font-size:var(--text-sm);">Add options to compare</p>' : ''}</div></div>
    ${d.criteria.length > 0 && d.options.length > 0 ? `<div class="card"><div class="card-header"><h4>Score Matrix</h4><span class="tag tag-primary">Rate 1–10</span></div><div class="card-body"><div class="score-matrix"><div class="score-matrix-header"><div class="score-matrix-cell score-matrix-label"></div>${d.criteria.map(c => `<div class="score-matrix-cell score-matrix-col-label">${c.name.substring(0, 10)}</div>`).join('')}</div>${d.options.map(o => `<div class="score-matrix-row"><div class="score-matrix-cell score-matrix-label">${o.name}</div>${d.criteria.map(c => `<div class="score-matrix-cell"><input type="number" class="score-input" min="0" max="10" step="0.5" data-option="${o.id}" data-criterion="${c.id}" value="${d.scores[`${o.id}_${c.id}`] || 0}"></div>`).join('')}</div>`).join('')}</div></div></div>` : ''}
  </div><div>
    <div class="card card-glow-primary" style="margin-bottom:var(--space-lg);"><div class="card-header"><h4>Results</h4></div><div class="card-body" id="decision-results">${renderBarChart(d, scores)}</div></div>
    <div class="card card-glow-cyan" style="margin-bottom:var(--space-lg);"><div class="card-header"><h4>Radar Analysis</h4></div><div class="card-body" id="decision-radar">${renderRadar(d, scores)}</div></div>
    <div class="card card-glow-emerald" style="margin-bottom:var(--space-lg);"><div class="card-header"><h4>🤖 AI Insights</h4><button class="btn btn-secondary btn-sm" id="btn-get-ai-insights">Analyze</button></div><div class="card-body" id="ai-insights-panel"><p style="color:var(--text-muted);font-size:var(--text-sm);text-align:center;">Click "Analyze" for AI insights</p></div></div>
    <div class="card"><div class="card-body" style="display:flex;gap:var(--space-sm);"><button class="btn btn-primary" id="btn-save-decision" style="flex:1;">💾 Save</button><button class="btn btn-secondary" id="btn-complete-decision">✓ Complete</button><button class="btn btn-danger btn-sm" id="btn-delete-decision">🗑️</button></div></div>
  </div></div></div>`;
}

function initDecisionLab() {
  const c = document.getElementById('page-content'); if (!c) return;
  c.addEventListener('click', async e => {
    const t = e.target.closest('button') || e.target;
    if (t.id === 'btn-new-decision' || t.id === 'btn-empty-new-decision') { currentDecision = createEmptyDecision(); const lv = c.querySelector('#decision-list-view'), ev = c.querySelector('#decision-editor-view'); if (lv) lv.style.display = 'none'; if (ev) { ev.style.display = 'block'; ev.innerHTML = renderDecisionEditor(currentDecision); } }
    if (t.classList.contains('btn-open-decision')) { const decisions = Store.get('decisions') || []; currentDecision = decisions.find(x => x.id === t.dataset.id); if (currentDecision) { const lv = c.querySelector('#decision-list-view'), ev = c.querySelector('#decision-editor-view'); if (lv) lv.style.display = 'none'; if (ev) { ev.style.display = 'block'; ev.innerHTML = renderDecisionEditor(currentDecision); } } }
    if (t.id === 'btn-back-to-list') { currentDecision = null; c.innerHTML = DecisionLabPage(); initDecisionLab(); }
    if (t.id === 'btn-add-criterion') { collectDecisionForm(c); currentDecision.criteria.push({ id: gid(), name: '', weight: 5 }); c.querySelector('#decision-editor-view').innerHTML = renderDecisionEditor(currentDecision); }
    if (t.classList.contains('btn-remove-criterion')) { collectDecisionForm(c); currentDecision.criteria = currentDecision.criteria.filter(x => x.id !== t.dataset.id); c.querySelector('#decision-editor-view').innerHTML = renderDecisionEditor(currentDecision); }
    if (t.id === 'btn-add-option') { collectDecisionForm(c); currentDecision.options.push({ id: gid(), name: '' }); c.querySelector('#decision-editor-view').innerHTML = renderDecisionEditor(currentDecision); }
    if (t.classList.contains('btn-remove-option')) { collectDecisionForm(c); currentDecision.options = currentDecision.options.filter(x => x.id !== t.dataset.id); c.querySelector('#decision-editor-view').innerHTML = renderDecisionEditor(currentDecision); }
    if (t.id === 'btn-save-decision') { collectDecisionForm(c); await saveDecision(); showToast('Decision saved!', 'success'); }
    if (t.id === 'btn-complete-decision') { collectDecisionForm(c); currentDecision.status = 'completed'; await saveDecision(); showToast('Decision completed!', 'success'); c.querySelector('#decision-editor-view').innerHTML = renderDecisionEditor(currentDecision); }
    if (t.id === 'btn-delete-decision') { if (confirm('Delete this decision?')) { const ds = Store.get('decisions') || []; Store.set('decisions', ds.filter(x => x.id !== currentDecision.id)); try { await DB.remove('decisions', currentDecision.id); } catch (e) { } currentDecision = null; c.innerHTML = DecisionLabPage(); initDecisionLab(); showToast('Deleted', 'info'); } }
    if (t.id === 'btn-get-ai-insights') {
      const settings = Store.get('settings') || {};
      if (!settings.apiKey) { showToast('Set Groq API key in Settings', 'warning'); return; }
      collectDecisionForm(c); t.textContent = 'Analyzing...'; t.disabled = true;
      try {
        const ins = await window.CognifyOS_AI.analyzeDecision(currentDecision);
        currentDecision.aiInsights = ins; await saveDecision();
        const p = c.querySelector('#ai-insights-panel');
        if (p) {
          let h = '';
          if (ins.missingCriteria?.length) h += `<div class="ai-insight-section"><h5 style="color:var(--accent-amber);">⚠️ Missing Criteria</h5><ul class="ai-insight-list">${ins.missingCriteria.map(x => `<li>${x}</li>`).join('')}</ul></div>`;
          if (ins.tradeoffInsights?.length) h += `<div class="ai-insight-section"><h5 style="color:var(--accent-cyan);">💡 Trade-offs</h5><ul class="ai-insight-list">${ins.tradeoffInsights.map(x => `<li>${x}</li>`).join('')}</ul></div>`;
          if (ins.riskWarnings?.length) h += `<div class="ai-insight-section"><h5 style="color:var(--accent-rose);">🔴 Risks</h5><ul class="ai-insight-list">${ins.riskWarnings.map(x => `<li>${x}</li>`).join('')}</ul></div>`;
          p.innerHTML = h || '<p>No insights generated</p>';
        }
      } catch (err) { showToast('AI failed: ' + err.message, 'error'); }
      t.textContent = 'Analyze'; t.disabled = false;
    }
  });
  c.addEventListener('input', debounce(e => {
    if (e.target.classList.contains('score-input')) { const { option, criterion } = e.target.dataset; currentDecision.scores[`${option}_${criterion}`] = Math.min(10, Math.max(0, parseFloat(e.target.value) || 0)); updateDecisionViz(c); }
    if (e.target.classList.contains('criterion-weight')) { const item = e.target.closest('.criterion-item'); const cr = currentDecision.criteria.find(x => x.id === item.dataset.criterionId); if (cr) { cr.weight = parseInt(e.target.value); item.querySelector('.slider-value').textContent = e.target.value; updateDecisionViz(c); } }
  }, 200));
}
function collectDecisionForm(c) {
  if (!currentDecision) return;
  const t = c.querySelector('#decision-title'), d = c.querySelector('#decision-desc'), dl = c.querySelector('#decision-deadline');
  if (t) currentDecision.title = t.value; if (d) currentDecision.description = d.value; if (dl) currentDecision.deadline = dl.value;
  c.querySelectorAll('.criterion-item').forEach(i => { const cr = currentDecision.criteria.find(x => x.id === i.dataset.criterionId); if (cr) { const n = i.querySelector('.criterion-name'); if (n) cr.name = n.value; } });
  c.querySelectorAll('.option-item').forEach(i => { const o = currentDecision.options.find(x => x.id === i.dataset.optionId); if (o) { const n = i.querySelector('.option-name'); if (n) o.name = n.value; } });
}
function updateDecisionViz(c) { const sc = calcScores(currentDecision); const r = c.querySelector('#decision-results'), ra = c.querySelector('#decision-radar'); if (r) r.innerHTML = renderBarChart(currentDecision, sc); if (ra) ra.innerHTML = renderRadar(currentDecision, sc); }
async function saveDecision() {
  currentDecision.updatedAt = new Date().toISOString(); const ds = Store.get('decisions') || []; const idx = ds.findIndex(x => x.id === currentDecision.id);
  if (idx >= 0) ds[idx] = { ...currentDecision }; else ds.push({ ...currentDecision }); Store.set('decisions', ds); Store.computeStats();
  try { await DB.update('decisions', currentDecision); } catch { await DB.add('decisions', currentDecision); }
}

// ---- ONBOARDING ----
function showOnboarding() {
  if (document.getElementById('onboarding-modal')) return;
  const modal = document.createElement('div');
  modal.className = 'modal-backdrop active';
  modal.id = 'onboarding-modal';
  modal.style.zIndex = '2000';
  modal.innerHTML = `
    <div class="modal animate-bounce-in" style="max-width:500px;">
      <div class="modal-header">
        <h3 class="modal-title">Welcome to CognifyOS 🧠</h3>
      </div>
      <div class="modal-body" style="text-align:center;padding:var(--space-xl);">
        <div style="font-size:48px;margin-bottom:var(--space-lg);">🚀</div>
        <p style="font-size:var(--text-lg);margin-bottom:var(--space-md);font-weight:600;">Your Cognitive Infrastructure is Ready.</p>
        <p style="color:var(--text-muted);margin-bottom:var(--space-lg);">CognifyOS helps you make better decisions, track focus patterns, and map your complex thoughts using AI.</p>
        <div style="text-align:left;background:var(--bg-tertiary);padding:var(--space-md);border-radius:var(--radius-md);margin-bottom:var(--space-lg);">
          <div style="display:flex;gap:12px;margin-bottom:12px;">
            <span style="font-size:20px;">⚖️</span> <span><strong>Decision Lab:</strong> Structure complex choices with weighted criteria.</span>
          </div>
          <div style="display:flex;gap:12px;margin-bottom:12px;">
            <span style="font-size:20px;">🎯</span> <span><strong>Deep Work:</strong> High-performance timers with distraction logging.</span>
          </div>
          <div style="display:flex;gap:12px;">
            <span style="font-size:20px;">🕸️</span> <span><strong>Thought Graph:</strong> Map connections between your mental nodes.</span>
          </div>
        </div>
      </div>
      <div class="modal-footer" style="justify-content:center;">
        <button class="btn btn-primary btn-lg" id="btn-finish-onboarding" style="width:100%;">Get Started</button>
      </div>
    </div>`;
  document.body.appendChild(modal);

  modal.querySelector('#btn-finish-onboarding').addEventListener('click', () => {
    const settings = Store.get('settings') || {};
    settings.onboardingComplete = true;
    Store.set('settings', settings);
    saveToLocal('settings', settings);
    modal.classList.remove('active');
    setTimeout(() => modal.remove(), 400);
    showToast('Onboarding complete! Press ? for shortcuts.', 'success');
  });
}

