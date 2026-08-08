/* ============================================
   CITY ROCK CHURCH - Worship Console
   Live Service Console Logic
   ============================================ */

// ---------- State ----------
let serviceItems = [];
let activeItemId = null;
let isLive = false;
let currentTransition = 'fade';
let activeSlideIndex = -1;

// Store for current project slides
let currentProjectSlides = {};

// ---------- URL Parameters ----------
const urlParams = new URLSearchParams(window.location.search);
const projectDate = urlParams.get('date') || '';
const projectName = urlParams.get('project') || '';

// ---------- DOM Elements ----------
const projectDateEl = document.getElementById('projectDate');
const projectNameEl = document.getElementById('projectName');
const stopBtn = document.getElementById('stopBtn');
const liveBtn = document.getElementById('liveBtn');
const liveText = document.getElementById('liveText');
const liveDot = document.getElementById('liveDot');
const searchInput = document.getElementById('searchInput');
const itemsContainer = document.getElementById('itemsContainer');
const currentItemName = document.getElementById('currentItemName');
const canvasBody = document.getElementById('canvasBody');
const liveScreenContent = document.getElementById('liveScreenContent');
const liveClock = document.getElementById('liveClock');
const notesInput = document.getElementById('notesInput');
const elementModal = document.getElementById('elementModal');
const elementModalTitle = document.getElementById('elementModalTitle');
const elementModalBody = document.getElementById('elementModalBody');
const slideModal = document.getElementById('slideModal');

// ---------- Initialize Header ----------
function initializeHeader() {
  // Format date for display
  if (projectDate) {
    const [d, m, y] = projectDate.split('-').map(Number);
    const date = new Date(y, m - 1, d);
    projectDateEl.textContent = date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  } else {
    projectDateEl.textContent = 'No Date';
  }

  projectNameEl.textContent = projectName || 'Untitled Service';
}

// ---------- Live Clock ----------
function updateClock() {
  const now = new Date();
  liveClock.textContent = now.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true
  });
}

// ---------- Sample Song Data ----------
const SAMPLE_SONGS = [
  {
    title: 'Way Maker',
    artist: 'Sinach',
    slides: [
      { label: 'VERSE 1', content: 'You are here, moving in our midst\nI worship You, I worship You' },
      { label: 'CHORUS', content: 'Way Maker, Miracle Worker\nPromise Keeper, Light in the darkness\nMy God, that is who You are' },
      { label: 'BRIDGE', content: 'Even when I don\'t see it, You\'re working\nEven when I don\'t feel it, You\'re working\nYou never stop, You never stop working' }
    ]
  },
  {
    title: 'Great Are You Lord',
    artist: 'All Sons & Daughters',
    slides: [
      { label: 'VERSE 1', content: 'You give life, You are love\nYou bring light to the darkness' },
      { label: 'CHORUS', content: 'Great are You, Lord\nIt\'s Your breath in our lungs\nSo we pour out our praise\nWe pour out our praise' },
      { label: 'BRIDGE', content: 'And all the earth will shout Your praise\nOur hearts will cry these bones will sing' }
    ]
  }
];

// ---------- Load Service Items from URL/Storage ----------
function loadServiceItems() {
  // Try to load saved items for this project
  const storageKey = `crc_service_${projectDate}_${projectName}`;
  const saved = localStorage.getItem(storageKey);

  if (saved) {
    try {
      serviceItems = JSON.parse(saved);
    } catch (e) {
      serviceItems = [];
    }
  } else {
    serviceItems = [];
  }

  renderItemsList();
  renderCanvas();
}

function saveServiceItems() {
  const storageKey = `crc_service_${projectDate}_${projectName}`;
  localStorage.setItem(storageKey, JSON.stringify(serviceItems));
}

