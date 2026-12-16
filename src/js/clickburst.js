export function initClickBurst({ reducedMotion } = {}) {
    if (reducedMotion) return;

    window.addEventListener('pointerdown', (e) => {
        const ripple = document.createElement('span');
        ripple.className = 'click-ripple';
        ripple.style.left = `${e.clientX}px`;
        ripple.style.top = `${e.clientY}px`;
        document.body.appendChild(ripple);

        for (let i = 0; i < 6; i++) {
            const spark = document.createElement('span');
            spark.className = 'click-spark';
            const angle = (Math.PI * 2 * i) / 6 + Math.random() * 0.5;
            const distance = 40 + Math.random() * 40;
            spark.style.left = `${e.clientX}px`;
            spark.style.top = `${e.clientY}px`;
            spark.style.setProperty('--dx', `${Math.cos(angle) * distance}px`);
            spark.style.setProperty('--dy', `${Math.sin(angle) * distance}px`);
            document.body.appendChild(spark);
            spark.addEventListener('animationend', () => spark.remove());
        }

        ripple.addEventListener('animationend', () => ripple.remove());
    });
}
