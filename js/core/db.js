// ============================================
// CognifyOS – IndexedDB Manager
// ============================================

const DB = (() => {
    const DB_NAME = 'CognifyOS';
    const DB_VERSION = 1;
    let db = null;

    const STORES = {
        decisions: { keyPath: 'id', indices: ['status', 'createdAt', 'updatedAt'] },
        sessions: { keyPath: 'id', indices: ['type', 'startTime', 'endTime'] },
        thoughtGraphs: { keyPath: 'id', indices: ['createdAt', 'updatedAt'] },
        biasLogs: { keyPath: 'id', indices: ['biasType', 'createdAt', 'emotionalState'] },
        goals: { keyPath: 'id', indices: ['status', 'priority', 'deadline'] },
    };

    // Initialize database
    function init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onerror = () => {
                console.error('[DB] Failed to open database:', request.error);
                reject(request.error);
            };

            request.onupgradeneeded = (event) => {
                const database = event.target.result;

                Object.entries(STORES).forEach(([storeName, config]) => {
                    if (!database.objectStoreNames.contains(storeName)) {
                        const store = database.createObjectStore(storeName, { keyPath: config.keyPath });
                        config.indices.forEach(indexName => {
                            store.createIndex(indexName, indexName, { unique: false });
                        });
                    }
                });
            };

            request.onsuccess = (event) => {
                db = event.target.result;
                console.log('[DB] Database initialized');
                resolve(db);
            };
        });
    }

    // Get a transaction
    function getStore(storeName, mode = 'readonly') {
        if (!db) throw new Error('[DB] Database not initialized');
        const transaction = db.transaction(storeName, mode);
        return transaction.objectStore(storeName);
    }

    // Add a record
    function add(storeName, data) {
        return new Promise((resolve, reject) => {
            const store = getStore(storeName, 'readwrite');
            const record = {
                ...data,
                id: data.id || generateId(),
                createdAt: data.createdAt || new Date().toISOString(),
                updatedAt: new Date().toISOString(),
            };
            const request = store.add(record);
            request.onsuccess = () => resolve(record);
            request.onerror = () => reject(request.error);
        });
    }

    // Get a record by ID
    function get(storeName, id) {
        return new Promise((resolve, reject) => {
            const store = getStore(storeName);
            const request = store.get(id);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    // Get all records
    function getAll(storeName) {
        return new Promise((resolve, reject) => {
            const store = getStore(storeName);
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result || []);
            request.onerror = () => reject(request.error);
        });
    }

    // Get records by index
    function getByIndex(storeName, indexName, value) {
        return new Promise((resolve, reject) => {
            const store = getStore(storeName);
            const index = store.index(indexName);
            const request = index.getAll(value);
            request.onsuccess = () => resolve(request.result || []);
            request.onerror = () => reject(request.error);
        });
    }

    // Update a record
    function update(storeName, data) {
        return new Promise((resolve, reject) => {
            const store = getStore(storeName, 'readwrite');
            const record = {
                ...data,
                updatedAt: new Date().toISOString(),
            };
            const request = store.put(record);
            request.onsuccess = () => resolve(record);
            request.onerror = () => reject(request.error);
        });
    }

    // Delete a record
    function remove(storeName, id) {
        return new Promise((resolve, reject) => {
            const store = getStore(storeName, 'readwrite');
            const request = store.delete(id);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    // Count records
    function count(storeName) {
        return new Promise((resolve, reject) => {
            const store = getStore(storeName);
            const request = store.count();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    // Clear a store
    function clear(storeName) {
        return new Promise((resolve, reject) => {
            const store = getStore(storeName, 'readwrite');
            const request = store.clear();
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    // Generate unique ID
    function generateId() {
        return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    }

    return {
        init,
        add,
        get,
        getAll,
        getByIndex,
        update,
        remove,
        count,
        clear,
        generateId,
    };
})();

export default DB;
