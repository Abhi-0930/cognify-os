// ============================================
// CognifyOS – Deep Work Console Module
// ============================================

import Store from '../core/store.js';
import DB from '../core/db.js';
import { generateId, formatDuration, formatDate, formatTime } from '../core/utils.js';

let timerInterval = null;
let currentSession = null;
let timeRemaining = 0;
let isPaused = false;

function getMonthDays(year, month) {
    return new Date(year, month + 1, 0).getDate();
}

function renderHeatmap(sessions) {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = getMonthDays(year, month);
    const monthName = now.toLocaleString('en-US', { month: 'long' });

    // Calculate daily productivity scores
    const dailyScores = {};
    sessions.forEach(s => {
        const date = new Date(s.startTime);
        if (date.getFullYear() === year && date.getMonth() === month) {
            const day = date.getDate();
            if (!dailyScores[day]) dailyScores[day] = { total: 0, count: 0 };
            dailyScores[day].total += (s.energy || 5) * (s.duration || 0);
            dailyScores[day].count += 1;
        }
    });

    const maxScore = Math.max(...Object.values(dailyScores).map(d => d.total), 1);
    const firstDay = new Date(year, month, 1).getDay();

    let cells = '';
    // Empty cells for alignment
    for (let i = 0; i < firstDay; i++) {
        cells += `<div class="heatmap-cell empty"></div>`;
    }
    for (let d = 1; d <= daysInMonth; d++) {
        const dayData = dailyScores[d];
        const intensity = dayData ? Math.round((dayData.total / maxScore) * 4) : 0;
        const isToday = d === now.getDate();
        const tooltip = dayData
            ? `${dayData.count} session${dayData.count > 1 ? 's' : ''}`
            : 'No sessions';
        cells += `
      <div class="tooltip-wrapper">
        <div class="heatmap-cell intensity-${intensity} ${isToday ? 'today' : ''}" data-day="${d}">
          <span class="heatmap-day-num">${d}</span>
        </div>
        <div class="tooltip">${tooltip}</div>
      </div>
    `;
    }

    return `
    <div class="heatmap-container">
      <div class="heatmap-header">
        <h5>${monthName} ${year}</h5>
        <div class="heatmap-legend">
          <span style="font-size:var(--text-xs);color:var(--text-muted);">Less</span>
          <div class="heatmap-cell intensity-0" style="width:14px;height:14px;"></div>
          <div class="heatmap-cell intensity-1" style="width:14px;height:14px;"></div>
          <div class="heatmap-cell intensity-2" style="width:14px;height:14px;"></div>
          <div class="heatmap-cell intensity-3" style="width:14px;height:14px;"></div>
          <div class="heatmap-cell intensity-4" style="width:14px;height:14px;"></div>
          <span style="font-size:var(--text-xs);color:var(--text-muted);">More</span>
        </div>
      </div>
      <div class="heatmap-weekdays">
        <span>Sun</span><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span>
      </div>
      <div class="heatmap-grid">${cells}</div>
    </div>
  `;
}

