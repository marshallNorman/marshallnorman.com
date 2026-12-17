// Showcase-only adjustments to the Design Studio mirror's chrome, for every
// prototype:
// - The floating header keeps the "Showcase" back button, the title and the
//   light/dark theme toggle; its other icon buttons (docs, settings, link,
//   tools, close) are hidden, and a "Reset prototype" button is added after
//   the theme toggle.
// - On DPM Notifications and Agentic Analytics, the settings sidebar opens by
//   default. Its card's collapse chevron is hidden (the toggle itself is
//   removed by the upload script's patches).
//   - DPM Notifications: the sidebar's close (X) button is hidden, so the
//     controls are always visible.
//   - Agentic Analytics: the close (X) button stays, and the header keeps its
//     settings button to reopen the sidebar.
// - On Agentic Studio and Agentic Analytics, the browser tab names the prototype.
// - The "Showcase" button returns to the showcase page the visitor came from.

// Routes whose settings sidebar can be dismissed and reopened from the header
const TOGGLE_SETTINGS_ROUTES = [/^#\/AgenticAnalytics(?:[/?]|$)/];

function setSettingsToggle() {
  document.documentElement.classList.toggle(
    'sc-settings-toggle',
    TOGGLE_SETTINGS_ROUTES.some((route) => route.test(location.hash)),
  );
}

window.addEventListener('hashchange', setSettingsToggle);
setSettingsToggle();

const style = document.createElement('style');
style.textContent = `
  html:not(.sc-settings-toggle) .d-uxes-component-settings-menu .d-btn--icon-only:not(:has(.d-icon--circle-half-filled)) { display: none !important; }
  html.sc-settings-toggle .d-uxes-component-settings-menu .d-btn--icon-only:not(:has(.d-icon--circle-half-filled, .d-icon--sliders-horizontal)) { display: none !important; }
  html:not(.sc-settings-toggle) .uxe-studio-settings-sidebar .d-btn--icon-only:has(.d-icon--close) { display: none !important; }
  .uxe-studio-settings-sidebar .lead-details-header { cursor: default !important; }
  .uxe-studio-settings-sidebar .lead-details-header .d-icon { display: none !important; }
`;
document.head.append(style);

const OPEN_SETTINGS_ROUTES = [/^#\/DpmNotifications(?:[/?]|$)/, /^#\/AgenticAnalytics(?:[/?]|$)/];

// The header renders after the prototype loads, so poll briefly for its
// settings button and click it once. Only when the prototype itself changes:
// settings live in the hash query, so changing one also fires hashchange, and
// a sidebar the visitor dismissed shouldn't reopen
let lastRoute = null;
function openSettingsIfNeeded() {
  const route = location.hash.split('?')[0];
  if (route === lastRoute) return;
  lastRoute = route;
  if (!OPEN_SETTINGS_ROUTES.some((pattern) => pattern.test(location.hash))) return;
  let tries = 0;
  const timer = setInterval(() => {
    if (document.querySelector('.uxe-studio-settings-sidebar') || ++tries > 100) {
      clearInterval(timer);
      return;
    }
    document.querySelector('.d-btn--icon-only:has(.d-icon--sliders-horizontal)')?.click();
  }, 150);
}

window.addEventListener('hashchange', openSettingsIfNeeded);
openSettingsIfNeeded();

// The mirror's index.html titles every tab "Design Studio"
const DEFAULT_TITLE = document.title;
const ROUTE_TITLES = [
  [/^#\/AgenticStudioE2eDemo(?:[/?]|$)/, 'Agentic Studio'],
  [/^#\/AgenticAnalytics(?:[/?]|$)/, 'Agentic Analytics'],
];

function setTitle() {
  document.title = ROUTE_TITLES.find(([route]) => route.test(location.hash))?.[1] ?? DEFAULT_TITLE;
}

window.addEventListener('hashchange', setTitle);
setTitle();

// Prototype state lives in memory and its settings in the hash query
// (#/Route?setting=value), so dropping the query and reloading restores the
// prototype's starting state
const resetButton = document.createElement('button');
resetButton.type = 'button';
resetButton.className = 'base-button__button d-btn d-btn--muted d-btn--inverted';
resetButton.innerHTML = '<span class="base-button__label d-btn__label">Reset prototype</span>';
resetButton.addEventListener('click', () => {
  history.replaceState(null, '', location.pathname + location.hash.split('?')[0]);
  location.reload();
});

// The header mounts (and can re-render) after load; keep the button in its
// right-hand column
new MutationObserver(() => {
  const right = document.querySelector('.d-uxes-component-settings-menu > :last-child');
  if (right && resetButton.parentElement !== right) right.append(resetButton);
}).observe(document.body, { childList: true, subtree: true });

// The header's "Showcase" button is patched to go to /showcase. Send it back to
// whichever showcase page the visitor came from instead (stored by
// src/components/ShowcasePage.astro)
window.addEventListener('click', (event) => {
  const button = event.target.closest?.('button');
  if (!button || button.textContent.trim() !== 'Showcase' || !button.querySelector('.d-icon--chevron-left')) return;
  let home = '/showcase';
  try {
    const stored = sessionStorage.getItem('showcase-home');
    if (stored && /^\/showcase(\/[a-z0-9-]+)?\/?$/.test(stored) && !stored.startsWith('/showcase/prototypes') && !stored.startsWith('/showcase/agentic-analytics')) home = stored;
  } catch {
    // Storage blocked; use /showcase
  }
  event.preventDefault();
  event.stopImmediatePropagation();
  window.location.assign(home);
}, true);
