// ============================================
// CognifyOS – Dashboard Module
// ============================================

import Store from '../core/store.js';
import { $, createElement, formatNumber, formatDuration, formatRelativeTime, animateValue } from '../core/utils.js';

function renderCognitiveLoadGauge(load) {
    const circumference = 2 * Math.PI * 54;
    const offset = circumference - (load / 100) * circumference;
    const color = load > 75 ? '#f43f5e' : load > 50 ? '#fbbf24' : load > 25 ? '#6366f1' : '#34d399';

    return `
    <div class="cognitive-gauge">
      <svg width="140" height="140" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r="54" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="8"/>
        <circle cx="60" cy="60" r="54" fill="none" stroke="${color}" stroke-width="8"
          stroke-dasharray="${circumference}" stroke-dashoffset="${offset}"
          stroke-linecap="round" transform="rotate(-90 60 60)"
          style="transition: stroke-dashoffset 1s ease, stroke 0.5s ease; filter: drop-shadow(0 0 6px ${color}40)"/>
        <text x="60" y="55" text-anchor="middle" fill="${color}" font-size="28" font-weight="700" font-family="var(--font-sans)">${load}</text>
        <text x="60" y="72" text-anchor="middle" fill="var(--text-tertiary)" font-size="10" font-weight="500" font-family="var(--font-sans)">COGNITIVE LOAD</text>
      </svg>
    </div>
  `;
}

