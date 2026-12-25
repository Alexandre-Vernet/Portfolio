import {
    Scene,
    PerspectiveCamera,
    WebGLRenderer,
    IcosahedronGeometry,
    TorusGeometry,
    ShaderMaterial,
    Mesh,
    Color,
    BufferGeometry,
    BufferAttribute,
    Points,
    AdditiveBlending,
    Clock,
    Vector2,
    ACESFilmicToneMapping,
    DoubleSide
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { FilmPass } from 'three/examples/jsm/postprocessing/FilmPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import {
    coreVertexShader,
    coreFragmentShader,
    particleVertexShader,
    particleFragmentShader
} from './shaders.js';

const COLOR_A = new Color('#38bdf8');
const COLOR_B = new Color('#a855f7');
const COLOR_HOT = new Color('#f0f9ff');

const chromaticAberrationShader = {
    uniforms: { tDiffuse: { value: null }, uAmount: { value: 0.0022 } },
    vertexShader: `
        varying vec2 vUv;
        void main(){
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: `
        uniform sampler2D tDiffuse;
        uniform float uAmount;
        varying vec2 vUv;
        void main(){
            vec2 dir = vUv - 0.5;
            float r = texture2D(tDiffuse, vUv - dir * uAmount).r;
            float g = texture2D(tDiffuse, vUv).g;
            float b = texture2D(tDiffuse, vUv + dir * uAmount).b;
            vec3 color = vec3(r, g, b);
            float vignette = smoothstep(0.95, 0.25, length(dir));
            color *= mix(0.55, 1.0, vignette);
            gl_FragColor = vec4(color, 1.0);
        }
    `
};

function makeCoreMaterial(amplitude, pulse) {
    return new ShaderMaterial({
        vertexShader: coreVertexShader,
        fragmentShader: coreFragmentShader,
        uniforms: {
            uTime: { value: 0 },
            uAmplitude: { value: amplitude },
            uPulse: { value: pulse },
            uColorA: { value: COLOR_A },
            uColorB: { value: COLOR_B },
            uColorHot: { value: COLOR_HOT }
        }
    });
}

function makeParticleLayer({ count, radiusMin, radiusMax, size, color, twinkleSpeed }) {
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const twinkles = new Float32Array(count);

    for (let i = 0; i < count; i++) {
        const radius = radiusMin + Math.random() * (radiusMax - radiusMin);
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(Math.random() * 2 - 1);
        positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
        positions[i * 3 + 2] = radius * Math.cos(phi);
        sizes[i] = size * (0.4 + Math.random() * 1.1);
        twinkles[i] = twinkleSpeed * (0.5 + Math.random());
    }

    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    geometry.setAttribute('aSize', new BufferAttribute(sizes, 1));
    geometry.setAttribute('aTwinkle', new BufferAttribute(twinkles, 1));

    const material = new ShaderMaterial({
        vertexShader: particleVertexShader,
        fragmentShader: particleFragmentShader,
        uniforms: {
            uTime: { value: 0 },
            uColor: { value: new Color(color) }
        },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending
    });

    return { points: new Points(geometry, material), material };
}

export function createScene(canvas) {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isLowPower = navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4;
    const quality = reducedMotion ? 'minimal' : (isLowPower ? 'low' : 'high');

    const scene = new Scene();
    const camera = new PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0, 7);

    const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality === 'high' ? 2 : 1.25));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.toneMapping = ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.3;

    // --- Core: noise-displaced, pulsing icosahedron — the centerpiece ---
    const coreMaterial = makeCoreMaterial(0.22, 0.05);
    const core = new Mesh(new IcosahedronGeometry(2.3, 32), coreMaterial);
    scene.add(core);

    const wireMaterial = makeCoreMaterial(0.26, 0.05);
    wireMaterial.wireframe = true;
    wireMaterial.transparent = true;
    wireMaterial.opacity = 0.35;
    const wireShell = new Mesh(new IcosahedronGeometry(2.55, 3), wireMaterial);
    scene.add(wireShell);

    // --- Orbiting energy rings for that sci-fi "artifact" silhouette ---
    const ringMaterial1 = makeCoreMaterial(0.05, 0.02);
    ringMaterial1.transparent = true;
    ringMaterial1.opacity = 0.75;
    ringMaterial1.side = DoubleSide;
    const ring1 = new Mesh(new TorusGeometry(3.6, 0.02, 16, 120), ringMaterial1);
    ring1.rotation.x = Math.PI / 2.4;
    scene.add(ring1);

    const ringMaterial2 = makeCoreMaterial(0.05, 0.02);
    ringMaterial2.transparent = true;
    ringMaterial2.opacity = 0.55;
    ringMaterial2.side = DoubleSide;
    const ring2 = new Mesh(new TorusGeometry(4.3, 0.015, 16, 120), ringMaterial2);
    ring2.rotation.x = -Math.PI / 3.1;
    ring2.rotation.y = Math.PI / 5;
    scene.add(ring2);

    const pulsingMaterials = [coreMaterial, wireMaterial, ringMaterial1, ringMaterial2];

    // --- Layered particle galaxy: dense core dust + sparse far stars ---
    const particleCounts = { high: [2600, 900, 260], low: [1100, 400, 120], minimal: [300, 0, 0] };
    const [denseCount, sparseCount, sparkleCount] = particleCounts[quality] ?? particleCounts.low;

    const dust = makeParticleLayer({
        count: denseCount,
        radiusMin: 3,
        radiusMax: 9,
        size: 10,
        color: '#7dd3fc',
        twinkleSpeed: 1.4
    });
    scene.add(dust.points);

    let stars = null;
    let sparkles = null;
    if (sparseCount > 0) {
        stars = makeParticleLayer({
            count: sparseCount,
            radiusMin: 9,
            radiusMax: 20,
            size: 6,
            color: '#a855f7',
            twinkleSpeed: 0.8
        });
        scene.add(stars.points);
    }
    if (sparkleCount > 0) {
        sparkles = makeParticleLayer({
            count: sparkleCount,
            radiusMin: 2,
            radiusMax: 6,
            size: 16,
            color: '#f0f9ff',
            twinkleSpeed: 2.2
        });
        scene.add(sparkles.points);
    }
    const particleLayers = [dust, stars, sparkles].filter(Boolean);

    // --- Post-processing: bloom + chromatic aberration + film grain, then output ---
    let composer = null;
    let bloom = null;
    if (quality !== 'minimal') {
        composer = new EffectComposer(renderer);
        composer.addPass(new RenderPass(scene, camera));

        bloom = new UnrealBloomPass(new Vector2(window.innerWidth, window.innerHeight), 1.1, 0.55, 0.15);
        bloom.strength = quality === 'high' ? 1.15 : 0.8;
        composer.addPass(bloom);

        if (quality === 'high') {
            composer.addPass(new ShaderPass(chromaticAberrationShader));
            composer.addPass(new FilmPass(0.3, false));
        }
        composer.addPass(new OutputPass());
    }

    const clock = new Clock();
    let scrollProgress = 0;
    let pointer = { x: 0, y: 0 };
    let targetPointer = { x: 0, y: 0 };
    let lastPointer = { x: 0, y: 0 };
    let kick = 0; // transient boost from fast pointer movement / clicks
    let frameId = null;
    let isVisible = true;

    function resize() {
        const { innerWidth, innerHeight } = window;
        camera.aspect = innerWidth / innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(innerWidth, innerHeight);
        if (composer) composer.setSize(innerWidth, innerHeight);
    }

    function setScrollProgress(progress) {
        scrollProgress = progress;
    }

    function setPointer(x, y) {
        targetPointer.x = x;
        targetPointer.y = y;
    }

    function pulse(amount = 1) {
        kick = Math.min(kick + amount, 2.5);
    }

    function render() {
        const elapsed = clock.getElapsedTime();

        if (quality !== 'minimal') {
            const dx = targetPointer.x - lastPointer.x;
            const dy = targetPointer.y - lastPointer.y;
            kick = Math.max(0, kick * 0.94 + Math.min(Math.hypot(dx, dy) * 4, 0.6));
            lastPointer.x = targetPointer.x;
            lastPointer.y = targetPointer.y;

            pointer.x += (targetPointer.x - pointer.x) * 0.05;
            pointer.y += (targetPointer.y - pointer.y) * 0.05;

            pulsingMaterials.forEach((m) => {
                m.uniforms.uTime.value = elapsed;
            });
            coreMaterial.uniforms.uAmplitude.value = 0.22 + kick * 0.3;
            wireMaterial.uniforms.uAmplitude.value = 0.26 + kick * 0.35;

            particleLayers.forEach(({ material }) => {
                material.uniforms.uTime.value = elapsed;
            });

            const spin = elapsed * 0.1 + scrollProgress * Math.PI * 1.4;
            core.rotation.set(elapsed * 0.07, spin, elapsed * 0.04);
            wireShell.rotation.copy(core.rotation);

            ring1.rotation.z = elapsed * 0.22;
            ring2.rotation.z = -elapsed * 0.16;

            dust.points.rotation.y = elapsed * 0.02;
            if (stars) stars.points.rotation.y = -elapsed * 0.01;
            if (sparkles) sparkles.points.rotation.y = elapsed * 0.05;

            const orbitAngle = scrollProgress * Math.PI * 0.9;
            camera.position.x = Math.sin(orbitAngle) * 2.2 + pointer.x * 0.5;
            camera.position.y = -pointer.y * 0.4 - scrollProgress * 1.6;
            camera.position.z = 7 - scrollProgress * 2.2;
            camera.rotation.z = pointer.x * 0.03;
            camera.lookAt(0, -scrollProgress * 1.2, 0);
        } else {
            core.rotation.y = elapsed * 0.02;
            wireShell.rotation.y = elapsed * 0.02;
            coreMaterial.uniforms.uTime.value = elapsed;
            wireMaterial.uniforms.uTime.value = elapsed;
            particleLayers.forEach(({ material }) => {
                material.uniforms.uTime.value = elapsed;
            });
        }

        if (composer) {
            composer.render();
        } else {
            renderer.render(scene, camera);
        }
    }

    function loop() {
        if (isVisible) render();
        frameId = requestAnimationFrame(loop);
    }

    function handleVisibility() {
        isVisible = !document.hidden;
    }

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', handleVisibility);

    loop();

    return {
        quality,
        setScrollProgress,
        setPointer,
        pulse,
        destroy() {
            cancelAnimationFrame(frameId);
            window.removeEventListener('resize', resize);
            document.removeEventListener('visibilitychange', handleVisibility);
            renderer.dispose();
        }
    };
}
