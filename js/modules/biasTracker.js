// ============================================
// CognifyOS – Bias & Pattern Tracker Module
// ============================================

import Store from '../core/store.js';
import DB from '../core/db.js';
import { generateId, formatDate, formatRelativeTime } from '../core/utils.js';

const BIAS_TYPES = [
    'Confirmation Bias', 'Anchoring Bias', 'Availability Heuristic',
    'Dunning-Kruger Effect', 'Sunk Cost Fallacy', 'Bandwagon Effect',
    'Hindsight Bias', 'Overconfidence Bias', 'Status Quo Bias',
    'Framing Effect', 'Self-Serving Bias', 'Negativity Bias',
    'Halo Effect', 'Optimism Bias', 'Loss Aversion',
];

const EMOTIONAL_STATES = [
    'Calm', 'Anxious', 'Excited', 'Frustrated', 'Confident',
    'Uncertain', 'Stressed', 'Focused', 'Tired', 'Motivated',
];

function renderBiasHeatmap(biases) {
    // Frequency by bias type
    const freq = {};
    BIAS_TYPES.forEach(b => freq[b] = 0);
    biases.forEach(b => { if (freq[b.biasType] !== undefined) freq[b.biasType]++; });
    const maxFreq = Math.max(...Object.values(freq), 1);

    return `
    <div class="bias-heatmap">
      ${BIAS_TYPES.map(type => {
        const count = freq[type];
        const intensity = Math.round((count / maxFreq) * 4);
        return `
          <div class="tooltip-wrapper">
            <div class="bias-heatmap-cell intensity-${intensity}">
              <span class="bias-heatmap-label">${type.replace(' Bias', '').replace(' Effect', '')}</span>
              <span class="bias-heatmap-count">${count}</span>
            </div>
            <div class="tooltip">${type}: ${count} occurrence${count !== 1 ? 's' : ''}</div>
          </div>
        `;
    }).join('')}
    </div>
  `;
}

function renderEmotionCorrelation(biases) {
    // Bias counts by emotional state
    const emotionBias = {};
    EMOTIONAL_STATES.forEach(e => emotionBias[e] = {});
    biases.forEach(b => {
        if (emotionBias[b.emotionalState]) {
            if (!emotionBias[b.emotionalState][b.biasType]) emotionBias[b.emotionalState][b.biasType] = 0;
            emotionBias[b.emotionalState][b.biasType]++;
        }
    });

    const activeEmotions = EMOTIONAL_STATES.filter(e => Object.keys(emotionBias[e]).length > 0);
    if (activeEmotions.length === 0) return '<p style="color:var(--text-muted);font-size:var(--text-sm);text-align:center;">Log more biases to see correlations</p>';

    return `
    <div class="emotion-correlation">
      ${activeEmotions.map(emotion => {
        const biasEntries = Object.entries(emotionBias[emotion]).sort((a, b) => b[1] - a[1]);
        const topBias = biasEntries[0];
        return `
          <div class="emotion-row">
            <span class="emotion-label">${emotion}</span>
            <div class="emotion-bar-track">
              ${biasEntries.slice(0, 3).map(([type, count], i) => {
            const width = (count / (topBias?.[1] || 1)) * 100;
            const colors = ['var(--accent-primary)', 'var(--accent-cyan)', 'var(--accent-amber)'];
            return `
                  <div class="tooltip-wrapper" style="width:${width}%;">
                    <div class="emotion-bar-seg" style="background:${colors[i]};width:100%;"></div>
                    <div class="tooltip">${type}: ${count}</div>
                  </div>
                `;
        }).join('')}
            </div>
          </div>
        `;
    }).join('')}
    </div>
  `;
}

