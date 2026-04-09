// ============================================
// Reminders — Browser notifications + in-app popup
// ============================================

const STORAGE_KEY_REMINDER = 'habitforge_reminder';

let reminderInterval = null;

function loadReminderSettings() {
    const stored = localStorage.getItem(STORAGE_KEY_REMINDER);
    if (stored) {
        const settings = JSON.parse(stored);
        document.getElementById('reminder-toggle').checked = settings.enabled || false;
        document.getElementById('reminder-time').value = settings.time || '21:00';
        document.getElementById('notif-browser').checked = settings.browser !== false;
        document.getElementById('notif-popup').checked = settings.popup !== false;
        
        if (settings.enabled) {
            startReminderTimer();
        }
    }
}

function getReminderSettings() {
    return {
        enabled: document.getElementById('reminder-toggle').checked,
        time: document.getElementById('reminder-time').value,
        browser: document.getElementById('notif-browser').checked,
        popup: document.getElementById('notif-popup').checked,
    };
}

function saveReminderSettings() {
    localStorage.setItem(STORAGE_KEY_REMINDER, JSON.stringify(getReminderSettings()));
}

function toggleReminder() {
    const enabled = document.getElementById('reminder-toggle').checked;
    saveReminderSettings();

    if (enabled) {
        // Request notification permission
        if ('Notification' in window && Notification.permission === 'default') {
            Notification.requestPermission();
        }
        startReminderTimer();
    } else {
        stopReminderTimer();
    }
}

function saveReminderTime() {
    saveReminderSettings();
    if (getReminderSettings().enabled) {
        stopReminderTimer();
        startReminderTimer();
    }
}

function saveNotifPrefs() {
    saveReminderSettings();
}

function openReminderSettings() {
    document.getElementById('reminder-settings-modal').classList.remove('hidden');
}

function closeReminderSettings() {
    document.getElementById('reminder-settings-modal').classList.add('hidden');
    saveReminderSettings();
}

function startReminderTimer() {
    stopReminderTimer();
    
    // Check every minute
    reminderInterval = setInterval(() => {
        checkReminder();
    }, 60000);

    // Also check immediately
    checkReminder();
}

function stopReminderTimer() {
    if (reminderInterval) {
        clearInterval(reminderInterval);
        reminderInterval = null;
    }
}

function checkReminder() {
    const settings = getReminderSettings();
    if (!settings.enabled) return;

    const now = new Date();
    const [hours, minutes] = settings.time.split(':').map(Number);
    
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();

    // Check if it's reminder time (within 1 minute window)
    if (currentHour === hours && currentMinute === minutes) {
        // Check if user has unchecked habits today
        const today = new Date();
        const dateStr = getDateStr(today.getFullYear(), today.getMonth(), today.getDate());
        
        const uncheckedHabits = habits.filter(h => {
            if (h.type === 'positive') {
                return !isHabitChecked(h.id, dateStr);
            }
            return false; // Only remind for positive habits
        });

        if (uncheckedHabits.length > 0) {
            // Check if already reminded today
            const lastReminder = localStorage.getItem('habitforge_last_reminder');
            const todayStr = dateStr;
            if (lastReminder === todayStr) return;
            
            localStorage.setItem('habitforge_last_reminder', todayStr);

            if (settings.browser) {
                sendBrowserNotification(uncheckedHabits);
            }
            if (settings.popup) {
                showReminderPopup(uncheckedHabits);
            }
        }
    }
}

function sendBrowserNotification(uncheckedHabits) {
    if (!('Notification' in window)) return;
    if (Notification.permission !== 'granted') {
        Notification.requestPermission().then(permission => {
            if (permission === 'granted') {
                createNotification(uncheckedHabits);
            }
        });
    } else {
        createNotification(uncheckedHabits);
    }
}

function createNotification(uncheckedHabits) {
    const habitNames = uncheckedHabits.map(h => h.emoji + ' ' + h.name).join(', ');
    const notification = new Notification('🔥 HabitForge Reminder', {
        body: `Don't break your streak! You still need to: ${habitNames}`,
        icon: '🔥',
        badge: '🔥',
        tag: 'habitforge-reminder',
        requireInteraction: true,
    });

    notification.onclick = function() {
        window.focus();
        switchTab('tracker');
        notification.close();
    };
}

function showReminderPopup(uncheckedHabits) {
    const popup = document.getElementById('reminder-popup');
    const list = document.getElementById('unchecked-habits-list');
    
    let html = '<div style="text-align:left;margin:15px 0;">';
    uncheckedHabits.forEach(h => {
        html += `<div style="padding:8px 12px;margin:4px 0;background:rgba(255,255,255,0.03);border-radius:8px;font-size:0.9rem;">
            ${h.emoji} ${h.name} <span style="color:var(--accent-red);font-size:0.75rem;">— Not done yet</span>
        </div>`;
    });
    html += '</div>';
    
    list.innerHTML = html;
    document.getElementById('reminder-msg').textContent = 
        `You have ${uncheckedHabits.length} habit${uncheckedHabits.length > 1 ? 's' : ''} left to track today. Your streak is at risk!`;
    
    popup.classList.remove('hidden');
}

function closeReminderPopup() {
    document.getElementById('reminder-popup').classList.add('hidden');
    switchTab('tracker');
}

function dismissReminder() {
    document.getElementById('reminder-popup').classList.add('hidden');
}

// Check on page load if user hasn't tracked today
function checkInitialReminder() {
    const settings = getReminderSettings();
    if (!settings.enabled || !settings.popup) return;

    const now = new Date();
    const [hours] = (settings.time || '21:00').split(':').map(Number);
    
    // Only show if it's past reminder time
    if (now.getHours() >= hours) {
        const dateStr = getDateStr(now.getFullYear(), now.getMonth(), now.getDate());
        const uncheckedHabits = habits.filter(h => {
            if (h.type === 'positive') {
                return !isHabitChecked(h.id, dateStr);
            }
            return false;
        });

        if (uncheckedHabits.length > 0) {
            const lastReminder = localStorage.getItem('habitforge_last_reminder');
            if (lastReminder !== dateStr) {
                localStorage.setItem('habitforge_last_reminder', dateStr);
                setTimeout(() => showReminderPopup(uncheckedHabits), 2000);
            }
        }
    }
}