/* ============================================
   CITY ROCK CHURCH - Worship Console Dashboard
   Calendar & Project Management
   ============================================ */

// ---------- State ----------
let currentYear = new Date().getFullYear();
let currentMonth = new Date().getMonth();
let selectedDate = null;
let editingProjectId = null;

// Load user info from localStorage (support both new and legacy keys)
const storedUser = localStorage.getItem('DS_USER') || localStorage.getItem('crc_user') || '{}';
const currentUser = JSON.parse(storedUser);
const userName = currentUser.name || currentUser.email?.split('@')[0] || 'Worshipper';
const userEmail = currentUser.email || '';

// Project store: { "YYYY-MM-DD": [{ id, title, time, notes }] }
let projectStore = {};

// Sample initial data
const SAMPLE_PROJECTS = {
  '2026-08-09': [
    { id: 1, title: 'Morning Service', time: '09:00', notes: 'Main Worship Service' },
    { id: 2, title: 'Children\'s Church', time: '11:00', notes: 'Kids Ministry' },
    { id: 3, title: 'Evening Service', time: '18:00', notes: 'Evening Worship' }
  ],
  '2026-08-16': [
    { id: 4, title: 'Morning Service', time: '09:00', notes: 'Main Worship Service' },
    { id: 5, title: 'Youth Fellowship', time: '16:00', notes: 'Youth Ministry' }
  ],
  '2026-08-23': [
    { id: 6, title: 'Morning Service', time: '09:00', notes: 'Main Worship Service' }
  ],
  '2026-08-30': [
    { id: 7, title: 'Morning Service', time: '09:00', notes: 'Main Worship Service' },
    { id: 8, title: 'Evening Service', time: '18:00', notes: 'Evening Worship' }
  ]
};

// ---------- DOM Elements ----------
const calendarGrid = document.getElementById('calendarGrid');
const monthLabel = document.getElementById('monthLabel');
const prevMonthBtn = document.getElementById('prevMonthBtn');
const nextMonthBtn = document.getElementById('nextMonthBtn');
const newProjectBtn = document.getElementById('newProjectBtn');

// Modals
const projectModal = document.getElementById('projectModal');
const modalDateTitle = document.getElementById('modalDateTitle');
const projectList = document.getElementById('projectList');
const modalCloseBtn = document.getElementById('modalCloseBtn');
const modalAddProjectBtn = document.getElementById('modalAddProjectBtn');

const newProjectModal = document.getElementById('newProjectModal');
const newProjectModalTitle = document.getElementById('newProjectModalTitle');
const newProjectCloseBtn = document.getElementById('newProjectCloseBtn');
const projectForm = document.getElementById('projectForm');
const projectDate = document.getElementById('projectDate');
const projectName = document.getElementById('projectName');
const projectTime = document.getElementById('projectTime');
const projectNotes = document.getElementById('projectNotes');
const editProjectId = document.getElementById('editProjectId');

// ---------- Utility Functions ----------
function loadProjects() {
  const saved = localStorage.getItem('crc_projects');
  if (saved) {
    try {
      projectStore = JSON.parse(saved);
    } catch (e) {
      projectStore = { ...SAMPLE_PROJECTS };
    }
  } else {
    projectStore = { ...SAMPLE_PROJECTS };
    saveProjects();
  }
}

function saveProjects() {
  localStorage.setItem('crc_projects', JSON.stringify(projectStore));
}

