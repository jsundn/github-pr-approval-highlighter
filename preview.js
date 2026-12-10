const button = document.getElementById('theme');
button?.addEventListener('click', () => {
  const light = document.documentElement.dataset.colorMode !== 'light';
  document.documentElement.dataset.colorMode = light ? 'light' : 'dark';
  button.textContent = light ? 'Switch to dark mode' : 'Switch to light mode';
});

// These are declared stack-wide demo outcomes, independent of the visible PR checks.
const exampleStacks = {
  'Welcome flow': { index: 0, outcome: 'ready' },
  'Saved filters': { index: 2, outcome: 'failed' },
};
const scene = createStackScene();
const decks = new Map();
for (const row of document.querySelectorAll('[data-preview-stack]:has(> .stack-position)')) {
  const name = row.dataset.previewStack;
  scene.bind(row, { name, ...exampleStacks[name], approvals: Number(row.dataset.voyageApprovals) });
  const cards = createStackCards();
  cards.classList.add('page-stack-cards');
  document.body.append(cards);
  decks.set(row, cards);
}

// Keep decorative cards outside the list's scroll box. Rows retain their
// native dimensions when titles wrap and the toolbar changes height.
function alignCards() {
  const origin = document.body.getBoundingClientRect();
  for (const [row, cards] of decks) {
    const box = row.getBoundingClientRect();
    cards.style.left = `${box.left - origin.left}px`;
    cards.style.top = `${box.top - origin.top}px`;
    cards.style.width = `${box.width}px`;
    cards.style.height = `${box.height}px`;
  }
}
const deckLayout = new ResizeObserver(alignCards);
deckLayout.observe(document.body);
deckLayout.observe(document.querySelector('.download-panel'));
for (const row of document.querySelectorAll('main ul > li')) deckLayout.observe(row);
alignCards();
highlighterSettings.subscribe(({ animateBoat, shipMinApprovals }) => {
  for (const row of document.querySelectorAll('[data-voyage-approvals]:not([data-preview-stack])')) {
    row.classList.toggle('gha-ship-row', animateBoat && shipMinApprovals > 0
      && Number(row.dataset.voyageApprovals) >= shipMinApprovals);
  }
});
