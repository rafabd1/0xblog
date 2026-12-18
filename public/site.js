const button = document.querySelector('[data-theme-toggle]')
function updateLabel() {
  const dark = document.documentElement.dataset.theme === 'dark'
  button.textContent = dark ? 'paper' : 'ink'
  button.title = dark ? 'Switch to light theme' : 'Switch to dark theme'
  button.setAttribute('aria-label', `${button.textContent} — ${button.title}`)
  button.hidden = false
}
button.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
  document.documentElement.dataset.theme = next
  try { localStorage.setItem('theme', next) } catch {}
  updateLabel()
})
updateLabel()
