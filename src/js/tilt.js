export function initTilt() {
    const isTouch = window.matchMedia('(pointer: coarse)').matches;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (isTouch || reducedMotion) return;

    document.querySelectorAll('[data-tilt]').forEach((card) => {
        const glow = card.querySelector('.card-glow');

        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const rotateX = ((y / rect.height) - 0.5) * -18;
            const rotateY = ((x / rect.width) - 0.5) * 18;

            card.style.transform = `perspective(800px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-10px) scale(1.03)`;

            if (glow) {
                glow.style.opacity = '1';
                glow.style.background = `radial-gradient(280px circle at ${x}px ${y}px, rgba(56, 189, 248, 0.4), transparent 70%)`;
            }
        });

        card.addEventListener('mouseleave', () => {
            card.style.transform = '';
            if (glow) glow.style.opacity = '0';
        });
    });
}
