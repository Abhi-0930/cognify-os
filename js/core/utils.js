// ============================================
// CognifyOS – Utility Functions
// ============================================

// ---- DOM Utilities ----
export function $(selector, parent = document) {
    return parent.querySelector(selector);
}

export function $$(selector, parent = document) {
    return [...parent.querySelectorAll(selector)];
}

export function createElement(tag, attrs = {}, children = []) {
    const el = document.createElement(tag);
    Object.entries(attrs).forEach(([key, value]) => {
        if (key === 'className') el.className = value;
        else if (key === 'innerHTML') el.innerHTML = value;
        else if (key === 'textContent') el.textContent = value;
        else if (key.startsWith('on')) el.addEventListener(key.slice(2).toLowerCase(), value);
        else if (key === 'dataset') Object.entries(value).forEach(([k, v]) => el.dataset[k] = v);
        else if (key === 'style' && typeof value === 'object') Object.assign(el.style, value);
        else el.setAttribute(key, value);
    });
    children.forEach(child => {
        if (typeof child === 'string') el.appendChild(document.createTextNode(child));
        else if (child) el.appendChild(child);
    });
    return el;
}

// ---- Formatting ----
export function formatDate(dateStr, options = {}) {
    const date = new Date(dateStr);
    const defaults = { year: 'numeric', month: 'short', day: 'numeric' };
    return date.toLocaleDateString('en-US', { ...defaults, ...options });
}

export function formatTime(dateStr) {
    return new Date(dateStr).toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
    });
}

export function formatDuration(minutes) {
    if (minutes < 60) return `${minutes}m`;
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return m ? `${h}h ${m}m` : `${h}h`;
}

export function formatRelativeTime(dateStr) {
    const now = new Date();
    const date = new Date(dateStr);
    const diffMs = now - date;
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffSec < 60) return 'just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHour < 24) return `${diffHour}h ago`;
    if (diffDay < 7) return `${diffDay}d ago`;
    return formatDate(dateStr);
}

export function formatNumber(num) {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
}

export function formatPercent(value, total) {
    if (total === 0) return '0%';
    return Math.round((value / total) * 100) + '%';
}

// ---- Math/Data ----
export function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
}

export function lerp(start, end, t) {
    return start + (end - start) * t;
}

export function mapRange(value, inMin, inMax, outMin, outMax) {
    return ((value - inMin) * (outMax - outMin)) / (inMax - inMin) + outMin;
}

export function average(arr) {
    if (!arr.length) return 0;
    return arr.reduce((sum, val) => sum + val, 0) / arr.length;
}

export function sum(arr) {
    return arr.reduce((s, val) => s + val, 0);
}

// ---- Functional ----
export function debounce(fn, delay = 300) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => fn(...args), delay);
    };
}

export function throttle(fn, limit = 100) {
    let inThrottle = false;
    return (...args) => {
        if (!inThrottle) {
            fn(...args);
            inThrottle = true;
            setTimeout(() => inThrottle = false, limit);
        }
    };
}

export function memoize(fn) {
    const cache = new Map();
    return (...args) => {
        const key = JSON.stringify(args);
        if (cache.has(key)) return cache.get(key);
        const result = fn(...args);
        cache.set(key, result);
        return result;
    };
}

// ---- ID Generation ----
export function generateId() {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

export function generateShortId() {
    return Math.random().toString(36).substr(2, 8);
}

// ---- Color Utilities ----
export function hslToString(h, s, l, a = 1) {
    return a < 1 ? `hsla(${h}, ${s}%, ${l}%, ${a})` : `hsl(${h}, ${s}%, ${l}%)`;
}

export function getColorForValue(value, min = 0, max = 100) {
    // Green (120) → Red (0)
    const hue = mapRange(clamp(value, min, max), min, max, 120, 0);
    return `hsl(${hue}, 70%, 50%)`;
}

export function getIntensityColor(value, baseColor = '99, 102, 241') {
    const alpha = clamp(value / 100, 0.1, 1);
    return `rgba(${baseColor}, ${alpha})`;
}

// ---- Validation ----
export function isNotEmpty(str) {
    return typeof str === 'string' && str.trim().length > 0;
}

export function isValidDate(dateStr) {
    const date = new Date(dateStr);
    return !isNaN(date.getTime());
}

// ---- Local Storage ----
export function saveToLocal(key, data) {
    try {
        localStorage.setItem(`cognifyos_${key}`, JSON.stringify(data));
    } catch (e) {
        console.warn('[Utils] LocalStorage save failed:', e);
    }
}

export function loadFromLocal(key, fallback = null) {
    try {
        const data = localStorage.getItem(`cognifyos_${key}`);
        return data ? JSON.parse(data) : fallback;
    } catch (e) {
        console.warn('[Utils] LocalStorage load failed:', e);
        return fallback;
    }
}

export function removeFromLocal(key) {
    localStorage.removeItem(`cognifyos_${key}`);
}

// ---- Animation Utilities ----
export function animateValue(element, start, end, duration = 1000) {
    const startTime = performance.now();
    const update = (currentTime) => {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
        const current = Math.round(lerp(start, end, eased));
        element.textContent = current;
        if (progress < 1) requestAnimationFrame(update);
    };
    requestAnimationFrame(update);
}

export function typeWriter(element, text, speed = 30) {
    let i = 0;
    element.textContent = '';
    return new Promise(resolve => {
        const type = () => {
            if (i < text.length) {
                element.textContent += text.charAt(i);
                i++;
                setTimeout(type, speed);
            } else {
                resolve();
            }
        };
        type();
    });
}
