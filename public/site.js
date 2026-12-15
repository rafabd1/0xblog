const button = document.querySelector('[data-theme-toggle]')
function updateLabel() {
  const dark = document.documentElement.dataset.theme === 'dark'
  button.setAttribute('aria-label', `Switch to ${dark ? 'light' : 'dark'} theme`)
  button.textContent = dark ? '◑' : '◐'
}
button.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'
  document.documentElement.dataset.theme = next
  try { localStorage.setItem('theme', next) } catch {}
  updateLabel()
})
updateLabel()
