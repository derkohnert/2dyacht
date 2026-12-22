(() => {
  const key = 'hafen-taxi-captain';
  const field = document.getElementById('captain-name');
  try { field.value = localStorage.getItem(key)?.trim() || 'Klaus'; } catch {}

  function showCaptain() {
    const klaus = (field.value.trim() || 'Klaus').toLowerCase() === 'klaus';
    if (document.documentElement.classList.contains('classic') === !klaus) return;
    document.documentElement.classList.toggle('classic', !klaus);
    const icon = klaus ? 'klaus' : 'app-icon';
    document.querySelector('link[rel="icon"]').href = './assets/' + icon + '-48.png';
    document.querySelector('link[rel="apple-touch-icon"]').href = './assets/' + icon + '-180.png';
    document.querySelector('link[rel="manifest"]').href = klaus ? './manifest.webmanifest' : './classic.webmanifest';
  }

  showCaptain();
  field.addEventListener('focus', () => field.select());
  field.addEventListener('input', () => {
    showCaptain();
    try { localStorage.setItem(key, field.value.trim()); } catch {}
  });
  field.addEventListener('blur', () => { field.value = field.value.trim() || 'Klaus'; });
  field.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing) field.blur();
  });
})();
