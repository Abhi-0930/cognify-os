// ============================================
// CognifyOS – Bundled Application
// ============================================

// ---- STORE ----
const Store = (() => {
    let state = {
        decisions: [], sessions: [], thoughts: [], biases: [], goals: [],
        settings: { theme: 'default', apiKey: '', focusDuration: 25, breakDuration: 5, notifications: true, sound: true, keyboardShortcuts: true },
        ui: { currentPage: 'dashboard', sidebarOpen: true, modalOpen: null, loading: false },
        stats: { totalDecisions: 0, totalSessions: 0, totalFocusMinutes: 0, avgDecisionQuality: 0, activeBiases: 0, cognitiveLoad: 0 }
    };
    const listeners = new Map();
    let lid = 0;
    const dc = o => JSON.parse(JSON.stringify(o));
    function get(path) {
        const keys = path.split('.'); let c = state;
        for (const k of keys) { if (c == null) return undefined; c = c[k]; }
        return dc(c);
    }
    function set(path, value) {
        const keys = path.split('.'); const last = keys.pop(); let c = state;
        for (const k of keys) { if (!(k in c)) c[k] = {}; c = c[k]; }
        c[last] = value;
        listeners.forEach((cbs, sp) => {
            if (path.startsWith(sp) || sp.startsWith(path)) cbs.forEach(cb => { try { cb(value); } catch (e) { console.error(e); } });
        });
    }
    function subscribe(path, cb) {
        const id = ++lid;
        if (!listeners.has(path)) listeners.set(path, new Map());
        listeners.get(path).set(id, cb);
        return () => { const pl = listeners.get(path); if (pl) { pl.delete(id); if (!pl.size) listeners.delete(path); } };
    }
    function push(path, item) { const arr = get(path) || []; arr.push(item); set(path, arr); }
    function computeStats() {
        const d = get('decisions') || [], s = get('sessions') || [], b = get('biases') || [];
        const tfm = s.reduce((sum, x) => sum + (x.duration || 0), 0);
        const cd = d.filter(x => x.status === 'completed');
        const aq = cd.length > 0 ? cd.reduce((sum, x) => sum + (x.qualityScore || 0), 0) / cd.length : 0;
        const ad = d.filter(x => x.status === 'active').length;
        const tc = d.reduce((sum, x) => sum + (x.criteria?.length || 0), 0);
        set('stats', { totalDecisions: d.length, totalSessions: s.length, totalFocusMinutes: tfm, avgDecisionQuality: Math.round(aq), activeBiases: b.filter(x => x.status === 'active').length, cognitiveLoad: Math.min(100, ad * 15 + tc * 3) });
    }
    return { get, set, subscribe, push, computeStats, getState: () => dc(state) };
})();

