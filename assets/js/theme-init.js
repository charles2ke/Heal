// Loaded as a classic script in <head> so a saved theme, and the text size, motion
// and contrast choices (see display.js), apply before the first paint.
(function () {
  try {
    var theme = localStorage.getItem('heal:theme');
    if (theme === 'dark' || theme === 'light') {
      document.documentElement.setAttribute('data-theme', theme);
      // Matches the browser's toolbar to the chosen theme (see theme.js).
      var colours = document.querySelectorAll('meta[name="theme-color"][data-scheme]');
      for (var i = 0; i < colours.length; i++) {
        colours[i].setAttribute('media', colours[i].getAttribute('data-scheme') === theme ? 'all' : 'not all');
      }
    }
  } catch (error) {
    // Storage is unavailable: follow the system theme.
  }
  try {
    var stored = localStorage.getItem('heal:v2');
    if (stored === null && localStorage.getItem('heal:v2:migrated') !== 'complete') stored = localStorage.getItem('heal:v1');
    var saved = JSON.parse(stored);
    var display = (saved && saved.settings && saved.settings.display) || {};
    var root = document.documentElement;
    if (display.textSize === 'large' || display.textSize === 'larger') root.setAttribute('data-text-size', display.textSize);
    if (display.motion === 'reduce') root.setAttribute('data-motion-choice', 'reduce');
    if (display.contrast === 'more') root.setAttribute('data-contrast', 'more');
  } catch (error) {
    // Nothing usable is saved: keep the defaults.
  }
})();
