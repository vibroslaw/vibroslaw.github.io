const html = document.documentElement;
const scene = document.querySelector('.scene');
const stage = scene.closest('[data-land]');
const pi = Math.PI, tau = 2 * pi;
const { sin, cos, min, max } = Math;
const clamp = (v) => min(1, max(0, v));
const loop = (n) => n - Math.floor(n);
let seed = 9973;
const random = () => ((seed = Math.imul(seed, 16807) >>> 0) / 4294967296);
const dust = Array.from({ length: 128 }, () => ({
    x: random(), y: random(), z: .19 + random() ** 1.9 * 1.18, p: random() * tau, drift: random() - .5
}));
let canvas;
let frame = 0, last = 0, seconds = 0, quality = 1, slow = 0, fast = 0, width = 0, height = 0, small = false, cheap = false;
let focusX = .5, focusY = .5, aimX = .5, aimY = .5;
let light = '#ffda92', land = '', age = 0;
let art = null;
const follow = matchMedia('(pointer:fine) and (hover:hover)');
const bits = ['--film-rx', '--film-ry', '--film-lift', '--light-x', '--camera-x', '--camera-y'];
function reset() {
    for (const prop of bits) {
        art?.style.removeProperty(prop);
        scene.style.removeProperty(prop);
    }
}
const muted = () => document.hidden || html.dataset.mode !== 'cinematic' || html.dataset.motion !== 'full' ||
    html.dataset.live !== 'true' || document.querySelector('dialog[open]') !== null || matchMedia('(forced-colors:active)').matches;
function resize() {
    if (!canvas)
        return;
    width = max(1, scene.clientWidth);
    height = max(1, scene.clientHeight);
    small = width < 755;
    const pixels = (cheap ? 285000 : small ? 540000 : 1150000) * quality;
    const scale = min(devicePixelRatio || 1, small ? 1.65 : 1.2, Math.sqrt(pixels / (width * height)));
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    canvas.dataset.quality = cheap ? 'economy' : quality < .8 ? 'balanced' : 'full';
}
function prepare() {
    const next = scene.querySelector('canvas.motes');
    if (!next || muted()) {
        if (frame)
            cancelAnimationFrame(frame);
        frame = 0;
        last = 0;
        reset();
        canvas = undefined;
        return;
    }
    const id = stage?.dataset.land ?? 'house';
    if (land !== id || canvas !== next) {
        reset();
        age = 0;
        land = id;
        light = stage ? getComputedStyle(stage).getPropertyValue('--film-glow').trim() || '#ffda92' : '#ffda92';
        art = document.querySelector('.take:not([hidden]) .exhibit-art,.spotlight:not([hidden]) .jacket,.record .sleeve');
        aimX = focusX = aimY = focusY = .5;
    }
    cheap = html.dataset.render === 'economy';
    if (canvas !== next) {
        canvas = next;
        resize();
    }
    if (!frame)
        frame = requestAnimationFrame(draw);
}
function pointer(e) {
    if (!canvas || cheap || !follow.matches || e.pointerType !== 'mouse')
        return;
    aimX = clamp(e.clientX / innerWidth);
    aimY = clamp(e.clientY / innerHeight);
}
function camera(t, dt) {
    if (cheap)
        return;
    const s = 1 - Math.exp(-dt * 5.2);
    focusX += (aimX - focusX) * s;
    focusY += (aimY - focusY) * s;
    const x = focusX - .5, y = focusY - .5;
    scene.style.setProperty('--camera-x', (-12 * x).toFixed(2) + 'px');
    scene.style.setProperty('--camera-y', (-9 * y).toFixed(2) + 'px');
    if (!art)
        return;
    art.style.setProperty('--film-rx', (-7 * y + sin(t * .37) * .48).toFixed(2) + 'deg');
    art.style.setProperty('--film-ry', (10 * x + sin(t * .29) * 1.3).toFixed(2) + 'deg');
    art.style.setProperty('--film-lift', (cos(t * .62) * 2.8).toFixed(1) + 'px');
    art.style.setProperty('--light-x', (42 + focusX * 33 + sin(t * .38) * 6).toFixed(1) + '%');
}
function glow(c, x, y, r, colour, a) {
    const grad = c.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, colour);
    grad.addColorStop(.4, colour + '55');
    grad.addColorStop(1, colour + '00');
    c.fillStyle = grad;
    c.globalAlpha = a;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
