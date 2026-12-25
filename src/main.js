import '@fontsource/space-grotesk/500.css';
import '@fontsource/space-grotesk/700.css';
import './style.css';
import './media-queries.css';

import { initSmoothScroll } from './js/scroll.js';
import { initAnimations, bindSceneScroll } from './js/animations.js';
import { initCustomCursor, initMagnetic } from './js/cursor.js';
import { initTilt } from './js/tilt.js';
import { runLoader } from './js/loader.js';
import { initClickBurst } from './js/clickburst.js';

document.querySelector('#current-year').textContent = String(new Date().getFullYear());

const hamburger = document.getElementById('hamburger');
const navMenu = document.getElementById('nav-menu');

function closeNav() {
    hamburger.classList.remove('active');
    navMenu.classList.remove('show');
}

hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('active');
    navMenu.classList.toggle('show');
});

navMenu.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeNav));

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.getElementById('webgl-bg');

initSmoothScroll(reducedMotion);
initAnimations({ reducedMotion });
initCustomCursor();
initMagnetic();
initTilt();
runLoader();

if (canvas) {
    import('./three/scene.js').then(({ createScene }) => {
        const scene = createScene(canvas);
        bindSceneScroll(reducedMotion ? null : scene);

        if (!reducedMotion) {
            window.addEventListener('pointermove', (e) => {
                const x = (e.clientX / window.innerWidth) * 2 - 1;
                const y = (e.clientY / window.innerHeight) * 2 - 1;
                scene.setPointer(x, y);
            });
            window.addEventListener('pointerdown', () => scene.pulse(1.4));
        }

        initClickBurst({ reducedMotion });
    });
} else {
    initClickBurst({ reducedMotion });
}
