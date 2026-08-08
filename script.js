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
    // 1. Success Authentication Handler
    descopeWc.addEventListener('success', async (e) => {
      console.log('Descope Authentication Successful!');
      
      const user = e.detail?.user || {};
      const sessionJwt = e.detail?.sessionJwt || '';

      console.log('Authenticated User:', user.name || user.email || 'User');

      try {
        // Send Session Token to PHP Backend for Verification
        const response = await fetch('./api/verify-session.php', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ token: sessionJwt, sessionToken: sessionJwt }),
        });

        const data = await response.json();

        if (data.status === 'authenticated') {
          console.log('Backend Verification Successful:', data);
          
          // Store session token and user info locally
          if (sessionJwt) {
            localStorage.setItem('DS', sessionJwt);
          }
          localStorage.setItem('crc_user', JSON.stringify(user));

          // Redirect to Worship Console Dashboard
          window.location.href = './dashboard.html';
        } else {
          console.error('Session Verification Failed:', data.message || data.error);
          alert('Session verification failed. Please try logging in again.');
        }
      } catch (err) {
        console.error('API Verification Error:', err);
        alert('Unable to reach authentication server.');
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