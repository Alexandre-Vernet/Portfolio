import { gsap, ScrollTrigger } from './scroll.js';

function splitIntoWordSpans(el) {
    const words = el.textContent.trim().split(/\s+/);
    el.innerHTML = words
        .map((word) => `<span class="word"><span class="word-inner">${word}</span></span>`)
        .join(' ');
    return el.querySelectorAll('.word-inner');
}

export function initAnimations({ reducedMotion } = {}) {
    document.querySelectorAll('[data-split]').forEach((el) => {
        const words = splitIntoWordSpans(el);
        if (reducedMotion) {
            gsap.set(words, { yPercent: 0, opacity: 1 });
            return;
        }
        gsap.set(words, { yPercent: 110 });
        gsap.to(words, {
            yPercent: 0,
            opacity: 1,
            duration: 1,
            ease: 'power4.out',
            stagger: 0.06,
            delay: 0.3
        });
    });

    const heroReveals = gsap.utils.toArray('.hero [data-reveal]');
    if (reducedMotion) {
        gsap.set(heroReveals, { y: 0, opacity: 1 });
    } else {
        gsap.set(heroReveals, { y: 28, opacity: 0 });
        gsap.to(heroReveals, {
            y: 0,
            opacity: 1,
            duration: 0.9,
            ease: 'power3.out',
            stagger: 0.12,
            delay: 0.5
        });
    }

    const scrollReveals = gsap.utils.toArray('[data-reveal]:not(.hero [data-reveal])');
    scrollReveals.forEach((el) => {
        if (reducedMotion) {
            gsap.set(el, { y: 0, opacity: 1 });
            return;
        }
        gsap.fromTo(
            el,
            { y: 40, opacity: 0 },
            {
                y: 0,
                opacity: 1,
                duration: 0.8,
                ease: 'power3.out',
                scrollTrigger: {
                    trigger: el,
                    start: 'top 85%'
                }
            }
        );
    });

    gsap.utils.toArray('.projects .card').forEach((card, i) => {
        if (reducedMotion) return;
        gsap.fromTo(
            card,
            { y: 40, opacity: 0 },
            {
                y: 0,
                opacity: 1,
                duration: 0.7,
                ease: 'power3.out',
                delay: i * 0.08,
                scrollTrigger: {
                    trigger: card,
                    start: 'top 88%'
                }
            }
        );
    });

    const scrollCue = document.querySelector('.scroll-cue');
    if (scrollCue) {
        ScrollTrigger.create({
            trigger: document.body,
            start: 'top top',
            end: '15% top',
            onUpdate: (self) => {
                scrollCue.style.opacity = String(1 - self.progress);
            }
        });
    }
}

export function bindSceneScroll(scene) {
    if (!scene) return;
    ScrollTrigger.create({
        trigger: document.body,
        start: 'top top',
        end: 'bottom bottom',
        scrub: true,
        onUpdate: (self) => scene.setScrollProgress(self.progress)
    });
}