function formatDateKey(year, month, day) {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function formatDateDisplay(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

function formatTime(timeStr) {
  if (!timeStr) return '';
  const [h, m] = timeStr.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, '0')} ${period}`;
}

function getMonthName(year, month) {
  return new Date(year, month, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric'
  });
}

// ---------- Calendar Rendering ----------
function renderCalendar() {
  const firstDay = new Date(currentYear, currentMonth, 1);
  const lastDay = new Date(currentYear, currentMonth + 1, 0);
  const startDay = firstDay.getDay(); // 0 = Sunday
  const daysInMonth = lastDay.getDate();
  const today = new Date();
  const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());

  // Update month label
  monthLabel.textContent = getMonthName(currentYear, currentMonth);

  // Clear grid
  calendarGrid.innerHTML = '';

  // Day headers
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  dayNames.forEach((name, i) => {
    const header = document.createElement('div');
    header.className = `calendar-day-header${i === 0 ? ' is-sunday' : ''}`;
    header.textContent = name;
    calendarGrid.appendChild(header);
  });

  // Empty cells before first day
  for (let i = 0; i < startDay; i++) {
    const empty = document.createElement('div');
    empty.className = 'calendar-day is-empty';
    calendarGrid.appendChild(empty);
  }

  // Day cells
  for (let day = 1; day <= daysInMonth; day++) {
    const dateKey = formatDateKey(currentYear, currentMonth, day);
    const dayOfWeek = new Date(currentYear, currentMonth, day).getDay();
    const isSunday = dayOfWeek === 0;
    const isToday = dateKey === todayKey;
    const projects = projectStore[dateKey] || [];

    const cell = document.createElement('div');
    cell.className = `calendar-day${isSunday ? ' is-sunday' : ''}${isToday ? ' is-today' : ''}`;
    cell.dataset.date = dateKey;

    // Day number
    const dayNum = document.createElement('div');
    dayNum.className = 'day-number';
    dayNum.textContent = day;
    cell.appendChild(dayNum);

    // Project badges
    if (projects.length > 0) {
      const projectsDiv = document.createElement('div');
      projectsDiv.className = 'day-projects';

      projects.slice(0, 3).forEach(project => {
        const badge = document.createElement('div');
        badge.className = 'project-badge';
        badge.innerHTML = `
          <span class="badge-time">${formatTime(project.time)}</span>
          <span>${project.title}</span>
        `;
        projectsDiv.appendChild(badge);
      });

      if (projects.length > 3) {
        const more = document.createElement('div');
        more.className = 'project-badge';
        more.textContent = `+${projects.length - 3} more`;
        projectsDiv.appendChild(more);
      }

      cell.appendChild(projectsDiv);
    }

    // Click handler
    cell.addEventListener('click', () => openProjectModal(dateKey));

    calendarGrid.appendChild(cell);
  }
}

// ---------- Modal Functions ----------
function openProjectModal(dateKey) {
  selectedDate = dateKey;
  const projects = projectStore[dateKey] || [];

  modalDateTitle.textContent = `Projects for ${formatDateDisplay(dateKey)}`;

  if (projects.length === 0) {
    projectList.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📅</div>
        <p>No projects scheduled for this date.</p>
        <p style="margin-top: 0.5rem; font-size: 0.875rem;">Click "Add Project" to create one.</p>
      </div>
    `;
  } else {
    projectList.innerHTML = projects.map(project => `
      <div class="project-item">
        <div class="project-item-info">
          <div class="project-item-title">${project.title}</div>
          <div class="project-item-meta">
            ${formatTime(project.time)}${project.notes ? ` • ${project.notes}` : ''}
          </div>
        </div>
        <div class="project-item-actions">
          <button class="project-item-btn open-console" onclick="openInConsole('${dateKey}', '${project.title.replace(/'/g, "\\'")}')" title="Open in Console">
            <i data-lucide="monitor-play" class="icon-sm"></i>
          </button>
          <button class="project-item-btn edit" onclick="editProject('${dateKey}', ${project.id})" title="Edit">
            <i data-lucide="pencil" class="icon-sm"></i>
          </button>
          <button class="project-item-btn delete" onclick="deleteProject('${dateKey}', ${project.id})" title="Delete">
            <i data-lucide="trash-2" class="icon-sm"></i>
          </button>
        </div>
      </div>
    `).join('');
  }

  projectModal.classList.add('active');
  refreshIcons();
}

function closeProjectModal() {
  projectModal.classList.remove('active');
  selectedDate = null;
}

function openNewProjectModal(dateKey = null) {
  editingProjectId = null;
  editProjectId.value = '';
  newProjectModalTitle.textContent = 'Create New Project';

  // Set default date
  if (dateKey) {
    projectDate.value = dateKey;
  } else {
    const today = new Date();
    projectDate.value = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());
  }

  // Reset form
  projectName.value = '';
  projectTime.value = '09:00';
  projectNotes.value = '';

  newProjectModal.classList.add('active');
}

function closeNewProjectModal() {
  newProjectModal.classList.remove('active');
  editingProjectId = null;
  editProjectId.value = '';
}

