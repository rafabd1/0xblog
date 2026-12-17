const button = document.querySelector('[data-theme-toggle]')
function updateLabel() {
  const dark = document.documentElement.dataset.theme === 'dark'
  button.textContent = dark ? 'theme: dark' : 'theme: light'
  button.setAttribute('aria-label', dark ? 'Theme: dark. Switch to light.' : 'Theme: light. Switch to dark.')
  button.hidden = false
}
button.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
  document.documentElement.dataset.theme = next
  try { localStorage.setItem('theme', next) } catch {}
  updateLabel()
})
updateLabel()
