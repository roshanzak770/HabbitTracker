// ============================================
// Monthly Tracker Grid — Renders the main grid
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
        return;
    }

    // Set grid columns: Day label + one column per habit
    const cols = `60px repeat(${habits.length}, minmax(74px, 1fr))`;
    grid.style.gridTemplateColumns = cols;

    let html = '';

    // Header row: "Day" + habit names
    html += `<div class="grid-cell header-cell header-day-cell">Day</div>`;
    
    habits.forEach((habit, idx) => {
        const typeClass = habit.type === 'positive' ? 'positive-header' : 'negative-header';
        const separatorClass = idx > 0 ? 'habit-separator' : '';
        html += `
            <div class="grid-cell header-cell ${typeClass} ${separatorClass}">
                <span>${habit.emoji}</span>
                <span class="habit-name-text">${habit.name}</span>
                <span class="habit-type-badge ${habit.type}">${habit.type === 'positive' ? '✓ Good' : '✗ Bad'}</span>
                <button class="delete-habit-btn" onclick="deleteHabit('${habit.id}')" title="Delete habit">🗑 Delete</button>
            </div>
        `;
    });

    // Day rows
    const today = new Date();
    const isCurrentMonth = (currentYear === today.getFullYear() && currentMonth === today.getMonth());
    const isPastMonth = new Date(currentYear, currentMonth + 1, 0) < new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const isFutureMonth = new Date(currentYear, currentMonth, 1) > today;

    for (let day = 1; day <= daysInMonth; day++) {
        const dateStr = getDateStr(currentYear, currentMonth, day);
        const dayName = getDayName(currentYear, currentMonth, day);
        const todayFlag = isToday(currentYear, currentMonth, day);
        const future = isFutureDay(currentYear, currentMonth, day);
        const past = isPastDay(currentYear, currentMonth, day);
        const weekend = new Date(currentYear, currentMonth, day).getDay();
        const isWeekend = weekend === 0 || weekend === 6;

        const todayClass = todayFlag ? 'today' : '';
        const pastClass = past ? 'past-day' : '';
        const weekendClass = isWeekend ? 'weekend-row' : '';
        const rowClass = `${todayClass} ${pastClass} ${weekendClass}`.trim();

        // Day label
        html += `<div class="grid-cell day-label ${rowClass}">${day} ${dayName}</div>`;

        // Habit checkboxes
        habits.forEach((habit, idx) => {
            const checked = isHabitChecked(habit.id, dateStr);
            let checkClass = '';
            if (checked) {
                checkClass = habit.type === 'positive' ? 'checked-positive' : 'checked-negative';
            }

            const separatorClass = idx > 0 ? 'habit-separator' : '';

            // Only allow checking TODAY. Past and future are locked.
            const isLocked = past || future;
            const lockedAttr = isLocked ? 'data-locked="true"' : '';
            const lockedClass = isLocked ? 'locked' : '';

            html += `
                <div class="grid-cell check-cell ${separatorClass} ${rowClass} ${lockedClass}" ${lockedAttr}>
                    <div class="habit-checkbox ${checkClass} ${lockedClass}" 
                         onclick="handleCheckboxClick('${habit.id}', '${dateStr}', this, '${habit.type}', ${isLocked})"
                         title="${isLocked ? (past ? 'Past — cannot modify' : 'Future — not yet available') : 'Click to toggle'}">
                    </div>
                </div>
            `;
        });
    }

    grid.innerHTML = html;

    // Auto-scroll to today
    scrollToToday();
}

function handleCheckboxClick(habitId, dateStr, element, habitType, isLocked) {
    if (isLocked) {
        // Shake animation to indicate it's locked
        element.classList.add('animate-shake');
        setTimeout(() => element.classList.remove('animate-shake'), 500);
        return;
    }

    const nowChecked = toggleHabitDay(habitId, dateStr);

    // Update visual
    element.classList.remove('checked-positive', 'checked-negative');
    if (nowChecked) {
        element.classList.add(habitType === 'positive' ? 'checked-positive' : 'checked-negative');
    }

    // Refresh dependent views if they're visible
    const activeTab = document.querySelector('.tab-btn.active')?.dataset.tab;
    if (activeTab === 'streaks') renderStreaks();
    if (activeTab === 'charts') renderCharts();
    if (activeTab === 'summary') renderSummary();
}

function scrollToToday() {
    const todayLabel = document.querySelector('.day-label.today');
    if (todayLabel) {
        setTimeout(() => {
            todayLabel.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 200);
    }
}