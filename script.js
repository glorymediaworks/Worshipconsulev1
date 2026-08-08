/* ============================================
   CITY ROCK CHURCH - Worship Console
   Dynamic DOM Transitions & Descope Auth
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {
  // ---------- DOM Elements ----------
  const glassCard = document.getElementById('glassCard');
  const authView = document.getElementById('authView');
  const signInBtn = document.getElementById('signInBtn');
  const signUpBtn = document.getElementById('signUpBtn');
  const backBtn = document.getElementById('backBtn');
  const descopeWc = document.getElementById('descopeWc') || document.querySelector('descope-wc');

  // ---------- State ----------
  const DESCOPE_PROJECT_ID = 'P3HdHiL3KM7UoZaDwZAjY97Tr3XW';
  const DESCOPE_FLOW_ID = 'sign-up-or-in';

  // ---------- Transition to Auth View ----------
  function showAuthView() {
    if (descopeWc) {
      descopeWc.setAttribute('project-id', DESCOPE_PROJECT_ID);
      descopeWc.setAttribute('flow-id', DESCOPE_FLOW_ID);
    }

    // Trigger glass card upward logo translation
    if (glassCard) {
      glassCard.classList.add('auth-active');
    }

    // Reveal auth module view
    if (authView) {
      setTimeout(() => {
        authView.classList.add('visible');
      }, 300);
    }
  }

  // ---------- Transition Back to Welcome View ----------
  function showWelcomeView() {
    if (authView) {
      authView.classList.remove('visible');
    }

    if (glassCard) {
      glassCard.classList.remove('auth-active');
    }
  }

  // ---------- UI Action Listeners ----------
  if (signInBtn) signInBtn.addEventListener('click', showAuthView);
  if (signUpBtn) signUpBtn.addEventListener('click', showAuthView);
  if (backBtn) backBtn.addEventListener('click', showWelcomeView);

  // ---------- Descope Web Component Event Listeners ----------
  if (descopeWc) {
    // 1. Success Authentication Handler (pure client-side routing)
    descopeWc.addEventListener('success', (e) => {
      console.log('Descope Authentication Successful!');

      const user = e.detail?.user || {};
      const sessionJwt = e.detail?.sessionJwt || '';

      console.log('Authenticated User:', user.name || user.email || 'User');

      try {
        // Store session token and user details locally
        if (sessionJwt) {
          localStorage.setItem('DS_SESSION', sessionJwt);
        }
        localStorage.setItem('DS_USER', JSON.stringify(user));

        // Also keep legacy keys for backward compatibility
        localStorage.setItem('DS', sessionJwt);
        localStorage.setItem('crc_user', JSON.stringify(user));

        console.log('Session stored locally. Redirecting to dashboard...');

        // Redirect directly to the dashboard.
        // NOTE: No backend verification is performed here to remain
        // compatible with static hosting (Live Server / GitHub Pages).
        // If a PHP backend is available, you can re-enable the
        // verify-session.php call by uncommenting the optional block below.
        window.location.href = './dashboard.html';
      } catch (err) {
        // Graceful fallback: never throw alert modals on storage failures.
        console.error('Storage error during authentication:', err);
        // Still allow navigation even if localStorage fails.
        window.location.href = './dashboard.html';
      }
    });

    // 2. Error Handler
    descopeWc.addEventListener('error', (e) => {
      console.error('Descope Flow Error:', e.detail);
    });
  } else {
    console.warn('Descope Web Component (<descope-wc>) not found in DOM.');
  }
});