// ---------- Render Service Items List ----------
function renderItemsList() {
  if (serviceItems.length === 0) {
    itemsContainer.innerHTML = `
      <div class="items-empty">
        <div class="items-empty-icon">📋</div>
        <p>No items added to this service yet.</p>
        <p style="margin-top: 0.5rem; font-size: 0.75rem;">Select an element from the left menu to start.</p>
      </div>
    `;
    return;
  }

  itemsContainer.innerHTML = serviceItems.map(item => `
    <div class="item-card${item.id === activeItemId ? ' active' : ''}" onclick="selectItem(${item.id})" data-item-id="${item.id}">
      <div class="item-icon">
        ${getItemIcon(item.type)}
      </div>
      <div class="item-info">
        <div class="item-title">${item.title}</div>
        <div class="item-type">[${item.type.toUpperCase()}]</div>
      </div>
    </div>
  `).join('');

  refreshIcons();
}

function getItemIcon(type) {
  const icons = {
    song: '<i data-lucide="music" class="icon-sm"></i>',
    image: '<i data-lucide="image" class="icon-sm"></i>',
    video: '<i data-lucide="video" class="icon-sm"></i>',
    slideshow: '<i data-lucide="presentation" class="icon-sm"></i>',
    verse: '<i data-lucide="book-open" class="icon-sm"></i>',
    browser: '<i data-lucide="globe" class="icon-sm"></i>',
    fileviewer: '<i data-lucide="file-text" class="icon-sm"></i>',
    bgimage: '<i data-lucide="image-plus" class="icon-sm"></i>',
    bgvideo: '<i data-lucide="video-plus" class="icon-sm"></i>',
    scrolltext: '<i data-lucide="chevrons-down" class="icon-sm"></i>',
    actions: '<i data-lucide="zap" class="icon-sm"></i>',
  };
  return icons[type] || '<i data-lucide="plus" class="icon-sm"></i>';
}

// ---------- Select Item ----------
function selectItem(id) {
  activeItemId = id;
  activeSlideIndex = -1;
  renderItemsList();
  renderCanvas();
}

// ---------- Render Canvas (Slide Deck) ----------
function renderCanvas() {
  if (activeItemId === null) {
    canvasBody.innerHTML = `
      <div class="canvas-placeholder">
        <div class="canvas-placeholder-icon">🎵</div>
        <p>Select an item from the service list to view its slide deck</p>
        <p style="font-size: 0.8rem; color: #6b7280;">Add elements from the left menu to build your service</p>
      </div>
    `;
    currentItemName.textContent = 'No Item Selected';
    return;
  }

  const item = serviceItems.find(i => i.id === activeItemId);
  if (!item) return;

  currentItemName.textContent = item.title;

  if (!item.slides || item.slides.length === 0) {
    canvasBody.innerHTML = `
      <div class="canvas-placeholder">
        <div class="canvas-placeholder-icon">📄</div>
        <p>No slides yet for "${item.title}"</p>
        <p style="font-size: 0.8rem; color: #6b7280;">Add slides to build your presentation</p>
      </div>
    `;
    return;
  }

  // Group slides by their section labels (VERSE, CHORUS, BRIDGE, etc.)
  const sections = {};
  item.slides.forEach((slide, idx) => {
    const section = slide.section || 'SLIDE DECK';
    if (!sections[section]) sections[section] = [];
    sections[section].push({ ...slide, index: idx });
  });

  canvasBody.innerHTML = Object.entries(sections).map(([sectionName, slides]) => `
    <div class="slide-section">
      <div class="slide-section-header">
        <span class="slide-section-title">${sectionName}</span>
        <button class="btn-add-slide" onclick="openSlideModal('${sectionName}')">
          <i data-lucide="plus" class="icon-sm"></i>
          Add Slide
        </button>
      </div>
      <div class="slide-grid">
        ${slides.map((slide) => `
          <div class="slide-card${slide.index === activeSlideIndex ? ' active-live' : ''}" onclick="broadcastSlide(${item.id}, ${slide.index})">
            ${slide.index === activeSlideIndex ? '<div class="slide-live-badge">● LIVE</div>' : ''}
            <div class="slide-card-label">${slide.label}</div>
            <div class="slide-card-preview">${slide.content.substring(0, 80)}${slide.content.length > 80 ? '...' : ''}</div>
          </div>
        `).join('')}
      </div>
    </div>
  `).join('');

  refreshIcons();
}

