// ============================================
// CognifyOS – Insights & Strategy Dashboard
// ============================================

import Store from '../core/store.js';
import { formatDuration, formatDate, average } from '../core/utils.js';

function renderTrendChart(data, label, color = 'var(--accent-primary)') {
    if (data.length < 2) return `<p style="color:var(--text-muted);font-size:var(--text-sm);text-align:center;">Need more data for trends</p>`;

    const max = Math.max(...data, 1);
    const min = Math.min(...data, 0);
    const range = max - min || 1;
    const w = 400, h = 120;
    const stepX = w / (data.length - 1);

    let pathD = '';
    let areaD = `M 0 ${h}`;
    data.forEach((val, i) => {
        const x = i * stepX;
        const y = h - ((val - min) / range) * (h - 10);
        if (i === 0) pathD += `M ${x} ${y}`;
        else pathD += ` L ${x} ${y}`;
        areaD += ` L ${x} ${y}`;
    });
    areaD += ` L ${(data.length - 1) * stepX} ${h} Z`;

    return `
    <svg width="100%" height="${h + 30}" viewBox="0 0 ${w} ${h + 30}" style="overflow:visible;">
      <defs>
        <linearGradient id="grad-${label}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${color}" stop-opacity="0.3"/>
          <stop offset="100%" stop-color="${color}" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <path d="${areaD}" fill="url(#grad-${label})"/>
      <path d="${pathD}" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"
        style="filter: drop-shadow(0 0 4px ${color});"/>
      ${data.map((val, i) => {
        const x = i * stepX;
        const y = h - ((val - min) / range) * (h - 10);
        return i === data.length - 1 ? `<circle cx="${x}" cy="${y}" r="4" fill="${color}" stroke="var(--bg-secondary)" stroke-width="2"/>` : '';
    }).join('')}
      <text x="${w}" y="${h + 20}" text-anchor="end" fill="var(--text-muted)" font-size="10" font-family="var(--font-sans)">Latest: ${data[data.length - 1]?.toFixed?.(1) ?? data[data.length - 1]}</text>
    </svg>
  `;
}

function renderGoalProgress(goals) {
    if (goals.length === 0) return `
    <div class="empty-state" style="padding:var(--space-lg) 0;">
      <p class="empty-state-desc">No goals set yet</p>
    </div>
  `;

    return goals.map(g => {
        const progress = g.progress || 0;
        return `
      <div style="margin-bottom:16px;">
        <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
          <span style="font-size:var(--text-sm);font-weight:500;">${g.title}</span>
          <span style="font-size:var(--text-xs);color:var(--accent-primary);font-weight:600;">${progress}%</span>
        </div>
        <div class="progress-bar">
          <div class="progress-bar-fill" style="width:${progress}%;"></div>
        </div>
        ${g.deadline ? `<span style="font-size:var(--text-xs);color:var(--text-muted);margin-top:4px;display:block;">Due: ${formatDate(g.deadline)}</span>` : ''}
      </div>
    `;
    }).join('');
}

