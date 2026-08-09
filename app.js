import SquanLib from 'squanlib';
import { TOOLS } from './tools.js';
import { humanizeError } from './errorMessages.js';
import { createDropdown } from './dropdown.js';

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

const toolOptions = Object.entries(TOOLS).map(([id, tool]) => ({ id, label: tool.label }));
const defaultToolId = toolOptions[0].id;

const dropdown = createDropdown(
    document.getElementById('tool-dropdown'),
    toolOptions,
    defaultToolId,
    () => { inputField.placeholder = TOOLS[dropdown.getValue()].placeholder; runCurrentTool(); }
);
inputField.placeholder = TOOLS[defaultToolId].placeholder;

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
    const tool = TOOLS[dropdown.getValue()];
    try {
        showOutput(tool.run(lib, input));
    } catch (err) {
        showError(humanizeError(err.message));
    }
}

inputField.addEventListener('input', runCurrentTool);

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
