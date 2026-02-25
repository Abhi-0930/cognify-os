// ============================================
// CognifyOS – Thought Graph, Bias, Insights, Settings (Part 4)
// ============================================

// ---- THOUGHT GRAPH ----
let graphNodes = [], graphEdges = [], dragNode = null, panStart = null, viewBox = { x: 0, y: 0, w: 1000, h: 600 };
function ThoughtGraphPage() {
  const thoughts = Store.get('thoughts') || [];
  graphNodes = thoughts.length > 0 && thoughts[0]?.nodes ? thoughts[0].nodes : [{ id: gid(), label: 'Central Idea', x: 500, y: 300, type: 'concept', color: 'var(--accent-primary)' }];
  graphEdges = thoughts.length > 0 && thoughts[0]?.edges ? thoughts[0].edges : [];
  return `<div class="page-header"><div class="page-header-left"><h1 class="page-title">Thought Graph</h1><p class="page-subtitle">Map your mental connections</p></div><div class="page-header-actions"><button class="btn btn-secondary btn-sm" id="btn-add-node">+ Node</button><button class="btn btn-secondary btn-sm" id="btn-export-graph">📤 Export</button><button class="btn btn-primary btn-sm" id="btn-save-graph">💾 Save</button></div></div>
  <div class="page-body"><div class="card card-glow-primary" style="position:relative;overflow:hidden;"><div class="card-body" style="padding:0;height:500px;">
    <svg id="thought-svg" width="100%" height="100%" viewBox="${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}" style="background:var(--bg-primary);cursor:grab;">
      <defs><marker id="arrowhead" markerWidth="10" markerHeight="7" refX="10" refY="3.5" orient="auto"><polygon points="0 0,10 3.5,0 7" fill="rgba(255,255,255,0.3)"/></marker></defs>
      <g id="edges-group">${graphEdges.map(e => `<line class="graph-edge" x1="${graphNodes.find(n => n.id === e.from)?.x || 0}" y1="${graphNodes.find(n => n.id === e.from)?.y || 0}" x2="${graphNodes.find(n => n.id === e.to)?.x || 0}" y2="${graphNodes.find(n => n.id === e.to)?.y || 0}" stroke="rgba(255,255,255,0.15)" stroke-width="2" marker-end="url(#arrowhead)"/>`).join('')}</g>
      <g id="nodes-group">${graphNodes.map(n => `<g class="graph-node" data-node-id="${n.id}" transform="translate(${n.x},${n.y})" style="cursor:pointer;"><circle r="28" fill="${n.color || 'var(--accent-primary)'}" fill-opacity="0.15" stroke="${n.color || 'var(--accent-primary)'}" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--text-primary)" font-size="11" font-weight="500">${(n.label || '').substring(0, 14)}</text></g>`).join('')}</g>
    </svg>
    <div class="graph-toolbar"><button class="btn btn-ghost btn-sm" id="btn-zoom-in" title="Zoom In">🔍+</button><button class="btn btn-ghost btn-sm" id="btn-zoom-out" title="Zoom Out">🔍−</button><button class="btn btn-ghost btn-sm" id="btn-fit-graph" title="Fit">🔲</button></div>
  </div></div>
  <div class="card" style="margin-top:var(--space-lg);"><div class="card-header"><h4>Node Inspector</h4></div><div class="card-body" id="node-inspector"><p style="color:var(--text-muted);font-size:var(--text-sm);text-align:center;">Click a node to inspect</p></div></div></div>`;
}
function initThoughtGraph() {
  const c = document.getElementById('page-content'); if (!c) return;
  const svg = c.querySelector('#thought-svg'); if (!svg) return;
  let selectedNode = null, connectMode = false, connectFrom = null;
  svg.addEventListener('mousedown', e => { const node = e.target.closest('.graph-node'); if (node) { const nid = node.dataset.nodeId; if (connectMode && connectFrom) { graphEdges.push({ from: connectFrom, to: nid }); connectMode = false; connectFrom = null; refreshGraph(c); showToast('Edge created!', 'success'); return; } selectedNode = nid; dragNode = { el: node, offsetX: e.clientX, offsetY: e.clientY, startX: parseFloat(node.getAttribute('transform').split('(')[1]), startY: parseFloat(node.getAttribute('transform').split(',')[1]) }; c.querySelector('#node-inspector').innerHTML = renderNodeInspector(graphNodes.find(n => n.id === nid)); } else { panStart = { x: e.clientX, y: e.clientY, vx: viewBox.x, vy: viewBox.y }; svg.style.cursor = 'grabbing'; } });
  svg.addEventListener('mousemove', e => { if (dragNode) { const dx = (e.clientX - dragNode.offsetX) * (viewBox.w / svg.clientWidth), dy = (e.clientY - dragNode.offsetY) * (viewBox.h / svg.clientHeight); const nx = dragNode.startX + dx, ny = dragNode.startY + dy; dragNode.el.setAttribute('transform', `translate(${nx},${ny})`); const n = graphNodes.find(x => x.id === selectedNode); if (n) { n.x = nx; n.y = ny; } } else if (panStart) { const dx = (e.clientX - panStart.x) * (viewBox.w / svg.clientWidth), dy = (e.clientY - panStart.y) * (viewBox.h / svg.clientHeight); viewBox.x = panStart.vx - dx; viewBox.y = panStart.vy - dy; svg.setAttribute('viewBox', `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`); } });
  svg.addEventListener('mouseup', () => { if (dragNode) refreshGraph(c); dragNode = null; panStart = null; svg.style.cursor = 'grab'; });
  svg.addEventListener('wheel', e => { e.preventDefault(); const f = e.deltaY > 0 ? 1.1 : 0.9; viewBox.w *= f; viewBox.h *= f; svg.setAttribute('viewBox', `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`); });
  c.addEventListener('click', async e => {
    const t = e.target.closest('button') || e.target;
    if (t.id === 'btn-add-node') { const label = prompt('Node label:'); if (label) { graphNodes.push({ id: gid(), label, x: 500 + Math.random() * 200 - 100, y: 300 + Math.random() * 200 - 100, type: 'concept', color: ['var(--accent-primary)', 'var(--accent-cyan)', 'var(--accent-emerald)', 'var(--accent-amber)', 'var(--accent-rose)'][Math.floor(Math.random() * 5)] }); refreshGraph(c); } }
    if (t.id === 'btn-save-graph') { const graph = { id: gid(), nodes: graphNodes, edges: graphEdges, createdAt: new Date().toISOString() }; Store.set('thoughts', [graph]); try { await DB.update('thoughtGraphs', graph); } catch { await DB.add('thoughtGraphs', graph); } showToast('Graph saved!', 'success'); }
    if (t.id === 'btn-export-graph') { const blob = new Blob([JSON.stringify({ nodes: graphNodes, edges: graphEdges }, null, 2)], { type: 'application/json' }); const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = `thought-graph-${Date.now()}.json`; a.click(); URL.revokeObjectURL(u); showToast('Exported!', 'success'); }
    if (t.id === 'btn-zoom-in') { viewBox.w *= .8; viewBox.h *= .8; svg.setAttribute('viewBox', `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`); }
    if (t.id === 'btn-zoom-out') { viewBox.w *= 1.2; viewBox.h *= 1.2; svg.setAttribute('viewBox', `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`); }
    if (t.id === 'btn-fit-graph') { viewBox = { x: 0, y: 0, w: 1000, h: 600 }; svg.setAttribute('viewBox', `0 0 1000 600`); }
    if (t.id === 'btn-connect-node') { connectMode = true; connectFrom = t.dataset.nodeId; showToast('Click another node to connect', 'info'); }
    if (t.id === 'btn-delete-node') { graphNodes = graphNodes.filter(n => n.id !== t.dataset.nodeId); graphEdges = graphEdges.filter(e => e.from !== t.dataset.nodeId && e.to !== t.dataset.nodeId); refreshGraph(c); c.querySelector('#node-inspector').innerHTML = '<p style="color:var(--text-muted);font-size:var(--text-sm);">Click a node to inspect</p>'; }
  });
}
function refreshGraph(c) {
  const svg = c.querySelector('#thought-svg'); if (!svg) return; const eg = svg.querySelector('#edges-group'), ng = svg.querySelector('#nodes-group');
  eg.innerHTML = graphEdges.map(e => `<line class="graph-edge" x1="${graphNodes.find(n => n.id === e.from)?.x || 0}" y1="${graphNodes.find(n => n.id === e.from)?.y || 0}" x2="${graphNodes.find(n => n.id === e.to)?.x || 0}" y2="${graphNodes.find(n => n.id === e.to)?.y || 0}" stroke="rgba(255,255,255,0.15)" stroke-width="2" marker-end="url(#arrowhead)"/>`).join('');
  ng.innerHTML = graphNodes.map(n => `<g class="graph-node" data-node-id="${n.id}" transform="translate(${n.x},${n.y})" style="cursor:pointer;"><circle r="28" fill="${n.color}" fill-opacity="0.15" stroke="${n.color}" stroke-width="2"/><text y="5" text-anchor="middle" fill="var(--text-primary)" font-size="11" font-weight="500">${(n.label || '').substring(0, 14)}</text></g>`).join('');
}
function renderNodeInspector(n) { if (!n) return ''; return `<div style="display:flex;gap:16px;align-items:center;"><div style="width:16px;height:16px;border-radius:50%;background:${n.color};"></div><strong>${n.label}</strong><span class="tag tag-primary">${n.type}</span><button class="btn btn-ghost btn-sm" id="btn-connect-node" data-node-id="${n.id}">🔗 Connect</button><button class="btn btn-ghost btn-sm" id="btn-delete-node" data-node-id="${n.id}">🗑️ Delete</button></div>`; }

// ---- BIAS TRACKER ----
const BIAS_TYPES = ['Confirmation Bias', 'Anchoring Bias', 'Availability Heuristic', 'Sunk Cost Fallacy', 'Dunning-Kruger', 'Bandwagon Effect', 'Status Quo Bias', 'Optimism Bias', 'Framing Effect', 'Hindsight Bias', 'Halo Effect', 'Loss Aversion'];
function BiasTrackerPage() {
  const biases = Store.get('biases') || []; const freq = {};
  biases.forEach(b => { freq[b.biasType] = (freq[b.biasType] || 0) + 1; }); const maxFreq = Math.max(...Object.values(freq), 1);
  const emotions = {}; biases.forEach(b => { const e = b.emotionalState || 'Neutral'; if (!emotions[e]) emotions[e] = {}; emotions[e][b.biasType] = (emotions[e][b.biasType] || 0) + 1; });
  //Thinking profile
  let intuitive = 0, analytical = 0, fast = 0, slow = 0; biases.forEach(b => { if (['Availability Heuristic', 'Bandwagon Effect', 'Halo Effect', 'Optimism Bias'].includes(b.biasType)) { intuitive++; fast++; } else { analytical++; slow++; } });
  const total = Math.max(intuitive + analytical, 1);
  return `<div class="page-header"><div class="page-header-left"><h1 class="page-title">Bias Tracker</h1><p class="page-subtitle">Monitor and mitigate cognitive biases</p></div><div class="page-header-actions"><button class="btn btn-primary" id="btn-log-bias">+ Log Bias</button></div></div>
  <div class="page-body"><div class="grid grid-2" style="gap:var(--space-xl);">
  <div><div class="card card-glow-primary" style="margin-bottom:var(--space-lg);"><div class="card-header"><h4>Bias Frequency</h4><span class="tag tag-amber">${biases.length} logged</span></div><div class="card-body"><div class="bias-heatmap">${BIAS_TYPES.map(bt => { const cnt = freq[bt] || 0, int = Math.round((cnt / maxFreq) * 4); return `<div class="bias-heatmap-cell intensity-${int}" title="${bt}: ${cnt}"><span class="bias-heatmap-label">${bt}</span><span class="bias-heatmap-count">${cnt}</span></div>`; }).join('')}</div></div></div>
    <div class="card" style="margin-bottom:var(--space-lg);"><div class="card-header"><h4>Emotion–Bias Correlation</h4></div><div class="card-body"><div class="emotion-correlation">${Object.entries(emotions).slice(0, 6).map(([em, bts]) => { const tt = Object.values(bts).reduce((s, v) => s + v, 0); const cs = ['var(--accent-primary)', 'var(--accent-cyan)', 'var(--accent-emerald)', 'var(--accent-amber)', 'var(--accent-rose)']; return `<div class="emotion-row"><span class="emotion-label">${em}</span><div class="emotion-bar-track">${Object.entries(bts).map(([bt, c], i) => `<div class="emotion-bar-seg" style="flex:${c / tt};background:${cs[i % cs.length]};" title="${bt}: ${c}"></div>`).join('')}</div></div>`; }).join('')}${Object.keys(emotions).length === 0 ? '<p style="color:var(--text-muted);text-align:center;">Log biases to see correlations</p>' : ''}</div></div></div></div>
  <div><div class="card card-glow-emerald" style="margin-bottom:var(--space-lg);"><div class="card-header"><h4>Thinking Style Profile</h4></div><div class="card-body"><div class="thinking-profile"><div class="profile-dimension"><div class="profile-labels"><span>Intuitive</span><span>Analytical</span></div><div class="profile-bar-track"><div class="profile-bar-fill" style="width:${(intuitive / total) * 100}%;background:linear-gradient(90deg,var(--accent-amber),var(--accent-rose));"></div></div><div class="profile-values"><span style="color:var(--accent-amber)">${Math.round((intuitive / total) * 100)}%</span><span style="color:var(--accent-cyan)">${Math.round((analytical / total) * 100)}%</span></div></div><div class="profile-dimension"><div class="profile-labels"><span>System 1 (Fast)</span><span>System 2 (Slow)</span></div><div class="profile-bar-track"><div class="profile-bar-fill" style="width:${(fast / total) * 100}%;background:linear-gradient(90deg,var(--accent-primary),var(--accent-emerald));"></div></div><div class="profile-values"><span style="color:var(--accent-primary)">${Math.round((fast / total) * 100)}%</span><span style="color:var(--accent-emerald)">${Math.round((slow / total) * 100)}%</span></div></div></div></div></div>
    <div class="card"><div class="card-header"><h4>Recent Entries</h4></div><div class="card-body">${biases.length > 0 ? biases.slice(-5).reverse().map(b => `<div class="recent-item"><div class="recent-item-icon">🧠</div><div class="recent-item-content"><div class="recent-item-title">${b.biasType}</div><div class="recent-item-meta">${b.context || '—'} · ${formatRelativeTime(b.createdAt)}</div></div><span class="tag tag-${b.severity === 'high' ? 'rose' : b.severity === 'medium' ? 'amber' : 'primary'}">${b.severity || 'low'}</span></div>`).join('') : '<div class="empty-state" style="padding:var(--space-lg) 0;"><p class="empty-state-desc">No biases logged yet</p></div>'}</div></div>
  </div></div></div>
  <div class="modal" id="bias-modal" style="display:none;"><div class="modal-backdrop" id="bias-modal-close-bg"></div><div class="modal-content" style="max-width:500px;"><div class="modal-header"><h3 class="modal-title">Log a Cognitive Bias</h3><button class="modal-close" id="bias-modal-close">✕</button></div><div class="modal-body"><div class="form-group" style="margin-bottom:14px;"><label class="form-label">Bias Type</label><select class="form-input" id="bias-type">${BIAS_TYPES.map(bt => `<option value="${bt}">${bt}</option>`).join('')}</select></div><div class="form-group" style="margin-bottom:14px;"><label class="form-label">Context</label><textarea class="form-input" id="bias-context" placeholder="What happened?"></textarea></div><div class="form-group" style="margin-bottom:14px;"><label class="form-label">Emotional State</label><select class="form-input" id="bias-emotion"><option>Calm</option><option>Stressed</option><option>Excited</option><option>Anxious</option><option>Confident</option><option>Frustrated</option></select></div><div class="form-group" style="margin-bottom:14px;"><label class="form-label">Severity</label><select class="form-input" id="bias-severity"><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></div></div><div class="modal-footer"><button class="btn btn-secondary" id="bias-modal-cancel">Cancel</button><button class="btn btn-primary" id="btn-submit-bias">Log Bias</button></div></div></div>`;
}
function initBiasTracker() {
  const c = document.getElementById('page-content'); if (!c) return;
  c.addEventListener('click', async e => {
    const t = e.target.closest('button') || e.target;
    if (t.id === 'btn-log-bias') { c.querySelector('#bias-modal').style.display = 'flex'; }
    if (t.id === 'bias-modal-close' || t.id === 'bias-modal-cancel' || t.id === 'bias-modal-close-bg') { c.querySelector('#bias-modal').style.display = 'none'; }
    if (t.id === 'btn-submit-bias') { const entry = { id: gid(), biasType: c.querySelector('#bias-type')?.value, context: c.querySelector('#bias-context')?.value, emotionalState: c.querySelector('#bias-emotion')?.value, severity: c.querySelector('#bias-severity')?.value, status: 'active', createdAt: new Date().toISOString() }; Store.push('biases', entry); Store.computeStats(); try { await DB.add('biasLogs', entry); } catch (e) { } c.querySelector('#bias-modal').style.display = 'none'; showToast('Bias logged!', 'success'); c.innerHTML = BiasTrackerPage(); initBiasTracker(); }
  });
}

// ---- INSIGHTS ----
function InsightsPage() {
  const stats = Store.get('stats'), goals = Store.get('goals') || [], biases = Store.get('biases') || [], sessions = Store.get('sessions') || [], decisions = Store.get('decisions') || [];
  const freq = {}; biases.forEach(b => { freq[b.biasType] = (freq[b.biasType] || 0) + 1; }); const topB = Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 5);
  // Trend data (last 7 days)
  const daysData = []; for (let i = 6; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); const ds = d.toLocaleDateString('en-US', { weekday: 'short' }); const dd = d.toDateString(); const fm = sessions.filter(s => new Date(s.startTime).toDateString() === dd).reduce((s, x) => s + (x.duration || 0), 0); const dc = decisions.filter(x => new Date(x.createdAt).toDateString() === dd).length; daysData.push({ label: ds, focus: fm, decisions: dc }); }
  const maxFV = Math.max(...daysData.map(d => d.focus), 1);
  return `<div class="page-header"><div class="page-header-left"><h1 class="page-title">Strategic Insights</h1><p class="page-subtitle">Data-driven analysis of your cognitive patterns</p></div></div>
  <div class="page-body"><div class="grid grid-4 stagger-children" style="margin-bottom:var(--space-xl);">
    <div class="card stat-card card-glow-primary animate-fade-in-up"><div class="stat-card-icon primary">🎯</div><div class="stat-card-value">${stats.totalDecisions}</div><div class="stat-card-label">Total Decisions</div></div>
    <div class="card stat-card card-glow-cyan animate-fade-in-up"><div class="stat-card-icon cyan">⏱️</div><div class="stat-card-value">${formatDuration(stats.totalFocusMinutes)}</div><div class="stat-card-label">Focus Time</div></div>
    <div class="card stat-card card-glow-emerald animate-fade-in-up"><div class="stat-card-icon emerald">📊</div><div class="stat-card-value">${stats.avgDecisionQuality}%</div><div class="stat-card-label">Avg Quality</div></div>
    <div class="card stat-card card-glow-primary animate-fade-in-up"><div class="stat-card-icon amber">🧠</div><div class="stat-card-value">${biases.length}</div><div class="stat-card-label">Biases Logged</div></div>
  </div>
  <div class="grid grid-2" style="gap:var(--space-xl);margin-bottom:var(--space-xl);">
    <div class="card card-glow-primary animate-fade-in-up"><div class="card-header"><h4>Focus Trend (7 Days)</h4></div><div class="card-body"><svg width="100%" height="140" viewBox="0 0 400 140">${daysData.map((d, i) => { const x = 30 + i * 52, h = (d.focus / maxFV) * 100; return `<rect x="${x}" y="${120 - h}" width="32" height="${h}" rx="4" fill="var(--accent-cyan)" opacity="0.7"><title>${d.label}: ${d.focus}m</title></rect><text x="${x + 16}" y="136" text-anchor="middle" fill="var(--text-muted)" font-size="10">${d.label}</text>`; }).join('')}</svg></div></div>
    <div class="card animate-fade-in-up"><div class="card-header"><h4>Top Biases</h4></div><div class="card-body">${topB.length > 0 ? topB.map(([bt, cnt]) => `<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px solid var(--border-subtle);"><span style="font-size:var(--text-sm);">${bt}</span><span class="tag tag-amber">${cnt}</span></div>`).join('') : '<p style="color:var(--text-muted);text-align:center;">No biases detected</p>'}</div></div>
  </div>
  <div class="grid grid-2" style="gap:var(--space-xl);">
    <div class="card animate-fade-in-up"><div class="card-header"><h4>🎯 Goals</h4><button class="btn btn-secondary btn-sm" id="btn-add-goal">+ Add</button></div><div class="card-body" id="goals-list">${goals.length > 0 ? goals.map(g => `<div style="margin-bottom:12px;"><div style="display:flex;justify-content:space-between;margin-bottom:4px;"><span style="font-size:var(--text-sm);font-weight:500;">${g.title}</span><span style="font-size:var(--text-xs);color:var(--text-muted);">${g.progress || 0}%</span></div><div class="progress-bar-track"><div class="progress-bar-fill" style="width:${g.progress || 0}%;background:var(--accent-emerald);"></div></div></div>`).join('') : '<p style="color:var(--text-muted);text-align:center;">No goals yet</p>'}</div></div>
    <div class="card card-glow-emerald animate-fade-in-up"><div class="card-header"><h4>🤖 AI Strategy Plan</h4><button class="btn btn-secondary btn-sm" id="btn-gen-strategy">Generate</button></div><div class="card-body" id="strategy-panel"><p style="color:var(--text-muted);text-align:center;font-size:var(--text-sm);">Click "Generate" for AI strategic recommendations</p></div></div>
  </div></div>`;
}
function initInsights() {
  const c = document.getElementById('page-content'); if (!c) return;
  c.addEventListener('click', async e => {
    const t = e.target.closest('button') || e.target;
    if (t.id === 'btn-add-goal') { const title = prompt('Goal title:'); if (title) { const g = { id: gid(), title, progress: 0, status: 'active', createdAt: new Date().toISOString() }; Store.push('goals', g); try { await DB.add('goals', g); } catch (e) { } showToast('Goal added!', 'success'); c.innerHTML = InsightsPage(); initInsights(); } }
    if (t.id === 'btn-gen-strategy') {
      const settings = Store.get('settings') || {};
      if (!settings.apiKey) { showToast('Set Groq API key in Settings', 'warning'); return; }
      t.textContent = 'Generating...'; t.disabled = true;
      try {
        const plan = await window.CognifyOS_AI.generateStrategicPlan({
          goals: Store.get('goals'),
          stats: Store.get('stats'),
          topBiases: Store.get('biases')?.map(b => b.biasType).slice(0, 5)
        });
        const p = c.querySelector('#strategy-panel');
        if (p) {
          let h = '<div class="strategy-plan">';
          ['thirtyDay', 'sixtyDay', 'ninetyDay', 'riskAlerts'].forEach(k => {
            const titles = { 'thirtyDay': '📅 30-Day', 'sixtyDay': '📅 60-Day', 'ninetyDay': '📅 90-Day', 'riskAlerts': '⚠️ Risks' };
            if (plan[k]?.length) h += `<div class="strategy-section"><h5>${titles[k]}</h5><ul>${plan[k].map(i => `<li>${i}</li>`).join('')}</ul></div>`;
          });
          h += '</div>'; p.innerHTML = h;
        }
      } catch (err) { showToast('AI failed: ' + err.message, 'error'); }
      t.textContent = 'Generate'; t.disabled = false;
    }
  });
}

// ---- SETTINGS ----
function SettingsPage() {
  const s = Store.get('settings') || {};
  return `<div class="page-header"><div class="page-header-left"><h1 class="page-title">Settings</h1><p class="page-subtitle">Configure your CognifyOS experience</p></div></div>
  <div class="page-body" style="max-width:680px;">
    <div class="card" style="margin-bottom:var(--space-lg);"><div class="card-header"><h4>🤖 AI Configuration</h4></div><div class="card-body"><div class="form-group"><label class="form-label">Groq API Key</label><input type="password" class="form-input" id="settings-api-key" value="${s.apiKey || ''}" placeholder="Enter your Groq API key"><p style="font-size:var(--text-xs);color:var(--text-muted);margin-top:4px;">Stored locally, using llama-3.3-70b-versatile.</p></div></div></div>
    <div class="card" style="margin-bottom:var(--space-lg);"><div class="card-header"><h4>🎨 Appearance</h4></div><div class="card-body"><div class="form-group"><label class="form-label">Theme</label><select class="form-input" id="settings-theme"><option value="default" ${s.theme === 'default' ? 'selected' : ''}>Default Dark</option><option value="midnight" ${s.theme === 'midnight' ? 'selected' : ''}>Midnight Blue</option><option value="deep-purple" ${s.theme === 'deep-purple' ? 'selected' : ''}>Deep Purple</option><option value="high-contrast" ${s.theme === 'high-contrast' ? 'selected' : ''}>High Contrast</option></select></div></div></div>
    <div class="card" style="margin-bottom:var(--space-lg);"><div class="card-header"><h4>🎯 Focus Defaults</h4></div><div class="card-body"><div class="slider-container" style="margin-bottom:12px;"><div class="slider-header"><span class="slider-label">Focus Duration</span><span class="slider-value" id="settings-focus-display">${s.focusDuration || 25} min</span></div><input type="range" id="settings-focus-duration" min="5" max="120" step="5" value="${s.focusDuration || 25}"></div><div class="slider-container"><div class="slider-header"><span class="slider-label">Break Duration</span><span class="slider-value" id="settings-break-display">${s.breakDuration || 5} min</span></div><input type="range" id="settings-break-duration" min="1" max="30" value="${s.breakDuration || 5}"></div></div></div>
    <div class="card" style="margin-bottom:var(--space-lg);"><div class="card-header"><h4>⚙️ Preferences</h4></div><div class="card-body"><label class="toggle-row"><span>Enable Notifications</span><input type="checkbox" id="settings-notifications" ${s.notifications !== false ? 'checked' : ''}><span class="toggle-switch"></span></label><label class="toggle-row"><span>Sound Effects</span><input type="checkbox" id="settings-sound" ${s.sound !== false ? 'checked' : ''}><span class="toggle-switch"></span></label><label class="toggle-row"><span>Keyboard Shortcuts</span><input type="checkbox" id="settings-shortcuts" ${s.keyboardShortcuts !== false ? 'checked' : ''}><span class="toggle-switch"></span></label></div></div>
    <div class="card" style="margin-bottom:var(--space-lg);"><div class="card-header"><h4>💾 Data Management</h4></div><div class="card-body"><div style="display:flex;gap:var(--space-sm);flex-wrap:wrap;"><button class="btn btn-secondary" id="btn-export-all">📤 Export</button><button class="btn btn-secondary" id="btn-import-data">📥 Import</button><button class="btn btn-danger" id="btn-clear-all">🗑️ Clear All</button></div><input type="file" id="import-file-input" accept=".json" style="display:none;"></div></div>
    <button class="btn btn-primary btn-lg" id="btn-save-settings" style="width:100%;">💾 Save Settings</button></div>`;
}
function initSettings() {
  const c = document.getElementById('page-content'); if (!c) return;
  c.addEventListener('input', e => { if (e.target.id === 'settings-focus-duration') { const d = c.querySelector('#settings-focus-display'); if (d) d.textContent = e.target.value + ' min'; } if (e.target.id === 'settings-break-duration') { const d = c.querySelector('#settings-break-display'); if (d) d.textContent = e.target.value + ' min'; } });
  c.addEventListener('click', async e => {
    const t = e.target.closest('button') || e.target;
    if (t.id === 'btn-save-settings') {
      const ns = { apiKey: c.querySelector('#settings-api-key')?.value || '', theme: c.querySelector('#settings-theme')?.value || 'default', focusDuration: parseInt(c.querySelector('#settings-focus-duration')?.value || 25), breakDuration: parseInt(c.querySelector('#settings-break-duration')?.value || 5), notifications: c.querySelector('#settings-notifications')?.checked !== false, sound: c.querySelector('#settings-sound')?.checked !== false, keyboardShortcuts: c.querySelector('#settings-shortcuts')?.checked !== false };
      Store.set('settings', ns);
      saveToLocal('settings', ns);
      document.documentElement.setAttribute('data-theme', ns.theme === 'default' ? '' : ns.theme);
      if (window.CognifyOS_AI) window.CognifyOS_AI.setApiKey(ns.apiKey);
      showToast('Settings saved!', 'success');
    }
    if (t.id === 'btn-export-all') { const d = { decisions: Store.get('decisions'), sessions: Store.get('sessions'), thoughts: Store.get('thoughts'), biases: Store.get('biases'), goals: Store.get('goals'), settings: Store.get('settings'), exportedAt: new Date().toISOString() }; const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' }); const u = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = u; a.download = `cognifyos-backup-${Date.now()}.json`; a.click(); URL.revokeObjectURL(u); showToast('Exported!', 'success'); }
    if (t.id === 'btn-import-data') { c.querySelector('#import-file-input')?.click(); }
    if (t.id === 'btn-clear-all') { if (confirm('Delete all data?')) { Store.set('decisions', []); Store.set('sessions', []); Store.set('thoughts', []); Store.set('biases', []); Store.set('goals', []); Store.computeStats(); localStorage.clear(); showToast('All data cleared', 'info'); } }
  });
  c.querySelector('#import-file-input')?.addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = ev => { try { const d = JSON.parse(ev.target.result);['decisions', 'sessions', 'thoughts', 'biases', 'goals', 'settings'].forEach(k => { if (d[k]) Store.set(k, d[k]); }); Store.computeStats(); showToast('Imported!', 'success'); } catch { showToast('Invalid file', 'error'); } }; r.readAsText(f); });
}