function particles(c, t, n, w, h) {
    const rain = land === 'sztab-ii', snow = land === 'unbroken', paper = land === 'miedzy-wierszami';
    c.lineWidth = .7;
    c.strokeStyle = rain ? '#acdcfb' : light;
    for (let i = 0; i < n; i++) {
        const p = dust[i], d = p.z;
        const y = loop(p.y + t * (rain ? .33 : snow ? .038 : paper ? .019 : -.014) * (d + .2));
        const x = loop(p.x + sin(p.p + t * .58 + d * 2) * .012 * d + t * (rain ? -.075 : snow ? .06 : .005) * d);
        const px = x * w, py = y * h;
        const v = clamp((small ? 1 : (x - .19) * 4)) * clamp(y * 6) * clamp((1 - y) * 4);
        if (!v)
            continue;
        if (rain) {
            c.globalAlpha = v * d * .32;
            c.beginPath();
            c.moveTo(px, py);
            c.lineTo(px + 5 * d, py - 23 * d);
            c.stroke();
            continue;
        }
        if (paper && i % 5 === 0) {
            c.save();
            c.translate(px, py);
            c.rotate(t * p.drift + p.p);
            c.scale(.15 + .85 * Math.abs(cos(t * .9 + p.p)), 1);
            c.fillStyle = '#e2c889';
            c.globalAlpha = .43 * v;
            c.beginPath();
            c.moveTo(-10 * d, -6 * d);
            c.quadraticCurveTo(-3 * d, -9 * d, 8 * d, -6 * d);
            c.lineTo(12 * d, 5 * d);
            c.quadraticCurveTo(4 * d, 4 * d, -7 * d, 7 * d);
            c.closePath();
            c.fill();
            c.restore();
            continue;
        }
        c.fillStyle = i % 4 === 0 ? '#fff6d6' : light;
        const a = v * (.35 + .21 * sin(t * .85 + p.p)) * (.6 + d * .6);
        c.globalAlpha = a;
        const r = (snow ? 1.72 : 1.12) * d * (small ? .85 : 1);
        c.beginPath();
        c.arc(px, py, r, 0, tau);
        c.fill();
        if (!cheap && d > .94) {
            c.globalAlpha = a * .18;
            c.beginPath();
            c.arc(px, py, r * 2.8, 0, tau);
            c.fill();
        }
    }
}
function silk(c, t, w, h) {
    const n = cheap ? 38 : small ? 54 : 92;
    const x = [], y = [], d = [];
    for (let i = 0; i <= n; i++) {
        const u = i / n, s = sin(t * .43 + u * 11), q = cos(u * 18 - t * .51);
        x.push(u * w);
        y.push(h * (.63 + .106 * sin(u * 6.4 - 2.16) + .021 * s + .011 * q));
        d.push((.75 + .24 * s + .09 * q) * h * .071);
    }
    for (const [ink, side] of [['#fff1d8', -1], ['#c51f32', 1]]) {
        const g = c.createLinearGradient(0, 0, w, 0);
        for (let k = 0; k <= 24; k++) {
            const u = k / 24;
            const v = clamp((u - .15) * 3.4) * (.58 + .25 * cos(u * 11 + t * .34) + .17 * sin(u * 35 - t * .66));
            g.addColorStop(u, ink + Math.round(105 * v).toString(16).padStart(2, '0'));
        }
        c.fillStyle = g;
        for (const band of [1, .69, .43, .15]) {
            c.beginPath();
            for (let i = 0; i <= n; i++)
                c.lineTo(x[i], y[i] + d[i] * side * band);
            for (let i = n; i >= 0; i--)
                c.lineTo(x[i], y[i]);
            c.closePath();
            c.globalAlpha = band === 1 ? .34 : .28;
            c.fill();
        }
    }
    c.strokeStyle = '#fff0c9';
    c.lineWidth = .65;
    c.globalAlpha = .28;
    c.beginPath();
    for (let i = 0; i <= n; i++)
        c.lineTo(x[i], y[i]);
    c.stroke();
}
function beam(c, t, w, h) {
    const x = w * (land === 'portal' ? .742 : .627), y = h * (land === 'portal' ? .5 : .085);
    const edge = x - w * (.48 + .03 * sin(t * .21));
    const g = c.createLinearGradient(x, y, edge, h);
    g.addColorStop(0, '#ffe5af');
    g.addColorStop(1, '#ffe1a600');
    c.fillStyle = g;
    for (let i = 0; i < 13; i++) {
        const span = w * (.08 + dust[i].y * .44 + .016 * sin(t * (dust[i].p * .06) + i));
        c.globalAlpha = .025 + dust[i].x * .031;
        c.beginPath();
        c.moveTo(x - w * .016, y);
        c.lineTo(x - span, h);
        c.lineTo(x - span * .74, h);
        c.lineTo(x + w * .012, y);
        c.closePath();
        c.fill();
    }
    glow(c, x, y, h * .29, '#ffcf85', .16 + .04 * sin(t * .76));
    if (land !== 'rap-ort-prawda-sumienia')
        return;
    c.save();
    c.globalAlpha = .25;
    c.fillStyle = light;
    c.translate(w * .965, 0);
    c.rotate(.04);
    const step = max(17, h / 32);
    for (let y = -step + loop(t * .23) * step; y < h + step; y += step)
        c.fillRect(0, y, step * .43, step * .31);
    c.restore();
}
function compass(c, t, w, h) {
    const u = min(w, h);
    c.save();
    c.translate(w * .68, h * .5);
    c.rotate(-.17);
    c.strokeStyle = light;
    c.lineWidth = .78;
    c.globalAlpha = .16;
    const step = u / 9;
    c.beginPath();
    for (let j = -10; j <= 10; j++) {
        c.moveTo(j * step, -h);
        c.lineTo(j * step, h);
        c.moveTo(-w, j * step);
        c.lineTo(w, j * step);
    }
    c.stroke();
    c.rotate(.12 * sin(t * .22));
    for (let k = 0; k < 3; k++) {
        c.beginPath();
        c.arc(0, 0, (.446 + k * .078) * u, 0, tau);
        c.stroke();
    }
    c.globalAlpha = .44;
    c.beginPath();
    for (let i = 0; i < 144; i++) {
        const a = tau * i / 144, r = u * .524;
        c.moveTo(r * cos(a), r * sin(a));
        c.lineTo((r + (i % 6 ? 4 : 12)) * cos(a), (r + (i % 6 ? 4 : 12)) * sin(a));
    }
    c.stroke();
    c.restore();
}
function radio(c, t, w, h) {
    c.strokeStyle = light;
    c.lineWidth = 1;
    for (let i = 0; i < 5; i++) {
        const p = loop(t * .066 + i * .2);
        c.globalAlpha = .25 * sin(p * pi);
        c.beginPath();
        c.arc(.65 * w, .43 * h, (.17 + .57 * p) * h, 0, tau);
        c.stroke();
    }
    glow(c, .54 * w, .53 * h, .23 * h, '#ff9042', .23 + .04 * cos(t * .42));
}
function crossings(c, t, w, h) {
    c.strokeStyle = '#d2f6ff';
    c.lineWidth = .9;
    for (let i = 0; i < 4; i++) {
        const l = i / 4;
        const off = h * (.4 + l * .44), dy = h * (.13 + .07 * sin(t * .3 + i));
        c.globalAlpha = .26;
        c.beginPath();
        c.moveTo(0, off + dy);
        c.bezierCurveTo(.36 * w, off - dy, .54 * w, .98 * h, 1.03 * w, h * (.08 + l * .38));
        c.stroke();
        const u = loop(t * .038 + l), v = 1 - u;
        const x = w * (3 * v * v * u * .36 + 3 * v * u * u * .54 + u * u * u * 1.03);
        const y = v * v * v * (off + dy) + 3 * v * v * u * (off - dy) + 3 * v * u * u * .98 * h + u * u * u * h * (.08 + l * .38);
        glow(c, x, y, 8, '#cdeeff', .8);
    }
}
function whorl(c, t, w, h) {
    c.save();
    c.translate(.72 * w, .45 * h);
    c.rotate(-.29 + .023 * sin(t * .49));
    c.strokeStyle = '#ff7458';
    c.scale(.86, 1);
    c.lineWidth = 1.3;
    for (let i = 0; i < (cheap ? 11 : 24); i++) {
        const r = h * (.28 + i * (cheap ? .034 : .015) + .005 * sin(i * .3 + t * .55));
        c.globalAlpha = .16 + .11 * sin(.48 * i + t * .68);
        c.beginPath();
        c.ellipse(-r * .09, r * .26, r * .92, r * 1.1, .05 * sin(i * .23 + t * .2), 1.8 + (i % 4) * .1, 7.3);
        c.stroke();
    }
    c.restore();
}
function glass(c, t, w, h) {
    c.save();
    c.strokeStyle = '#cfc7ff';
    c.fillStyle = '#bfcaff';
    c.translate(w * .65, h * .44);
    c.rotate(.27 + .011 * sin(t * .4));
    for (let i = 0; i < 12; i++) {
        c.globalAlpha = .18;
        c.lineWidth = .66;
        const p = dust[i], x = (p.x - .5) * w * 1.25 + 5 * sin(p.p + t * .29);
        c.beginPath();
        c.moveTo(x, -h);
        c.lineTo(x - h * .11, 0);
        c.lineTo(x, h);
        c.stroke();
        c.globalAlpha = .012 + p.y * .035;
        c.fill();
    }
    c.restore();
}
function draw(now) {
    frame = 0;
    if (!canvas || !canvas.isConnected || document.hidden)
        return;
    const fps = cheap ? 16 : quality < .8 ? 21 : 30;
    const elapsed = last ? now - last : 1000 / fps;
    if (elapsed < 1000 / fps - 2) {
        frame = requestAnimationFrame(draw);
        return;
    }
    last = now;
    if (elapsed > 78 && elapsed < 500) {
        slow++;
        fast = 0;
    }
    else if (elapsed < 58) {
        fast++;
        slow = max(0, slow - 1);
    }
    if (!cheap && slow >= 8 && quality === 1) {
        quality = .58;
        resize();
        slow = 0;
    }
    if (!cheap && fast >= 150 && quality < 1) {
        quality = 1;
        resize();
        fast = 0;
    }
    const dt = min(.095, elapsed * .001);
    seconds += dt;
    age += dt;
    const c = canvas.getContext('2d', { alpha: true });
    if (!c)
        return;
    const w = width, h = height * (small && stage?.classList.contains('reel') ? .68 : 1);
    c.setTransform(canvas.width / w, 0, 0, canvas.height / height, 0, 0);
    c.clearRect(0, 0, w, height);
    camera(seconds, dt);
    c.save();
    const t = seconds;
    if (land === 'niepodlegla')
        silk(c, t, w, h);
    else if (land === 'rap-ort-prawda-sumienia' || land === 'portal')
        beam(c, t, w, h);
    else if (land === 'sztab')
        compass(c, t, w, h);
    else if (land === 'sztab-ii')
        radio(c, t, w, h);
    else if (land === 'unbroken')
        crossings(c, t, w, h);
    else if (land === 'quod-manet')
        whorl(c, t, w, h);
    else if (land === 'assylum')
        glass(c, t, w, h);
    else
        glow(c, w * .76, h * .29, h * .37, light, .12 + .05 * sin(t * .61));
    c.restore();
    c.save();
    c.globalCompositeOperation = 'lighter';
    const n = land === 'sztab-ii' || land === 'unbroken' ? 124 : land === 'house' ? 36 : 72;
    particles(c, t, Math.round(n * (cheap ? .35 : small ? .61 : 1) * quality), w, h);
    if (age < 1.24 && !cheap) {
        const u = age / 1.24;
        glow(c, w * (.22 + .69 * u), h * .46, h * .38, light, .24 * sin(pi * u));
    }
    c.restore();
    frame = requestAnimationFrame(draw);
}
const layers = new MutationObserver(prepare);
document.querySelectorAll('dialog').forEach(d => layers.observe(d, { attributes: true, attributeFilter: ['open'] }));
if (typeof ResizeObserver !== 'undefined')
    new ResizeObserver(resize).observe(scene);
else
    window.addEventListener('resize', resize);
window.addEventListener('vh:mode', prepare);
window.addEventListener('pointermove', pointer, { passive: true });
document.addEventListener('pointerleave', () => { aimX = aimY = .5; });
prepare();
export {};
