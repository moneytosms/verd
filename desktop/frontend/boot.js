// Runs before first paint: last session's theme and size, so the window never
// flashes the wrong one while desktop.json is being read.
try {
  const [theme,size] = JSON.parse(localStorage.getItem('verd.boot'));
  if (/^[a-z-]+$/.test(theme)) document.documentElement.dataset.theme = theme;
  if (/^\d\d$/.test(size)) document.documentElement.style.fontSize = size + 'px';
} catch {}