export default function DashboardPage() {
    const stats = Store.get('stats');
    const decisions = Store.get('decisions') || [];
    const sessions = Store.get('sessions') || [];
    const recentDecisions = decisions.slice(-3).reverse();
    const recentSessions = sessions.slice(-3).reverse();

    return `
    <div class="page-header">
      <div class="page-header-left">
        <h1 class="page-title">Dashboard</h1>
        <p class="page-subtitle">Your cognitive command center</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-secondary btn-sm" onclick="window.CognifyOS.quickAction('decision')">
          <span>⚡</span> Quick Decision
        </button>
        <button class="btn btn-primary btn-sm" onclick="window.CognifyOS.quickAction('focus')">
          <span>🎯</span> Start Focus
        </button>
      </div>
    </div>

    <div class="page-body">
      <!-- Stats Row -->
      <div class="grid grid-4 stagger-children" style="margin-bottom: var(--space-xl);">
        <div class="card stat-card card-glow-primary animate-fade-in-up">
          <div class="stat-card-icon primary">🎯</div>
          <div class="stat-card-value" data-counter="${stats.totalDecisions}">${stats.totalDecisions}</div>
          <div class="stat-card-label">Decisions Made</div>
        </div>
        <div class="card stat-card card-glow-cyan animate-fade-in-up">
          <div class="stat-card-icon cyan">⏱️</div>
          <div class="stat-card-value">${formatDuration(stats.totalFocusMinutes)}</div>
          <div class="stat-card-label">Focus Time</div>
        </div>
        <div class="card stat-card card-glow-emerald animate-fade-in-up">
          <div class="stat-card-icon emerald">📊</div>
          <div class="stat-card-value">${stats.avgDecisionQuality}%</div>
          <div class="stat-card-label">Decision Quality</div>
        </div>
        <div class="card stat-card card-glow-primary animate-fade-in-up">
          <div class="stat-card-icon amber">🧠</div>
          <div class="stat-card-value">${stats.activeBiases}</div>
          <div class="stat-card-label">Active Biases</div>
        </div>
      </div>

      <div class="grid grid-3" style="margin-bottom: var(--space-xl);">
        <!-- Cognitive Load Gauge -->
        <div class="card card-glow-primary animate-fade-in-up">
          <div class="card-header">
            <h4>Cognitive Load</h4>
            <span class="tag tag-${stats.cognitiveLoad > 60 ? 'rose' : stats.cognitiveLoad > 30 ? 'amber' : 'emerald'}">${stats.cognitiveLoad > 60 ? 'High' : stats.cognitiveLoad > 30 ? 'Medium' : 'Low'}</span>
          </div>
          <div class="card-body" style="display:flex;justify-content:center;">
            ${renderCognitiveLoadGauge(stats.cognitiveLoad)}
          </div>
        </div>

        <!-- Recent Decisions -->
        <div class="card animate-fade-in-up">
          <div class="card-header">
            <h4>Recent Decisions</h4>
            <button class="btn btn-ghost btn-sm" data-route="decision-lab">View All →</button>
          </div>
          <div class="card-body">
            ${recentDecisions.length > 0 ? recentDecisions.map(d => `
              <div class="recent-item">
                <div class="recent-item-icon" style="color: var(--accent-primary)">◈</div>
                <div class="recent-item-content">
                  <div class="recent-item-title">${d.title}</div>
                  <div class="recent-item-meta">${formatRelativeTime(d.createdAt)} · ${d.criteria?.length || 0} criteria</div>
                </div>
                <span class="tag tag-${d.status === 'completed' ? 'emerald' : d.status === 'active' ? 'primary' : 'amber'}">${d.status}</span>
              </div>
            `).join('') : `
              <div class="empty-state" style="padding: var(--space-lg) 0;">
                <div class="empty-state-icon" style="font-size:32px;">🎯</div>
                <p class="empty-state-desc">No decisions yet. Create your first one!</p>
              </div>
            `}
          </div>
        </div>

        <!-- Recent Sessions -->
        <div class="card animate-fade-in-up">
          <div class="card-header">
            <h4>Focus Sessions</h4>
            <button class="btn btn-ghost btn-sm" data-route="deep-work">View All →</button>
          </div>
          <div class="card-body">
            ${recentSessions.length > 0 ? recentSessions.map(s => `
              <div class="recent-item">
                <div class="recent-item-icon" style="color: var(--accent-cyan)">◉</div>
                <div class="recent-item-content">
                  <div class="recent-item-title">${s.tag || 'Focus Session'}</div>
                  <div class="recent-item-meta">${formatDuration(s.duration || 0)} · ${formatRelativeTime(s.startTime)}</div>
                </div>
                <span class="tag tag-cyan">${s.energy || '—'}/10</span>
              </div>
            `).join('') : `
              <div class="empty-state" style="padding: var(--space-lg) 0;">
                <div class="empty-state-icon" style="font-size:32px;">⏱️</div>
                <p class="empty-state-desc">No sessions yet. Start a deep work session!</p>
              </div>
            `}
          </div>
        </div>
      </div>

      <!-- Quick Actions -->
      <div class="card animate-fade-in-up">
        <div class="card-header">
          <h4>Quick Actions</h4>
        </div>
        <div class="card-body">
          <div class="quick-actions-grid">
            <button class="quick-action-btn" data-route="decision-lab">
              <span class="quick-action-icon" style="background: rgba(99,102,241,0.12); color: var(--accent-primary);">⚖️</span>
              <span class="quick-action-label">New Decision</span>
              <span class="quick-action-shortcut">D</span>
            </button>
            <button class="quick-action-btn" data-route="deep-work">
              <span class="quick-action-icon" style="background: rgba(34,211,238,0.12); color: var(--accent-cyan);">🎯</span>
              <span class="quick-action-label">Focus Session</span>
              <span class="quick-action-shortcut">F</span>
            </button>
            <button class="quick-action-btn" data-route="thought-graph">
              <span class="quick-action-icon" style="background: rgba(52,211,153,0.12); color: var(--accent-emerald);">🕸️</span>
              <span class="quick-action-label">Thought Map</span>
              <span class="quick-action-shortcut">T</span>
            </button>
            <button class="quick-action-btn" data-route="insights">
              <span class="quick-action-icon" style="background: rgba(251,191,36,0.12); color: var(--accent-amber);">📊</span>
              <span class="quick-action-label">View Insights</span>
              <span class="quick-action-shortcut">I</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}
