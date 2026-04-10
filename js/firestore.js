// ============================================
// Firestore Sync — Cross-device data persistence
// Free tier: 50k reads/day, 20k writes/day
// ============================================

let db = null;               // Firestore instance
let firestoreReady = false;  // true once Firestore is initialized
let syncDebounceTimer = null; // debounce writes so rapid toggles = 1 write

// ============================================
// Initialize Firestore (called from auth.js
// after Firebase app is initialized)
// ============================================
function initFirestore() {
    try {
        if (typeof firebase !== 'undefined' && firebase.firestore) {
            db = firebase.firestore();
            firestoreReady = true;
            console.log('✅ Firestore ready');
        }
    } catch (e) {
        console.warn('Firestore init failed:', e.message);
    }
}

// ============================================
// Get the Firestore document ref for a user
// /users/{uid}
// ============================================
function getUserDocRef(uid) {
    if (!db) return null;
    return db.collection('users').doc(uid);
}

// ============================================
// Save habits + data to Firestore
// Debounced — waits 1.5s after last call to write
// ============================================
function syncToFirestore() {
    if (!firestoreReady) return;

    const raw = localStorage.getItem('habitforge_user');
    if (!raw) return;
    const user = JSON.parse(raw);
    if (!user || !user.uid || user.uid === 'guest') return;

    clearTimeout(syncDebounceTimer);
    syncDebounceTimer = setTimeout(() => {
        const ref = getUserDocRef(user.uid);
        if (!ref) return;

        ref.set({
            habits:    habits,
            habitData: habitData,
            updatedAt: new Date().toISOString(),
        }, { merge: true })
        .then(() => {
            showSyncIndicator('synced');
        })
        .catch(err => {
            console.warn('Firestore write failed:', err.message);
            showSyncIndicator('error');
        });
    }, 1500);
}

// ============================================
// Load habits + data from Firestore for a user.
// Falls back to localStorage if Firestore has no
// data yet (first login on a new device).
// ============================================
async function loadFromFirestore(uid) {
    if (!firestoreReady || !uid || uid === 'guest') return false;

    try {
        showSyncIndicator('syncing');
        const ref = getUserDocRef(uid);
        const doc = await ref.get();

        if (doc.exists) {
            const data = doc.data();

            // Firestore is source of truth — overwrite localStorage
            if (data.habits && data.habits.length > 0) {
                const { habits: hKey, data: dKey } = getStorageKeys();
                localStorage.setItem(hKey, JSON.stringify(data.habits));
                localStorage.setItem(dKey, JSON.stringify(data.habitData || {}));
            }
            showSyncIndicator('synced');
            return true;
        } else {
            // No Firestore record yet — push existing local data up
            showSyncIndicator('syncing');
            await pushLocalDataToFirestore(uid);
            showSyncIndicator('synced');
            return false;
        }
    } catch (e) {
        console.warn('Firestore load failed:', e.message);
        showSyncIndicator('offline');
        return false;
    }
}

// ============================================
// Push current localStorage data up to Firestore
// (first time a user signs in on a device)
// ============================================
async function pushLocalDataToFirestore(uid) {
    if (!firestoreReady || !uid || uid === 'guest') return;
    try {
        const { habits: hKey, data: dKey } = getStorageKeys();
        const storedHabits = localStorage.getItem(hKey);
        const storedData   = localStorage.getItem(dKey);

        const ref = getUserDocRef(uid);
        await ref.set({
            habits:    storedHabits ? JSON.parse(storedHabits) : [],
            habitData: storedData   ? JSON.parse(storedData)   : {},
            updatedAt: new Date().toISOString(),
        }, { merge: true });
    } catch (e) {
        console.warn('Firestore push failed:', e.message);
    }
}

// ============================================
// Sync Indicator — small status badge in header
// ============================================
function showSyncIndicator(status) {
    let el = document.getElementById('sync-indicator');
    if (!el) {
        el = document.createElement('div');
        el.id = 'sync-indicator';
        el.className = 'sync-indicator';
        const actions = document.querySelector('.header-actions');
        if (actions) actions.prepend(el);
    }

    const map = {
        syncing: { icon: '🔄', text: 'Syncing…',  cls: 'sync-syncing'  },
        synced:  { icon: '☁️',  text: 'Saved',     cls: 'sync-synced'   },
        offline: { icon: '⚠️',  text: 'Offline',   cls: 'sync-offline'  },
        error:   { icon: '❌',  text: 'Sync error', cls: 'sync-error'   },
    };

    const s = map[status] || map.synced;
    el.className = `sync-indicator ${s.cls}`;
    el.innerHTML = `<span>${s.icon}</span><span class="sync-text">${s.text}</span>`;
    el.style.display = 'flex';

    // Auto-hide "Saved" after 3s
    if (status === 'synced') {
        clearTimeout(el._hideTimer);
        el._hideTimer = setTimeout(() => {
            el.style.opacity = '0';
            setTimeout(() => { el.style.display = 'none'; el.style.opacity = ''; }, 400);
        }, 3000);
    }
}
