// ============================================
// Confetti Animation — Celebration effects
// ============================================

let confettiActive = false;

function triggerConfetti() {
    if (confettiActive) return;
    confettiActive = true;

    const canvas = document.getElementById('confetti-canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles = [];
    const colors = ['#00e676', '#69f0ae', '#448aff', '#b388ff', '#ffd600', '#ff9100', '#00e5ff'];
    const shapes = ['circle', 'square', 'strip'];

    // Create particles
    for (let i = 0; i < 150; i++) {
        particles.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height - canvas.height,
            vx: (Math.random() - 0.5) * 8,
            vy: Math.random() * 4 + 2,
            color: colors[Math.floor(Math.random() * colors.length)],
            shape: shapes[Math.floor(Math.random() * shapes.length)],
            size: Math.random() * 8 + 4,
            rotation: Math.random() * 360,
            rotationSpeed: (Math.random() - 0.5) * 10,
            opacity: 1,
            gravity: 0.1 + Math.random() * 0.1,
            wobble: Math.random() * 10,
            wobbleSpeed: Math.random() * 0.1,
        });
    }

    let frame = 0;
    const maxFrames = 180; // ~3 seconds at 60fps

    function animate() {
        frame++;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        let aliveCount = 0;

        particles.forEach(p => {
            p.vy += p.gravity;
            p.x += p.vx + Math.sin(p.wobble) * 0.5;
            p.y += p.vy;
            p.rotation += p.rotationSpeed;
            p.wobble += p.wobbleSpeed;

            // Fade out in last quarter
            if (frame > maxFrames * 0.75) {
                p.opacity = Math.max(0, 1 - (frame - maxFrames * 0.75) / (maxFrames * 0.25));
            }

            if (p.y < canvas.height + 50 && p.opacity > 0) {
                aliveCount++;
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate((p.rotation * Math.PI) / 180);
                ctx.globalAlpha = p.opacity;
                ctx.fillStyle = p.color;

                if (p.shape === 'circle') {
                    ctx.beginPath();
                    ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
                    ctx.fill();
                } else if (p.shape === 'square') {
                    ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
                } else {
                    ctx.fillRect(-p.size / 2, -1, p.size, 3);
                }

                ctx.restore();
            }
        });

        if (frame < maxFrames && aliveCount > 0) {
            requestAnimationFrame(animate);
        } else {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            confettiActive = false;
        }
    }

    animate();
}

// Handle window resize
window.addEventListener('resize', () => {
    const canvas = document.getElementById('confetti-canvas');
    if (canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
});