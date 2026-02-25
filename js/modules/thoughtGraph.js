// ============================================
// CognifyOS – Thought Graph Module (SVG)
// ============================================

import Store from '../core/store.js';
import DB from '../core/db.js';
import { generateId, throttle } from '../core/utils.js';

let nodes = [];
let edges = [];
let selectedNode = null;
let draggingNode = null;
let connectingFrom = null;
let panOffset = { x: 0, y: 0 };
let scale = 1;
let isPanning = false;
let panStart = { x: 0, y: 0 };
let graphId = null;

const NODE_RADIUS = 32;
const COLORS = ['#6366f1', '#22d3ee', '#34d399', '#fbbf24', '#f43f5e', '#a78bfa', '#ec4899', '#fb923c'];

function getNodeColor(node) {
    return node.color || COLORS[Math.abs(hashString(node.id)) % COLORS.length];
}

function hashString(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) - hash) + str.charCodeAt(i);
        hash |= 0;
    }
    return hash;
}

// Force-directed layout simulation
function simulateForces(iterations = 50) {
    const repulsion = 3000;
    const attraction = 0.01;
    const damping = 0.9;

    for (let iter = 0; iter < iterations; iter++) {
        // Initialize forces
        const forces = {};
        nodes.forEach(n => forces[n.id] = { fx: 0, fy: 0 });

        // Repulsion between ALL nodes
        for (let i = 0; i < nodes.length; i++) {
            for (let j = i + 1; j < nodes.length; j++) {
                const a = nodes[i], b = nodes[j];
                let dx = b.x - a.x;
                let dy = b.y - a.y;
                let dist = Math.sqrt(dx * dx + dy * dy) || 1;
                let force = repulsion / (dist * dist);
                let fx = (dx / dist) * force;
                let fy = (dy / dist) * force;
                forces[a.id].fx -= fx;
                forces[a.id].fy -= fy;
                forces[b.id].fx += fx;
                forces[b.id].fy += fy;
            }
        }

        // Attraction along edges
        edges.forEach(e => {
            const a = nodes.find(n => n.id === e.from);
            const b = nodes.find(n => n.id === e.to);
            if (!a || !b) return;
            let dx = b.x - a.x;
            let dy = b.y - a.y;
            let dist = Math.sqrt(dx * dx + dy * dy) || 1;
            let force = dist * attraction;
            let fx = (dx / dist) * force;
            let fy = (dy / dist) * force;
            forces[a.id].fx += fx;
            forces[a.id].fy += fy;
            forces[b.id].fx -= fx;
            forces[b.id].fy -= fy;
        });

        // Apply forces
        nodes.forEach(n => {
            if (n === draggingNode) return;
            n.x += forces[n.id].fx * damping;
            n.y += forces[n.id].fy * damping;
        });
    }
}

function renderSVGGraph(width, height) {
    let edgeSVG = '';
    edges.forEach(e => {
        const from = nodes.find(n => n.id === e.from);
        const to = nodes.find(n => n.id === e.to);
        if (!from || !to) return;
        edgeSVG += `
      <line class="graph-edge" x1="${from.x}" y1="${from.y}" x2="${to.x}" y2="${to.y}"
        stroke="rgba(255,255,255,0.12)" stroke-width="2" data-edge-from="${e.from}" data-edge-to="${e.to}"/>
    `;
    });

    let nodeSVG = '';
    nodes.forEach(n => {
        const color = getNodeColor(n);
        const isSelected = selectedNode === n.id;
        nodeSVG += `
      <g class="graph-node" data-node-id="${n.id}" transform="translate(${n.x}, ${n.y})" style="cursor:pointer;">
        ${isSelected ? `<circle r="${NODE_RADIUS + 6}" fill="none" stroke="${color}" stroke-width="2" opacity="0.4" class="animate-pulse-glow"/>` : ''}
        <circle r="${NODE_RADIUS}" fill="${color}20" stroke="${color}" stroke-width="2.5"
          filter="drop-shadow(0 0 8px ${color}40)"/>
        <text text-anchor="middle" dominant-baseline="central" fill="var(--text-primary)"
          font-size="11" font-weight="600" font-family="var(--font-sans)">
          ${n.label.length > 8 ? n.label.substring(0, 7) + '…' : n.label}
        </text>
        ${n.tags?.length ? `<text text-anchor="middle" y="${NODE_RADIUS + 14}" fill="var(--text-muted)" font-size="9" font-family="var(--font-sans)">${n.tags[0]}</text>` : ''}
      </g>
    `;
    });

    // Connecting line (temporary)
    let connectLine = '';
    if (connectingFrom) {
        const from = nodes.find(n => n.id === connectingFrom);
        if (from) {
            connectLine = `<line id="connect-line" x1="${from.x}" y1="${from.y}" x2="${from.x}" y2="${from.y}" stroke="var(--accent-cyan)" stroke-width="2" stroke-dasharray="6 3" opacity="0.6"/>`;
        }
    }

    return `
    <svg id="thought-graph-svg" width="100%" height="${height}" viewBox="0 0 ${width} ${height}"
      style="background:transparent;border-radius:var(--radius-lg);">
      <defs>
        <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
          <circle cx="15" cy="15" r="0.5" fill="rgba(255,255,255,0.05)"/>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#grid)"/>
      <g id="graph-transform" transform="translate(${panOffset.x},${panOffset.y}) scale(${scale})">
        ${edgeSVG}
        ${connectLine}
        ${nodeSVG}
      </g>
    </svg>
  `;
}

