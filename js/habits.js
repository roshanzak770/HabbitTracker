// ============================================
// Habits Management — CRUD + localStorage
// ============================================

const STORAGE_KEY_HABITS = 'habitforge_habits';
const STORAGE_KEY_DATA   = 'habitforge_data';

// Default habits to start with
const DEFAULT_HABITS = [
    { id: 'h1', name: 'Wake Up Early', type: 'positive', emoji: '⭐' },
    { id: 'h2', name: 'Morning Prayer', type: 'positive', emoji: '🙏' },
    { id: 'h3', name: 'Read a Book',    type: 'positive', emoji: '📚' },
    { id: 'h4', name: 'Exercise',       type: 'positive', emoji: '💪' },
    { id: 'h5', name: 'Coding',         type: 'positive', emoji: '💻' },
    { id: 'h6', name: 'Social Media',   type: 'negative', emoji: '📱' },
    { id: 'h7', name: 'Junk Food',      type: 'negative', emoji: '🍺' },
];

// Current state
let habits     = [];
let habitData  = {}; // { "2025-06-15": { "h1": true, "h2": false } }
let selectedHabitType = 'positive';
let selectedEmoji     = '⭐';

// ============================================
// Per-user storage keys
// Returns keys scoped to the logged-in user's UID.
// Falls back to shared keys for guest / unauthenticated use.
// ============================================
function getStorageKeys() {
    try {
        const raw = localStorage.getItem('habitforge_user');
        if (raw) {
            const user = JSON.parse(raw);
            // Use UID-scoped keys for real accounts; shared keys for guest
            if (user && user.uid && user.uid !== 'guest') {
                return {
                    habits: `${STORAGE_KEY_HABITS}_${user.uid}`,
                    data:   `${STORAGE_KEY_DATA}_${user.uid}`,
                };
            }
        }
    } catch (e) { /* ignore */ }
    // Guest / not logged in — use default shared keys
    return { habits: STORAGE_KEY_HABITS, data: STORAGE_KEY_DATA };
}

// ============================================
// LocalStorage Operations
// ============================================

function loadHabits() {
    const { habits: key } = getStorageKeys();
    const stored = localStorage.getItem(key);
    if (stored) {
        habits = JSON.parse(stored);
    } else {
        habits = [...DEFAULT_HABITS];
        saveHabits();
    }
}

function saveHabits() {
    const { habits: key } = getStorageKeys();
    localStorage.setItem(key, JSON.stringify(habits));
    if (typeof syncToFirestore === 'function') syncToFirestore();
}

function loadHabitData() {
    const { data: key } = getStorageKeys();
    const stored = localStorage.getItem(key);
    habitData = stored ? JSON.parse(stored) : {};
}

function saveHabitData() {
    const { data: key } = getStorageKeys();
    localStorage.setItem(key, JSON.stringify(habitData));
    if (typeof syncToFirestore === 'function') syncToFirestore();
}

// ============================================
// Called by auth.js after a successful login.
// Reloads habits + data for the newly signed-in user,
// then refreshes the UI.
// ============================================
function reloadDataForUser() {
    loadHabits();
    loadHabitData();
    refreshAll();
}

// ============================================
// Habit CRUD
// ============================================

function generateId() {
    return 'h' + Date.now() + Math.random().toString(36).substr(2, 5);
}

function addHabit() {
    const nameInput = document.getElementById('habit-name-input');
    const name = nameInput.value.trim();

    if (!name) {
        nameInput.classList.add('animate-shake');
        setTimeout(() => nameInput.classList.remove('animate-shake'), 500);
        return;
    }

    const newHabit = {
        id: generateId(),
        name: name,
        type: selectedHabitType,
        emoji: selectedEmoji
    };

    habits.push(newHabit);
    saveHabits();
    closeAddHabitModal();
    refreshAll();
}

function deleteHabit(habitId) {
    if (!confirm('Are you sure you want to delete this habit? All tracking data for it will be lost.')) return;

    habits = habits.filter(h => h.id !== habitId);
    saveHabits();

    // Clean up habit data
    Object.keys(habitData).forEach(date => {
        if (habitData[date][habitId] !== undefined) {
            delete habitData[date][habitId];
        }
    });
    saveHabitData();
    refreshAll();
}

// ============================================
// Habit Data (Check/Uncheck)
// ============================================