function computeThinkingProfile(decisions, biases) {
    if (decisions.length < 2 && biases.length < 2) return null;

    // Decision speed (avg time from creation to completion)
    const completed = decisions.filter(d => d.status === 'completed');
    let avgSpeed = 0;
    if (completed.length > 0) {
        const speeds = completed.map(d => {
            const created = new Date(d.createdAt);
            const updated = new Date(d.updatedAt);
            return (updated - created) / (1000 * 60 * 60); // hours
        });
        avgSpeed = speeds.reduce((s, v) => s + v, 0) / speeds.length;
    }

    // Weight distribution analysis
    let weightVariance = 0;
    decisions.forEach(d => {
        if (d.criteria?.length > 1) {
            const weights = d.criteria.map(c => c.weight);
            const avg = weights.reduce((s, w) => s + w, 0) / weights.length;
            weightVariance += weights.reduce((s, w) => s + Math.pow(w - avg, 2), 0) / weights.length;
        }
    });
    weightVariance = decisions.length > 0 ? weightVariance / decisions.length : 0;

    // Risk scoring (higher scores for risky options)
    const biasFreq = {};
    biases.forEach(b => { biasFreq[b.biasType] = (biasFreq[b.biasType] || 0) + 1; });
    const riskBiases = ['Optimism Bias', 'Overconfidence Bias', 'Dunning-Kruger Effect'];
    const riskScore = riskBiases.reduce((s, b) => s + (biasFreq[b] || 0), 0);
    const cautionBiases = ['Loss Aversion', 'Status Quo Bias', 'Negativity Bias'];
    const cautionScore = cautionBiases.reduce((s, b) => s + (biasFreq[b] || 0), 0);

    return {
        analytical: Math.min(100, Math.round(weightVariance * 10 + completed.length * 5)),
        intuitive: Math.max(0, 100 - Math.round(weightVariance * 10 + completed.length * 5)),
        riskSeeking: Math.min(100, riskScore * 15),
        riskAverse: Math.min(100, cautionScore * 15),
        structured: Math.min(100, decisions.filter(d => d.criteria?.length >= 3).length * 20),
        exploratory: Math.min(100, decisions.filter(d => d.options?.length >= 3).length * 20),
        decisionSpeed: avgSpeed < 2 ? 'Fast' : avgSpeed < 24 ? 'Moderate' : 'Deliberate',
    };
}

function renderThinkingProfile(profile) {
    if (!profile) return '<p style="color:var(--text-muted);font-size:var(--text-sm);text-align:center;padding:20px;">Need more data to generate your thinking profile</p>';

    const bars = [
        { label: 'Analytical', value: profile.analytical, label2: 'Intuitive', value2: profile.intuitive, color: 'var(--accent-primary)' },
        { label: 'Risk-Seeking', value: profile.riskSeeking, label2: 'Risk-Averse', value2: profile.riskAverse, color: 'var(--accent-amber)' },
        { label: 'Structured', value: profile.structured, label2: 'Exploratory', value2: profile.exploratory, color: 'var(--accent-cyan)' },
    ];

    return `
    <div class="thinking-profile">
      ${bars.map(b => `
        <div class="profile-dimension">
          <div class="profile-labels">
            <span>${b.label}</span>
            <span>${b.label2}</span>
          </div>
          <div class="profile-bar-track">
            <div class="profile-bar-fill" style="width:${b.value}%;background:${b.color};"></div>
          </div>
          <div class="profile-values">
            <span style="color:${b.color};font-weight:600;">${b.value}%</span>
            <span style="color:var(--text-muted);">${b.value2}%</span>
          </div>
        </div>
      `).join('')}
      <div class="profile-speed">
        <span style="color:var(--text-tertiary);font-size:var(--text-sm);">Decision Speed:</span>
        <span class="tag tag-primary">${profile.decisionSpeed}</span>
      </div>
    </div>
  `;
}

