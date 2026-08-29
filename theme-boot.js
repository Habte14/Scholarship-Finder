/* Paint the page color before CSS so navigation never flashes white */
(function () {
  var dark = false;
  try {
    var t = JSON.parse(localStorage.getItem('sf_user_v1') || '{}').settings;
    dark = !!(t && t.theme === 'dark');
  } catch (e) {}
  var bg = dark ? '#10141D' : '#F7F4EE';
  var html = document.documentElement;
  if (dark) html.setAttribute('data-theme', 'dark');
  html.style.backgroundColor = bg;
  html.style.colorScheme = dark ? 'dark' : 'light';
  var paint = document.createElement('style');
  paint.textContent = 'html,body{background-color:' + bg + '!important}';
  html.appendChild(paint);
  document.addEventListener('DOMContentLoaded', function () { paint.remove(); });
  if (sessionStorage.getItem('sf_fx') === '1') {
    html.classList.add('sf-entering');
    sessionStorage.removeItem('sf_fx');
  }
})();