function renderPatternCharts(sessions) {
    if (sessions.length < 2) {
        return '<p style="color:var(--text-muted);font-size:var(--text-sm);text-align:center;padding:20px;">Need more sessions for pattern analysis</p>';
    }

    // Hour-based histogram
    const hourBuckets = new Array(24).fill(0);
    sessions.forEach(s => {
        const hour = new Date(s.startTime).getHours();
        hourBuckets[hour] += s.duration || 0;
    });
    const maxHour = Math.max(...hourBuckets, 1);
    const peakHour = hourBuckets.indexOf(Math.max(...hourBuckets));

    // Distraction frequency
    const totalDistractions = sessions.reduce((sum, s) => sum + (s.distractions?.length || 0), 0);
    const avgDistractions = (totalDistractions / sessions.length).toFixed(1);
    const avgDuration = Math.round(sessions.reduce((sum, s) => sum + (s.duration || 0), 0) / sessions.length);

    return `
    <div class="pattern-stats">
      <div class="pattern-stat">
        <span class="pattern-stat-value">${avgDuration}m</span>
        <span class="pattern-stat-label">Avg Session</span>
      </div>
      <div class="pattern-stat">
        <span class="pattern-stat-value">${avgDistractions}</span>
        <span class="pattern-stat-label">Avg Distractions</span>
      </div>
      <div class="pattern-stat">
        <span class="pattern-stat-value">${peakHour}:00</span>
        <span class="pattern-stat-label">Peak Focus Hour</span>
      </div>
    </div>
    <div class="hour-histogram">
      <div class="histogram-label" style="margin-bottom:8px;">Focus Minutes by Hour</div>
      <div class="histogram-bars">
        ${hourBuckets.map((val, h) => `
          <div class="tooltip-wrapper" style="flex:1;">
            <div class="histogram-bar-wrapper">
              <div class="histogram-bar" style="height:${(val / maxHour) * 100}%;"></div>
            </div>
            <div class="tooltip">${h}:00 — ${val}m</div>
            ${h % 4 === 0 ? `<span class="histogram-hour-label">${h}</span>` : ''}
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

export default function DeepWorkPage() {
    const sessions = Store.get('sessions') || [];
    const settings = Store.get('settings') || {};
    const focusDuration = settings.focusDuration || 25;
    const isActive = timerInterval !== null;

    return `
    <div class="page-header">
      <div class="page-header-left">
        <h1 class="page-title">Deep Work Console</h1>
        <p class="page-subtitle">Maximize your focused productivity</p>
      </div>
    </div>

    <div class="page-body">
      <div class="grid grid-2" style="gap:var(--space-xl);">
        <!-- Left: Timer -->
        <div>
          <!-- Timer Card -->
          <div class="card card-glow-cyan" style="margin-bottom:var(--space-lg);">
            <div class="card-body" style="text-align:center;padding:var(--space-2xl);">
              <div class="timer-display" id="timer-display">
                <svg width="240" height="240" viewBox="0 0 240 240">
                  <circle cx="120" cy="120" r="108" fill="none" stroke="rgba(255,255,255,0.04)" stroke-width="6"/>
                  <circle cx="120" cy="120" r="108" fill="none" stroke="var(--accent-cyan)" stroke-width="6"
                    id="timer-ring"
                    stroke-dasharray="${2 * Math.PI * 108}" stroke-dashoffset="0"
                    stroke-linecap="round" transform="rotate(-90 120 120)"
                    style="transition: stroke-dashoffset 1s linear; filter: drop-shadow(0 0 8px rgba(34,211,238,0.3));"/>
                  <text x="120" y="110" text-anchor="middle" fill="var(--text-primary)" font-size="48" font-weight="700" font-family="var(--font-mono)" id="timer-text">${formatTimerDisplay(focusDuration * 60)}</text>
                  <text x="120" y="140" text-anchor="middle" fill="var(--text-tertiary)" font-size="13" font-family="var(--font-sans)" id="timer-status">${isActive ? (isPaused ? 'PAUSED' : 'FOCUSING') : 'READY'}</text>
                </svg>
              </div>

              <div style="display:flex;justify-content:center;gap:var(--space-md);margin-top:var(--space-lg);">
                ${!isActive ? `
                  <button class="btn btn-primary btn-lg" id="btn-start-focus">🎯 Start Focus</button>
                ` : `
                  <button class="btn btn-secondary" id="btn-pause-focus">${isPaused ? '▶ Resume' : '⏸ Pause'}</button>
                  <button class="btn btn-danger" id="btn-stop-focus">⏹ Stop</button>
                `}
              </div>

              ${!isActive ? `
                <div style="margin-top:var(--space-lg);">
                  <div class="slider-container" style="max-width:300px;margin:0 auto;">
                    <div class="slider-header">
                      <span class="slider-label">Duration</span>
                      <span class="slider-value" id="duration-display">${focusDuration} min</span>
                    </div>
                    <input type="range" id="focus-duration-slider" min="5" max="120" step="5" value="${focusDuration}">
                  </div>
                </div>
              ` : ''}
            </div>
          </div>

          <!-- Pre-session Setup (when not active) -->
          ${!isActive ? `
            <div class="card" style="margin-bottom:var(--space-lg);">
              <div class="card-header"><h4>Session Setup</h4></div>
              <div class="card-body">
                <div class="form-group" style="margin-bottom:12px;">
                  <label class="form-label">Session Tag</label>
                  <input class="form-input" id="session-tag" placeholder="What will you work on?">
                </div>
                <div class="form-group">
                  <label class="form-label">Energy Level (1–10)</label>
                  <div class="slider-container">
                    <div class="slider-header">
                      <span class="slider-label">Pre-Session Energy</span>
                      <span class="slider-value" id="energy-display">5</span>
                    </div>
                    <input type="range" id="pre-energy-slider" min="1" max="10" value="5">
                  </div>
                </div>
              </div>
            </div>
          ` : `
            <!-- Distraction Logger (during session) -->
            <div class="card" style="margin-bottom:var(--space-lg);">
              <div class="card-header">
                <h4>Distraction Log</h4>
                <span class="tag tag-amber" id="distraction-count">${currentSession?.distractions?.length || 0}</span>
              </div>
              <div class="card-body">
                <div style="display:flex;gap:8px;">
                  <input class="form-input" id="distraction-input" placeholder="Log a distraction...">
                  <button class="btn btn-secondary btn-sm" id="btn-log-distraction">Log</button>
                </div>
                <div id="distraction-list" style="margin-top:12px;">
                  ${(currentSession?.distractions || []).map(d => `
                    <div class="distraction-item">
                      <span>⚡</span>
                      <span>${d.text}</span>
                      <span style="color:var(--text-muted);font-size:var(--text-xs);">${formatTime(d.time)}</span>
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>
          `}
        </div>

        <!-- Right: Analytics -->
        <div>
          <!-- Mental Energy Heatmap -->
          <div class="card card-glow-emerald" style="margin-bottom:var(--space-lg);">
            <div class="card-header">
              <h4>🔥 Mental Energy Heatmap</h4>
            </div>
            <div class="card-body">
              ${renderHeatmap(sessions)}
            </div>
          </div>

          <!-- Pattern Analysis -->
          <div class="card" style="margin-bottom:var(--space-lg);">
            <div class="card-header">
              <h4>📊 Focus Patterns</h4>
            </div>
            <div class="card-body">
              ${renderPatternCharts(sessions)}
            </div>
          </div>

          <!-- Recent Sessions -->
          <div class="card">
            <div class="card-header">
              <h4>Recent Sessions</h4>
            </div>
            <div class="card-body">
              ${sessions.length > 0 ? sessions.slice(-5).reverse().map(s => `
                <div class="recent-item">
                  <div class="recent-item-icon" style="color: var(--accent-cyan)">◉</div>
                  <div class="recent-item-content">
                    <div class="recent-item-title">${s.tag || 'Focus Session'}</div>
                    <div class="recent-item-meta">${formatDuration(s.duration || 0)} · ${formatDate(s.startTime)} · ${s.distractions?.length || 0} distractions</div>
                  </div>
                  <span class="tag tag-cyan">${s.energy || '—'}/10</span>
                </div>
              `).join('') : `
                <div class="empty-state" style="padding:var(--space-lg) 0;">
                  <p class="empty-state-desc">Complete focus sessions to see your history</p>
                </div>
              `}
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function formatTimerDisplay(seconds) {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function initDeepWork() {
    const container = document.getElementById('page-content');
    if (!container) return;

    container.addEventListener('click', async (e) => {
        const target = e.target.closest('button') || e.target;

        if (target.id === 'btn-start-focus') {
            startSession(container);
        }

        if (target.id === 'btn-pause-focus') {
            isPaused = !isPaused;
            const statusEl = container.querySelector('#timer-status');
            if (statusEl) statusEl.textContent = isPaused ? 'PAUSED' : 'FOCUSING';
            target.innerHTML = isPaused ? '▶ Resume' : '⏸ Pause';
        }

        if (target.id === 'btn-stop-focus') {
            await endSession(container);
        }

        if (target.id === 'btn-log-distraction') {
            const input = container.querySelector('#distraction-input');
            if (input && input.value.trim() && currentSession) {
                currentSession.distractions.push({
                    text: input.value.trim(),
                    time: new Date().toISOString(),
                });
                input.value = '';
                const countEl = container.querySelector('#distraction-count');
                if (countEl) countEl.textContent = currentSession.distractions.length;
                const listEl = container.querySelector('#distraction-list');
                if (listEl) {
                    const item = document.createElement('div');
                    item.className = 'distraction-item';
                    item.innerHTML = `<span>⚡</span><span>${currentSession.distractions.at(-1).text}</span><span style="color:var(--text-muted);font-size:var(--text-xs);">${formatTime(currentSession.distractions.at(-1).time)}</span>`;
                    listEl.appendChild(item);
                }
            }
        }
    });

    container.addEventListener('input', (e) => {
        if (e.target.id === 'focus-duration-slider') {
            const display = container.querySelector('#duration-display');
            if (display) display.textContent = e.target.value + ' min';
            const timerText = container.querySelector('#timer-text');
            if (timerText) timerText.textContent = formatTimerDisplay(e.target.value * 60);
        }
        if (e.target.id === 'pre-energy-slider') {
            const display = container.querySelector('#energy-display');
            if (display) display.textContent = e.target.value;
        }
    });
}

function startSession(container) {
    const durationSlider = container.querySelector('#focus-duration-slider');
    const tagInput = container.querySelector('#session-tag');
    const energySlider = container.querySelector('#pre-energy-slider');

    const duration = parseInt(durationSlider?.value || 25);
    timeRemaining = duration * 60;

    currentSession = {
        id: generateId(),
        tag: tagInput?.value || '',
        energy: parseInt(energySlider?.value || 5),
        duration: duration,
        startTime: new Date().toISOString(),
        endTime: null,
        distractions: [],
        preEnergy: parseInt(energySlider?.value || 5),
        postEnergy: null,
        mood: null,
        reflection: '',
    };

    isPaused = false;
    const circumference = 2 * Math.PI * 108;
    const totalSeconds = duration * 60;

    // Re-render with active state
    container.innerHTML = DeepWorkPage();
    initDeepWork();

    timerInterval = setInterval(() => {
        if (!isPaused) {
            timeRemaining--;

            const timerText = container.querySelector('#timer-text');
            const timerRing = container.querySelector('#timer-ring');

            if (timerText) timerText.textContent = formatTimerDisplay(Math.max(0, timeRemaining));
            if (timerRing) {
                const progress = 1 - (timeRemaining / totalSeconds);
                timerRing.setAttribute('stroke-dashoffset', circumference * (1 - progress));
            }

            if (timeRemaining <= 0) {
                endSession(container);
            }
        }
    }, 1000);
}

async function endSession(container) {
    clearInterval(timerInterval);
    timerInterval = null;

    if (currentSession) {
        currentSession.endTime = new Date().toISOString();
        const elapsed = Math.round((new Date(currentSession.endTime) - new Date(currentSession.startTime)) / 60000);
        currentSession.duration = elapsed;

        // Save session
        const sessions = Store.get('sessions') || [];
        sessions.push({ ...currentSession });
        Store.set('sessions', sessions);
        Store.computeStats();

        try {
            await DB.add('sessions', currentSession);
        } catch (e) {
            console.error('[DeepWork] Failed to save session:', e);
        }

        window.CognifyOS?.toast(`Session complete! ${elapsed} minutes focused.`, 'success');
        currentSession = null;
    }

    isPaused = false;
    timeRemaining = 0;

    // Re-render
    container.innerHTML = DeepWorkPage();
    initDeepWork();
}