function editProject(dateKey, projectId) {
  const projects = projectStore[dateKey] || [];
  const project = projects.find(p => p.id === projectId);
  if (!project) return;

  editingProjectId = projectId;
  editProjectId.value = projectId;
  newProjectModalTitle.textContent = 'Edit Project';

  projectDate.value = dateKey;
  projectName.value = project.title;
  projectTime.value = project.time || '09:00';
  projectNotes.value = project.notes || '';

  // Close project modal and open edit modal
  closeProjectModal();
  newProjectModal.classList.add('active');
}

function deleteProject(dateKey, projectId) {
  if (!confirm('Are you sure you want to delete this project?')) return;

  const projects = projectStore[dateKey] || [];
  projectStore[dateKey] = projects.filter(p => p.id !== projectId);

  // Clean up empty dates
  if (projectStore[dateKey].length === 0) {
    delete projectStore[dateKey];
  }

  saveProjects();
  renderCalendar();
  openProjectModal(dateKey);
  refreshIcons();
}

// ---------- Form Submission ----------
function saveProject(e) {
  e.preventDefault();

  const date = projectDate.value;
  const title = projectName.value.trim();
  const time = projectTime.value;
  const notes = projectNotes.value.trim();

  if (!date || !title) {
    alert('Please fill in all required fields.');
    return false;
  }

  if (!projectStore[date]) {
    projectStore[date] = [];
  }

  if (editingProjectId) {
    // Edit existing project
    const index = projectStore[date].findIndex(p => p.id === editingProjectId);
    if (index !== -1) {
      projectStore[date][index] = {
        ...projectStore[date][index],
        title,
        time,
        notes
      };
    }
  } else {
    // Create new project
    const newId = Date.now();
    projectStore[date].push({
      id: newId,
      title,
      time,
      notes
    });
  }

  saveProjects();
  renderCalendar();
  closeNewProjectModal();

  // Reopen project modal for the date
  openProjectModal(date);
  refreshIcons();

  return false;
}

// ---------- Open Console ----------
function openInConsole(dateKey, projectTitle) {
  // Format date as DD-MM-YYYY
  const [y, m, d] = dateKey.split('-');
  const formattedDate = `${d}-${m}-${y}`;
  const encodedProject = encodeURIComponent(projectTitle);
  window.location.href = `console.html?date=${formattedDate}&project=${encodedProject}`;
}

// ---------- Logout ----------
function handleLogout() {
  // Clear auth state
  localStorage.removeItem('IS_AUTHENTICATED');
  localStorage.removeItem('DS_USER');
  localStorage.removeItem('crc_user');
  window.location.href = 'index.html';
}

// ---------- Icon Refresh ----------
function refreshIcons() {
  if (typeof lucide !== 'undefined' && lucide.createIcons) {
    lucide.createIcons();
  }
}

// ---------- Event Listeners ----------
prevMonthBtn.addEventListener('click', () => {
  currentMonth--;
  if (currentMonth < 0) {
    currentMonth = 11;
    currentYear--;
  }
  renderCalendar();
});

nextMonthBtn.addEventListener('click', () => {
  currentMonth++;
  if (currentMonth > 11) {
    currentMonth = 0;
    currentYear++;
  }
  renderCalendar();
});

newProjectBtn.addEventListener('click', () => {
  openNewProjectModal();
});

modalCloseBtn.addEventListener('click', closeProjectModal);
modalAddProjectBtn.addEventListener('click', () => {
  closeProjectModal();
  openNewProjectModal(selectedDate);
});

newProjectCloseBtn.addEventListener('click', closeNewProjectModal);

// Close modals on overlay click
projectModal.addEventListener('click', (e) => {
  if (e.target === projectModal) closeProjectModal();
});

newProjectModal.addEventListener('click', (e) => {
  if (e.target === newProjectModal) closeNewProjectModal();
});

// Close modals on Escape key
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeProjectModal();
    closeNewProjectModal();
  }
});

// ---------- Initialize ----------
// Check authentication
if (localStorage.getItem('IS_AUTHENTICATED') !== 'true') {
  window.location.href = 'index.html';
}

// Set user info in header
const userNameEl = document.querySelector('.user-name');
const userAvatarEl = document.querySelector('.user-avatar');
const welcomeTitleEl = document.querySelector('.welcome-title');

if (userNameEl) userNameEl.textContent = userName;
if (userAvatarEl) userAvatarEl.textContent = userName.charAt(0).toUpperCase();
if (welcomeTitleEl) welcomeTitleEl.textContent = `Welcome back, ${userName}! 👋`;

loadProjects();
renderCalendar();
refreshIcons();
