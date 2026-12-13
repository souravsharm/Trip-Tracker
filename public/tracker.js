const map = document.getElementById('map');
for (const code of (map.dataset.countries || '').split(',')) {
  const shape = document.getElementById(code);
  if (shape && map.contains(shape)) shape.style.fill = map.dataset.color;
}
function toggleCountryList(button) {
  const list = document.getElementById('countryList');
  list.hidden = !list.hidden;
  button.setAttribute('aria-expanded', String(!list.hidden));
  button.textContent = list.hidden ? 'Show available destinations (' + button.dataset.count + ')' : 'Hide available destinations';
}
