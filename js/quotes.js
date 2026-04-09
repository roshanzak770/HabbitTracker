// ============================================
// Motivational Quotes — Rich Embedded + API
// ============================================

const QUOTES_CACHE_KEY = 'habitforge_quotes_cache';
const QUOTES_CACHE_TTL = 3600000; // 1 hour

// 60 curated quotes — app works perfectly without any API
const EMBEDDED_QUOTES = [
    { text: "We are what we repeatedly do. Excellence, then, is not an act, but a habit.", author: "Aristotle" },
    { text: "The secret of getting ahead is getting started.", author: "Mark Twain" },
    { text: "Habits are the compound interest of self-improvement.", author: "James Clear" },
    { text: "You do not rise to the level of your goals. You fall to the level of your systems.", author: "James Clear" },
    { text: "Discipline is the bridge between goals and accomplishment.", author: "Jim Rohn" },
    { text: "Small daily improvements over time lead to stunning results.", author: "Robin Sharma" },
    { text: "Success is the sum of small efforts, repeated day in and day out.", author: "Robert Collier" },
    { text: "Motivation is what gets you started. Habit is what keeps you going.", author: "Jim Ryun" },
    { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
    { text: "It does not matter how slowly you go as long as you do not stop.", author: "Confucius" },
    { text: "The best time to plant a tree was 20 years ago. The second best time is now.", author: "Chinese Proverb" },
    { text: "Your future is created by what you do today, not tomorrow.", author: "Robert Kiyosaki" },
    { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson" },
    { text: "Believe you can and you're halfway there.", author: "Theodore Roosevelt" },
    { text: "The harder you work for something, the greater you'll feel when you achieve it.", author: "Unknown" },
    { text: "Dream big and dare to fail.", author: "Norman Vaughan" },
    { text: "What you get by achieving your goals is not as important as what you become by achieving your goals.", author: "Zig Ziglar" },
    { text: "The pain you feel today will be the strength you feel tomorrow.", author: "Unknown" },
    { text: "Don't limit your challenges. Challenge your limits.", author: "Unknown" },
    { text: "Wake up with determination. Go to bed with satisfaction.", author: "Unknown" },
    { text: "A year from now you may wish you had started today.", author: "Karen Lamb" },
    { text: "The difference between ordinary and extraordinary is that little extra.", author: "Jimmy Johnson" },
    { text: "Push yourself, because no one else is going to do it for you.", author: "Unknown" },
    { text: "Great things never come from comfort zones.", author: "Unknown" },
    { text: "Success doesn't just find you. You have to go out and get it.", author: "Unknown" },
    { text: "The only impossible journey is the one you never begin.", author: "Tony Robbins" },
    { text: "Hardships often prepare ordinary people for an extraordinary destiny.", author: "C.S. Lewis" },
    { text: "Don't stop when you're tired. Stop when you're done.", author: "Unknown" },
    { text: "Do something today that your future self will thank you for.", author: "Sean Patrick Flanery" },
    { text: "It's not about being the best. It's about being better than you were yesterday.", author: "Unknown" },
    { text: "You don't have to be great to start, but you have to start to be great.", author: "Zig Ziglar" },
    { text: "Every morning brings new potential, but if you dwell on the misfortunes of the day before, you tend to overlook tremendous opportunities.", author: "Harvey Mackay" },
    { text: "Consistency is what transforms average into excellence.", author: "Unknown" },
    { text: "The chains of habit are too light to be felt until they are too heavy to be broken.", author: "Warren Buffett" },
    { text: "First forget inspiration. Habit is more dependable.", author: "Octavia Butler" },
    { text: "Quality is not an act, it is a habit.", author: "Aristotle" },
    { text: "Good habits formed at youth make all the difference.", author: "Aristotle" },
    { text: "Depending on what they are, our habits will either make us or break us.", author: "Sean Covey" },
    { text: "Successful people are simply those with successful habits.", author: "Brian Tracy" },
    { text: "Champions don't do extraordinary things. They do ordinary things, but they do them without thinking.", author: "Charles Duhigg" },
    { text: "Your net worth to the world is usually determined by what remains after your bad habits are subtracted from your good ones.", author: "Benjamin Franklin" },
    { text: "The second half of a man's life is made up of nothing but the habits he has acquired during the first half.", author: "Fyodor Dostoevsky" },
    { text: "Habit is a cable; we weave a thread each day, and at last we cannot break it.", author: "Horace Mann" },
    { text: "Make it obvious. Make it attractive. Make it easy. Make it satisfying.", author: "James Clear" },
    { text: "Every action you take is a vote for the type of person you wish to become.", author: "James Clear" },
    { text: "You should be far more concerned with your current trajectory than with your current results.", author: "James Clear" },
    { text: "The task of breaking a bad habit is like uprooting a powerful oak within us.", author: "Unknown" },
    { text: "Winning is a habit. Unfortunately, so is losing.", author: "Vince Lombardi" },
    { text: "First we make our habits, then our habits make us.", author: "Charles C. Noble" },
    { text: "If you are going to achieve excellence in big things, you develop the habit in little matters.", author: "Colin Powell" },
    { text: "Be the change that you wish to see in the world.", author: "Mahatma Gandhi" },
    { text: "Strive not to be a success, but rather to be of value.", author: "Albert Einstein" },
    { text: "In the middle of every difficulty lies opportunity.", author: "Albert Einstein" },
    { text: "Life is 10% what happens to you and 90% how you react to it.", author: "Charles R. Swindoll" },
    { text: "An unexamined life is not worth living.", author: "Socrates" },
    { text: "Eighty percent of success is showing up.", author: "Woody Allen" },
    { text: "The mind is everything. What you think you become.", author: "Buddha" },
    { text: "Start where you are. Use what you have. Do what you can.", author: "Arthur Ashe" },
    { text: "Fall seven times and stand up eight.", author: "Japanese Proverb" },
    { text: "Everything you've ever wanted is on the other side of fear.", author: "George Addair" },
];

let cachedQuotes = [];

// ============================================
// Multiple API Sources (fallback chain)
// ============================================

async function fetchFromQuotable() {
    // quotable.io — free, no auth, no rate limit issues
    const response = await fetch('https://api.quotable.io/quotes/random?limit=20', {
        signal: AbortSignal.timeout(6000)
    });
    if (!response.ok) throw new Error('Quotable API error');
    const data = await response.json();
    if (Array.isArray(data) && data.length > 0) {
        return data.map(item => ({
            text: item.content || item.quote,
            author: item.author || 'Unknown'
        })).filter(q => q.text && q.text.length > 10);
    }
    throw new Error('Invalid quotable data');
}

async function fetchFromDummyJSON() {
    // dummyjson.com/quotes — free, no auth
    const response = await fetch('https://dummyjson.com/quotes/random/20', {
        signal: AbortSignal.timeout(6000)
    });
    if (!response.ok) throw new Error('DummyJSON API error');
    const data = await response.json();
    if (Array.isArray(data) && data.length > 0) {
        return data.map(item => ({
            text: item.quote,
            author: item.author || 'Unknown'
        })).filter(q => q.text && q.text.length > 10);
    }
    throw new Error('Invalid dummyjson data');
}

async function fetchFromZenQuotes() {
    // ZenQuotes via proxy — may rate-limit
    const proxyUrl = 'https://api.allorigins.win/get?url=' + encodeURIComponent('https://zenquotes.io/api/quotes');
    const response = await fetch(proxyUrl, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error('ZenQuotes proxy error');
    const data = await response.json();
    const parsed = JSON.parse(data.contents);
    if (Array.isArray(parsed) && parsed.length > 0 && parsed[0].q) {
        return parsed.map(item => ({
            text: item.q,
            author: item.a || 'Unknown'
        })).filter(q => q.text && q.text.length > 10 && !q.text.includes('Too many requests'));
    }
    throw new Error('Invalid ZenQuotes data');
}

// Try APIs in order; return first success
async function fetchQuotesFromAPI() {
    const apis = [fetchFromDummyJSON, fetchFromQuotable, fetchFromZenQuotes];
    
    for (const apiFn of apis) {
        try {
            const quotes = await apiFn();
            if (quotes && quotes.length > 0) {
                // Cache the results
                const cacheData = { quotes, timestamp: Date.now() };
                localStorage.setItem(QUOTES_CACHE_KEY, JSON.stringify(cacheData));
                cachedQuotes = quotes;
                return quotes;
            }
        } catch (err) {
            console.warn(`Quote API failed (${apiFn.name}):`, err.message);
            continue;
        }
    }
    
    console.warn('All quote APIs failed, using embedded quotes');
    return null;
}

// ============================================
// Cache Strategy
// ============================================
function getQuotesFromCache() {
    try {
        const stored = localStorage.getItem(QUOTES_CACHE_KEY);
        if (stored) {
            const data = JSON.parse(stored);
            if (data.quotes && data.quotes.length > 0) {
                const age = Date.now() - (data.timestamp || 0);
                cachedQuotes = data.quotes;
                return { quotes: data.quotes, expired: age > QUOTES_CACHE_TTL };
            }
        }
    } catch (e) {
        console.warn('Cache read error:', e);
    }
    return null;
}

async function loadQuotes() {
    // Try cache first
    const cache = getQuotesFromCache();
    if (cache && !cache.expired) {
        cachedQuotes = cache.quotes;
        return cache.quotes;
    }

    // If cache exists but expired, use it while refreshing in background
    if (cache) {
        cachedQuotes = cache.quotes;
        fetchQuotesFromAPI(); // fire and forget
        return cache.quotes;
    }

    // No cache — try API
    const apiQuotes = await fetchQuotesFromAPI();
    if (apiQuotes && apiQuotes.length > 0) {
        cachedQuotes = apiQuotes;
        return apiQuotes;
    }

    // Use embedded quotes (always works)
    cachedQuotes = EMBEDDED_QUOTES;
    return EMBEDDED_QUOTES;
}

// ============================================
// Quote Helpers
// ============================================
function getAvailableQuotes() {
    if (cachedQuotes.length > 0) return cachedQuotes;
    const cache = getQuotesFromCache();
    if (cache) return cache.quotes;
    return EMBEDDED_QUOTES;
}

function getRandomQuotes(count) {
    const quotes = getAvailableQuotes();
    const shuffled = [...quotes].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, Math.min(count, shuffled.length));
}

function getRandomQuote() {
    const quotes = getAvailableQuotes();
    return quotes[Math.floor(Math.random() * quotes.length)];
}

// ============================================
// Render Motivation Tab
// ============================================
async function renderMotivationTab() {
    const container = document.getElementById('motivation-container');
    
    // Show loading state
    container.innerHTML = `
        <div class="quotes-loading">
            <div class="loading-spinner"></div>
            <p>Fetching fresh inspiration...</p>
        </div>
    `;

    await loadQuotes();
    
    const quotes = getRandomQuotes(9);
    const gradients = ['gradient-1', 'gradient-2', 'gradient-3', 'gradient-4', 'gradient-5', 'gradient-6'];

    let html = '';
    
    // Source indicator
    const isFromAPI = cachedQuotes.length > 0 && cachedQuotes !== EMBEDDED_QUOTES && cachedQuotes.length !== EMBEDDED_QUOTES.length;
    html += `
        <div class="quotes-source-badge">
            <span>${isFromAPI ? '🌐 Fresh quotes via API' : '✨ Curated quotes collection'}</span>
        </div>
    `;

    quotes.forEach((q, i) => {
        const gradient = gradients[i % gradients.length];
        html += `
            <div class="quote-card ${gradient}">
                <p class="quote-text">&ldquo;${q.text}&rdquo;</p>
                <p class="quote-author">&mdash; ${q.author}</p>
            </div>
        `;
    });

    html += `
        <div class="refresh-quotes-btn">
            <button class="btn btn-accent" onclick="forceRefreshQuotes()">🔄 Refresh Quotes</button>
        </div>
    `;

    container.innerHTML = html;
}

// ============================================
// Force Refresh
// ============================================
async function forceRefreshQuotes() {
    const container = document.getElementById('motivation-container');
    container.innerHTML = `
        <div class="quotes-loading">
            <div class="loading-spinner"></div>
            <p>Searching for new inspiration...</p>
        </div>
    `;

    // Clear cache
    localStorage.removeItem(QUOTES_CACHE_KEY);
    cachedQuotes = [];

    const apiQuotes = await fetchQuotesFromAPI();
    if (!apiQuotes) {
        // Shuffle embedded quotes for a fresh feel
        cachedQuotes = [...EMBEDDED_QUOTES].sort(() => Math.random() - 0.5);
    }

    renderMotivationTab();
}

// ============================================
// Banner Quote
// ============================================
function updateBannerQuote() {
    const q = getRandomQuote();
    const bannerEl = document.getElementById('banner-quote');
    if (bannerEl) {
        bannerEl.textContent = `"${q.text}" — ${q.author}`;
    }
}

// Rotate banner quote every 30 seconds
setInterval(updateBannerQuote, 30000);