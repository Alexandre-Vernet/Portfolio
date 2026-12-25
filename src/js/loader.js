export function runLoader() {
    return new Promise((resolve) => {
        const loader = document.getElementById('loader');
        const bar = document.getElementById('loader-progress');
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (!loader) {
            resolve();
            return;
        }
        if (reducedMotion) {
            loader.remove();
            resolve();
            return;
        }

        const start = performance.now();
        const minDuration = 900;

        function tick(now) {
            const progress = Math.min(1, (now - start) / minDuration);
            if (bar) bar.style.width = `${progress * 100}%`;

            if (progress < 1) {
                requestAnimationFrame(tick);
            } else {
                loader.classList.add('loader-hidden');
                setTimeout(() => {
                    loader.remove();
                    resolve();
                }, 500);
            }
        }
        requestAnimationFrame(tick);
    });
}
