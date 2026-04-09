// ============================================
// Streaks — Display streak cards for each habit
// ============================================

function renderStreaks() {
    const container = document.getElementById('streaks-container');

    if (habits.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">🔥</div>
                <h3>No Habits to Track</h3>
                <p>Add habits first to see your streaks!</p>
                <button class="btn btn-accent" onclick="openAddHabitModal()">+ Add Habit</button>
            </div>
        `;
        return;
    }

    let html = '';

    habits.forEach(habit => {
        const currentStreak = calculateCurrentStreak(habit.id);
        const bestStreak = calculateBestStreak(habit.id);
        const monthRate = getMonthCompletionRate(habit.id, currentYear, currentMonth);
        const streakClass = habit.type === 'positive' ? 'positive-streak' : 'negative-streak';
        const typeClass = habit.type;

        // For negative habits, display rate inversely (lower = better)
        let displayRate, rateLabel;
        if (habit.type === 'positive') {
            displayRate = monthRate;
            rateLabel = 'Completion Rate';
        } else {
            displayRate = monthRate;
            rateLabel = 'Relapse Rate';
        }

        // Streak fire emojis
        let fireEmojis = '';
        if (currentStreak >= 30) fireEmojis = '🔥🔥🔥🏆';
        else if (currentStreak >= 14) fireEmojis = '🔥🔥🔥';
        else if (currentStreak >= 7) fireEmojis = '🔥🔥';
        else if (currentStreak >= 3) fireEmojis = '🔥';

        // Motivational message based on streak
        let message = '';
        if (habit.type === 'positive') {
            if (currentStreak === 0) message = 'Start today! Every journey begins with day one.';
            else if (currentStreak < 3) message = 'Good start! Keep it going!';
            else if (currentStreak < 7) message = 'Building momentum! 💪';
            else if (currentStreak < 14) message = 'One week strong! Incredible!';
            else if (currentStreak < 30) message = 'You\'re unstoppable! 🚀';
            else message = 'LEGENDARY status achieved! 👑';
        } else {
            if (currentStreak === 0) message = '⚠️ Break free from this habit today!';
            else if (currentStreak < 3) message = 'Stay strong! You\'re resisting!';
            else if (currentStreak < 7) message = 'Great willpower! Keep fighting!';
            else if (currentStreak < 14) message = 'One week clean! Amazing strength!';
            else message = 'You\'ve conquered this demon! 🛡️';
        }

        html += `
            <div class="streak-card ${streakClass}">
                <div class="streak-card-header">
                    <div class="streak-habit-info">
                        <span class="streak-emoji">${habit.emoji}</span>
                        <div>
                            <div class="streak-habit-name">${habit.name}</div>
                            <span class="streak-habit-type ${typeClass}">${habit.type}</span>
                        </div>
                    </div>
                    <span style="font-size:1.2rem;">${fireEmojis}</span>
                </div>
                <div class="streak-stats">
                    <div class="streak-stat">
                        <div class="streak-stat-value fire">${currentStreak}</div>
                        <div class="streak-stat-label">🔥 Current Streak</div>
                    </div>
                    <div class="streak-stat">
                        <div class="streak-stat-value trophy">${bestStreak}</div>
                        <div class="streak-stat-label">🏆 Best Streak</div>
                    </div>
                </div>
                <div class="streak-progress">
                    <div class="streak-progress-label">
                        <span>${rateLabel}</span>
                        <span>${Math.round(displayRate)}%</span>
                    </div>
                    <div class="streak-progress-bar">
                        <div class="streak-progress-fill ${typeClass}" style="width:${Math.min(displayRate, 100)}%"></div>
                    </div>
                </div>
                <p style="font-size:0.8rem;color:var(--text-muted);margin-top:12px;font-style:italic;">${message}</p>
            </div>
        `;
    });

    container.innerHTML = html;
}