function toggleHabitDay(habitId, dateStr) {
    if (!habitData[dateStr]) {
        habitData[dateStr] = {};
    }

    const wasChecked = habitData[dateStr][habitId] === true;
    habitData[dateStr][habitId] = !wasChecked;

    saveHabitData();

    // Check for streak milestones
    const habit = habits.find(h => h.id === habitId);
    if (habit && habit.type === 'positive' && !wasChecked) {
        const streak = calculateCurrentStreak(habitId);
        if (streak > 0 && streak % 7 === 0) {
            triggerConfetti();
        }
    }

    return !wasChecked;
}

function isHabitChecked(habitId, dateStr) {
    return habitData[dateStr] && habitData[dateStr][habitId] === true;
}

// ============================================
// Date Helpers
// ============================================

function getDateStr(year, month, day) {
    return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getDaysInMonth(year, month) {
    return new Date(year, month + 1, 0).getDate();
}

function getDayName(year, month, day) {
    const date = new Date(year, month, day);
    return date.toLocaleDateString('en-US', { weekday: 'short' });
}

function getMonthName(month) {
    const names = ['January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
    return names[month];
}

function isToday(year, month, day) {
    const today = new Date();
    return today.getFullYear() === year && today.getMonth() === month && today.getDate() === day;
}

function isFutureDay(year, month, day) {
    const date = new Date(year, month, day);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date > today;
}

// ============================================
// Modal Controls
// ============================================

function openAddHabitModal() {
    document.getElementById('add-habit-modal').classList.remove('hidden');
    document.getElementById('habit-name-input').value = '';
    selectedHabitType = 'positive';
    selectedEmoji = '⭐';

    // Reset UI state
    document.querySelectorAll('.type-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.type === 'positive') btn.classList.add('active');
    });
    document.querySelectorAll('.emoji-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.emoji === '⭐') btn.classList.add('active');
    });

    setTimeout(() => document.getElementById('habit-name-input').focus(), 100);
}

function closeAddHabitModal() {
    document.getElementById('add-habit-modal').classList.add('hidden');
}

function selectHabitType(type) {
    selectedHabitType = type;
    document.querySelectorAll('.type-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.dataset.type === type) btn.classList.add('active');
    });
}

// Emoji picker event delegation
document.addEventListener('click', function (e) {
    if (e.target.classList.contains('emoji-btn')) {
        document.querySelectorAll('.emoji-btn').forEach(btn => btn.classList.remove('active'));
        e.target.classList.add('active');
        selectedEmoji = e.target.dataset.emoji;
    }
});

// ============================================
// Streak Calculation
// ============================================

function calculateCurrentStreak(habitId) {
    const habit = habits.find(h => h.id === habitId);
    if (!habit) return 0;

    let streak = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 0; i < 365; i++) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const dateStr = getDateStr(d.getFullYear(), d.getMonth(), d.getDate());
        const checked = isHabitChecked(habitId, dateStr);

        if (habit.type === 'positive') {
            if (checked) streak++;
            else if (i === 0) continue; // Today might not be checked yet
            else break;
        } else {
            // For negative habits, NOT checking = good (streak continues)
            if (!checked) streak++;
            else if (i === 0) continue;
            else break;
        }
    }

    return streak;
}

function calculateBestStreak(habitId) {
    const habit = habits.find(h => h.id === habitId);
    if (!habit) return 0;

    let bestStreak = 0;
    let currentStreak = 0;

    // Look back 365 days
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 365; i >= 0; i--) {
        const d = new Date(today);
        d.setDate(d.getDate() - i);
        const dateStr = getDateStr(d.getFullYear(), d.getMonth(), d.getDate());
        const checked = isHabitChecked(habitId, dateStr);

        let isGood;
        if (habit.type === 'positive') {
            isGood = checked;
        } else {
            isGood = !checked;
        }

        if (isGood) {
            currentStreak++;
            bestStreak = Math.max(bestStreak, currentStreak);
        } else {
            currentStreak = 0;
        }
    }

    return bestStreak;
}

function getMonthCompletionRate(habitId, year, month) {
    const daysInMonth = getDaysInMonth(year, month);
    const today = new Date();
    let totalDays = 0;
    let completedDays = 0;

    for (let day = 1; day <= daysInMonth; day++) {
        const d = new Date(year, month, day);
        if (d > today) break;
        totalDays++;

        const dateStr = getDateStr(year, month, day);
        const checked = isHabitChecked(habitId, dateStr);

        const habit = habits.find(h => h.id === habitId);
        if (habit) {
            if (habit.type === 'positive' && checked) completedDays++;
            if (habit.type === 'negative' && checked) completedDays++; // For negative, checked = bad, so count it
        }
    }

    return totalDays > 0 ? (completedDays / totalDays) * 100 : 0;
}