export default function InsightsPage() {
    const decisions = Store.get('decisions') || [];
    const sessions = Store.get('sessions') || [];
    const biases = Store.get('biases') || [];
    const goals = Store.get('goals') || [];
    const stats = Store.get('stats');

    // Compute trend data
    const qualityTrend = decisions.filter(d => d.qualityScore).map(d => d.qualityScore);
    const focusTrend = sessions.map(s => s.duration || 0);
    const energyTrend = sessions.filter(s => s.energy).map(s => s.energy);

    // Bias frequency data
    const biasFreq = {};
    biases.forEach(b => { biasFreq[b.biasType] = (biasFreq[b.biasType] || 0) + 1; });
    const topBiases = Object.entries(biasFreq).sort((a, b) => b[1] - a[1]).slice(0, 5);

    // Success rate
    const positiveOutcomes = biases.filter(b => b.outcome === 'positive').length;
    const successRate = biases.length > 0 ? Math.round((positiveOutcomes / biases.length) * 100) : 0;

    return `
    <div class="page-header">
      <div class="page-header-left">
        <h1 class="page-title">Strategic Insights</h1>
        <p class="page-subtitle">Aggregated intelligence across all modules</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-secondary btn-sm" id="btn-ai-strategy">🤖 AI Strategy Plan</button>
        <button class="btn btn-secondary btn-sm" id="btn-export-report">📤 Export Report</button>
      </div>
    </div>

    <div class="page-body">
      <!-- Top Stats -->
      <div class="grid grid-4 stagger-children" style="margin-bottom:var(--space-xl);">
        <div class="card stat-card card-glow-primary animate-fade-in-up">
          <div class="stat-card-icon primary">📊</div>
          <div class="stat-card-value">${stats.avgDecisionQuality}%</div>
          <div class="stat-card-label">Decision Quality</div>
        </div>
        <div class="card stat-card card-glow-cyan animate-fade-in-up">
          <div class="stat-card-icon cyan">⏱️</div>
          <div class="stat-card-value">${formatDuration(stats.totalFocusMinutes)}</div>
          <div class="stat-card-label">Total Focus</div>
        </div>
        <div class="card stat-card card-glow-emerald animate-fade-in-up">
          <div class="stat-card-icon emerald">✅</div>
          <div class="stat-card-value">${successRate}%</div>
          <div class="stat-card-label">Success Rate</div>
        </div>
        <div class="card stat-card card-glow-primary animate-fade-in-up">
          <div class="stat-card-icon amber">🧠</div>
          <div class="stat-card-value">${stats.cognitiveLoad}</div>
          <div class="stat-card-label">Cognitive Load</div>
        </div>
      </div>

      <div class="grid grid-2" style="gap:var(--space-xl);margin-bottom:var(--space-xl);">
        <!-- Decision Quality Trend -->
        <div class="card card-glow-primary animate-fade-in-up">
          <div class="card-header"><h4>📈 Decision Quality Trend</h4></div>
          <div class="card-body">${renderTrendChart(qualityTrend.length ? qualityTrend : [0], 'quality', 'var(--accent-primary)')}</div>
        </div>

        <!-- Focus Performance -->
        <div class="card card-glow-cyan animate-fade-in-up">
          <div class="card-header"><h4>⏱️ Focus Duration Trend</h4></div>
          <div class="card-body">${renderTrendChart(focusTrend.length ? focusTrend : [0], 'focus', 'var(--accent-cyan)')}</div>
        </div>

        <!-- Bias Frequency Panel -->
        <div class="card card-glow-primary animate-fade-in-up">
          <div class="card-header"><h4>🧠 Top Biases</h4></div>
          <div class="card-body">
            ${topBiases.length > 0 ? topBiases.map(([type, count], i) => `
              <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
                <span style="font-size:var(--text-xs);color:var(--text-muted);width:16px;">#${i + 1}</span>
                <div style="flex:1;">
                  <div style="font-size:var(--text-sm);font-weight:500;">${type}</div>
                  <div class="progress-bar" style="margin-top:4px;">
                    <div class="progress-bar-fill" style="width:${(count / (topBiases[0]?.[1] || 1)) * 100}%;background:var(--accent-amber);"></div>
                  </div>
                </div>
                <span class="tag tag-amber">${count}</span>
              </div>
            `).join('') : '<p style="color:var(--text-muted);font-size:var(--text-sm);text-align:center;">No biases logged yet</p>'}
          </div>
        </div>

        <!-- Energy Trend -->
        <div class="card card-glow-emerald animate-fade-in-up">
          <div class="card-header"><h4>⚡ Energy Trend</h4></div>
          <div class="card-body">${renderTrendChart(energyTrend.length ? energyTrend : [0], 'energy', 'var(--accent-emerald)')}</div>
        </div>
      </div>

      <!-- Goals Progress -->
      <div class="card animate-fade-in-up" style="margin-bottom:var(--space-xl);">
        <div class="card-header">
          <h4>🎯 Goal Progress</h4>
          <button class="btn btn-secondary btn-sm" id="btn-add-goal">+ Add Goal</button>
        </div>
        <div class="card-body">${renderGoalProgress(goals)}</div>
      </div>

      <!-- AI Strategy Panel -->
      <div class="card card-glow-primary animate-fade-in-up" id="ai-strategy-panel" style="display:none;">
        <div class="card-header">
          <h4>🤖 AI Strategic Plan</h4>
          <button class="btn btn-ghost btn-sm" id="btn-close-strategy">✕</button>
        </div>
        <div class="card-body" id="ai-strategy-content">
          <div class="skeleton" style="height:200px;"></div>
        </div>
      </div>
    </div>
  `;
}

