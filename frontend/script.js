// Password for front page login - Change this to your own password
const APP_PASSWORD = 'rolls123';

// Check login status when page loads
window.addEventListener('DOMContentLoaded', () => {
  const isLoggedIn = localStorage.getItem('rolls_logged_in') === 'true';
  const userName = localStorage.getItem('rolls_user_name') || 'User';

  if (isLoggedIn) {
    // User is logged in - Show branches and top bar, hide login
    document.getElementById('login-box').style.display = 'none';
    document.getElementById('branch-section').style.display = 'block';
    document.getElementById('top-bar').style.display = 'flex';
    document.getElementById('user-name').textContent = userName;
  } else {
    // User is not logged in - Show login, hide branches and top bar
    document.getElementById('login-box').style.display = 'block';
    document.getElementById('branch-section').style.display = 'none';
    document.getElementById('top-bar').style.display = 'none';
  }
});

// Login function - Name and Password both are required
function loginUser() {
  const name = document.getElementById('login-name').value.trim();
  const password = document.getElementById('login-password').value.trim();
  const errorEl = document.getElementById('login-error');

  // Check if name is empty
  if (!name) {
    errorEl.textContent = 'Please enter your name';
    return;
  }
  // Check if password is empty
  if (!password) {
    errorEl.textContent = 'Please enter password';
    return;
  }
  // Check if password is correct
  if (password !== APP_PASSWORD) {
    errorEl.textContent = 'Wrong password, please try again';
    return;
  }

  // Login successful - Save login status and user name
  localStorage.setItem('rolls_logged_in', 'true');
  localStorage.setItem('rolls_user_name', name);

  // Show branches and top bar, hide login
  document.getElementById('login-box').style.display = 'none';
  document.getElementById('branch-section').style.display = 'block';
  document.getElementById('top-bar').style.display = 'flex';
  document.getElementById('user-name').textContent = name;
}

// Logout function - Clear login and show login box again
function logoutUser() {
  localStorage.removeItem('rolls_logged_in');
  localStorage.removeItem('rolls_user_name');
  document.getElementById('login-password').value = '';
  document.getElementById('login-box').style.display = 'block';
  document.getElementById('branch-section').style.display = 'none';
  document.getElementById('top-bar').style.display = 'none';
}

// Old branch button logic - Kept for backward compatibility
document.querySelectorAll('button').forEach(btn => {
  btn.addEventListener('click', () => {
    const branch = btn.dataset.branch;
    if (!branch) return;
    localStorage.setItem('selectedBranch', branch);
    if (branch === 'Ambur') window.location.href = 'ambur.html';
    else window.location.href = 'umarabad.html';
  });
});