// ---- DB ----
const DB = (() => {
    let db = null;
    const STORES = {
        decisions: { keyPath: 'id', indices: ['status', 'createdAt', 'updatedAt'] },
        sessions: { keyPath: 'id', indices: ['type', 'startTime', 'endTime'] },
        thoughtGraphs: { keyPath: 'id', indices: ['createdAt', 'updatedAt'] },
        biasLogs: { keyPath: 'id', indices: ['biasType', 'createdAt', 'emotionalState'] },
        goals: { keyPath: 'id', indices: ['status', 'priority', 'deadline'] }
    };
    function init() {
        return new Promise((res, rej) => {
            const rq = indexedDB.open('CognifyOS', 1);
            rq.onerror = () => rej(rq.error);
            rq.onupgradeneeded = e => {
                const d = e.target.result;
                Object.entries(STORES).forEach(([n, c]) => {
                    if (!d.objectStoreNames.contains(n)) {
                        const s = d.createObjectStore(n, { keyPath: c.keyPath });
                        c.indices.forEach(i => s.createIndex(i, i, { unique: false }));
                    }
                });
            };
            rq.onsuccess = e => { db = e.target.result; res(db); };
        });
    }
    function gs(n, m = 'readonly') { return db.transaction(n, m).objectStore(n); }
    function add(n, data) {
        return new Promise((res, rej) => {
            const r = { ...data, id: data.id || gid(), createdAt: data.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString() };
            const rq = gs(n, 'readwrite').add(r); rq.onsuccess = () => res(r); rq.onerror = () => rej(rq.error);
        });
    }
    function getAll(n) { return new Promise((res, rej) => { const rq = gs(n).getAll(); rq.onsuccess = () => res(rq.result || []); rq.onerror = () => rej(rq.error); }); }
    function update(n, data) {
        return new Promise((res, rej) => {
            const r = { ...data, updatedAt: new Date().toISOString() };
            const rq = gs(n, 'readwrite').put(r); rq.onsuccess = () => res(r); rq.onerror = () => rej(rq.error);
        });
    }
    function remove(n, id) { return new Promise((res, rej) => { const rq = gs(n, 'readwrite').delete(id); rq.onsuccess = () => res(); rq.onerror = () => rej(rq.error); }); }
    function gid() { return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`; }
    return { init, add, getAll, update, remove, generateId: gid };
})();

// ---- UTILS ----
function gid() { return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`; }
function formatDate(d) { return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }); }
function formatTime(d) { return new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }); }
function formatDuration(m) { if (m < 60) return `${m}m`; const h = Math.floor(m / 60); const r = m % 60; return r ? `${h}h ${r}m` : `${h}h`; }
function formatRelativeTime(d) {
    const diff = Math.floor((Date.now() - new Date(d)) / 1000);
    if (diff < 60) return 'just now'; if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`; if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    return formatDate(d);
}
function debounce(fn, d = 300) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), d); }; }
function throttle(fn, l = 100) { let i = false; return (...a) => { if (!i) { fn(...a); i = true; setTimeout(() => i = false, l); } }; }
function saveToLocal(k, d) { try { localStorage.setItem('cognifyos_' + k, JSON.stringify(d)); } catch (e) { } }
function loadFromLocal(k, fb = null) { try { const d = localStorage.getItem('cognifyos_' + k); return d ? JSON.parse(d) : fb; } catch (e) { return fb; } }

// ---- ROUTER ----
const Router = (() => {
    const routes = new Map(); let current = null; let container = null;
    function register(p, h) { routes.set(p, h); }
    function registerAll(m) { Object.entries(m).forEach(([p, h]) => routes.set(p, h)); }
    function init(el) {
        container = el;
        document.addEventListener('click', e => { const l = e.target.closest('[data-route]'); if (l) { e.preventDefault(); navigate(l.dataset.route); } });
        window.addEventListener('popstate', e => { loadRoute(e.state?.path || 'dashboard', false); });
        navigate(window.location.hash.slice(1) || 'dashboard');
    }
    function navigate(p) { if (p === current) return; window.history.pushState({ path: p }, '', '#' + p); loadRoute(p, true); }
    async function loadRoute(p, isNew) {
        const h = routes.get(p); if (!h) { loadRoute('dashboard', false); return; }
        current = p;
        document.querySelectorAll('.nav-item').forEach(i => i.classList.toggle('active', i.dataset.route === p));
        if (container && isNew) { container.style.opacity = '0'; container.style.transform = 'translateY(8px)'; }
        await new Promise(r => setTimeout(r, 150));
        if (container) {
            try { const c = await h(); container.innerHTML = typeof c === 'string' ? c : ''; } catch (e) {
                console.error(e); container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">⚠️</div><h3 class="empty-state-title">Error loading page</h3></div>';
            }
            requestAnimationFrame(() => { container.style.transition = 'opacity 0.3s ease, transform 0.3s ease'; container.style.opacity = '1'; container.style.transform = 'translateY(0)'; });
        }
        window.dispatchEvent(new CustomEvent('routechange', { detail: { path: p } }));
    }
    return { register, registerAll, init, navigate, getCurrent: () => current };
})();

// ---- TOAST ----
function showToast(message, type = 'info', duration = 3500) {
    const c = document.getElementById('toast-container'); if (!c) return;
    const icons = { success: '✓', error: '✗', warning: '⚠', info: 'ℹ' };
    const t = document.createElement('div'); t.className = `toast ${type}`;
    t.innerHTML = `<span class="toast-icon">${icons[type] || 'ℹ'}</span><div class="toast-content"><div class="toast-title">${message}</div></div><span class="toast-close" onclick="this.parentElement.remove()">✕</span>`;
    c.appendChild(t); requestAnimationFrame(() => t.classList.add('show'));
    setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 400); }, duration);
}

// ---- GROQ CLIENT ----
let GROQ_KEY = '';
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'llama-3.3-70b-versatile';

async function callGroq(prompt, sysInstr = '') {
    if (!GROQ_KEY) throw new Error('Groq API key not configured');
    const messages = [];
    if (sysInstr) messages.push({ role: 'system', content: sysInstr });
    messages.push({ role: 'user', content: prompt });

    const body = {
        model: GROQ_MODEL,
        messages: messages,
        temperature: 0.7,
        max_tokens: 2048,
        response_format: { type: 'json_object' }
    };

    const res = await fetch(GROQ_URL, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${GROQ_KEY}`
        },
        body: JSON.stringify(body)
    });

    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error?.message || `Groq API error: ${res.status}`);
    }

    const data = await res.json();
    const text = data.choices?.[0]?.message?.content;
    if (!text) throw new Error('Empty response');

    try {
        return JSON.parse(text);
    } catch {
        const m = text.match(/```(?:json)?\s*([\s\S]*?)```/);
        if (m) return JSON.parse(m[1].trim());
        return { rawText: text };
    }
}

async function analyzeDecision(decision) {
    return callGroq(`Analyze this decision:\nTitle: "${decision.title}"\nDescription: "${decision.description}"\nCriteria: ${JSON.stringify(decision.criteria?.map(c => ({ name: c.name, weight: c.weight })))}\nOptions: ${JSON.stringify(decision.options?.map(o => o.name))}\n\nReturn JSON: {"missingCriteria":[],"detectedBiasLanguage":[],"tradeoffInsights":[],"riskWarnings":[]}`, 'You are a decision science expert.');
}

async function generateStrategicPlan(data) {
    return callGroq(`Generate strategic plan based on:\nGoals: ${JSON.stringify(data.goals?.map(g => g.title) || [])}\nDecisions: ${data.stats?.totalDecisions || 0}\nFocus Minutes: ${data.stats?.totalFocusMinutes || 0}\nQuality: ${data.stats?.avgDecisionQuality || 0}%\nLoad: ${data.stats?.cognitiveLoad || 0}/100\n\nReturn JSON: {"thirtyDay":[],"sixtyDay":[],"ninetyDay":[],"riskAlerts":[],"missingMilestones":[]}`, 'You are a strategic planning AI.');
}

window.CognifyOS_AI = {
    setApiKey: (key) => { GROQ_KEY = key; },
    analyzeDecision,
    generateStrategicPlan
};
