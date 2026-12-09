const button = document.getElementById('theme');
button.addEventListener('click', () => {
  const light = document.documentElement.dataset.colorMode !== 'light';
  document.documentElement.dataset.colorMode = light ? 'light' : 'dark';
  button.textContent = light ? 'Switch to dark mode' : 'Switch to light mode';
});
