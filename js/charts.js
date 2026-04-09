// ============================================
// Charts — Chart.js graphs for habit analytics
// ============================================

let positiveChartInstance = null;
let negativeChartInstance = null;
let overviewChartInstance = null;
let trendChartInstance = null;

function destroyCharts() {
    if (positiveChartInstance) { positiveChartInstance.destroy(); positiveChartInstance = null; }
    if (negativeChartInstance) { negativeChartInstance.destroy(); negativeChartInstance = null; }
    if (overviewChartInstance) { overviewChartInstance.destroy(); overviewChartInstance = null; }
    if (trendChartInstance) { trendChartInstance.destroy(); trendChartInstance = null; }
}

function renderCharts() {
    destroyCharts();

    const daysInMonth = getDaysInMonth(currentYear, currentMonth);
    const today = new Date();
    const maxDay = (currentYear === today.getFullYear() && currentMonth === today.getMonth())
        ? today.getDate() : daysInMonth;

    const positiveHabits = habits.filter(h => h.type === 'positive');
    const negativeHabits = habits.filter(h => h.type === 'negative');

    const dayLabels = [];
    for (let d = 1; d <= maxDay; d++) {
        dayLabels.push(d.toString());
    }

    // Chart.js default options for dark theme
    const darkDefaults = {
        color: '#8888a0',
        borderColor: 'rgba(255,255,255,0.05)',
    };

    Chart.defaults.color = darkDefaults.color;
    Chart.defaults.borderColor = darkDefaults.borderColor;

    // ---- POSITIVE HABITS CHART ----
    if (positiveHabits.length > 0) {
        const positiveCtx = document.getElementById('positive-chart').getContext('2d');
        const positiveDatasets = positiveHabits.map((habit, idx) => {
            const colors = ['#00e676', '#69f0ae', '#00c853', '#76ff03', '#64dd17', '#b2ff59'];
            const color = colors[idx % colors.length];
            const data = [];
            for (let d = 1; d <= maxDay; d++) {
                const dateStr = getDateStr(currentYear, currentMonth, d);
                data.push(isHabitChecked(habit.id, dateStr) ? 1 : 0);
            }
            return {
                label: habit.emoji + ' ' + habit.name,
                data: data,
                backgroundColor: color + '40',
                borderColor: color,
                borderWidth: 2,
                tension: 0.3,
                fill: true,
                pointRadius: 3,
                pointHoverRadius: 6,
                pointBackgroundColor: color,
            };
        });

        positiveChartInstance = new Chart(positiveCtx, {
            type: 'line',
            data: { labels: dayLabels, datasets: positiveDatasets },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: { position: 'bottom', labels: { padding: 15, usePointStyle: true } },
                    tooltip: {
                        backgroundColor: 'rgba(20,20,35,0.95)',
                        titleColor: '#e8e8f0',
                        bodyColor: '#8888a0',
                        borderColor: 'rgba(255,255,255,0.1)',
                        borderWidth: 1,
                        cornerRadius: 8,
                        callbacks: {
                            label: function(ctx) {
                                return ctx.dataset.label + ': ' + (ctx.raw ? '✅ Done' : '❌ Missed');
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        min: 0, max: 1,
                        ticks: {
                            stepSize: 1,
                            callback: v => v === 1 ? '✅' : '❌'
                        },
                        grid: { color: 'rgba(255,255,255,0.03)' }
                    },
                    x: {
                        grid: { color: 'rgba(255,255,255,0.03)' },
                        title: { display: true, text: 'Day of Month', color: '#8888a0' }
                    }
                }
            }
        });
    }

    // ---- NEGATIVE HABITS CHART ----
    if (negativeHabits.length > 0) {
        const negativeCtx = document.getElementById('negative-chart').getContext('2d');
        const negativeDatasets = negativeHabits.map((habit, idx) => {
            const colors = ['#ff1744', '#ff5252', '#d50000', '#ff8a80', '#ff6e40'];
            const color = colors[idx % colors.length];
            const data = [];
            for (let d = 1; d <= maxDay; d++) {
                const dateStr = getDateStr(currentYear, currentMonth, d);
                data.push(isHabitChecked(habit.id, dateStr) ? 1 : 0);
            }
            return {
                label: habit.emoji + ' ' + habit.name,
                data: data,
                backgroundColor: color + '50',
                borderColor: color,
                borderWidth: 2,
                borderDash: [5, 3],
            };
        });

        negativeChartInstance = new Chart(negativeCtx, {
            type: 'bar',
            data: { labels: dayLabels, datasets: negativeDatasets },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: { position: 'bottom', labels: { padding: 15, usePointStyle: true } },
                    tooltip: {
                        backgroundColor: 'rgba(40,10,15,0.95)',
                        titleColor: '#ff8a80',
                        bodyColor: '#ff5252',
                        borderColor: 'rgba(255,23,68,0.3)',
                        borderWidth: 1,
                        cornerRadius: 8,
                        callbacks: {
                            label: function(ctx) {
                                return ctx.dataset.label + ': ' + (ctx.raw ? '💀 Relapsed!' : '🛡️ Resisted!');
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        min: 0, max: 1,
                        ticks: {
                            stepSize: 1,
                            callback: v => v === 1 ? '💀' : '🛡️'
                        },
                        grid: { color: 'rgba(255,23,68,0.05)' }
                    },
                    x: {
                        grid: { color: 'rgba(255,23,68,0.05)' },
                        title: { display: true, text: 'Day of Month', color: '#ff8a80' }
                    }
                }
            }
        });
    }

    // ---- OVERVIEW PIE CHART ----
    if (habits.length > 0) {
        const overviewCtx = document.getElementById('overview-chart').getContext('2d');
        
        let totalPositiveDone = 0, totalPositiveTotal = 0;
        let totalNegativeDone = 0, totalNegativeTotal = 0;

        habits.forEach(habit => {
            for (let d = 1; d <= maxDay; d++) {
                const dateStr = getDateStr(currentYear, currentMonth, d);
                const checked = isHabitChecked(habit.id, dateStr);
                if (habit.type === 'positive') {
                    totalPositiveTotal++;
                    if (checked) totalPositiveDone++;
                } else {
                    totalNegativeTotal++;
                    if (checked) totalNegativeDone++;
                }
            }
        });

        const positiveMissed = totalPositiveTotal - totalPositiveDone;
        const negativeResisted = totalNegativeTotal - totalNegativeDone;

        overviewChartInstance = new Chart(overviewCtx, {
            type: 'doughnut',
            data: {
                labels: ['✅ Good Habits Done', '❌ Good Habits Missed', '💀 Bad Habits Done', '🛡️ Bad Habits Resisted'],
                datasets: [{
                    data: [totalPositiveDone, positiveMissed, totalNegativeDone, negativeResisted],
                    backgroundColor: [
                        'rgba(0, 230, 118, 0.8)',
                        'rgba(0, 230, 118, 0.2)',
                        'rgba(255, 23, 68, 0.8)',
                        'rgba(255, 23, 68, 0.2)',
                    ],
                    borderColor: [
                        '#00e676',
                        'rgba(0, 230, 118, 0.4)',
                        '#ff1744',
                        'rgba(255, 23, 68, 0.4)',
                    ],
                    borderWidth: 2,
                    hoverOffset: 10,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                cutout: '55%',
                plugins: {
                    legend: { position: 'bottom', labels: { padding: 15, usePointStyle: true } },
                    tooltip: {
                        backgroundColor: 'rgba(20,20,35,0.95)',
                        cornerRadius: 8,
                    }
                }
            }
        });
    }

    // ---- DAILY TREND LINE CHART ----
    if (habits.length > 0) {
        const trendCtx = document.getElementById('trend-chart').getContext('2d');
        
        const positiveData = [];
        const negativeData = [];

        for (let d = 1; d <= maxDay; d++) {
            const dateStr = getDateStr(currentYear, currentMonth, d);
            let posDone = 0, posTotal = 0;
            let negDone = 0, negTotal = 0;

            habits.forEach(habit => {
                const checked = isHabitChecked(habit.id, dateStr);
                if (habit.type === 'positive') {
                    posTotal++;
                    if (checked) posDone++;
                } else {
                    negTotal++;
                    if (checked) negDone++;
                }
            });

            positiveData.push(posTotal > 0 ? Math.round((posDone / posTotal) * 100) : 0);
            negativeData.push(negTotal > 0 ? Math.round((negDone / negTotal) * 100) : 0);
        }

        trendChartInstance = new Chart(trendCtx, {
            type: 'line',
            data: {
                labels: dayLabels,
                datasets: [
                    {
                        label: '✅ Good Habits %',
                        data: positiveData,
                        borderColor: '#00e676',
                        backgroundColor: 'rgba(0, 230, 118, 0.1)',
                        fill: true,
                        tension: 0.4,
                        borderWidth: 3,
                        pointRadius: 4,
                        pointHoverRadius: 7,
                        pointBackgroundColor: '#00e676',
                    },
                    {
                        label: '💀 Bad Habits %',
                        data: negativeData,
                        borderColor: '#ff1744',
                        backgroundColor: 'rgba(255, 23, 68, 0.1)',
                        fill: true,
                        tension: 0.4,
                        borderWidth: 3,
                        borderDash: [6, 4],
                        pointRadius: 4,
                        pointHoverRadius: 7,
                        pointBackgroundColor: '#ff1744',
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                interaction: { mode: 'index', intersect: false },
                plugins: {
                    legend: { position: 'bottom', labels: { padding: 15, usePointStyle: true } },
                    tooltip: {
                        backgroundColor: 'rgba(20,20,35,0.95)',
                        cornerRadius: 8,
                        callbacks: {
                            label: function(ctx) {
                                return ctx.dataset.label + ': ' + ctx.raw + '%';
                            }
                        }
                    }
                },
                scales: {
                    y: {
                        min: 0, max: 100,
                        ticks: { callback: v => v + '%' },
                        grid: { color: 'rgba(255,255,255,0.03)' },
                        title: { display: true, text: 'Completion %', color: '#8888a0' }
                    },
                    x: {
                        grid: { color: 'rgba(255,255,255,0.03)' },
                        title: { display: true, text: 'Day of Month', color: '#8888a0' }
                    }
                }
            }
        });
    }
}