// ---------- Broadcast Slide to Live Preview ----------
function broadcastSlide(itemId, slideIndex) {
  const item = serviceItems.find(i => i.id === itemId);
  if (!item || !item.slides || !item.slides[slideIndex]) return;

  activeSlideIndex = slideIndex;

  // Apply transition effect
  liveScreenContent.className = `live-screen-content ${currentTransition}`;
  liveScreenContent.innerHTML = `<span>${item.slides[slideIndex].content.replace(/\n/g, '<br/>')}</span>`;

  renderCanvas();
}

// ---------- Step Through Slides ----------
function stepSlides(direction) {
  const item = serviceItems.find(i => i.id === activeItemId);
  if (!item || !item.slides || item.slides.length === 0) return;

  activeSlideIndex = (activeSlideIndex + direction + item.slides.length) % item.slides.length;
  broadcastSlide(activeItemId, activeSlideIndex);
}

// ---------- Element Modals ----------
function openElementModal(type) {
  const configs = {
    song: ['Add Song', `
      <div class="form-group">
        <label>Search Song</label>
        <input type="text" class="form-input search-song-input" placeholder="Search for song or enter title..." id="songSearchInput" />
      </div>
      <div class="song-results" id="songResults" style="margin-bottom: 1rem;">
        ${SAMPLE_SONGS.map(song => `
          <div class="song-result" onclick="addSongItem('${song.title.replace(/'/g, "\\'")}', '${song.artist.replace(/'/g, "\\'")}')" style="display:flex;align-items:center;gap:0.75rem;padding:0.75rem;background:rgba(0,0,0,0.03);border-radius:6px;margin-bottom:0.5rem;cursor:pointer;">
            <i data-lucide="music" class="icon-sm" style="color:#2563eb;flex-shrink:0;"></i>
            <div>
              <div style="font-weight:600;font-size:0.85rem;">${song.title}</div>
              <div style="font-size:0.75rem;color:#6b7280;">${song.artist}</div>
            </div>
            <span style="margin-left:auto;color:#2563eb;font-size:0.8rem;flex-shrink:0;">+</span>
          </div>
        `).join('')}
      </div>
      <div style="display:flex;justify-content:flex-end;">
        <input type="text" id="customSongTitle" class="form-input" placeholder="Or type custom song title..." style="flex:1;margin-right:0.5rem;" />
        <button class="btn-primary btn-sm" onclick="addCustomSongItem()">Add</button>
      </div>
    `],
    image: ['Add Image', `
      <div class="form-group">
        <label>Image URL</label>
        <input type="url" class="form-input" placeholder="https://example.com/image.jpg" id="imageUrl" />
      </div>
      <div class="form-group">
        <label>Image Title</label>
        <input type="text" class="form-input" placeholder="e.g. Worship Background" id="imageTitle" />
      </div>
      <div class="form-actions">
        <button class="btn-primary btn-sm" onclick="addImageItem()">Add Image</button>
      </div>
    `],
    video: ['Add Video', `
      <div class="form-group">
        <label>Video URL</label>
        <input type="url" class="form-input" placeholder="https://example.com/video.mp4" id="videoUrl" />
      </div>
      <div class="form-group">
        <label>Video Title</label>
        <input type="text" class="form-input" placeholder="e.g. Worship Video" id="videoTitle" />
      </div>
      <div class="form-actions">
        <button class="btn-primary btn-sm" onclick="addVideoItem()">Add Video</button>
      </div>
    `],
    slideshow: ['Add SlideShow', `
      <div class="form-group">
        <label>SlideShow Title</label>
        <input type="text" class="form-input" placeholder="e.g. Announcements" id="slideshowTitle" />
      </div>
      <div class="form-actions">
        <button class="btn-primary btn-sm" onclick="addSlideShowItem()">Add SlideShow</button>
      </div>
    `],
    verse: ['Add Bible Verse', `
      <div class="form-group">
        <label>Scripture Reference</label>
        <input type="text" class="form-input" placeholder="e.g. John 3:16" id="verseRef" />
      </div>
      <div class="form-group">
        <label>Verse Text</label>
        <textarea class="form-input form-textarea" placeholder="Enter the scripture text..." id="verseText"></textarea>
      </div>
      <div class="form-actions">
        <button class="btn-primary btn-sm" onclick="addVerseItem()">Add Verse</button>
      </div>
    `],
    browser: ['Add Browser', `
      <div class="form-group">
        <label>Website URL</label>
        <input type="url" class="form-input" placeholder="https://example.com" id="browserUrl" />
      </div>
      <div class="form-group">
        <label>Title</label>
        <input type="text" class="form-input" placeholder="e.g. Church Website" id="browserTitle" />
      </div>
      <div class="form-actions">
        <button class="btn-primary btn-sm" onclick="addBrowserItem()">Add Browser</button>
      </div>
    `],
    fileviewer: ['Add Fileviewer', `
      <div class="form-group">
        <label>File URL</label>
        <input type="url" class="form-input" placeholder="https://example.com/document.pdf" id="fileUrl" />
      </div>
      <div class="form-group">
        <label>File Title</label>
        <input type="text" class="form-input" placeholder="e.g. Announcements PDF" id="fileTitle" />
      </div>
      <div class="form-actions">
        <button class="btn-primary btn-sm" onclick="addFileViewerItem()">Add Fileviewer</button>
      </div>
    `],
    bgimage: ['Add BG Image', `
      <div class="form-group">
        <label>Background Image URL</label>
        <input type="url" class="form-input" placeholder="https://example.com/background.jpg" id="bgImageUrl" />
      </div>
      <div class="form-group">
        <label>Background Title</label>
        <input type="text" class="form-input" placeholder="e.g. Worship BG" id="bgImageTitle" />
      </div>
      <div class="form-actions">
        <button class="btn-primary btn-sm" onclick="addBgImageItem()">Add BG Image</button>
      </div>
    `],
    bgvideo: ['Add BG Video', `
      <div class="form-group">
        <label>Background Video URL</label>
        <input type="url" class="form-input" placeholder="https://example.com/background.mp4" id="bgVideoUrl" />
      </div>
      <div class="form-group">
        <label>Background Title</label>
        <input type="text" class="form-input" placeholder="e.g. Worship BG Video" id="bgVideoTitle" />
      </div>
      <div class="form-actions">
        <button class="btn-primary btn-sm" onclick="addBgVideoItem()">Add BG Video</button>
      </div>
    `],
    scrolltext: ['Add Scroll Text', `
      <div class="form-group">
        <label>Scroll Text Content</label>
        <textarea class="form-input form-textarea" placeholder="Enter text to scroll..." id="scrollTextContent"></textarea>
      </div>
      <div class="form-group">
        <label>Title</label>
        <input type="text" class="form-input" placeholder="e.g. Announcements" id="scrollTextTitle" />
      </div>
      <div class="form-actions">
        <button class="btn-primary btn-sm" onclick="addScrollTextItem()">Add Scroll Text</button>
      </div>
    `],
    actions: ['Actions Elements', `
      <div class="form-group">
        <label>Action Label</label>
        <input type="text" class="form-input" placeholder="e.g. Countdown Timer" id="actionTitle" />
      </div>
      <div class="form-group">
        <label>Action Type</label>
        <select class="form-input" id="actionType">
          <option value="countdown">Countdown</option>
          <option value="timer">Timer</option>
          <option value="clock">Clock</option>
          <option value="logo">Logo</option>
        </select>
      </div>
      <div class="form-actions">
        <button class="btn-primary btn-sm" onclick="addActionItem()">Add Action</button>
      </div>
    `]
  };

  const [title, body] = configs[type] || configs.song;
  elementModalTitle.textContent = title;
  elementModalBody.innerHTML = body;
  elementModal.classList.add('active');
  refreshIcons();
}

