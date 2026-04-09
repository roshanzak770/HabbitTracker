// ============================================
// Monthly Summary — Grades, classified views
// ============================================

function renderSummary() {
    const container = document.getElementById('summary-container');
    const daysInMonth = getDaysInMonth(currentYear, currentMonth);
    const today = new Date();
    const maxDay = (currentYear === today.getFullYear() && currentMonth === today.getMonth())
        ? today.getDate() : daysInMonth;

    const firstName = typeof getUserFirstName === 'function' ? getUserFirstName() : 'Champion';

    if (habits.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">📝</div>
                <h3>Hi, ${firstName}! 👋</h3>
                <p>No summary yet — add habits and start tracking to see your monthly report!</p>
                <button class="btn btn-accent" onclick="openAddHabitModal()">+ Add Habit</button>
            </div>
        `;
        return;
    }

    const positiveHabits = habits.filter(h => h.type === 'positive');
    const negativeHabits = habits.filter(h => h.type === 'negative');

    // Calculate per-habit stats
    const habitStats = habits.map(habit => {
        let done = 0;
        for (let d = 1; d <= maxDay; d++) {
            const dateStr = getDateStr(currentYear, currentMonth, d);
            if (isHabitChecked(habit.id, dateStr)) done++;
        }
        const rate = maxDay > 0 ? (done / maxDay) * 100 : 0;
        return { ...habit, done, total: maxDay, rate };
    });

    // Overall score: positive completion - negative relapse
    let positiveScore = 0, negativeScore = 0;
    const posStats = habitStats.filter(h => h.type === 'positive');
    const negStats = habitStats.filter(h => h.type === 'negative');

    if (posStats.length > 0) {
        positiveScore = posStats.reduce((sum, h) => sum + h.rate, 0) / posStats.length;
    }
    if (negStats.length > 0) {
        negativeScore = negStats.reduce((sum, h) => sum + h.rate, 0) / negStats.length;
    }

    // Overall score: high positive + low negative = good
    const overallScore = posStats.length > 0 && negStats.length > 0
        ? (positiveScore + (100 - negativeScore)) / 2
        : posStats.length > 0 ? positiveScore
        : 100 - negativeScore;

    // Grade
    let grade, gradeClass, gradeEmoji;
    if (overallScore >= 90) { grade = 'A+'; gradeClass = 'grade-a'; gradeEmoji = '🏆'; }
    else if (overallScore >= 80) { grade = 'A'; gradeClass = 'grade-a'; gradeEmoji = '⭐'; }
    else if (overallScore >= 70) { grade = 'B+'; gradeClass = 'grade-b'; gradeEmoji = '💪'; }
    else if (overallScore >= 60) { grade = 'B'; gradeClass = 'grade-b'; gradeEmoji = '👍'; }
    else if (overallScore >= 50) { grade = 'C'; gradeClass = 'grade-c'; gradeEmoji = '🔄'; }
    else if (overallScore >= 35) { grade = 'D'; gradeClass = 'grade-d'; gradeEmoji = '⚠️'; }
    else { grade = 'F'; gradeClass = 'grade-d'; gradeEmoji = '🚨'; }

    // Personalized tip
    let tip = '';
    if (overallScore >= 90) tip = '💡 Outstanding performance! You\'re building an incredible life through your habits. Keep this up and you\'ll achieve anything!';
    else if (overallScore >= 70) tip = '💡 Great job! You\'re consistent with most habits. Focus on the ones you\'re missing to level up even further.';
    else if (overallScore >= 50) tip = '💡 You\'re making progress but there\'s room for improvement. Try focusing on just 2-3 habits at a time for better consistency.';
    else if (overallScore >= 35) tip = '💡 Don\'t give up! Even small improvements matter. Start with one habit and build from there. Consistency beats intensity.';
    else tip = '💡 This month was tough, but every day is a fresh start. Pick your most important habit and commit to just that one. Baby steps!';

    // Most and least consistent
    const sortedPositive = [...posStats].sort((a, b) => b.rate - a.rate);
    const sortedNegative = [...negStats].sort((a, b) => b.rate - a.rate);

    let html = '';

    // Header card with personalized greeting + grade
    html += `
        <div class="summary-greeting-card">
            <div class="summary-greeting">Hi, ${firstName}! 👋</div>
            <div class="summary-greeting-sub">Here's your progress report</div>
        </div>
        <div class="summary-header-card">
            <div class="summary-month-title">${getMonthName(currentMonth)} ${currentYear} Summary</div>
            <div class="summary-grade ${gradeClass}">${gradeEmoji} ${grade}</div>
            <div class="summary-score-text">Overall Score: ${Math.round(overallScore)}%</div>
            <div class="summary-tip">${tip}</div>
        </div>
    `;

    // Stats overview
    html += `
        <div class="summary-section">
            <h3>📊 Quick Stats</h3>
            <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:12px;">
                <div style="text-align:center;padding:16px;background:rgba(0,230,118,0.05);border-radius:12px;">
                    <div style="font-size:2rem;font-weight:900;color:var(--accent-green);font-family:var(--font-mono);">${posStats.length}</div>
                    <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;">Good Habits</div>
                </div>
                <div style="text-align:center;padding:16px;background:rgba(255,23,68,0.05);border-radius:12px;">
                    <div style="font-size:2rem;font-weight:900;color:var(--accent-red);font-family:var(--font-mono);">${negStats.length}</div>
                    <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;">Bad Habits</div>
                </div>
                <div style="text-align:center;padding:16px;background:rgba(68,138,255,0.05);border-radius:12px;">
                    <div style="font-size:2rem;font-weight:900;color:var(--accent-blue);font-family:var(--font-mono);">${maxDay}</div>
                    <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;">Days Tracked</div>
                </div>
                <div style="text-align:center;padding:16px;background:rgba(179,136,255,0.05);border-radius:12px;">
                    <div style="font-size:2rem;font-weight:900;color:var(--accent-purple);font-family:var(--font-mono);">${Math.round(positiveScore)}%</div>
                    <div style="font-size:0.75rem;color:var(--text-muted);text-transform:uppercase;">Good Rate</div>
                </div>
            </div>
        </div>
    `;

    // Good habits classified view
    if (sortedPositive.length > 0) {
        html += `
            <div class="summary-section">
                <h3>✅ Good Habits — Classified by Consistency</h3>
                ${sortedPositive.map(h => `
                    <div class="summary-habit-row">
                        <div class="summary-habit-info">
                            <span class="summary-habit-emoji">${h.emoji}</span>
                            <span class="summary-habit-name">${h.name}</span>
                        </div>
                        <div class="summary-habit-bar">
                            <div class="summary-habit-bar-fill positive" style="width:${h.rate}%"></div>
                        </div>
                        <span class="summary-habit-percent positive">${Math.round(h.rate)}%</span>
                    </div>
                `).join('')}
            </div>
        `;
    }

    // Bad habits classified view
    if (sortedNegative.length > 0) {
        html += `
            <div class="summary-section" style="border-left:3px solid var(--accent-red);">
                <h3>💀 Bad Habits — Relapse Frequency</h3>
                <p style="font-size:0.8rem;color:var(--text-muted);margin-bottom:16px;">Higher % means more relapses — aim for 0%!</p>
                ${sortedNegative.map(h => `
                    <div class="summary-habit-row">
                        <div class="summary-habit-info">
                            <span class="summary-habit-emoji">${h.emoji}</span>
                            <span class="summary-habit-name">${h.name}</span>
                        </div>
                        <div class="summary-habit-bar">
                            <div class="summary-habit-bar-fill negative" style="width:${h.rate}%"></div>
                        </div>
                        <span class="summary-habit-percent negative">${Math.round(h.rate)}%</span>
                    </div>
                `).join('')}
            </div>
        `;
    }

    // Most consistent & least consistent
    const allSorted = [...habitStats].sort((a, b) => {
        // For positive: higher rate = better. For negative: lower rate = better
        const aScore = a.type === 'positive' ? a.rate : (100 - a.rate);
        const bScore = b.type === 'positive' ? b.rate : (100 - b.rate);
        return bScore - aScore;
    });

    if (allSorted.length > 0) {
        const best = allSorted[0];
        const worst = allSorted[allSorted.length - 1];

        html += `
            <div class="summary-section">
                <h3>🏆 Highlights</h3>
                <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
                    <div style="padding:20px;background:rgba(0,230,118,0.05);border-radius:12px;text-align:center;border:1px solid rgba(0,230,118,0.2);">
                        <div style="font-size:2rem;margin-bottom:8px;">${best.emoji}</div>
                        <div style="font-weight:700;margin-bottom:4px;color:var(--accent-green);">Most Consistent</div>
                        <div style="font-size:0.85rem;color:var(--text-secondary);">${best.name}</div>
                        <div style="font-family:var(--font-mono);font-weight:900;font-size:1.3rem;margin-top:8px;color:var(--accent-green);">
                            ${best.type === 'positive' ? Math.round(best.rate) + '% done' : Math.round(100 - best.rate) + '% resisted'}
                        </div>
                    </div>
                    <div style="padding:20px;background:rgba(255,23,68,0.05);border-radius:12px;text-align:center;border:1px solid rgba(255,23,68,0.2);">
                        <div style="font-size:2rem;margin-bottom:8px;">${worst.emoji}</div>
                        <div style="font-weight:700;margin-bottom:4px;color:var(--accent-red);">Needs Attention</div>
                        <div style="font-size:0.85rem;color:var(--text-secondary);">${worst.name}</div>
                        <div style="font-family:var(--font-mono);font-weight:900;font-size:1.3rem;margin-top:8px;color:var(--accent-red);">
                            ${worst.type === 'positive' ? Math.round(worst.rate) + '% done' : Math.round(worst.rate) + '% relapsed'}
                        </div>
                    </div>
                </div>
            </div>
        `;
    }

    container.innerHTML = html;

    // Animate progress bars
    setTimeout(() => {
        container.querySelectorAll('.summary-habit-bar-fill').forEach(bar => {
            bar.style.transition = 'width 0.8s ease';
        });
    }, 100);
}