// ============================================
// CognifyOS – Decision Lab Module
// ============================================

import Store from '../core/store.js';
import DB from '../core/db.js';
import { $, $$, createElement, generateId, formatDate, debounce } from '../core/utils.js';

let currentDecision = null;

function createEmptyDecision() {
    return {
        id: generateId(),
        title: '',
        description: '',
        deadline: '',
        status: 'active',
        criteria: [],
        options: [],
        scores: {},
        notes: '',
        qualityScore: 0,
        aiInsights: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };
}

function calculateScores(decision) {
    if (!decision.criteria.length || !decision.options.length) return {};
    const results = {};
    const totalWeight = decision.criteria.reduce((sum, c) => sum + c.weight, 0);

    decision.options.forEach(option => {
        let weightedSum = 0;
        decision.criteria.forEach(criterion => {
            const score = decision.scores[`${option.id}_${criterion.id}`] || 0;
            weightedSum += (criterion.weight / totalWeight) * score;
        });
        results[option.id] = Math.round(weightedSum * 10) / 10;
    });
    return results;
}

function renderRadarChart(decision, scores) {
    const criteria = decision.criteria;
    if (criteria.length < 3) return '<p style="color:var(--text-tertiary);text-align:center;padding:20px;">Add at least 3 criteria for radar chart</p>';

    const cx = 150, cy = 150, r = 110;
    const n = criteria.length;
    const angleStep = (2 * Math.PI) / n;

    // Grid rings
    let gridLines = '';
    for (let ring = 1; ring <= 5; ring++) {
        const rr = (r * ring) / 5;
        let points = '';
        for (let i = 0; i < n; i++) {
            const angle = i * angleStep - Math.PI / 2;
            points += `${cx + rr * Math.cos(angle)},${cy + rr * Math.sin(angle)} `;
        }
        gridLines += `<polygon points="${points}" fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="1"/>`;
    }

    // Axis lines
    let axes = '';
    for (let i = 0; i < n; i++) {
        const angle = i * angleStep - Math.PI / 2;
        axes += `<line x1="${cx}" y1="${cy}" x2="${cx + r * Math.cos(angle)}" y2="${cy + r * Math.sin(angle)}" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>`;
    }

    // Labels
    let labels = '';
    for (let i = 0; i < n; i++) {
        const angle = i * angleStep - Math.PI / 2;
        const lx = cx + (r + 20) * Math.cos(angle);
        const ly = cy + (r + 20) * Math.sin(angle);
        labels += `<text x="${lx}" y="${ly}" text-anchor="middle" dominant-baseline="middle" fill="var(--text-tertiary)" font-size="10" font-family="var(--font-sans)">${criteria[i].name.substring(0, 12)}</text>`;
    }

    // Data polygons per option
    const colors = ['99,102,241', '34,211,238', '52,211,153', '251,191,36', '244,63,94'];
    let dataPolygons = '';
    decision.options.forEach((option, oi) => {
        let points = '';
        for (let i = 0; i < n; i++) {
            const angle = i * angleStep - Math.PI / 2;
            const score = decision.scores[`${option.id}_${criteria[i].id}`] || 0;
            const rVal = (r * score) / 10;
            points += `${cx + rVal * Math.cos(angle)},${cy + rVal * Math.sin(angle)} `;
        }
        const color = colors[oi % colors.length];
        dataPolygons += `<polygon points="${points}" fill="rgba(${color},0.15)" stroke="rgba(${color},0.8)" stroke-width="2"/>`;
    });

    return `
    <svg width="300" height="300" viewBox="0 0 300 300" style="display:block;margin:0 auto;">
      ${gridLines}${axes}${dataPolygons}${labels}
    </svg>
    <div class="radar-legend">
      ${decision.options.map((o, i) => `<span class="radar-legend-item"><span class="radar-legend-dot" style="background:rgba(${colors[i % colors.length]},0.8)"></span>${o.name}</span>`).join('')}
    </div>
  `;
}

