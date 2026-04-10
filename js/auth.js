// ============================================
// Firebase Authentication — Google + Email
// ============================================

// Firebase config — Replace with your own Firebase project config
const firebaseConfig = {
    apiKey: "AIzaSyAkv98rXiKO3U6GovId-qkQGttVoTK0n78",
    authDomain: "habittracker-dd120.firebaseapp.com",
    projectId: "habittracker-dd120",
    storageBucket: "habittracker-dd120.firebasestorage.app",
    messagingSenderId: "759768320914",
    appId: "1:759768320914:web:55ec5efc0887c5401e4f4b"
  };  
let firebaseInitialized = false;
let currentUser = null;

// ============================================
// Initialize Firebase
// ============================================
function initFirebase() {
    try {
        if (typeof firebase !== 'undefined' && firebase.app) {
            firebase.initializeApp(firebaseConfig);
            firebaseInitialized = true;

            // Initialize Firestore
            if (typeof initFirestore === 'function') initFirestore();

            // Listen for auth state changes
            firebase.auth().onAuthStateChanged(async user => {
                if (user) {
                    currentUser = {
                        uid: user.uid,
                        name: user.displayName || extractNameFromEmail(user.email),
                        email: user.email,
                        photo: user.photoURL,
                        createdAt: user.metadata.creationTime,
                    };
                    localStorage.setItem('habitforge_user', JSON.stringify(currentUser));

                    // Load this user's data from Firestore (cross-device sync)
                    if (typeof loadFromFirestore === 'function') {
                        await loadFromFirestore(user.uid);
                    }

                    onUserSignedIn();
                    closeLoginModal();
                } else {
                    currentUser = null;
                    localStorage.removeItem('habitforge_user');
                    const skipped = localStorage.getItem('habitforge_login_skipped');
                    if (!skipped) {
                        setTimeout(() => showLoginModal(), 800);
                    } else {
                        onUserSignedOut();
                    }
                }
            });
        } else {
            console.warn('Firebase SDK not loaded. Auth features disabled.');
            loadGuestProfile();
        }
    } catch (e) {
        console.warn('Firebase init failed:', e.message);
        loadGuestProfile();
    }
}

