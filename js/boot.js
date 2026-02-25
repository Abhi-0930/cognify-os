// ============================================
// CognifyOS – Boot Sequence (Part 5)
// ============================================

const pageInitMap = {
    'dashboard': null,
    'decision-lab': initDecisionLab,
    'deep-work': initDeepWork,
    'thought-graph': initThoughtGraph,
    'insights': initInsights,
    'bias-tracker': initBiasTracker,
    'settings': initSettings,
};

window.CognifyOS = {
    toast: showToast,
    quickAction: (type) => {
        if (type === 'decision') Router.navigate('decision-lab');
        else if (type === 'focus') Router.navigate('deep-work');
    },
    updateApiKey: (key) => {
        if (window.CognifyOS_AI) window.CognifyOS_AI.setApiKey(key);
        else console.warn('AI Client not loaded');
    },
};

async function initApp() {
    // Initialize IndexedDB
    try { await DB.init(); } catch (err) { console.error('[CognifyOS] DB init failed:', err); }

    // Load settings
    const savedSettings = loadFromLocal('settings') || {};
    if (!savedSettings.apiKey) {
        savedSettings.apiKey = 'AIzaSyB9A9AqFIwSbn0OppvNDdz9kMdbGjrDE6o';
        saveToLocal('settings', savedSettings);
    }

    if (savedSettings) {
        Store.set('settings', savedSettings);
        if (savedSettings.apiKey && window.CognifyOS_AI) window.CognifyOS_AI.setApiKey(savedSettings.apiKey);
        if (savedSettings.theme && savedSettings.theme !== 'default') {
            document.documentElement.setAttribute('data-theme', savedSettings.theme);
        }
    }

    // Load data from IndexedDB
    try {
        const [decisions, sessions, thoughts, biasLogs, goals] = await Promise.all([
            DB.getAll('decisions'), DB.getAll('sessions'), DB.getAll('thoughtGraphs'),
            DB.getAll('biasLogs'), DB.getAll('goals'),
        ]);
        Store.set('decisions', decisions);
        Store.set('sessions', sessions);
        Store.set('thoughts', thoughts);
        Store.set('biases', biasLogs);
        Store.set('goals', goals);
        Store.computeStats();
    } catch (err) { console.error('[CognifyOS] Data load failed:', err); }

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

    // Route change — init page modules
    window.addEventListener('routechange', (e) => {
        const initFn = pageInitMap[e.detail.path];
        if (initFn) requestAnimationFrame(() => initFn());
    });

    // Initialize router
    Router.init(document.getElementById('page-content'));

    // Keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        const settings = Store.get('settings');
        if (!settings?.keyboardShortcuts || e.target.matches('input, textarea, select')) return;
        switch (e.key.toLowerCase()) {
            case 'd': e.preventDefault(); Router.navigate('decision-lab'); break;
            case 'f': e.preventDefault(); Router.navigate('deep-work'); break;
            case 't': e.preventDefault(); Router.navigate('thought-graph'); break;
            case 'i': e.preventDefault(); Router.navigate('insights'); break;
            case 'b': e.preventDefault(); Router.navigate('bias-tracker'); break;
            case 'h': e.preventDefault(); Router.navigate('dashboard'); break;
            case '?': e.preventDefault(); showToast('D=Decision, F=Focus, T=Thoughts, I=Insights, B=Bias, H=Home', 'info', 5000); break;
        }
    });

    // Auto-save
    setInterval(() => saveToLocal('settings', Store.get('settings')), 30000);

    console.log('%c🧠 CognifyOS Initialized', 'color: #6366f1; font-size: 16px; font-weight: bold;');
}

document.addEventListener('DOMContentLoaded', initApp);
