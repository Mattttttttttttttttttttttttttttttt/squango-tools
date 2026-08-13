import SquanLib from 'squanlib';
import { TOOLS } from './tools.js';
import { humanizeError } from './errorMessages.js';

// Handles theme persistence and the header toggle button.
const STORAGE_KEY = 'sqg-theme';

export function initTheme() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) document.documentElement.setAttribute('data-theme', saved);
}

export function bindThemeToggle(buttonEl) {
    buttonEl.addEventListener('click', () => {
        const html = document.documentElement;
        const next = html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        html.setAttribute('data-theme', next);
        localStorage.setItem(STORAGE_KEY, next);
    });
}

initTheme();
bindThemeToggle(document.getElementById('theme-btn'));

const lib = new SquanLib();

const inputField = document.getElementById('input-field');
const errorRow = document.getElementById('error-row');
const errorText = document.getElementById('error-text');
const outputBox = document.getElementById('output-box');
const copyBtn = document.getElementById('copy-btn');
const toast = document.getElementById('toast');

const toolIds = Object.keys(TOOLS);
const defaultToolId = toolIds[0];
const navEl = document.getElementById('tool-nav');
const switcherBtn = document.getElementById('tool-switcher');
const menuEl = document.getElementById('tool-menu');
const mobileQuery = window.matchMedia('(max-width: 640px)');

let currentToolId = defaultToolId;
let initialized = false;
// Session-only cache of each tool's last input. Never persisted, so it
// resets naturally on reload.
const inputCache = {};

/* ── Tool nav bar (desktop) + tool menu (mobile popover) ── */
navEl.innerHTML = toolIds
    .map(id => `<button type="button" class="tool-nav-item" data-id="${id}">${TOOLS[id].label}</button>`)
    .join('');
menuEl.innerHTML = toolIds
    .map(id => `<button type="button" class="tool-menu-item" role="option" data-id="${id}">${TOOLS[id].label}</button>`)
    .join('');

function renderNavActive() {
    navEl.querySelectorAll('.tool-nav-item').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.id === currentToolId);
    });
    menuEl.querySelectorAll('.tool-menu-item').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.id === currentToolId);
    });
}

function openToolMenu() {
    menuEl.hidden = false;
    switcherBtn.setAttribute('aria-expanded', 'true');
}
function closeToolMenu() {
    menuEl.hidden = true;
    switcherBtn.setAttribute('aria-expanded', 'false');
}

switcherBtn.addEventListener('click', () => {
    if (!mobileQuery.matches) return; // desktop: nav is already visible, icon is just branding
    menuEl.hidden ? openToolMenu() : closeToolMenu();
});
menuEl.addEventListener('click', e => {
    const btn = e.target.closest('.tool-menu-item');
    if (!btn) return;
    closeToolMenu();
    switchTool(btn.dataset.id);
});
document.addEventListener('click', e => {
    if (!menuEl.hidden && !menuEl.contains(e.target) && !switcherBtn.contains(e.target)) closeToolMenu();
});
document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !menuEl.hidden) { closeToolMenu(); switcherBtn.focus(); }
});
mobileQuery.addEventListener('change', e => { if (!e.matches) closeToolMenu(); });

// Applies tool + input from an external source of truth (URL). Does not
// touch history or the carry-over cache logic.
function applyState(id, inputValue) {
    if (!TOOLS[id]) id = defaultToolId;
    currentToolId = id;
    inputField.value = inputValue ?? '';
    inputCache[id] = inputField.value;
    inputField.placeholder = TOOLS[id].placeholder;
    renderNavActive();
    runCurrentTool();
    if (initialized) { inputField.focus(); inputField.select(); }
}

// User-triggered tool switch: carries input over when the destination has
// nothing stored yet, pushes a new history entry, and focuses the input.
function switchTool(id) {
    if (!TOOLS[id] || id === currentToolId) return;
    inputCache[currentToolId] = inputField.value;

    const hasStored = Object.prototype.hasOwnProperty.call(inputCache, id);
    const nextValue = hasStored ? inputCache[id] : inputField.value;

    currentToolId = id;
    inputField.value = nextValue;
    inputCache[id] = nextValue;
    inputField.placeholder = TOOLS[id].placeholder;
    renderNavActive();
    pushUrl();
    runCurrentTool();

    inputField.focus();
    inputField.select();
}

navEl.addEventListener('click', e => {
    const btn = e.target.closest('.tool-nav-item');
    if (!btn) return;
    switchTool(btn.dataset.id);
});

/* ── URL (?tool=, ?input=) sync ── */
function buildUrl() {
    const params = new URLSearchParams(window.location.search);
    params.set('tool', currentToolId);
    if (inputField.value) params.set('input', inputField.value);
    else params.delete('input');
    const query = params.toString();
    return query ? `${window.location.pathname}?${query}` : window.location.pathname;
}

// Tool switches get their own history entry; input edits just update the current one.
function pushUrl() { window.history.pushState(null, '', buildUrl()); }
function replaceUrl() { window.history.replaceState(null, '', buildUrl()); }

function loadFromUrl() {
    const params = new URLSearchParams(window.location.search);
    applyState(params.get('tool') || defaultToolId, params.get('input'));
}

window.addEventListener('popstate', loadFromUrl);
loadFromUrl();
initialized = true;

function showError(message) {
    errorText.textContent = message;
    errorRow.hidden = false;
    outputBox.textContent = '';
    outputBox.classList.remove('has-value');
}

function clearError() {
    errorRow.hidden = true;
    errorText.textContent = '';
}

function showOutput(text) {
    clearError();
    outputBox.textContent = text;
    outputBox.classList.toggle('has-value', Boolean(text));
}

function runCurrentTool() {
    const input = inputField.value.trim();
    if (!input) {
        clearError();
        outputBox.textContent = '';
        outputBox.classList.remove('has-value');
        return;
    }
    const tool = TOOLS[currentToolId];
    try {
        showOutput(tool.run(lib, input));
    } catch (err) {
        showError(humanizeError(err.message));
    }
}

inputField.addEventListener('input', () => {
    inputCache[currentToolId] = inputField.value;
    replaceUrl();
    runCurrentTool();
});

/* ── Copy behavior ── */
let toastTimer = null;
function showToast(message) {
    toast.textContent = message;
    toast.hidden = false;
    requestAnimationFrame(() => toast.classList.add('visible'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
        toast.classList.remove('visible');
        setTimeout(() => { toast.hidden = true; }, 200);
    }, 1600);
}

async function copyOutput() {
    const text = outputBox.textContent;
    if (!text) return;
    try {
        await navigator.clipboard.writeText(text);
        showToast('Copied output to clipboard');
    } catch {
        showToast('Could not copy — copy manually');
    }
}

copyBtn.addEventListener('click', copyOutput);

// Ctrl/Cmd+C with nothing selected copies the output instead of a no-op.
document.addEventListener('keydown', e => {
    const isCopyShortcut = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c';
    if (!isCopyShortcut) return;
    const selection = window.getSelection();
    if (selection && selection.toString().length > 0) return; // let the browser copy the selection
    if (!outputBox.textContent) return;
    e.preventDefault();
    copyOutput();
});
