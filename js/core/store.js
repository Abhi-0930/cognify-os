// ============================================
// CognifyOS – Global State Store
// ============================================

const Store = (() => {
  // State
  let state = {
    decisions: [],
    sessions: [],
    thoughts: [],
    biases: [],
    goals: [],
    settings: {
      theme: 'default',
      apiKey: '',
      focusDuration: 25,
      breakDuration: 5,
      notifications: true,
      sound: true,
      keyboardShortcuts: true,
    },
    ui: {
      currentPage: 'dashboard',
      sidebarOpen: true,
      modalOpen: null,
      loading: false,
    },
    stats: {
      totalDecisions: 0,
      totalSessions: 0,
      totalFocusMinutes: 0,
      avgDecisionQuality: 0,
      activeBiases: 0,
      cognitiveLoad: 0,
    }
  };

  // Subscribers
  const listeners = new Map();
  let listenerIdCounter = 0;

  // Deep clone utility
  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  // Get state (returns immutable copy)
  function getState() {
    return deepClone(state);
  }

  // Get a specific slice of state
  function get(path) {
    const keys = path.split('.');
    let current = state;
    for (const key of keys) {
      if (current === undefined || current === null) return undefined;
      current = current[key];
    }
    return deepClone(current);
  }

  // Set state
  function set(path, value) {
    const keys = path.split('.');
    const lastKey = keys.pop();
    let current = state;

    for (const key of keys) {
      if (!(key in current)) current[key] = {};
      current = current[key];
    }

    const oldValue = current[lastKey];
    current[lastKey] = value;

    // Notify subscribers
    notify(path, value, oldValue);
  }

  // Update state (merge)
  function update(path, updater) {
    const current = get(path);
    const newValue = typeof updater === 'function' ? updater(current) : { ...current, ...updater };
    set(path, newValue);
  }

  // Push to array
  function push(path, item) {
    const arr = get(path) || [];
    arr.push(item);
    set(path, arr);
  }

  // Remove from array by predicate
  function remove(path, predicate) {
    const arr = get(path) || [];
    set(path, arr.filter((item, i) => !predicate(item, i)));
  }

  // Subscribe to state changes
  function subscribe(path, callback) {
    const id = ++listenerIdCounter;
    if (!listeners.has(path)) {
      listeners.set(path, new Map());
    }
    listeners.get(path).set(id, callback);

    // Return unsubscribe function
    return () => {
      const pathListeners = listeners.get(path);
      if (pathListeners) {
        pathListeners.delete(id);
        if (pathListeners.size === 0) {
          listeners.delete(path);
        }
      }
    };
  }

  // Notify subscribers
  function notify(changedPath, newValue, oldValue) {
    listeners.forEach((callbacks, subscribedPath) => {
      // Check if the changed path affects the subscribed path
      if (changedPath.startsWith(subscribedPath) || subscribedPath.startsWith(changedPath)) {
        callbacks.forEach(callback => {
          try {
            callback(newValue, oldValue, changedPath);
          } catch (e) {
            console.error('[Store] Subscriber error:', e);
          }
        });
      }
    });
  }

  // Computed values
  function computeStats() {
    const decisions = get('decisions') || [];
    const sessions = get('sessions') || [];
    const biases = get('biases') || [];

    const totalFocusMinutes = sessions.reduce((sum, s) => sum + (s.duration || 0), 0);
    const completedDecisions = decisions.filter(d => d.status === 'completed');
    const avgQuality = completedDecisions.length > 0
      ? completedDecisions.reduce((sum, d) => sum + (d.qualityScore || 0), 0) / completedDecisions.length
      : 0;

    // Cognitive load calculation
    const activeDecisions = decisions.filter(d => d.status === 'active').length;
    const totalCriteria = decisions.reduce((sum, d) => sum + (d.criteria?.length || 0), 0);
    const cognitiveLoad = Math.min(100, (activeDecisions * 15) + (totalCriteria * 3));

    set('stats', {
      totalDecisions: decisions.length,
      totalSessions: sessions.length,
      totalFocusMinutes,
      avgDecisionQuality: Math.round(avgQuality),
      activeBiases: biases.filter(b => b.status === 'active').length,
      cognitiveLoad,
    });
  }

  // Reset store
  function reset() {
    state = deepClone(state);
    listeners.clear();
  }

  return {
    getState,
    get,
    set,
    update,
    push,
    remove,
    subscribe,
    computeStats,
    reset,
  };
})();

export default Store;
