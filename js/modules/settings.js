// ============================================
// CognifyOS – Settings Page
// ============================================

import Store from '../core/store.js';
import { saveToLocal, loadFromLocal } from '../core/utils.js';

export default function SettingsPage() {
    const settings = Store.get('settings') || {};

    return `
    <div class="page-header">
      <div class="page-header-left">
        <h1 class="page-title">Settings</h1>
        <p class="page-subtitle">Configure your CognifyOS experience</p>
      </div>
    </div>

    <div class="page-body" style="max-width:680px;">
      <!-- API Key -->
      <div class="card" style="margin-bottom:var(--space-lg);">
        <div class="card-header"><h4>🤖 AI Configuration</h4></div>
        <div class="card-body">
          <div class="form-group" style="margin-bottom:16px;">
            <label class="form-label">Gemini API Key</label>
            <input type="password" class="form-input" id="settings-api-key" value="${settings.apiKey || ''}" placeholder="Enter your Gemini API key">
            <p style="font-size:var(--text-xs);color:var(--text-muted);margin-top:4px;">Your API key is stored locally and never sent to external servers.</p>
          </div>
        </div>
      </div>

      <!-- Appearance -->
      <div class="card" style="margin-bottom:var(--space-lg);">
        <div class="card-header"><h4>🎨 Appearance</h4></div>
        <div class="card-body">
          <div class="form-group" style="margin-bottom:16px;">
            <label class="form-label">Theme</label>
            <select class="form-input" id="settings-theme">
              <option value="default" ${settings.theme === 'default' ? 'selected' : ''}>Default Dark</option>
              <option value="midnight" ${settings.theme === 'midnight' ? 'selected' : ''}>Midnight Blue</option>
              <option value="deep-purple" ${settings.theme === 'deep-purple' ? 'selected' : ''}>Deep Purple</option>
              <option value="high-contrast" ${settings.theme === 'high-contrast' ? 'selected' : ''}>High Contrast</option>
            </select>
          </div>
        </div>
      </div>

      <!-- Focus Defaults -->
      <div class="card" style="margin-bottom:var(--space-lg);">
        <div class="card-header"><h4>🎯 Focus Defaults</h4></div>
        <div class="card-body">
          <div class="slider-container" style="margin-bottom:16px;">
            <div class="slider-header">
              <span class="slider-label">Default Focus Duration</span>
              <span class="slider-value" id="settings-focus-display">${settings.focusDuration || 25} min</span>
            </div>
            <input type="range" id="settings-focus-duration" min="5" max="120" step="5" value="${settings.focusDuration || 25}">
          </div>
          <div class="slider-container">
            <div class="slider-header">
              <span class="slider-label">Break Duration</span>
              <span class="slider-value" id="settings-break-display">${settings.breakDuration || 5} min</span>
            </div>
            <input type="range" id="settings-break-duration" min="1" max="30" step="1" value="${settings.breakDuration || 5}">
          </div>
        </div>
      </div>

      <!-- Preferences -->
      <div class="card" style="margin-bottom:var(--space-lg);">
        <div class="card-header"><h4>⚙️ Preferences</h4></div>
        <div class="card-body">
          <label class="toggle-row">
            <span>Enable Notifications</span>
            <input type="checkbox" id="settings-notifications" ${settings.notifications !== false ? 'checked' : ''}>
            <span class="toggle-switch"></span>
          </label>
          <label class="toggle-row">
            <span>Sound Effects</span>
            <input type="checkbox" id="settings-sound" ${settings.sound !== false ? 'checked' : ''}>
            <span class="toggle-switch"></span>
          </label>
          <label class="toggle-row">
            <span>Keyboard Shortcuts</span>
            <input type="checkbox" id="settings-shortcuts" ${settings.keyboardShortcuts !== false ? 'checked' : ''}>
            <span class="toggle-switch"></span>
          </label>
        </div>
      </div>

      <!-- Data Management -->
      <div class="card" style="margin-bottom:var(--space-lg);">
        <div class="card-header"><h4>💾 Data Management</h4></div>
        <div class="card-body">
          <div style="display:flex;gap:var(--space-sm);flex-wrap:wrap;">
            <button class="btn btn-secondary" id="btn-export-all">📤 Export All Data</button>
            <button class="btn btn-secondary" id="btn-import-data">📥 Import Data</button>
            <button class="btn btn-danger" id="btn-clear-all">🗑️ Clear All Data</button>
          </div>
          <input type="file" id="import-file-input" accept=".json" style="display:none;">
        </div>
      </div>

      <!-- Save Button -->
      <button class="btn btn-primary btn-lg" id="btn-save-settings" style="width:100%;">💾 Save Settings</button>
    </div>
  `;
}