function closeElementModal() {
  elementModal.classList.remove('active');
}

// ---------- Add Item Functions ----------
function addItemToService(type, title, slides = []) {
  const item = {
    id: Date.now(),
    type,
    title,
    slides
  };
  serviceItems.push(item);
  saveServiceItems();
  renderItemsList();
  closeElementModal();

  // Auto-select the new item
  selectedNewItem(item.id);
}

function selectedNewItem(id) {
  activeItemId = id;
  activeSlideIndex = -1;
  renderItemsList();
  renderCanvas();
  refreshIcons();
}

function addSongItem(title, artist) {
  const song = SAMPLE_SONGS.find(s => s.title === title && s.artist === artist);
  if (song) {
    // Create slides from song sections
    const slides = song.slides.map(s => ({
      label: s.label,
      content: s.content,
      section: s.label.includes('VERSE') ? 'VERSE' : s.label.includes('CHORUS') ? 'CHORUS' : s.label.includes('BRIDGE') ? 'BRIDGE' : 'SLIDE DECK'
    }));
    addItemToService('song', song.title, slides);
  } else {
    addCustomSongItem();
  }
}

function addCustomSongItem() {
  const titleInput = document.getElementById('customSongTitle');
  if (titleInput && titleInput.value.trim()) {
    addItemToService('song', titleInput.value.trim(), []);
  }
}