export function initInsights() {
    const container = document.getElementById('page-content');
    if (!container) return;

    container.addEventListener('click', async (e) => {
        const target = e.target.closest('button') || e.target;

        if (target.id === 'btn-ai-strategy') {
            const panel = container.querySelector('#ai-strategy-panel');
            if (panel) {
                panel.style.display = 'block';
                panel.scrollIntoView({ behavior: 'smooth' });

                if (window.CognifyOS?.getStrategicPlan) {
                    try {
                        const plan = await window.CognifyOS.getStrategicPlan();
                        const content = container.querySelector('#ai-strategy-content');
                        if (content) content.innerHTML = renderStrategyPlan(plan);
                    } catch (err) {
                        window.CognifyOS?.toast('AI strategy failed: ' + err.message, 'error');
                    }
                } else {
                    window.CognifyOS?.toast('Configure Gemini API key in Settings', 'warning');
                }
            }
        }

        if (target.id === 'btn-close-strategy') {
            container.querySelector('#ai-strategy-panel').style.display = 'none';
        }

        if (target.id === 'btn-add-goal') {
            const title = prompt('Goal title:');
            if (title) {
                const goals = Store.get('goals') || [];
                goals.push({
                    id: Date.now().toString(),
                    title,
                    progress: 0,
                    deadline: '',
                    status: 'active',
                    createdAt: new Date().toISOString(),
                });
                Store.set('goals', goals);
                container.innerHTML = InsightsPage();
                initInsights();
            }
        }

        if (target.id === 'btn-export-report') {
            const stats = Store.get('stats');
            const report = {
                generated: new Date().toISOString(),
                stats,
                decisions: Store.get('decisions')?.length || 0,
                sessions: Store.get('sessions')?.length || 0,
                biases: Store.get('biases')?.length || 0,
            };
            const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url; a.download = 'cognifyos-report.json'; a.click();
            URL.revokeObjectURL(url);
            window.CognifyOS?.toast('Report exported!', 'success');
        }
    });
}

function renderStrategyPlan(plan) {
    if (!plan) return '<p style="color:var(--text-muted);">No plan generated</p>';
    return `
    <div class="strategy-plan">
      ${plan.thirtyDay ? `<div class="strategy-section"><h5 style="color:var(--accent-primary);">📅 30-Day Plan</h5><ul>${plan.thirtyDay.map(i => `<li>${i}</li>`).join('')}</ul></div>` : ''}
      ${plan.sixtyDay ? `<div class="strategy-section"><h5 style="color:var(--accent-cyan);">📅 60-Day Plan</h5><ul>${plan.sixtyDay.map(i => `<li>${i}</li>`).join('')}</ul></div>` : ''}
      ${plan.ninetyDay ? `<div class="strategy-section"><h5 style="color:var(--accent-emerald);">📅 90-Day Plan</h5><ul>${plan.ninetyDay.map(i => `<li>${i}</li>`).join('')}</ul></div>` : ''}
      ${plan.riskAlerts?.length ? `<div class="strategy-section"><h5 style="color:var(--accent-rose);">⚠️ Risk Alerts</h5><ul>${plan.riskAlerts.map(r => `<li>${r}</li>`).join('')}</ul></div>` : ''}
    </div>
  `;
}
