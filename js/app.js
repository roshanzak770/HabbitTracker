// ============================================
// App.js — Main initialization & navigation
// ============================================

// Current month/year state
let currentYear, currentMonth;

// ============================================
// Tab Switching
// ============================================

function switchTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.tab === tabName) btn.classList.add('active');
    });

    // Update tab panes
    document.querySelectorAll('.tab-pane').forEach(pane => {
        pane.classList.remove('active');
    });
    document.getElementById('tab-' + tabName).classList.add('active');

    // Render content for the active tab
    switch (tabName) {
        case 'tracker':
            renderTrackerGrid();
            break;
        case 'streaks':
            renderStreaks();
            break;
        case 'charts':
            // Small delay to ensure canvas is visible before rendering charts
            setTimeout(() => renderCharts(), 100);
            break;
        case 'summary':
            renderSummary();
            break;
        case 'motivation':
            renderMotivationTab();
            break;
    }
}

// ============================================
// Month Navigation
// ============================================

function changeMonth(delta) {
    currentMonth += delta;
    if (currentMonth > 11) {
        currentMonth = 0;
        currentYear++;
    } else if (currentMonth < 0) {
        currentMonth = 11;
        currentYear--;
    }

    updateMonthLabel();
    refreshCurrentTab();
}

function updateMonthLabel() {
    document.getElementById('current-month-label').textContent =
        `${getMonthName(currentMonth)} ${currentYear}`;
}

// ============================================
// Refresh Logic
// ============================================

function refreshAll() {
    updateMonthLabel();
    refreshCurrentTab();
}

function refreshCurrentTab() {
    const activeTab = document.querySelector('.tab-btn.active')?.dataset.tab || 'tracker';
    switchTab(activeTab);
}

// ============================================
// Theme Toggle (Dark / Light)
// ============================================

const THEME_STORAGE_KEY = 'habitforge_theme';

function loadTheme() {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY) || 'dark';
    applyTheme(savedTheme);
}

function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    
    // Update toggle button visual
    const toggleBtn = document.getElementById('theme-toggle-btn');
    if (toggleBtn) {
        toggleBtn.classList.toggle('light-active', theme === 'light');
    }
}

function toggleTheme() {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);

    // If charts are visible, re-render them with new theme colors
    const activeTab = document.querySelector('.tab-btn.active')?.dataset.tab;
    if (activeTab === 'charts') {
        setTimeout(() => renderCharts(), 200);
    }
}

// ============================================
// Initialization
// ============================================

function init() {
    // Load theme first (before render to avoid flash)
    loadTheme();

    // Set current month/year
    const today = new Date();
    currentYear = today.getFullYear();
    currentMonth = today.getMonth();

    // Load data from localStorage
    loadHabits();
    loadHabitData();

    // Clear corrupted quotes cache (e.g. "Too many requests" from API)
    try {
        const qc = localStorage.getItem(QUOTES_CACHE_KEY);
        if (qc) {
            const parsed = JSON.parse(qc);
            if (parsed.quotes && parsed.quotes.some(q => q.text && q.text.includes('Too many requests'))) {
                localStorage.removeItem(QUOTES_CACHE_KEY);
                console.log('Cleared corrupted quotes cache');
            }
        }
    } catch(e) { /* ignore */ }

    // Update month label
    updateMonthLabel();

    // Render initial tab
    renderTrackerGrid();

    // Initialize motivation banner
    updateBannerQuote();

    // Load reminder settings
    loadReminderSettings();

    // Check authentication state
    if (typeof checkAuthOnStartup === 'function') {
        checkAuthOnStartup();
    }

    // Check if we should show reminder popup
    setTimeout(() => {
        checkInitialReminder();
    }, 3000);

    // Handle Enter key in add habit modal
    document.getElementById('habit-name-input').addEventListener('keydown', function(e) {
        if (e.key === 'Enter') {
            addHabit();
        }
    });

    // Handle Enter key in login modal
    const loginPassword = document.getElementById('login-password');
    if (loginPassword) {
        loginPassword.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
                signInWithEmail();
            }
        });
    }

    // Close modals on overlay click
    document.querySelectorAll('.modal-overlay').forEach(overlay => {
        overlay.addEventListener('click', function(e) {
            if (e.target === this) {
                this.classList.add('hidden');
            }
        });
    });

    console.log('🔥 HabitForge initialized successfully!');
}

// Start the app when DOM is ready
document.addEventListener('DOMContentLoaded', init);