export default function ThoughtGraphPage() {
    const graphs = Store.get('thoughts') || [];

    // Load or create graph
    if (!graphId && graphs.length > 0) {
        const latest = graphs[graphs.length - 1];
        graphId = latest.id;
        nodes = latest.nodes || [];
        edges = latest.edges || [];
    }

    if (nodes.length === 0) {
        graphId = generateId();
        nodes = [
            { id: generateId(), label: 'Central Idea', x: 500, y: 300, tags: ['core'], color: '#6366f1' },
        ];
        edges = [];
    }

    return `
    <div class="page-header">
      <div class="page-header-left">
        <h1 class="page-title">Thought Graph</h1>
        <p class="page-subtitle">Map and connect your ideas visually</p>
      </div>
      <div class="page-header-actions">
        <button class="btn btn-secondary btn-sm" id="btn-auto-layout">🔄 Auto Layout</button>
        <button class="btn btn-secondary btn-sm" id="btn-export-graph">📤 Export JSON</button>
        <button class="btn btn-primary btn-sm" id="btn-add-node">+ Add Node</button>
      </div>
    </div>

    <div class="page-body" style="padding:var(--space-lg);">
      <div class="grid" style="grid-template-columns: 1fr 280px; gap:var(--space-lg);">
        <!-- Graph Canvas -->
        <div class="card" style="overflow:hidden;position:relative;" id="graph-container">
          <div id="graph-canvas">${renderSVGGraph(1000, 600)}</div>
          <div class="graph-toolbar">
            <button class="btn btn-ghost btn-sm" id="btn-zoom-in" title="Zoom In">🔍+</button>
            <button class="btn btn-ghost btn-sm" id="btn-zoom-out" title="Zoom Out">🔍−</button>
            <button class="btn btn-ghost btn-sm" id="btn-zoom-reset" title="Reset View">⟲</button>
            <div class="divider" style="height:20px;width:1px;margin:0 4px;background:var(--border-default);"></div>
            <button class="btn btn-ghost btn-sm ${connectingFrom ? 'active' : ''}" id="btn-connect-mode" title="Connect Nodes">🔗</button>
          </div>
        </div>

        <!-- Node Inspector -->
        <div>
          <div class="card" style="margin-bottom:var(--space-lg);" id="node-inspector">
            <div class="card-header"><h4>Node Inspector</h4></div>
            <div class="card-body" id="inspector-content">
              ${selectedNode ? renderInspector(nodes.find(n => n.id === selectedNode)) : `
                <p style="color:var(--text-muted);font-size:var(--text-sm);text-align:center;">Click a node to inspect</p>
              `}
            </div>
          </div>

          <div class="card">
            <div class="card-header"><h4>Graph Stats</h4></div>
            <div class="card-body">
              <div style="display:flex;flex-direction:column;gap:8px;font-size:var(--text-sm);">
                <div style="display:flex;justify-content:space-between;">
                  <span style="color:var(--text-tertiary);">Nodes</span>
                  <span style="font-weight:600;">${nodes.length}</span>
                </div>
                <div style="display:flex;justify-content:space-between;">
                  <span style="color:var(--text-tertiary);">Connections</span>
                  <span style="font-weight:600;">${edges.length}</span>
                </div>
                <div style="display:flex;justify-content:space-between;">
                  <span style="color:var(--text-tertiary);">Clusters</span>
                  <span style="font-weight:600;">${countClusters()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderInspector(node) {
    if (!node) return '<p style="color:var(--text-muted);font-size:var(--text-sm);text-align:center;">Click a node to inspect</p>';
    const connections = edges.filter(e => e.from === node.id || e.to === node.id).length;
    return `
    <div class="form-group" style="margin-bottom:12px;">
      <label class="form-label">Label</label>
      <input class="form-input" id="node-label-input" value="${node.label}">
    </div>
    <div class="form-group" style="margin-bottom:12px;">
      <label class="form-label">Tags (comma-separated)</label>
      <input class="form-input" id="node-tags-input" value="${(node.tags || []).join(', ')}">
    </div>
    <div class="form-group" style="margin-bottom:12px;">
      <label class="form-label">Notes</label>
      <textarea class="form-input" id="node-notes-input" rows="3" placeholder="Add notes...">${node.notes || ''}</textarea>
    </div>
    <div style="display:flex;justify-content:space-between;font-size:var(--text-xs);color:var(--text-muted);margin-bottom:12px;">
      <span>Connections: ${connections}</span>
      <span style="display:flex;align-items:center;gap:4px;">
        <span style="width:10px;height:10px;border-radius:50%;background:${getNodeColor(node)};"></span>
        ${getNodeColor(node)}
      </span>
    </div>
    <div style="display:flex;gap:8px;">
      <button class="btn btn-secondary btn-sm" id="btn-update-node" style="flex:1;">Update</button>
      <button class="btn btn-danger btn-sm" id="btn-delete-node">Delete</button>
    </div>
  `;
}

function countClusters() {
    if (nodes.length === 0) return 0;
    const visited = new Set();
    let clusters = 0;
    function dfs(id) {
        visited.add(id);
        edges.forEach(e => {
            if (e.from === id && !visited.has(e.to)) dfs(e.to);
            if (e.to === id && !visited.has(e.from)) dfs(e.from);
        });
    }
    nodes.forEach(n => {
        if (!visited.has(n.id)) { clusters++; dfs(n.id); }
    });
    return clusters;
}

async function saveGraph() {
    const graphData = {
        id: graphId,
        nodes: [...nodes],
        edges: [...edges],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };
    const thoughts = Store.get('thoughts') || [];
    const idx = thoughts.findIndex(t => t.id === graphId);
    if (idx >= 0) thoughts[idx] = graphData;
    else thoughts.push(graphData);
    Store.set('thoughts', thoughts);
    try { await DB.update('thoughtGraphs', graphData); } catch { await DB.add('thoughtGraphs', graphData); }
}

export function initThoughtGraph() {
    const container = document.getElementById('page-content');
    if (!container) return;

    const svgEl = container.querySelector('#thought-graph-svg');
    if (!svgEl) return;

    // --- Mouse events for SVG interaction ---
    svgEl.addEventListener('mousedown', (e) => {
        const nodeEl = e.target.closest('.graph-node');

        if (nodeEl) {
            const nodeId = nodeEl.dataset.nodeId;

            if (connectingFrom) {
                if (connectingFrom !== nodeId && !edges.find(ed => (ed.from === connectingFrom && ed.to === nodeId) || (ed.from === nodeId && ed.to === connectingFrom))) {
                    edges.push({ from: connectingFrom, to: nodeId });
                    saveGraph();
                }
                connectingFrom = null;
                refreshGraph(container);
                return;
            }

            selectedNode = nodeId;
            draggingNode = nodes.find(n => n.id === nodeId);

            const inspectorEl = container.querySelector('#inspector-content');
            if (inspectorEl) inspectorEl.innerHTML = renderInspector(draggingNode);

            const rect = svgEl.getBoundingClientRect();
            const offsetX = e.clientX - rect.left;
            const offsetY = e.clientY - rect.top;

            const onMove = throttle((me) => {
                if (draggingNode) {
                    const mx = (me.clientX - rect.left - panOffset.x) / scale;
                    const my = (me.clientY - rect.top - panOffset.y) / scale;
                    draggingNode.x = mx;
                    draggingNode.y = my;
                    refreshGraph(container, false);
                }
            }, 16);

            const onUp = () => {
                draggingNode = null;
                saveGraph();
                document.removeEventListener('mousemove', onMove);
                document.removeEventListener('mouseup', onUp);
            };

            document.addEventListener('mousemove', onMove);
            document.addEventListener('mouseup', onUp);
        } else {
            // Pan
            isPanning = true;
            panStart = { x: e.clientX - panOffset.x, y: e.clientY - panOffset.y };

            const onPanMove = (me) => {
                if (isPanning) {
                    panOffset.x = me.clientX - panStart.x;
                    panOffset.y = me.clientY - panStart.y;
                    const transform = container.querySelector('#graph-transform');
                    if (transform) transform.setAttribute('transform', `translate(${panOffset.x},${panOffset.y}) scale(${scale})`);
                }
            };

            const onPanUp = () => {
                isPanning = false;
                document.removeEventListener('mousemove', onPanMove);
                document.removeEventListener('mouseup', onPanUp);
            };

            document.addEventListener('mousemove', onPanMove);
            document.addEventListener('mouseup', onPanUp);
        }
    });

    // Zoom
    svgEl.addEventListener('wheel', (e) => {
        e.preventDefault();
        scale = Math.max(0.3, Math.min(3, scale + (e.deltaY > 0 ? -0.1 : 0.1)));
        const transform = container.querySelector('#graph-transform');
        if (transform) transform.setAttribute('transform', `translate(${panOffset.x},${panOffset.y}) scale(${scale})`);
    });

    // Button events
    container.addEventListener('click', (e) => {
        const target = e.target.closest('button') || e.target;

        if (target.id === 'btn-add-node') {
            const newNode = {
                id: generateId(),
                label: 'New Thought',
                x: 500 + (Math.random() - 0.5) * 200,
                y: 300 + (Math.random() - 0.5) * 200,
                tags: [],
                notes: '',
            };
            nodes.push(newNode);
            selectedNode = newNode.id;
            saveGraph();
            refreshGraph(container);
        }

        if (target.id === 'btn-auto-layout') {
            simulateForces(80);
            saveGraph();
            refreshGraph(container);
        }

        if (target.id === 'btn-zoom-in') {
            scale = Math.min(3, scale + 0.2);
            const transform = container.querySelector('#graph-transform');
            if (transform) transform.setAttribute('transform', `translate(${panOffset.x},${panOffset.y}) scale(${scale})`);
        }

        if (target.id === 'btn-zoom-out') {
            scale = Math.max(0.3, scale - 0.2);
            const transform = container.querySelector('#graph-transform');
            if (transform) transform.setAttribute('transform', `translate(${panOffset.x},${panOffset.y}) scale(${scale})`);
        }

        if (target.id === 'btn-zoom-reset') {
            scale = 1; panOffset = { x: 0, y: 0 };
            const transform = container.querySelector('#graph-transform');
            if (transform) transform.setAttribute('transform', `translate(0,0) scale(1)`);
        }

        if (target.id === 'btn-connect-mode') {
            if (connectingFrom) { connectingFrom = null; }
            else if (selectedNode) { connectingFrom = selectedNode; }
            target.classList.toggle('active', !!connectingFrom);
            window.CognifyOS?.toast(connectingFrom ? 'Click another node to connect' : 'Connection mode off', 'info');
        }

        if (target.id === 'btn-update-node') {
            const node = nodes.find(n => n.id === selectedNode);
            if (node) {
                const labelInput = container.querySelector('#node-label-input');
                const tagsInput = container.querySelector('#node-tags-input');
                const notesInput = container.querySelector('#node-notes-input');
                if (labelInput) node.label = labelInput.value;
                if (tagsInput) node.tags = tagsInput.value.split(',').map(t => t.trim()).filter(Boolean);
                if (notesInput) node.notes = notesInput.value;
                saveGraph();
                refreshGraph(container);
                window.CognifyOS?.toast('Node updated', 'success');
            }
        }

        if (target.id === 'btn-delete-node') {
            if (selectedNode) {
                nodes = nodes.filter(n => n.id !== selectedNode);
                edges = edges.filter(e => e.from !== selectedNode && e.to !== selectedNode);
                selectedNode = null;
                saveGraph();
                refreshGraph(container);
                window.CognifyOS?.toast('Node deleted', 'info');
            }
        }

        if (target.id === 'btn-export-graph') {
            const data = JSON.stringify({ nodes, edges }, null, 2);
            const blob = new Blob([data], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url; a.download = 'thought-graph.json'; a.click();
            URL.revokeObjectURL(url);
            window.CognifyOS?.toast('Graph exported!', 'success');
        }
    });
}

function refreshGraph(container, updateInspector = true) {
    const canvas = container.querySelector('#graph-canvas');
    if (canvas) canvas.innerHTML = renderSVGGraph(1000, 600);
    if (updateInspector) {
        const inspectorEl = container.querySelector('#inspector-content');
        if (inspectorEl) inspectorEl.innerHTML = renderInspector(nodes.find(n => n.id === selectedNode));
    }
    // Re-attach SVG events
    initThoughtGraph();
}
