/* ============================================
   CITY ROCK CHURCH - Worship Console
   Custom Login Authentication
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {
  // ---------- DOM Elements ----------
  const glassCard = document.getElementById('glassCard');
  const authView = document.getElementById('authView');
  const signInBtn = document.getElementById('signInBtn');
  const signUpBtn = document.getElementById('signUpBtn');
  const backBtn = document.getElementById('backBtn');
  const loginForm = document.getElementById('loginForm');
  const usernameInput = document.getElementById('username');
  const passwordInput = document.getElementById('password');
  const errorMessage = document.getElementById('errorMessage');

  // ---------- Hardcoded Credentials ----------
  const VALID_USERNAME = 'admin';
  const VALID_PASSWORD = 'admin@123';

  // ---------- Transition to Auth View ----------
  function showAuthView() {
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

    // Clear error and form fields
    if (errorMessage) errorMessage.textContent = '';
    if (loginForm) loginForm.reset();
  }

  // ---------- Login Validation ----------
  function handleLogin(e) {
    e.preventDefault();

    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    if (username === VALID_USERNAME && password === VALID_PASSWORD) {
      // Success: store auth flag and redirect
      localStorage.setItem('IS_AUTHENTICATED', 'true');

      // Store user info for dashboard display
      localStorage.setItem('DS_USER', JSON.stringify({ name: 'Admin', username: 'admin' }));
      localStorage.setItem('crc_user', JSON.stringify({ name: 'Admin', username: 'admin' }));

      window.location.href = './dashboard.html';
    } else {
      // Failure: show red error message
      if (errorMessage) {
        errorMessage.textContent = 'Invalid Username or Password';
      }
      passwordInput.value = '';
      passwordInput.focus();
    }
  }

  // ---------- UI Action Listeners ----------
  if (signInBtn) signInBtn.addEventListener('click', showAuthView);
  if (signUpBtn) signUpBtn.addEventListener('click', showAuthView);
  if (backBtn) backBtn.addEventListener('click', showWelcomeView);

  // ---------- Login Form Submission ----------
  if (loginForm) {
    loginForm.addEventListener('submit', handleLogin);
  }
});