/* Light/dark button. Follows the visitor's device until they choose, then remembers the choice. */
(function () {
  var root = document.documentElement;
  var device = matchMedia('(prefers-color-scheme: dark)');

  function saved() {
    try { return localStorage.getItem('theme'); } catch (e) { return null; }
  }
  function isDark() {
    return root.dataset.theme ? root.dataset.theme === 'dark' : device.matches;
  }
  function label() {
    var button = document.getElementById('theme');
    if (!button) return;
    var text = isDark() ? 'Switch to light mode' : 'Switch to dark mode';
    button.setAttribute('aria-label', text);
    button.title = text;
    button.hidden = false;
  }

  // Runs before the page is drawn, so the wrong colours never flash up.
  var choice = saved();
  if (choice === 'dark' || choice === 'light') root.dataset.theme = choice;

  document.addEventListener('DOMContentLoaded', function () {
    label();
    document.getElementById('theme').addEventListener('click', function () {
      root.dataset.theme = isDark() ? 'light' : 'dark';
      try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
      label();
    });
  });
  device.addEventListener('change', label);
})();