function addImageItem() {
  const url = document.getElementById('imageUrl')?.value;
  const title = document.getElementById('imageTitle')?.value || 'Image';
  if (url) {
    addItemToService('image', title, [{ label: 'IMAGE', content: '', imageUrl: url }]);
  }
}

function addVideoItem() {
  const url = document.getElementById('videoUrl')?.value;
  const title = document.getElementById('videoTitle')?.value || 'Video';
  if (url) {
    addItemToService('video', title, [{ label: 'VIDEO', content: '', videoUrl: url }]);
  }
}

function addSlideShowItem() {
  const title = document.getElementById('slideshowTitle')?.value || 'SlideShow';
  addItemToService('slideshow', title, []);
}

function addVerseItem() {
  const ref = document.getElementById('verseRef')?.value;
  const text = document.getElementById('verseText')?.value;
  if (ref && text) {
    addItemToService('verse', ref, [{ label: ref, content: text, section: 'VERSE' }]);
  }
}

function addBrowserItem() {
  const url = document.getElementById('browserUrl')?.value;
  const title = document.getElementById('browserTitle')?.value || 'Browser';
  if (url) {
    addItemToService('browser', title, [{ label: 'BROWSER', content: url }]);
  }
}

function addFileViewerItem() {
  const url = document.getElementById('fileUrl')?.value;
  const title = document.getElementById('fileTitle')?.value || 'File';
  if (url) {
    addItemToService('fileviewer', title, [{ label: 'FILE', content: url }]);
  }
}

function addBgImageItem() {
  const url = document.getElementById('bgImageUrl')?.value;
  const title = document.getElementById('bgImageTitle')?.value || 'BG Image';
  if (url) {
    addItemToService('bgimage', title, [{ label: 'BG', content: '', imageUrl: url }]);
  }
}

function addBgVideoItem() {
  const url = document.getElementById('bgVideoUrl')?.value;
  const title = document.getElementById('bgVideoTitle')?.value || 'BG Video';
  if (url) {
    addItemToService('bgvideo', title, [{ label: 'BG', content: '', videoUrl: url }]);
  }
}