function renderBarChart(decision, scores) {
    if (!decision.options.length) return '';
    const maxScore = Math.max(...Object.values(scores), 1);

    return `
    <div class="bar-chart">
      ${decision.options.map((option, i) => {
        const score = scores[option.id] || 0;
        const width = (score / 10) * 100;
        const colors = ['var(--accent-primary)', 'var(--accent-cyan)', 'var(--accent-emerald)', 'var(--accent-amber)', 'var(--accent-rose)'];
        return `
          <div class="bar-row">
            <span class="bar-label">${option.name}</span>
            <div class="bar-track">
              <div class="bar-fill" style="width:${width}%;background:${colors[i % colors.length]};transition:width 0.6s ease;"></div>
            </div>
            <span class="bar-value">${score.toFixed(1)}</span>
          </div>
        `;
    }).join('')}
    </div>
  `;
}

export default function DecisionLabPage() {
    const decisions = Store.get('decisions') || [];

    return `
    <div class="page-header">
      <div class="page-header-left">
        <h1 class="page-title">Decision Lab</h1>
        <p class="page-subtitle">Analyze decisions with weighted criteria scoring</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-primary" id="btn-new-decision">
          <span>+</span> New Decision
        </button>
      </div>
    </div>

    <div class="page-body">
      <div id="decision-list-view">
        ${decisions.length > 0 ? `
          <div class="grid grid-auto stagger-children">
            ${decisions.map(d => {
        const scores = calculateScores(d);
        const bestOption = d.options.reduce((best, opt) => {
            const s = scores[opt.id] || 0;
            return s > (best.score || 0) ? { name: opt.name, score: s } : best;
        }, { name: '—', score: 0 });
        return `
                <div class="card card-glow-primary decision-card animate-fade-in-up" data-decision-id="${d.id}">
                  <div class="card-header">
                    <h4 style="font-size:var(--text-base);">${d.title || 'Untitled Decision'}</h4>
                    <span class="tag tag-${d.status === 'completed' ? 'emerald' : d.status === 'active' ? 'primary' : 'amber'}">${d.status}</span>
                  </div>
                  <div class="card-body">
                    <p style="font-size:var(--text-sm);color:var(--text-tertiary);margin-bottom:12px;">${d.description || 'No description'}</p>
                    <div style="display:flex;gap:16px;font-size:var(--text-xs);color:var(--text-muted);">
                      <span>📋 ${d.criteria.length} criteria</span>
                      <span>🔀 ${d.options.length} options</span>
                      <span>⭐ Best: ${bestOption.name} (${bestOption.score.toFixed(1)})</span>
                    </div>
                  </div>
                  <div class="card-footer">
                    <span style="font-size:var(--text-xs);color:var(--text-muted);">${formatDate(d.createdAt)}</span>
                    <button class="btn btn-ghost btn-sm btn-open-decision" data-id="${d.id}">Open →</button>
                  </div>
                </div>
              `;
    }).join('')}
          </div>
        ` : `
          <div class="empty-state">
            <div class="empty-state-icon">⚖️</div>
            <h3 class="empty-state-title">No decisions yet</h3>
            <p class="empty-state-desc">Create your first decision to start analyzing options with weighted criteria scoring.</p>
            <button class="btn btn-primary" id="btn-empty-new-decision">Create Decision</button>
          </div>
        `}
      </div>

      <div id="decision-editor-view" style="display:none;">
        <!-- Populated dynamically when editing -->
      </div>
    </div>
  `;
}

