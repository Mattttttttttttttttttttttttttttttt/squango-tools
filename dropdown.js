// Minimal accessible dropdown. Renders trigger + menu inside `container`
// from `options` ([{id, label}]) and calls onChange(id) on selection.
export function createDropdown(container, options, initialId, onChange) {
    container.classList.add('dropdown');
    container.innerHTML = `
        <button type="button" class="dropdown-trigger" aria-haspopup="listbox" aria-expanded="false">
            <span class="dropdown-value"></span>
            <svg class="chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
        </button>
        <div class="dropdown-menu" role="listbox"></div>
    `;

    const trigger = container.querySelector('.dropdown-trigger');
    const valueEl = container.querySelector('.dropdown-value');
    const menu = container.querySelector('.dropdown-menu');

    let currentId = initialId;

    menu.innerHTML = options
        .map(opt => `<button type="button" class="dropdown-option" role="option" data-id="${opt.id}">${opt.label}</button>`)
        .join('');

    function render() {
        const active = options.find(o => o.id === currentId);
        valueEl.textContent = active ? active.label : '';
        menu.querySelectorAll('.dropdown-option').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.id === currentId);
        });
    }

    function open() {
        container.classList.add('open');
        trigger.setAttribute('aria-expanded', 'true');
    }
    function close() {
        container.classList.remove('open');
        trigger.setAttribute('aria-expanded', 'false');
    }
    function toggle() {
        container.classList.contains('open') ? close() : open();
    }

    trigger.addEventListener('click', toggle);

    menu.addEventListener('click', e => {
        const btn = e.target.closest('.dropdown-option');
        if (!btn) return;
        currentId = btn.dataset.id;
        render();
        close();
        onChange(currentId);
    });

    document.addEventListener('click', e => {
        if (!container.contains(e.target)) close();
    });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && container.classList.contains('open')) {
            close();
            trigger.focus();
        }
    });

    render();
    return { getValue: () => currentId };
}