function extractNameFromEmail(email) {
    if (!email) return 'User';
    return email.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

// ============================================
// Google Sign-In
// ============================================
function signInWithGoogle() {
    if (!firebaseInitialized) {
        showAuthError('Firebase not configured. Please add your Firebase config in js/auth.js');
        return;
    }
    const provider = new firebase.auth.GoogleAuthProvider();
    firebase.auth().signInWithPopup(provider)
        .then(() => {
            closeLoginModal();
        })
        .catch(err => {
            showAuthError(err.message);
        });
}

// ============================================
// Email Sign-In
// ============================================
function signInWithEmail() {
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    if (!email || !password) {
        showAuthError('Please enter both email and password.');
        return;
    }

    if (!firebaseInitialized) {
        // Fallback: store as guest with email name
        currentUser = {
            uid: 'local_' + Date.now(),
            name: extractNameFromEmail(email),
            email: email,
            photo: null,
            createdAt: new Date().toISOString(),
        };
        localStorage.setItem('habitforge_user', JSON.stringify(currentUser));
        onUserSignedIn();
        closeLoginModal();
        return;
    }

    firebase.auth().signInWithEmailAndPassword(email, password)
        .then(() => {
            closeLoginModal();
        })
        .catch(err => {
            showAuthError(err.message);
        });
}

// ============================================
// Email Sign-Up
// ============================================
function signUpWithEmail() {
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;

    if (!email || !password) {
        showAuthError('Please enter both email and password.');
        return;
    }

    if (password.length < 6) {
        showAuthError('Password must be at least 6 characters.');
        return;
    }

    if (!firebaseInitialized) {
        // Fallback: store as local user
        currentUser = {
            uid: 'local_' + Date.now(),
            name: extractNameFromEmail(email),
            email: email,
            photo: null,
            createdAt: new Date().toISOString(),
        };
        localStorage.setItem('habitforge_user', JSON.stringify(currentUser));
        onUserSignedIn();
        closeLoginModal();
        return;
    }

    firebase.auth().createUserWithEmailAndPassword(email, password)
        .then(result => {
            // Update display name
            return result.user.updateProfile({
                displayName: extractNameFromEmail(email)
            });
        })
        .then(() => {
            closeLoginModal();
        })
        .catch(err => {
            showAuthError(err.message);
        });
}

// ============================================
// Sign Out
// ============================================
function signOut() {
    if (firebaseInitialized) {
        firebase.auth().signOut();
    }
    currentUser = null;
    localStorage.removeItem('habitforge_user');
    localStorage.removeItem('habitforge_login_skipped');
    onUserSignedOut();
    closeProfileDropdown();
    setTimeout(() => showLoginModal(), 400);
}

// ============================================
// Skip Login (Guest mode)
// ============================================
function skipLogin() {
    currentUser = {
        uid: 'guest',
        name: 'Champion',
        email: null,
        photo: null,
        createdAt: new Date().toISOString(),
    };
    localStorage.setItem('habitforge_user', JSON.stringify(currentUser));
    localStorage.setItem('habitforge_login_skipped', 'true');
    onUserSignedIn();
    closeLoginModal();
}

// ============================================
// UI Updates on Auth State Change
// ============================================
function onUserSignedIn() {
    updateProfileUI();
    // Reload habit data scoped to this user's UID
    if (typeof reloadDataForUser === 'function') reloadDataForUser();
    // Refresh summary if it's the active tab
    const activeTab = document.querySelector('.tab-btn.active')?.dataset.tab;
    if (activeTab === 'summary') renderSummary();
}

function onUserSignedOut() {
    updateProfileUI();
    // Reload data — will fall back to shared guest keys
    if (typeof reloadDataForUser === 'function') reloadDataForUser();
}

function updateProfileUI() {
    const avatarIcon = document.getElementById('profile-avatar-icon');
    const avatarLarge = document.getElementById('profile-avatar-large');
    const displayName = document.getElementById('profile-display-name');
    const displayEmail = document.getElementById('profile-display-email');
    const authBtn = document.getElementById('auth-action-btn');

    if (currentUser && currentUser.uid !== 'guest') {
        // Signed in
        if (currentUser.photo) {
            avatarIcon.innerHTML = `<img src="${currentUser.photo}" alt="avatar" class="avatar-img-sm">`;
            avatarLarge.innerHTML = `<img src="${currentUser.photo}" alt="avatar" class="avatar-img-lg">`;
        } else {
            const initials = getInitials(currentUser.name);
            avatarIcon.innerHTML = `<span class="avatar-initials-sm">${initials}</span>`;
            avatarLarge.innerHTML = `<span class="avatar-initials-lg">${initials}</span>`;
        }
        displayName.textContent = currentUser.name;
        displayEmail.textContent = currentUser.email || 'Local account';
        authBtn.textContent = 'Sign Out';
        authBtn.onclick = signOut;
    } else if (currentUser && currentUser.uid === 'guest') {
        avatarIcon.textContent = '👤';
        avatarLarge.textContent = '👤';
        displayName.textContent = 'Guest';
        displayEmail.textContent = 'Not signed in';
        authBtn.textContent = 'Sign In';
        authBtn.onclick = () => { closeProfileDropdown(); showLoginModal(); };
    } else {
        avatarIcon.textContent = '👤';
        avatarLarge.textContent = '👤';
        displayName.textContent = 'Guest';
        displayEmail.textContent = 'Not signed in';
        authBtn.textContent = 'Sign In';
        authBtn.onclick = () => { closeProfileDropdown(); showLoginModal(); };
    }
}

function getInitials(name) {
    if (!name) return '?';
    return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
}

function getUserDisplayName() {
    if (currentUser && currentUser.name) return currentUser.name;
    const stored = localStorage.getItem('habitforge_user');
    if (stored) {
        const u = JSON.parse(stored);
        return u.name || 'Champion';
    }
    return 'Champion';
}

function getUserFirstName() {
    const name = getUserDisplayName();
    return name.split(' ')[0];
}

// ============================================
// Modal Controls
// ============================================
function showLoginModal() {
    document.getElementById('login-modal').classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    clearAuthError();
}

function closeLoginModal() {
    document.getElementById('login-modal').classList.add('hidden');
    document.body.style.overflow = '';
    clearAuthError();
}

function showAuthError(msg) {
    // Remove existing error
    clearAuthError();
    const errorDiv = document.createElement('div');
    errorDiv.className = 'auth-error';
    errorDiv.textContent = msg;
    errorDiv.id = 'auth-error-msg';
    const loginBody = document.querySelector('.login-body');
    loginBody.insertBefore(errorDiv, loginBody.firstChild);
}

function clearAuthError() {
    const existing = document.getElementById('auth-error-msg');
    if (existing) existing.remove();
}

// ============================================
// Profile Dropdown
// ============================================
function toggleProfileDropdown() {
    const dropdown = document.getElementById('profile-dropdown');
    dropdown.classList.toggle('hidden');
}

function closeProfileDropdown() {
    document.getElementById('profile-dropdown').classList.add('hidden');
}

function handleAuthAction() {
    if (currentUser && currentUser.uid !== 'guest') {
        signOut();
    } else {
        closeProfileDropdown();
        showLoginModal();
    }
}

// Close dropdown when clicking outside
document.addEventListener('click', function(e) {
    const profileArea = document.getElementById('profile-area');
    if (profileArea && !profileArea.contains(e.target)) {
        closeProfileDropdown();
    }
});

// ============================================
// Load Guest Profile from Storage
// ============================================
function loadGuestProfile() {
    const stored = localStorage.getItem('habitforge_user');
    if (stored) {
        currentUser = JSON.parse(stored);
        onUserSignedIn();
    }
}

// ============================================
// Check if should show login on startup
// ============================================
function checkAuthOnStartup() {
    const stored = localStorage.getItem('habitforge_user');
    const skipped = localStorage.getItem('habitforge_login_skipped');

    // Initialize Firebase first so onAuthStateChanged can handle real sessions
    initFirebase();

    // If Firebase is configured, let onAuthStateChanged handle everything
    if (firebaseInitialized) return;

    // Fallback (no Firebase): restore local session or show login
    if (stored) {
        const user = JSON.parse(stored);
        // Guest sessions and local accounts are restored silently
        currentUser = user;
        onUserSignedIn();
    } else if (!skipped) {
        setTimeout(() => showLoginModal(), 800);
    }
}