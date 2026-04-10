// ============================================
// Monthly Tracker Grid — Habits as rows, Days as columns
// ============================================

function isPastDay(year, month, day) {
    const date = new Date(year, month, day);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return date < today;
}

function renderTrackerGrid() {
    const grid = document.getElementById('tracker-grid');
    const daysInMonth = getDaysInMonth(currentYear, currentMonth);

    if (habits.length === 0) {
        grid.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📋</div>
                <h3>No Habits Yet</h3>
                <p>Add your first habit to start tracking!</p>
                <button class="btn btn-accent" onclick="openAddHabitModal()">+ Add Habit</button>
            </div>
        `;
        grid.style.gridTemplateColumns = '1fr';
        grid.style.gridTemplateRows = '';
        return;
    }

    const today = new Date();
    const isCurrentMonth = (currentYear === today.getFullYear() && currentMonth === today.getMonth());

    // Grid columns: habit label column + one column per day
    const cols = `180px repeat(${daysInMonth}, minmax(38px, 1fr))`;
    grid.style.gridTemplateColumns = cols;
    grid.style.gridTemplateRows = '';

    let html = '';

    // ── Header row: empty corner + day numbers ──
    html += `<div class="grid-cell header-cell header-corner-cell">Habit</div>`;

    for (let day = 1; day <= daysInMonth; day++) {
        const dayName  = getDayName(currentYear, currentMonth, day);
        const todayFlag = isToday(currentYear, currentMonth, day);
        const weekend  = new Date(currentYear, currentMonth, day).getDay();
        const isWeekend = weekend === 0 || weekend === 6;

        const todayClass   = todayFlag  ? 'today-col'   : '';
        const weekendClass = isWeekend  ? 'weekend-col' : '';

        html += `
            <div class="grid-cell header-cell day-header-cell ${todayClass} ${weekendClass}">
                <span class="day-num">${day}</span>
                <span class="day-name">${dayName.slice(0,1)}</span>
            </div>`;
    }

    // ── One row per habit ──
    habits.forEach((habit) => {
        const typeClass = habit.type === 'positive' ? 'positive-row' : 'negative-row';

        // Habit label cell (sticky left)
        html += `
            <div class="grid-cell habit-label-cell ${typeClass}">
                <div class="habit-label-top">
                    <span class="habit-label-emoji">${habit.emoji}</span>
                    <span class="habit-label-text">${habit.name}</span>
                </div>
                <div class="habit-label-bottom">
                    <span class="habit-type-badge ${habit.type}">${habit.type === 'positive' ? '✓ Good' : '✗ Bad'}</span>
                    <button class="delete-habit-btn" onclick="deleteHabit('${habit.id}')" title="Delete">🗑</button>
                </div>
            </div>`;

        // Day cells for this habit
        for (let day = 1; day <= daysInMonth; day++) {
            const dateStr   = getDateStr(currentYear, currentMonth, day);
            const checked   = isHabitChecked(habit.id, dateStr);
            const future    = isFutureDay(currentYear, currentMonth, day);
            const past      = isPastDay(currentYear, currentMonth, day);
            const todayFlag = isToday(currentYear, currentMonth, day);
            const weekend   = new Date(currentYear, currentMonth, day).getDay();
            const isWeekend = weekend === 0 || weekend === 6;
            const isLocked  = past || future;

            let checkClass = '';
            if (checked) {
                checkClass = habit.type === 'positive' ? 'checked-positive' : 'checked-negative';
            }

            const todayColClass   = todayFlag  ? 'today-col'   : '';
            const weekendColClass = isWeekend  ? 'weekend-col' : '';
            const lockedClass     = isLocked   ? 'locked'      : '';
            const pastClass       = past       ? 'past-day'    : '';

            html += `
                <div class="grid-cell check-cell ${todayColClass} ${weekendColClass} ${pastClass} ${lockedClass}">
                    <div class="habit-checkbox ${checkClass} ${lockedClass}"
                         onclick="handleCheckboxClick('${habit.id}','${dateStr}',this,'${habit.type}',${isLocked})"
                         title="${isLocked ? (past ? 'Past — cannot modify' : 'Future — not yet') : 'Click to toggle'}">
                    </div>
                </div>`;
        }
    });

    grid.innerHTML = html;

    // Auto-scroll so today's column is visible
    scrollToTodayColumn();
}

function handleCheckboxClick(habitId, dateStr, element, habitType, isLocked) {
    if (isLocked) {
        element.classList.add('animate-shake');
        setTimeout(() => element.classList.remove('animate-shake'), 500);
        return;
    }

    const nowChecked = toggleHabitDay(habitId, dateStr);

    element.classList.remove('checked-positive', 'checked-negative');
    if (nowChecked) {
        element.classList.add(habitType === 'positive' ? 'checked-positive' : 'checked-negative');
    }

    // Update sidebar chart if open
    if (!document.getElementById('tracker-sidebar').classList.contains('hidden')) {
        renderSidebarChart();
    }

    const activeTab = document.querySelector('.tab-btn.active')?.dataset.tab;
    if (activeTab === 'streaks') renderStreaks();
    if (activeTab === 'charts')  renderCharts();
    if (activeTab === 'summary') renderSummary();
}

function scrollToTodayColumn() {
    const todayCell = document.querySelector('.day-header-cell.today-col');
    if (todayCell) {
        setTimeout(() => {
            todayCell.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        }, 200);
    }
}

// ============================================
// Sidebar — Today's Progress Chart
// ============================================

function toggleTrackerSidebar() {
    const sidebar = document.getElementById('tracker-sidebar');
    const isHidden = sidebar.classList.contains('hidden');
    if (isHidden) {
        sidebar.classList.remove('hidden');
        renderSidebarChart();
    } else {
        sidebar.classList.add('hidden');
    }
}

function closeSidebar() {
    document.getElementById('tracker-sidebar').classList.add('hidden');
}

function renderSidebarChart() {
    const today = new Date();
    const year  = today.getFullYear();
    const month = today.getMonth();
    const todayDay = today.getDate();

    // Build daily completion % for each day up to today this month
    const labels = [];
    const data   = [];

    for (let day = 1; day <= todayDay; day++) {
        const dateStr = getDateStr(year, month, day);
        const positiveHabits = habits.filter(h => h.type === 'positive');
        if (positiveHabits.length === 0) { labels.push(day); data.push(0); continue; }

        const done = positiveHabits.filter(h => isHabitChecked(h.id, dateStr)).length;
        const pct  = Math.round((done / positiveHabits.length) * 100);
        labels.push(day);
        data.push(pct);
    }

    // Habit-level stats for today
    const todayStr = getDateStr(year, month, todayDay);
    const positiveHabits = habits.filter(h => h.type === 'positive');
    const negativeHabits = habits.filter(h => h.type === 'negative');
    const positiveDone   = positiveHabits.filter(h => isHabitChecked(h.id, todayStr)).length;
    const overallPct     = positiveHabits.length
        ? Math.round((positiveDone / positiveHabits.length) * 100) : 0;

    const isDark = document.documentElement.getAttribute('data-theme') !== 'light';
    const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
    const textColor = isDark ? '#8888a0' : '#555577';

    const container = document.getElementById('sidebar-content');
    container.innerHTML = `
        <div class="sidebar-today-stats">
            <div class="sidebar-stat-row">
                <span class="sidebar-stat-label">Today's Score</span>
                <span class="sidebar-stat-value ${overallPct >= 80 ? 'score-great' : overallPct >= 50 ? 'score-ok' : 'score-low'}">${overallPct}%</span>
            </div>
            <div class="sidebar-mini-bars">
                ${positiveHabits.map(h => {
                    const done = isHabitChecked(h.id, todayStr);
                    return `<div class="sidebar-mini-bar-row">
                        <span class="sidebar-mini-emoji">${h.emoji}</span>
                        <div class="sidebar-mini-bar-track">
                            <div class="sidebar-mini-bar-fill positive" style="width:${done ? 100 : 0}%"></div>
                        </div>
                        <span class="sidebar-mini-status">${done ? '✓' : '–'}</span>
                    </div>`;
                }).join('')}
                ${negativeHabits.map(h => {
                    const done = isHabitChecked(h.id, todayStr);
                    return `<div class="sidebar-mini-bar-row">
                        <span class="sidebar-mini-emoji">${h.emoji}</span>
                        <div class="sidebar-mini-bar-track">
                            <div class="sidebar-mini-bar-fill negative" style="width:${done ? 100 : 0}%"></div>
                        </div>
                        <span class="sidebar-mini-status ${done ? 'status-bad' : ''}">${done ? '✗' : '✓'}</span>
                    </div>`;
                }).join('')}
            </div>
        </div>
        <div class="sidebar-chart-title">Monthly Trend</div>
        <canvas id="sidebar-chart" height="180"></canvas>
    `;

    // Destroy previous chart instance if any
    if (window._sidebarChartInstance) {
        window._sidebarChartInstance.destroy();
    }

    const ctx = document.getElementById('sidebar-chart').getContext('2d');
    window._sidebarChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: [{
                data,
                borderColor: '#00e676',
                backgroundColor: 'rgba(0,230,118,0.12)',
                fill: true,
                tension: 0.4,
                pointRadius: 3,
                pointBackgroundColor: '#00e676',
                pointBorderColor: 'transparent',
            }]
        },
        options: {
            responsive: true,
            plugins: { legend: { display: false }, tooltip: {
                callbacks: { label: ctx => `${ctx.parsed.y}%` }
            }},
            scales: {
                x: {
                    ticks: { color: textColor, font: { size: 10 }, maxTicksLimit: 10 },
                    grid: { color: gridColor }
                },
                y: {
                    min: 0, max: 100,
                    ticks: { color: textColor, font: { size: 10 }, callback: v => v + '%' },
                    grid: { color: gridColor }
                }
            }
        }
    });
}
