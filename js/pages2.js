// ============================================
// CognifyOS – Remaining Modules (Part 3)
// ============================================

// ---- DEEP WORK ----
let timerInterval = null, currentSession = null, timeRemaining = 0, isPaused = false;
function fmtTimer(s) { const m = Math.floor(s / 60), sec = s % 60; return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`; }

function DeepWorkPage() {
    const sessions = Store.get('sessions') || [];
    const settings = Store.get('settings') || {};
    const fd = settings.focusDuration || 25;
    const isActive = timerInterval !== null;
    const circ = 2 * Math.PI * 108;

    // Heatmap
    const now = new Date(), yr = now.getFullYear(), mo = now.getMonth(), dim = new Date(yr, mo + 1, 0).getDate(), mn = now.toLocaleString('en-US', { month: 'long' });
    const dsc = {}; sessions.forEach(s => { const dt = new Date(s.startTime); if (dt.getFullYear() === yr && dt.getMonth() === mo) { const day = dt.getDate(); if (!dsc[day]) dsc[day] = { total: 0, count: 0 }; dsc[day].total += (s.energy || 5) * (s.duration || 0); dsc[day].count++; } });
    const maxSc = Math.max(...Object.values(dsc).map(d => d.total), 1);
    const fd1 = new Date(yr, mo, 1).getDay();
    let heatCells = ''; for (let i = 0; i < fd1; i++)heatCells += `<div class="heatmap-cell empty"></div>`;
    for (let d = 1; d <= dim; d++) { const dd = dsc[d], int = dd ? Math.round((dd.total / maxSc) * 4) : 0, isT = d === now.getDate(), tip = dd ? `${dd.count} session${dd.count > 1 ? 's' : ''}` : 'No sessions'; heatCells += `<div class="tooltip-wrapper"><div class="heatmap-cell intensity-${int} ${isT ? 'today' : ''}">${d}</div><div class="tooltip">${tip}</div></div>`; }

    // Patterns
    const hourB = new Array(24).fill(0); sessions.forEach(s => { hourB[new Date(s.startTime).getHours()] += s.duration || 0; });
    const maxH = Math.max(...hourB, 1), peakH = hourB.indexOf(Math.max(...hourB));
    const totalDist = sessions.reduce((s, x) => s + (x.distractions?.length || 0), 0);
    const avgDist = sessions.length ? (totalDist / sessions.length).toFixed(1) : '0';
    const avgDur = sessions.length ? Math.round(sessions.reduce((s, x) => s + (x.duration || 0), 0) / sessions.length) : 0;

    return `<div class="page-header"><div class="page-header-left"><h1 class="page-title">Deep Work Console</h1><p class="page-subtitle">Maximize your focused productivity</p></div></div>
  <div class="page-body"><div class="grid grid-2" style="gap:var(--space-xl);">
  <div>
    <div class="card card-glow-cyan" style="margin-bottom:var(--space-lg);"><div class="card-body" style="text-align:center;padding:var(--space-2xl);">
      <div class="timer-display"><svg width="240" height="240" viewBox="0 0 240 240"><circle cx="120" cy="120" r="108" fill="none" stroke="rgba(255,255,255,0.04)" stroke-width="6"/><circle cx="120" cy="120" r="108" fill="none" stroke="var(--accent-cyan)" stroke-width="6" id="timer-ring" stroke-dasharray="${circ}" stroke-dashoffset="0" stroke-linecap="round" transform="rotate(-90 120 120)" style="transition:stroke-dashoffset 1s linear;filter:drop-shadow(0 0 8px rgba(34,211,238,0.3));"/><text x="120" y="110" text-anchor="middle" fill="var(--text-primary)" font-size="48" font-weight="700" font-family="var(--font-mono)" id="timer-text">${isActive ? fmtTimer(timeRemaining) : fmtTimer(fd * 60)}</text><text x="120" y="140" text-anchor="middle" fill="var(--text-tertiary)" font-size="13" id="timer-status">${isActive ? (isPaused ? 'PAUSED' : 'FOCUSING') : 'READY'}</text></svg></div>
      <div style="display:flex;justify-content:center;gap:var(--space-md);margin-top:var(--space-lg);">
        ${!isActive ? `<button class="btn btn-primary btn-lg" id="btn-start-focus">🎯 Start Focus</button>` : `<button class="btn btn-secondary" id="btn-pause-focus">${isPaused ? '▶ Resume' : '⏸ Pause'}</button><button class="btn btn-danger" id="btn-stop-focus">⏹ Stop</button>`}
      </div>
      ${!isActive ? `<div style="margin-top:var(--space-lg);"><div class="slider-container" style="max-width:300px;margin:0 auto;"><div class="slider-header"><span class="slider-label">Duration</span><span class="slider-value" id="duration-display">${fd} min</span></div><input type="range" id="focus-duration-slider" min="5" max="120" step="5" value="${fd}"></div></div>` : ''}
    </div></div>
    ${!isActive ? `<div class="card" style="margin-bottom:var(--space-lg);"><div class="card-header"><h4>Session Setup</h4></div><div class="card-body"><div class="form-group" style="margin-bottom:12px;"><label class="form-label">Session Tag</label><input class="form-input" id="session-tag" placeholder="What will you work on?"></div><div class="form-group"><label class="form-label">Energy Level (1–10)</label><div class="slider-container"><div class="slider-header"><span class="slider-label">Pre-Session Energy</span><span class="slider-value" id="energy-display">5</span></div><input type="range" id="pre-energy-slider" min="1" max="10" value="5"></div></div></div></div>` : `<div class="card" style="margin-bottom:var(--space-lg);"><div class="card-header"><h4>Distraction Log</h4><span class="tag tag-amber" id="distraction-count">${currentSession?.distractions?.length || 0}</span></div><div class="card-body"><div style="display:flex;gap:8px;"><input class="form-input" id="distraction-input" placeholder="Log a distraction..."><button class="btn btn-secondary btn-sm" id="btn-log-distraction">Log</button></div><div id="distraction-list" style="margin-top:12px;">${(currentSession?.distractions || []).map(d => `<div class="distraction-item"><span>⚡</span><span>${d.text}</span><span style="color:var(--text-muted);font-size:var(--text-xs);">${formatTime(d.time)}</span></div>`).join('')}</div></div></div>`}
  </div>
  <div>
    <div class="card card-glow-emerald" style="margin-bottom:var(--space-lg);"><div class="card-header"><h4>🔥 Mental Energy Heatmap</h4></div><div class="card-body">
      <div class="heatmap-container"><div class="heatmap-header"><h5>${mn} ${yr}</h5><div class="heatmap-legend"><span style="font-size:var(--text-xs);color:var(--text-muted);">Less</span>${[0, 1, 2, 3, 4].map(i => `<div class="heatmap-cell intensity-${i}" style="width:14px;height:14px;"></div>`).join('')}<span style="font-size:var(--text-xs);color:var(--text-muted);">More</span></div></div>
      <div class="heatmap-weekdays"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span></div><div class="heatmap-grid">${heatCells}</div></div></div></div>
    <div class="card" style="margin-bottom:var(--space-lg);"><div class="card-header"><h4>📊 Focus Patterns</h4></div><div class="card-body">
      ${sessions.length >= 2 ? `<div class="pattern-stats"><div class="pattern-stat"><span class="pattern-stat-value">${avgDur}m</span><span class="pattern-stat-label">Avg Session</span></div><div class="pattern-stat"><span class="pattern-stat-value">${avgDist}</span><span class="pattern-stat-label">Avg Distractions</span></div><div class="pattern-stat"><span class="pattern-stat-value">${peakH}:00</span><span class="pattern-stat-label">Peak Hour</span></div></div>
      <div class="hour-histogram"><div class="histogram-bars">${hourB.map((v, h) => `<div class="tooltip-wrapper" style="flex:1;"><div class="histogram-bar-wrapper"><div class="histogram-bar" style="height:${(v / maxH) * 100}%;"></div></div><div class="tooltip">${h}:00 — ${v}m</div>${h % 6 === 0 ? `<span class="histogram-hour-label">${h}</span>` : ''}</div>`).join('')}</div></div>` : '<p style="color:var(--text-muted);font-size:var(--text-sm);text-align:center;">Need more sessions for patterns</p>'}
    </div></div>
    <div class="card"><div class="card-header"><h4>Recent Sessions</h4></div><div class="card-body">
      ${sessions.length > 0 ? sessions.slice(-5).reverse().map(s => `<div class="recent-item"><div class="recent-item-icon" style="color:var(--accent-cyan)">◉</div><div class="recent-item-content"><div class="recent-item-title">${s.tag || 'Focus Session'}</div><div class="recent-item-meta">${formatDuration(s.duration || 0)} · ${formatDate(s.startTime)}</div></div><span class="tag tag-cyan">${s.energy || '—'}/10</span></div>`).join('') : '<div class="empty-state" style="padding:var(--space-lg) 0;"><p class="empty-state-desc">Start a session to see history</p></div>'}
    </div></div>
  </div></div></div>`;
}

function initDeepWork() {
    const c = document.getElementById('page-content'); if (!c) return;
    c.addEventListener('click', async e => {
        const t = e.target.closest('button') || e.target;
        if (t.id === 'btn-start-focus') { startFocusSession(c); }
        if (t.id === 'btn-pause-focus') { isPaused = !isPaused; const s = c.querySelector('#timer-status'); if (s) s.textContent = isPaused ? 'PAUSED' : 'FOCUSING'; t.innerHTML = isPaused ? '▶ Resume' : '⏸ Pause'; }
        if (t.id === 'btn-stop-focus') { await endFocusSession(c); }
        if (t.id === 'btn-log-distraction') { const inp = c.querySelector('#distraction-input'); if (inp && inp.value.trim() && currentSession) { currentSession.distractions.push({ text: inp.value.trim(), time: new Date().toISOString() }); inp.value = ''; const cnt = c.querySelector('#distraction-count'); if (cnt) cnt.textContent = currentSession.distractions.length; const lst = c.querySelector('#distraction-list'); if (lst) { const d = document.createElement('div'); d.className = 'distraction-item'; d.innerHTML = `<span>⚡</span><span>${currentSession.distractions.at(-1).text}</span>`; lst.appendChild(d); } } }
    });
    c.addEventListener('input', e => {
        if (e.target.id === 'focus-duration-slider') { const d = c.querySelector('#duration-display'); if (d) d.textContent = e.target.value + ' min'; const tt = c.querySelector('#timer-text'); if (tt) tt.textContent = fmtTimer(e.target.value * 60); }
        if (e.target.id === 'pre-energy-slider') { const d = c.querySelector('#energy-display'); if (d) d.textContent = e.target.value; }
    });
}

function startFocusSession(c) {
    const dur = parseInt(c.querySelector('#focus-duration-slider')?.value || 25);
    timeRemaining = dur * 60; isPaused = false;
    currentSession = { id: gid(), tag: c.querySelector('#session-tag')?.value || '', energy: parseInt(c.querySelector('#pre-energy-slider')?.value || 5), duration: dur, startTime: new Date().toISOString(), endTime: null, distractions: [], preEnergy: parseInt(c.querySelector('#pre-energy-slider')?.value || 5) };
    c.innerHTML = DeepWorkPage(); initDeepWork();
    const circ = 2 * Math.PI * 108, totalSec = dur * 60;
    timerInterval = setInterval(() => { if (!isPaused) { timeRemaining--; const tt = c.querySelector('#timer-text'), tr = c.querySelector('#timer-ring'); if (tt) tt.textContent = fmtTimer(Math.max(0, timeRemaining)); if (tr) { const p = 1 - (timeRemaining / totalSec); tr.setAttribute('stroke-dashoffset', circ * (1 - p)); } if (timeRemaining <= 0) endFocusSession(c); } }, 1000);
}
async function endFocusSession(c) {
    clearInterval(timerInterval); timerInterval = null;
    if (currentSession) {
        currentSession.endTime = new Date().toISOString(); currentSession.duration = Math.round((new Date(currentSession.endTime) - new Date(currentSession.startTime)) / 60000);
        const ss = Store.get('sessions') || []; ss.push({ ...currentSession }); Store.set('sessions', ss); Store.computeStats();
        try { await DB.add('sessions', currentSession); } catch (e) { } showToast(`Session complete! ${currentSession.duration}m focused.`, 'success'); currentSession = null;
    }
    isPaused = false; timeRemaining = 0; c.innerHTML = DeepWorkPage(); initDeepWork();
}