export default function BiasTrackerPage() {
    const biases = Store.get('biases') || [];
    const decisions = Store.get('decisions') || [];
    const profile = computeThinkingProfile(decisions, biases);

    return `
    <div class="page-header">
      <div class="page-header-left">
        <h1 class="page-title">Bias & Pattern Tracker</h1>
        <p class="page-subtitle">Identify and overcome cognitive biases</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-primary" id="btn-log-bias">+ Log Bias</button>
      </div>
    </div>

    <div class="page-body">
      <div class="grid grid-2" style="gap:var(--space-xl);margin-bottom:var(--space-xl);">
        <!-- Bias Frequency Heatmap -->
        <div class="card card-glow-primary animate-fade-in-up">
          <div class="card-header"><h4>🧠 Bias Frequency</h4></div>
          <div class="card-body">${renderBiasHeatmap(biases)}</div>
        </div>

        <!-- Emotion Correlation -->
        <div class="card card-glow-cyan animate-fade-in-up">
          <div class="card-header"><h4>💭 Emotion × Bias</h4></div>
          <div class="card-body">${renderEmotionCorrelation(biases)}</div>
        </div>
      </div>

      <!-- Thinking Style Profile -->
      <div class="card card-glow-emerald animate-fade-in-up" style="margin-bottom:var(--space-xl);">
        <div class="card-header">
          <h4>🔥 Thinking Style Profile</h4>
          <span class="tag tag-emerald">AI-Powered</span>
        </div>
        <div class="card-body">${renderThinkingProfile(profile)}</div>
      </div>

      <!-- Recent Bias Logs -->
      <div class="card animate-fade-in-up">
        <div class="card-header"><h4>Recent Entries</h4></div>
        <div class="card-body">
          ${biases.length > 0 ? biases.slice(-8).reverse().map(b => `
            <div class="recent-item">
              <div class="recent-item-icon" style="color:var(--accent-amber);">◆</div>
              <div class="recent-item-content">
                <div class="recent-item-title">${b.biasType}</div>
                <div class="recent-item-meta">${b.emotionalState} · ${b.outcome || 'No outcome'} · ${formatRelativeTime(b.createdAt)}</div>
                ${b.reflection ? `<p style="font-size:var(--text-xs);color:var(--text-muted);margin-top:4px;">"${b.reflection.substring(0, 100)}${b.reflection.length > 100 ? '...' : ''}"</p>` : ''}
              </div>
              <span class="tag tag-amber">${b.emotionalState}</span>
            </div>
          `).join('') : `
            <div class="empty-state" style="padding:var(--space-lg) 0;">
              <div class="empty-state-icon" style="font-size:32px;">🧠</div>
              <p class="empty-state-desc">Log your first bias observation to start building your profile</p>
            </div>
          `}
        </div>
      </div>
    </div>

    <!-- Log Bias Modal -->
    <div class="modal-backdrop" id="bias-modal">
      <div class="modal">
        <div class="modal-header">
          <h3 class="modal-title">Log Bias Observation</h3>
          <button class="modal-close" id="bias-modal-close">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-group" style="margin-bottom:16px;">
            <label class="form-label">Emotional State</label>
            <select class="form-input" id="bias-emotion">
              ${EMOTIONAL_STATES.map(e => `<option value="${e}">${e}</option>`).join('')}
            </select>
          </div>
          <div class="form-group" style="margin-bottom:16px;">
            <label class="form-label">Bias Type</label>
            <select class="form-input" id="bias-type">
              ${BIAS_TYPES.map(b => `<option value="${b}">${b}</option>`).join('')}
            </select>
          </div>
          <div class="form-group" style="margin-bottom:16px;">
            <label class="form-label">Related Decision (optional)</label>
            <select class="form-input" id="bias-decision">
              <option value="">— None —</option>
              ${decisions.map(d => `<option value="${d.id}">${d.title || 'Untitled'}</option>`).join('')}
            </select>
          </div>
          <div class="form-group" style="margin-bottom:16px;">
            <label class="form-label">Outcome</label>
            <select class="form-input" id="bias-outcome">
              <option value="positive">Positive</option>
              <option value="negative">Negative</option>
              <option value="neutral">Neutral</option>
              <option value="unknown">Unknown</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label">Reflection</label>
            <textarea class="form-input" id="bias-reflection" rows="3" placeholder="What happened? What did you notice?"></textarea>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" id="bias-modal-cancel">Cancel</button>
          <button class="btn btn-primary" id="bias-modal-save">Save Entry</button>
        </div>
      </div>
    </div>
  `;
}

export function initBiasTracker() {
    const container = document.getElementById('page-content');
    if (!container) return;

    container.addEventListener('click', async (e) => {
        const target = e.target.closest('button') || e.target;

        if (target.id === 'btn-log-bias') {
            container.querySelector('#bias-modal')?.classList.add('active');
        }

        if (target.id === 'bias-modal-close' || target.id === 'bias-modal-cancel') {
            container.querySelector('#bias-modal')?.classList.remove('active');
        }

        if (target.id === 'bias-modal-save') {
            const entry = {
                id: generateId(),
                emotionalState: container.querySelector('#bias-emotion')?.value,
                biasType: container.querySelector('#bias-type')?.value,
                decisionRef: container.querySelector('#bias-decision')?.value || null,
                outcome: container.querySelector('#bias-outcome')?.value,
                reflection: container.querySelector('#bias-reflection')?.value || '',
                status: 'active',
                createdAt: new Date().toISOString(),
            };

            const biases = Store.get('biases') || [];
            biases.push(entry);
            Store.set('biases', biases);
            Store.computeStats();

            try { await DB.add('biasLogs', entry); } catch (err) { console.error(err); }

            container.querySelector('#bias-modal')?.classList.remove('active');
            window.CognifyOS?.toast('Bias entry logged!', 'success');

            // Re-render
            container.innerHTML = BiasTrackerPage();
            initBiasTracker();
        }
    });
}