export function initSettings() {
    const container = document.getElementById('page-content');
    if (!container) return;

    container.addEventListener('input', (e) => {
        if (e.target.id === 'settings-focus-duration') {
            const display = container.querySelector('#settings-focus-display');
            if (display) display.textContent = e.target.value + ' min';
        }
        if (e.target.id === 'settings-break-duration') {
            const display = container.querySelector('#settings-break-display');
            if (display) display.textContent = e.target.value + ' min';
        }
    });

    container.addEventListener('click', async (e) => {
        const target = e.target.closest('button') || e.target;

        if (target.id === 'btn-save-settings') {
            const newSettings = {
                apiKey: container.querySelector('#settings-api-key')?.value || '',
                theme: container.querySelector('#settings-theme')?.value || 'default',
                focusDuration: parseInt(container.querySelector('#settings-focus-duration')?.value || 25),
                breakDuration: parseInt(container.querySelector('#settings-break-duration')?.value || 5),
                notifications: container.querySelector('#settings-notifications')?.checked !== false,
                sound: container.querySelector('#settings-sound')?.checked !== false,
                keyboardShortcuts: container.querySelector('#settings-shortcuts')?.checked !== false,
            };

            Store.set('settings', newSettings);
            saveToLocal('settings', newSettings);

            // Apply theme
            document.documentElement.setAttribute('data-theme', newSettings.theme === 'default' ? '' : newSettings.theme);

            // Update AI client
            if (window.CognifyOS?.updateApiKey) {
                window.CognifyOS.updateApiKey(newSettings.apiKey);
            }

            window.CognifyOS?.toast('Settings saved!', 'success');
        }

        if (target.id === 'btn-export-all') {
            const data = {
                decisions: Store.get('decisions'),
                sessions: Store.get('sessions'),
                thoughts: Store.get('thoughts'),
                biases: Store.get('biases'),
                goals: Store.get('goals'),
                settings: Store.get('settings'),
                exportedAt: new Date().toISOString(),
            };
            const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url; a.download = `cognifyos-backup-${Date.now()}.json`; a.click();
            URL.revokeObjectURL(url);
            window.CognifyOS?.toast('Data exported!', 'success');
        }

        if (target.id === 'btn-import-data') {
            container.querySelector('#import-file-input')?.click();
        }

        if (target.id === 'btn-clear-all') {
            if (confirm('This will permanently delete all your data. Are you sure?')) {
                Store.set('decisions', []);
                Store.set('sessions', []);
                Store.set('thoughts', []);
                Store.set('biases', []);
                Store.set('goals', []);
                Store.computeStats();
                localStorage.clear();
                window.CognifyOS?.toast('All data cleared', 'info');
            }
        }
    });

    // File import
    container.querySelector('#import-file-input')?.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
            try {
                const data = JSON.parse(ev.target.result);
                if (data.decisions) Store.set('decisions', data.decisions);
                if (data.sessions) Store.set('sessions', data.sessions);
                if (data.thoughts) Store.set('thoughts', data.thoughts);
                if (data.biases) Store.set('biases', data.biases);
                if (data.goals) Store.set('goals', data.goals);
                if (data.settings) Store.set('settings', data.settings);
                Store.computeStats();
                window.CognifyOS?.toast('Data imported successfully!', 'success');
            } catch {
                window.CognifyOS?.toast('Invalid file format', 'error');
            }
        };
        reader.readAsText(file);
    });
}
