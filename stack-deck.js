function createStackCards() {
  const cards = document.createElement('div');
  cards.className = 'stack-cards';
  cards.setAttribute('aria-hidden', 'true');
  // This fixed silhouette marks membership. The row badge gives the actual position and size.
  for (const depth of [2, 1]) {
    const card = document.createElement('div');
    card.className = 'stack-card';
    card.style.setProperty('--depth', depth);
    cards.append(card);
  }
  return cards;
}