// Render the decision editor
export function renderDecisionEditor(decision) {
    const scores = calculateScores(decision);

    return `
    <div class="decision-editor animate-fade-in">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:var(--space-xl);">
        <button class="btn btn-ghost btn-sm" id="btn-back-to-list">← Back</button>
        <div class="divider" style="height:24px;width:1px;margin:0;background:var(--border-default);"></div>
        <span class="tag tag-${decision.status === 'completed' ? 'emerald' : 'primary'}">${decision.status}</span>
      </div>

      <div class="grid grid-2" style="gap:var(--space-xl);">
        <!-- Left: Editor -->
        <div>
          <!-- Basic Info -->
          <div class="card" style="margin-bottom:var(--space-lg);">
            <div class="card-body">
              <div class="form-group" style="margin-bottom:16px;">
                <label class="form-label">Decision Title</label>
                <input class="form-input" id="decision-title" value="${decision.title}" placeholder="What decision are you making?">
              </div>
              <div class="form-group" style="margin-bottom:16px;">
                <label class="form-label">Description</label>
                <textarea class="form-input" id="decision-desc" placeholder="Describe the context...">${decision.description}</textarea>
              </div>
              <div class="form-group">
                <label class="form-label">Deadline</label>
                <input type="date" class="form-input" id="decision-deadline" value="${decision.deadline}">
              </div>
            </div>
          </div>

          <!-- Criteria -->
          <div class="card" style="margin-bottom:var(--space-lg);">
            <div class="card-header">
              <h4>Criteria</h4>
              <button class="btn btn-secondary btn-sm" id="btn-add-criterion">+ Add</button>
            </div>
            <div class="card-body" id="criteria-list">
              ${decision.criteria.map(c => `
                <div class="criterion-item" data-criterion-id="${c.id}">
                  <input class="form-input criterion-name" value="${c.name}" placeholder="Criterion name" style="flex:1;">
                  <div class="slider-container" style="flex:1;">
                    <div class="slider-header">
                      <span class="slider-label">Weight</span>
                      <span class="slider-value">${c.weight}</span>
                    </div>
                    <input type="range" class="criterion-weight" min="1" max="10" value="${c.weight}">
                  </div>
                  <button class="btn btn-ghost btn-sm btn-remove-criterion" data-id="${c.id}">✕</button>
                </div>
              `).join('')}
              ${decision.criteria.length === 0 ? '<p style="color:var(--text-muted);font-size:var(--text-sm);">Add criteria to evaluate your options</p>' : ''}
            </div>
          </div>

          <!-- Options -->
          <div class="card" style="margin-bottom:var(--space-lg);">
            <div class="card-header">
              <h4>Options</h4>
              <button class="btn btn-secondary btn-sm" id="btn-add-option">+ Add</button>
            </div>
            <div class="card-body" id="options-list">
              ${decision.options.map(o => `
                <div class="option-item" data-option-id="${o.id}">
                  <input class="form-input option-name" value="${o.name}" placeholder="Option name" style="flex:1;">
                  <button class="btn btn-ghost btn-sm btn-remove-option" data-id="${o.id}">✕</button>
                </div>
              `).join('')}
              ${decision.options.length === 0 ? '<p style="color:var(--text-muted);font-size:var(--text-sm);">Add options to compare</p>' : ''}
            </div>
          </div>

          <!-- Scoring Matrix -->
          ${decision.criteria.length > 0 && decision.options.length > 0 ? `
            <div class="card">
              <div class="card-header">
                <h4>Score Matrix</h4>
                <span class="tag tag-primary">Rate 1–10</span>
              </div>
              <div class="card-body">
                <div class="score-matrix">
                  <div class="score-matrix-header">
                    <div class="score-matrix-cell score-matrix-label"></div>
                    ${decision.criteria.map(c => `<div class="score-matrix-cell score-matrix-col-label">${c.name.substring(0, 10)}</div>`).join('')}
                  </div>
                  ${decision.options.map(o => `
                    <div class="score-matrix-row">
                      <div class="score-matrix-cell score-matrix-label">${o.name}</div>
                      ${decision.criteria.map(c => `
                        <div class="score-matrix-cell">
                          <input type="number" class="score-input" min="0" max="10" step="0.5"
                            data-option="${o.id}" data-criterion="${c.id}"
                            value="${decision.scores[`${o.id}_${c.id}`] || 0}">
                        </div>
                      `).join('')}
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>
          ` : ''}
        </div>

        <!-- Right: Visualization -->
        <div>
          <!-- Results -->
          <div class="card card-glow-primary" style="margin-bottom:var(--space-lg);">
            <div class="card-header">
              <h4>Results</h4>
            </div>
            <div class="card-body" id="decision-results">
              ${renderBarChart(decision, scores)}
            </div>
          </div>

          <!-- Radar Chart -->
          <div class="card card-glow-cyan" style="margin-bottom:var(--space-lg);">
            <div class="card-header">
              <h4>Radar Analysis</h4>
            </div>
            <div class="card-body" id="decision-radar">
              ${renderRadarChart(decision, scores)}
            </div>
          </div>

          <!-- AI Insights Panel -->
          <div class="card card-glow-emerald" style="margin-bottom:var(--space-lg);">
            <div class="card-header">
              <h4>🤖 AI Insights</h4>
              <button class="btn btn-secondary btn-sm" id="btn-get-ai-insights">Analyze</button>
            </div>
            <div class="card-body" id="ai-insights-panel">
              ${decision.aiInsights ? renderAIInsights(decision.aiInsights) : `
                <p style="color:var(--text-muted);font-size:var(--text-sm);text-align:center;">Click "Analyze" to get AI-powered insights on your decision.</p>
              `}
            </div>
          </div>

          <!-- Actions -->
          <div class="card">
            <div class="card-body" style="display:flex;gap:var(--space-sm);">
              <button class="btn btn-primary" id="btn-save-decision" style="flex:1;">💾 Save Decision</button>
              <button class="btn btn-secondary" id="btn-complete-decision">✓ Complete</button>
              <button class="btn btn-danger btn-sm" id="btn-delete-decision">🗑️</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderAIInsights(insights) {
    return `
    <div class="ai-insights">
      ${insights.missingCriteria?.length ? `
        <div class="ai-insight-section">
          <h5 style="color:var(--accent-amber);font-size:var(--text-sm);">⚠️ Missing Criteria</h5>
          <ul class="ai-insight-list">${insights.missingCriteria.map(c => `<li>${c}</li>`).join('')}</ul>
        </div>
      ` : ''}
      ${insights.detectedBiasLanguage?.length ? `
        <div class="ai-insight-section">
          <h5 style="color:var(--accent-rose);font-size:var(--text-sm);">🧠 Bias Language Detected</h5>
          <ul class="ai-insight-list">${insights.detectedBiasLanguage.map(b => `<li>${b}</li>`).join('')}</ul>
        </div>
      ` : ''}
      ${insights.tradeoffInsights?.length ? `
        <div class="ai-insight-section">
          <h5 style="color:var(--accent-cyan);font-size:var(--text-sm);">💡 Trade-off Insights</h5>
          <ul class="ai-insight-list">${insights.tradeoffInsights.map(t => `<li>${t}</li>`).join('')}</ul>
        </div>
      ` : ''}
      ${insights.riskWarnings?.length ? `
        <div class="ai-insight-section">
          <h5 style="color:var(--accent-rose);font-size:var(--text-sm);">🔴 Risk Warnings</h5>
          <ul class="ai-insight-list">${insights.riskWarnings.map(r => `<li>${r}</li>`).join('')}</ul>
        </div>
      ` : ''}
    </div>
  `;
}

// Initialize event listeners for the decision lab
export function initDecisionLab() {
    const container = document.getElementById('page-content');
    if (!container) return;

    // New Decision button
    container.addEventListener('click', async (e) => {
        const target = e.target.closest('button') || e.target;

        if (target.id === 'btn-new-decision' || target.id === 'btn-empty-new-decision') {
            currentDecision = createEmptyDecision();
            showEditor(container);
        }

        if (target.classList.contains('btn-open-decision')) {
            const id = target.dataset.id;
            const decisions = Store.get('decisions') || [];
            currentDecision = decisions.find(d => d.id === id);
            if (currentDecision) showEditor(container);
        }

        if (target.id === 'btn-back-to-list') {
            currentDecision = null;
            container.innerHTML = DecisionLabPage();
            initDecisionLab();
        }

        if (target.id === 'btn-add-criterion') {
            currentDecision.criteria.push({ id: generateId(), name: '', weight: 5 });
            refreshEditor(container);
        }

        if (target.classList.contains('btn-remove-criterion')) {
            const id = target.dataset.id;
            currentDecision.criteria = currentDecision.criteria.filter(c => c.id !== id);
            refreshEditor(container);
        }

        if (target.id === 'btn-add-option') {
            currentDecision.options.push({ id: generateId(), name: '' });
            refreshEditor(container);
        }

        if (target.classList.contains('btn-remove-option')) {
            const id = target.dataset.id;
            currentDecision.options = currentDecision.options.filter(o => o.id !== id);
            refreshEditor(container);
        }

        if (target.id === 'btn-save-decision') {
            collectFormData(container);
            await saveDecision();
            window.CognifyOS.toast('Decision saved!', 'success');
        }

        if (target.id === 'btn-complete-decision') {
            collectFormData(container);
            currentDecision.status = 'completed';
            await saveDecision();
            window.CognifyOS.toast('Decision marked as complete!', 'success');
            refreshEditor(container);
        }

        if (target.id === 'btn-delete-decision') {
            if (confirm('Delete this decision?')) {
                const decisions = Store.get('decisions') || [];
                Store.set('decisions', decisions.filter(d => d.id !== currentDecision.id));
                await DB.remove('decisions', currentDecision.id);
                currentDecision = null;
                container.innerHTML = DecisionLabPage();
                initDecisionLab();
                window.CognifyOS.toast('Decision deleted', 'info');
            }
        }

        if (target.id === 'btn-get-ai-insights') {
            collectFormData(container);
            if (window.CognifyOS.getAIInsights) {
                target.textContent = 'Analyzing...';
                target.disabled = true;
                try {
                    const insights = await window.CognifyOS.getAIInsights(currentDecision);
                    currentDecision.aiInsights = insights;
                    await saveDecision();
                    refreshEditor(container);
                } catch (err) {
                    window.CognifyOS.toast('AI analysis failed: ' + err.message, 'error');
                }
                target.textContent = 'Analyze';
                target.disabled = false;
            } else {
                window.CognifyOS.toast('Configure your Gemini API key in Settings to use AI features', 'warning');
            }
        }
    });

    // Score input changes
    container.addEventListener('input', debounce((e) => {
        if (e.target.classList.contains('score-input')) {
            const { option, criterion } = e.target.dataset;
            const val = parseFloat(e.target.value) || 0;
            currentDecision.scores[`${option}_${criterion}`] = Math.min(10, Math.max(0, val));
            updateVisualization(container);
        }
        if (e.target.classList.contains('criterion-weight')) {
            const item = e.target.closest('.criterion-item');
            const id = item.dataset.criterionId;
            const criterion = currentDecision.criteria.find(c => c.id === id);
            if (criterion) {
                criterion.weight = parseInt(e.target.value);
                item.querySelector('.slider-value').textContent = e.target.value;
                updateVisualization(container);
            }
        }
    }, 200));
}

function showEditor(container) {
    const listView = container.querySelector('#decision-list-view');
    const editorView = container.querySelector('#decision-editor-view');
    if (listView) listView.style.display = 'none';
    if (editorView) {
        editorView.style.display = 'block';
        editorView.innerHTML = renderDecisionEditor(currentDecision);
    }
}

function refreshEditor(container) {
    collectFormData(container);
    const editorView = container.querySelector('#decision-editor-view');
    if (editorView) editorView.innerHTML = renderDecisionEditor(currentDecision);
}

function updateVisualization(container) {
    const scores = calculateScores(currentDecision);
    const resultsEl = container.querySelector('#decision-results');
    const radarEl = container.querySelector('#decision-radar');
    if (resultsEl) resultsEl.innerHTML = renderBarChart(currentDecision, scores);
    if (radarEl) radarEl.innerHTML = renderRadarChart(currentDecision, scores);
}

function collectFormData(container) {
    if (!currentDecision) return;
    const title = container.querySelector('#decision-title');
    const desc = container.querySelector('#decision-desc');
    const deadline = container.querySelector('#decision-deadline');
    if (title) currentDecision.title = title.value;
    if (desc) currentDecision.description = desc.value;
    if (deadline) currentDecision.deadline = deadline.value;

    // Collect criteria names
    container.querySelectorAll('.criterion-item').forEach(item => {
        const id = item.dataset.criterionId;
        const criterion = currentDecision.criteria.find(c => c.id === id);
        if (criterion) {
            const nameInput = item.querySelector('.criterion-name');
            if (nameInput) criterion.name = nameInput.value;
        }
    });

    // Collect option names
    container.querySelectorAll('.option-item').forEach(item => {
        const id = item.dataset.optionId;
        const option = currentDecision.options.find(o => o.id === id);
        if (option) {
            const nameInput = item.querySelector('.option-name');
            if (nameInput) option.name = nameInput.value;
        }
    });
}

async function saveDecision() {
    currentDecision.updatedAt = new Date().toISOString();
    const decisions = Store.get('decisions') || [];
    const index = decisions.findIndex(d => d.id === currentDecision.id);
    if (index >= 0) {
        decisions[index] = { ...currentDecision };
    } else {
        decisions.push({ ...currentDecision });
    }
    Store.set('decisions', decisions);
    Store.computeStats();

    try {
        await DB.update('decisions', currentDecision);
    } catch {
        await DB.add('decisions', currentDecision);
    }
}