function addScrollTextItem() {
  const content = document.getElementById('scrollTextContent')?.value;
  const title = document.getElementById('scrollTextTitle')?.value || 'Scroll Text';
  if (content) {
    addItemToService('scrolltext', title, [{ label: 'SCROLL', content }]);
  }
}

function addActionItem() {
  const title = document.getElementById('actionTitle')?.value || 'Action';
  const type = document.getElementById('actionType')?.value || 'countdown';
  addItemToService('actions', title, [{ label: 'ACTION', content: type }]);
}

// ---------- Slide Modal ----------
let currentSection = 'SLIDE DECK';

function openSlideModal(section) {
  currentSection = section || 'SLIDE DECK';
  document.getElementById('slideLabel').value = '';
  document.getElementById('slideContent').value = '';
  slideModal.classList.add('active');
}

function closeSlideModal() {
  slideModal.classList.remove('active');
}

function saveSlide() {
  const label = document.getElementById('slideLabel').value.trim() || 'NEW SLIDE';
  const content = document.getElementById('slideContent').value.trim();

  const item = serviceItems.find(i => i.id === activeItemId);
  if (!item) return;

  if (!item.slides) item.slides = [];

  item.slides.push({
    label,
    content,
    section: currentSection
  });

  saveServiceItems();
  closeSlideModal();
  renderCanvas();
}

// ---------- Live & Stop Controls ----------
stopBtn.addEventListener('click', () => {
  liveScreenContent.innerHTML = '<span class="placeholder-text">Screen Blacked Out</span>';
  liveScreenContent.style.background = '#000';
  document.querySelector('.live-screen').style.borderColor = '#dc2626';
});

liveBtn.addEventListener('click', () => {
  isLive = !isLive;
  liveBtn.classList.toggle('is-live', isLive);
  liveText.textContent = isLive ? '● LIVE' : 'LIVE';
  document.querySelector('.live-screen').style.borderColor = isLive ? '#ef4444' : 'rgba(255,255,255,0.1)';
});

// ---------- Transition Pills ----------
document.querySelectorAll('.pill').forEach(pill => {
  pill.addEventListener('click', () => {
    document.querySelectorAll('.pill').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    currentTransition = pill.dataset.transition;
  });
});

// ---------- Notes & Lower Third ----------
function sendNotes() {
  const text = notesInput.value.trim();
  if (text) {
    // Show notes in a temporary alert or display in preview
    console.log('Notes to display:', text);
    alert(`Notes to Display:\n\n${text}`);
  }
}

function sendNotesToLive() {
  const text = notesInput.value.trim();
  if (text) {
    liveScreenContent.className = `live-screen-content ${currentTransition}`;
    liveScreenContent.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:0.5rem;width:100%;">
        <span style="background:rgba(255,107,0,0.9);padding:0.75rem 1rem;border-radius:6px;font-size:0.9rem;">
          ${text}
        </span>
        <span style="font-size:0.75rem;color:#9ca3af;">LIVE ANNOUNCEMENT</span>
      </div>
    `;
  }
}

// ---------- Search Filter ----------
searchInput.addEventListener('input', (e) => {
  const query = e.target.value.toLowerCase();
  document.querySelectorAll('.element-btn').forEach(btn => {
    const text = btn.textContent.toLowerCase();
    btn.style.display = text.includes(query) ? 'flex' : 'none';
  });
});

// ---------- Save to Cloud ----------
function saveToCloud() {
  saveServiceItems();
  alert('Changes saved successfully!');
}

// ---------- Back Navigation ----------
function goBack() {
  window.location.href = 'dashboard.html';
}

// ---------- Icon Refresh ----------
function refreshIcons() {
  if (typeof lucide !== 'undefined' && lucide.createIcons) {
    lucide.createIcons();
  }
}

// ---------- Initialize ----------
initializeHeader();
updateClock();
setInterval(updateClock, 1000);
loadServiceItems();
refreshIcons();