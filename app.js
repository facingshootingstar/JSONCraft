// JSONCraft — JSON Formatter & Viewer
let currentView = 'tree';
let parsedJSON = null;
let searchTerm = '';

const SAMPLE = {
    "name": "JSONCraft",
    "version": "1.0.0",
    "description": "A beautiful JSON formatter and viewer",
    "features": ["Tree View", "Raw View", "Table View", "Search", "Format", "Minify"],
    "author": { "name": "facingshootingstar", "github": "https://github.com/facingshootingstar" },
    "config": { "theme": "dark", "indentSize": 2, "maxDepth": null, "autoFormat": true },
    "stats": { "downloads": 15420, "stars": 342, "forks": 89 },
    "dependencies": [],
    "license": "MIT",
    "isActive": true
};

function onInputChange() {
    const input = document.getElementById('json-input').value.trim();
    if (!input) {
        parsedJSON = null;
        document.getElementById('json-output').innerHTML = '<span class="error-msg">Paste JSON to get started</span>';
        document.getElementById('status-msg').textContent = 'Ready';
        document.getElementById('stats').textContent = '';
        return;
    }
    try {
        parsedJSON = JSON.parse(input);
        document.getElementById('status-msg').textContent = '✅ Valid JSON';
        updateStats();
        renderOutput();
    } catch (e) {
        parsedJSON = null;
        document.getElementById('json-output').innerHTML = `<span class="error-msg">❌ ${e.message}</span>`;
        document.getElementById('status-msg').textContent = '❌ Invalid JSON';
    }
}

function updateStats() {
    const input = document.getElementById('json-input').value;
    const size = new Blob([input]).size;
    const keys = countKeys(parsedJSON);
    document.getElementById('input-info').textContent = `${formatBytes(size)}`;
    document.getElementById('stats').textContent = `${keys} keys · ${size} bytes`;
}

function countKeys(obj) {
    if (typeof obj !== 'object' || obj === null) return 0;
    if (Array.isArray(obj)) return obj.reduce((s, v) => s + countKeys(v), 0);
    return Object.keys(obj).reduce((s, k) => s + 1 + countKeys(obj[k]), 0);
}

function formatBytes(b) {
    if (b < 1024) return `${b} B`;
    return `${(b / 1024).toFixed(1)} KB`;
}

function setView(view) {
    currentView = view;
    document.querySelectorAll('.header-center .tool-btn').forEach(b => b.classList.remove('active'));
    document.getElementById(`btn-${view}`).classList.add('active');
    renderOutput();
}

function renderOutput() {
    if (!parsedJSON) return;
    const output = document.getElementById('json-output');
    if (currentView === 'tree') output.innerHTML = renderTree(parsedJSON, '', 0);
    else if (currentView === 'raw') output.innerHTML = `<div class="raw-output">${syntaxHighlight(JSON.stringify(parsedJSON, null, 2))}</div>`;
    else if (currentView === 'table') output.innerHTML = renderTable(parsedJSON);
}

function renderTree(data, path, depth) {
    if (data === null) return `<span class="tree-null">null</span>`;
    if (typeof data === 'boolean') return `<span class="tree-bool">${data}</span>`;
    if (typeof data === 'number') return `<span class="tree-num">${data}</span>`;
    if (typeof data === 'string') return `<span class="tree-str">"${escapeHtml(data)}"</span>`;

    const isArray = Array.isArray(data);
    const entries = isArray ? data.map((v, i) => [i, v]) : Object.entries(data);
    const id = `node-${path || 'root'}`;

    if (entries.length === 0) return `<span class="tree-bracket">${isArray ? '[]' : '{}'}</span>`;

    let html = `<span class="tree-toggle" onclick="toggleNode('${id}')">▼</span>`;
    html += `<span class="tree-bracket">${isArray ? '[' : '{'}</span>`;
    html += `<div class="tree-children" id="${id}">`;
    entries.forEach(([key, val], i) => {
        const keyPath = `${path}.${key}`;
        const keyHtml = isArray ? '' : `<span class="tree-key ${matchSearch(String(key)) ? 'highlight' : ''}">"${escapeHtml(String(key))}"</span>: `;
        html += `<div class="tree-line">${keyHtml}${renderTree(val, keyPath, depth + 1)}${i < entries.length - 1 ? ',' : ''}</div>`;
    });
    html += `</div><span class="tree-bracket">${isArray ? ']' : '}'}</span>`;
    return html;
}

function toggleNode(id) {
    const el = document.getElementById(id);
    const toggle = el.previousElementSibling.previousElementSibling;
    if (el.style.display === 'none') {
        el.style.display = '';
        toggle.textContent = '▼';
    } else {
        el.style.display = 'none';
        toggle.textContent = '▶';
    }
}

function syntaxHighlight(json) {
    return escapeHtml(json)
        .replace(/"([^"]+)"(\s*:)/g, '<span class="tree-key">"$1"</span>$2')
        .replace(/"([^"]*)"/g, '<span class="tree-str">"$1"</span>')
        .replace(/\b(\d+\.?\d*)\b/g, '<span class="tree-num">$1</span>')
        .replace(/\b(true|false)\b/g, '<span class="tree-bool">$1</span>')
        .replace(/\bnull\b/g, '<span class="tree-null">null</span>');
}

function renderTable(data) {
    let rows = Array.isArray(data) ? data : [data];
    if (!rows.length || typeof rows[0] !== 'object') return '<span class="error-msg">Table view works best with arrays of objects</span>';
    const cols = [...new Set(rows.flatMap(r => typeof r === 'object' && r ? Object.keys(r) : []))];
    let html = '<table class="json-table"><thead><tr>';
    cols.forEach(c => html += `<th>${escapeHtml(c)}</th>`);
    html += '</tr></thead><tbody>';
    rows.forEach(r => {
        html += '<tr>';
        cols.forEach(c => {
            const val = r && typeof r === 'object' ? r[c] : '';
            html += `<td>${escapeHtml(typeof val === 'object' ? JSON.stringify(val) : String(val ?? ''))}</td>`;
        });
        html += '</tr>';
    });
    html += '</tbody></table>';
    return html;
}

function formatJSON() {
    const input = document.getElementById('json-input');
    try {
        const obj = JSON.parse(input.value);
        input.value = JSON.stringify(obj, null, 2);
        onInputChange();
    } catch {}
}

function minifyJSON() {
    const input = document.getElementById('json-input');
    try {
        const obj = JSON.parse(input.value);
        input.value = JSON.stringify(obj);
        onInputChange();
    } catch {}
}

function copyOutput() {
    const text = parsedJSON ? JSON.stringify(parsedJSON, null, 2) : '';
    navigator.clipboard.writeText(text);
    document.getElementById('status-msg').textContent = '✅ Copied to clipboard';
}

function downloadJSON() {
    if (!parsedJSON) return;
    const blob = new Blob([JSON.stringify(parsedJSON, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'data.json';
    a.click();
}

function loadSample() {
    document.getElementById('json-input').value = JSON.stringify(SAMPLE, null, 2);
    onInputChange();
}

function searchJSON() {
    searchTerm = document.getElementById('search-input').value.toLowerCase();
    if (currentView === 'tree') renderOutput();
}

function matchSearch(text) {
    return searchTerm && text.toLowerCase().includes(searchTerm);
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

document.addEventListener('DOMContentLoaded', loadSample);
