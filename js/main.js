// ============================================
// CognifyOS – Main Entry Point
// ============================================

import Store from './core/store.js';
import Router from './core/router.js';
import DB from './core/db.js';
import { loadFromLocal, saveToLocal } from './core/utils.js';
import { setApiKey, analyzeDecision, generateStrategicPlan } from './ai/geminiClient.js';

import DashboardPage from './modules/dashboard.js';
import DecisionLabPage, { initDecisionLab } from './modules/decisionLab.js';
import DeepWorkPage, { initDeepWork } from './modules/deepWork.js';
import ThoughtGraphPage, { initThoughtGraph } from './modules/thoughtGraph.js';
import BiasTrackerPage, { initBiasTracker } from './modules/biasTracker.js';
import InsightsPage, { initInsights } from './modules/insights.js';
import SettingsPage, { initSettings } from './modules/settings.js';

// ---- Toast System ----
function showToast(message, type = 'info', duration = 3500) {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const icons = { success: '✓', error: '✗', warning: '⚠', info: 'ℹ' };
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
    <span class="toast-icon">${icons[type] || 'ℹ'}</span>
    <div class="toast-content">
      <div class="toast-title">${message}</div>
    </div>
    <span class="toast-close" onclick="this.parentElement.remove()">✕</span>
  `;

    container.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));

    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 400);
    }, duration);
}

// ---- Global API ----
window.CognifyOS = {
    toast: showToast,
    quickAction: (type) => {
        if (type === 'decision') Router.navigate('decision-lab');
        else if (type === 'focus') Router.navigate('deep-work');
    },
    getAIInsights: async (decision) => {
        return analyzeDecision(decision);
    },
    getStrategicPlan: async () => {
        const stats = Store.get('stats');
        const biases = Store.get('biases') || [];
        const biasFreq = {};
        biases.forEach(b => { biasFreq[b.biasType] = (biasFreq[b.biasType] || 0) + 1; });
        const topBiases = Object.entries(biasFreq).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([type]) => type);
        return generateStrategicPlan({ goals: Store.get('goals'), stats, topBiases });
    },
    updateApiKey: (key) => setApiKey(key),
};

// ---- Page Init Map ----
const pageInitMap = {
    'dashboard': null,
    'decision-lab': initDecisionLab,
    'deep-work': initDeepWork,
    'thought-graph': initThoughtGraph,
    'insights': initInsights,
    'bias-tracker': initBiasTracker,
    'settings': initSettings,
};

// ---- Initialize App ----
async function initApp() {
    // Initialize IndexedDB
    try {
        await DB.init();
    } catch (err) {
        console.error('[CognifyOS] DB init failed:', err);
    }

    // Load persisted data
    const savedSettings = loadFromLocal('settings');
    if (savedSettings) {
        Store.set('settings', savedSettings);
        if (savedSettings.apiKey) setApiKey(savedSettings.apiKey);
        if (savedSettings.theme && savedSettings.theme !== 'default') {
            document.documentElement.setAttribute('data-theme', savedSettings.theme);
        }
    }

    // Load data from IndexedDB
    try {
        const [decisions, sessions, thoughts, biasLogs, goals] = await Promise.all([
            DB.getAll('decisions'),
            DB.getAll('sessions'),
            DB.getAll('thoughtGraphs'),
            DB.getAll('biasLogs'),
            DB.getAll('goals'),
        ]);
        Store.set('decisions', decisions);
        Store.set('sessions', sessions);
        Store.set('thoughts', thoughts);
        Store.set('biases', biasLogs);
        Store.set('goals', goals);
        Store.computeStats();
    } catch (err) {
        console.error('[CognifyOS] Data load failed:', err);
    }

    // Register routes
    Router.registerAll({
        'dashboard': () => DashboardPage(),
        'decision-lab': () => DecisionLabPage(),
        'deep-work': () => DeepWorkPage(),
        'thought-graph': () => ThoughtGraphPage(),
        'insights': () => InsightsPage(),
        'bias-tracker': () => BiasTrackerPage(),
        'settings': () => SettingsPage(),
    });

    // Route change middleware — init page modules
    window.addEventListener('routechange', (e) => {
        const initFn = pageInitMap[e.detail.path];
        if (initFn) {
            requestAnimationFrame(() => initFn());
        }
    });

    // Initialize router
    const contentEl = document.getElementById('page-content');
    Router.init(contentEl);

    // ---- Keyboard Shortcuts ----
    document.addEventListener('keydown', (e) => {
        const settings = Store.get('settings');
        if (!settings.keyboardShortcuts) return;

        // Don't hijack when typing in inputs
        if (e.target.matches('input, textarea, select')) return;

        switch (e.key.toLowerCase()) {
            case 'd': e.preventDefault(); Router.navigate('decision-lab'); break;
            case 'f': e.preventDefault(); Router.navigate('deep-work'); break;
            case 't': e.preventDefault(); Router.navigate('thought-graph'); break;
            case 'i': e.preventDefault(); Router.navigate('insights'); break;
            case 'b': e.preventDefault(); Router.navigate('bias-tracker'); break;
            case 'h': e.preventDefault(); Router.navigate('dashboard'); break;
            case '?':
                e.preventDefault();
                showToast('Shortcuts: D=Decision, F=Focus, T=Thoughts, I=Insights, B=Bias, H=Home', 'info', 5000);
                break;
        }
    });

    // Auto-save settings periodically
    setInterval(() => {
        saveToLocal('settings', Store.get('settings'));
    }, 30000);

    console.log('%c🧠 CognifyOS Initialized', 'color: #6366f1; font-size: 16px; font-weight: bold;');
}

// Boot
document.addEventListener('DOMContentLoaded', initApp);
