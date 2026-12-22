export type PlayableGameId =
  | 'sin-subtitulos'
  | 'bond-forge'
  | 'redline-desk'
  | 'tension-loom'
  | 'crossroads-ledger'
  | 'drafting-table';

export interface PlayableGameMeta {
  id: PlayableGameId;
  subject: string;
  title: string;
}

export const PLAYABLE_GAMES: PlayableGameMeta[] = [
  { id: 'sin-subtitulos', subject: 'Spanish', title: 'Sin Subtítulos' },
  { id: 'bond-forge', subject: 'Chemistry', title: 'Bond Forge' },
  { id: 'redline-desk', subject: 'English', title: 'Redline Desk' },
  { id: 'tension-loom', subject: 'Music Theory', title: 'Tension Loom' },
  { id: 'crossroads-ledger', subject: 'World History', title: 'Crossroads Ledger' },
  { id: 'drafting-table', subject: 'Geometry', title: 'Drafting Table' },
];

export function mountSubjectSwitcher(
  slot: HTMLElement,
  activeId: PlayableGameId,
  onSelect: (id: PlayableGameId) => void
): () => void {
  const active = PLAYABLE_GAMES.find((g) => g.id === activeId) ?? PLAYABLE_GAMES[0];
  slot.innerHTML = `
    <div class="subj-switch">
      <button type="button" class="subj-trigger" id="subj-trigger" aria-haspopup="listbox" aria-expanded="false">
        <span class="subj-title">${active.title}</span>
        <span class="subj-sub">${active.subject}</span>
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
      </button>
      <div class="subj-menu hidden" id="subj-menu" role="listbox">
        ${PLAYABLE_GAMES.map(
          (g) => `<button type="button" class="subj-opt${g.id === activeId ? ' active' : ''}" data-game-id="${g.id}" role="option" aria-selected="${g.id === activeId}">
            <span>${g.title}</span>
            <small>${g.subject}</small>
          </button>`
        ).join('')}
      </div>
    </div>
  `;

  const trigger = slot.querySelector('#subj-trigger') as HTMLButtonElement;
  const menu = slot.querySelector('#subj-menu') as HTMLElement;

  const close = () => {
    menu.classList.add('hidden');
    trigger.setAttribute('aria-expanded', 'false');
  };

  const onTrigger = (ev: MouseEvent) => {
    ev.stopPropagation();
    const open = menu.classList.contains('hidden');
    menu.classList.toggle('hidden', !open);
    trigger.setAttribute('aria-expanded', String(open));
  };

  const onDocClick = (ev: MouseEvent) => {
    if (!slot.contains(ev.target as Node)) close();
  };

  trigger.addEventListener('click', onTrigger);
  document.addEventListener('click', onDocClick);

  menu.querySelectorAll<HTMLButtonElement>('[data-game-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.gameId as PlayableGameId;
      close();
      if (id !== activeId) onSelect(id);
    });
  });

  return () => {
    trigger.removeEventListener('click', onTrigger);
    document.removeEventListener('click', onDocClick);
  };
}
