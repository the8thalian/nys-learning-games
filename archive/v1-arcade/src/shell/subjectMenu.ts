import { SUITE_GAMES, SubjectGameDef } from './registry';

export function mountSubjectMenu(
  slot: HTMLElement,
  activeId: SubjectGameDef['id'],
  onSelect: (id: SubjectGameDef['id']) => void
): () => void {
  const active = SUITE_GAMES.find((g) => g.id === activeId) ?? SUITE_GAMES[0];

  slot.innerHTML = `
    <div class="subj-menu-wrap">
      <button type="button" class="hud-pill subj-trigger" id="subj-trigger" aria-expanded="false">
        <span class="subj-name">${active.title}</span>
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>
      </button>
      <div class="subj-dropdown hidden" id="subj-dropdown" role="menu">
        ${SUITE_GAMES.map(
          (g) => `<button type="button" class="subj-item${g.id === activeId ? ' active' : ''}" data-subj="${g.id}" role="menuitem">
            <span>${g.title}</span>
            <small>${g.subject}</small>
          </button>`
        ).join('')}
      </div>
    </div>
  `;

  const trigger = slot.querySelector('#subj-trigger') as HTMLButtonElement;
  const dropdown = slot.querySelector('#subj-dropdown') as HTMLElement;

  const close = () => {
    dropdown.classList.add('hidden');
    trigger.setAttribute('aria-expanded', 'false');
  };

  const onTriggerClick = (ev: MouseEvent) => {
    ev.stopPropagation();
    const nextOpen = dropdown.classList.contains('hidden');
    dropdown.classList.toggle('hidden', !nextOpen);
    trigger.setAttribute('aria-expanded', String(nextOpen));
  };

  const onDocClick = () => close();

  trigger.addEventListener('click', onTriggerClick);
  document.addEventListener('click', onDocClick);

  slot.querySelectorAll<HTMLButtonElement>('[data-subj]').forEach((btn) => {
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const id = btn.dataset.subj as SubjectGameDef['id'];
      close();
      if (id && id !== activeId) onSelect(id);
    });
  });

  return () => {
    document.removeEventListener('click', onDocClick);
  };
}
