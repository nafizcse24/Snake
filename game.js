/**
 * Classic Snake Game - Enhanced Edition with Custom Target Photos
 * Featuring Nokia screen wrapping, 60fps particle physics,
 * 2.5D drop shadows, food digestion wave, tongue flicking,
 * screen shake, multiple visual themes, AND custom uploaded human photos!
 */

// Configuration Constants
const CELL_SIZE = 64;
const CELL_NUMBER = 16;
const CANVAS_WIDTH = CELL_SIZE * CELL_NUMBER; // 1024
const CANVAS_HEIGHT = CELL_SIZE * CELL_NUMBER; // 1024

// Direction vectors
const DIR_UP = { x: 0, y: -1 };
const DIR_DOWN = { x: 0, y: 1 };
const DIR_LEFT = { x: -1, y: 0 };
const DIR_RIGHT = { x: 1, y: 0 };
const DIR_NONE = { x: 0, y: 0 };

// Asset Paths
const SPRITE_PATHS = {
  apple: 'Graphics/apple.png',
  head_up: 'Graphics/head_up.png',
  head_down: 'Graphics/head_down.png',
  head_left: 'Graphics/head_left.png',
  head_right: 'Graphics/head_right.png',
  tail_up: 'Graphics/tail_up.png',
  tail_down: 'Graphics/tail_down.png',
  tail_left: 'Graphics/tail_left.png',
  tail_right: 'Graphics/tail_right.png',
  body_vertical: 'Graphics/body_vertical.png',
  body_horizontal: 'Graphics/body_horizontal.png',
  body_tr: 'Graphics/body_tr.png',
  body_tl: 'Graphics/body_tl.png',
  body_br: 'Graphics/body_br.png',
  body_bl: 'Graphics/body_bl.png',
};

// Sound Paths - Configured for user-uploaded custom sounds in Sound/ folder
const EAT_SOUND_PATHS = [
  'Sound/eat.mp3',
  'Sound/eat.wav',
  'Sound/eat.ogg',
  'Sound/eat.m4a',
  'Sound/crunch.wav',
  'Sound/crunch.mp3',
  'Sound/dot.mp3',
  'Sound/dot.wav'
];

const GAMEOVER_SOUND_PATHS = [
  'Sound/gameover.mp3',
  'Sound/gameover.wav',
  'Sound/gameover.ogg',
  'Sound/gameover.m4a',
  'Sound/die.mp3',
  'Sound/die.wav',
  'Sound/fail.mp3',
  'Sound/fail.wav',
  'Sound/crash.mp3',
  'Sound/crash.wav'
];

// Asset Storage
const sprites = {};
let audioCtx = null;

// Settings & Preferences
const STORAGE_PREFIX = 'classic_snake_';
let isSoundMuted = localStorage.getItem(STORAGE_PREFIX + 'muted') === 'true';
let hapticsEnabled = localStorage.getItem(STORAGE_PREFIX + 'haptics') !== 'false';
let juiceEnabled = localStorage.getItem(STORAGE_PREFIX + 'juice') !== 'false';
let shakeEnabled = localStorage.getItem(STORAGE_PREFIX + 'shake') !== 'false';
let currentSpeed = parseInt(localStorage.getItem(STORAGE_PREFIX + 'speed') || '150', 10);
let highScore = parseInt(localStorage.getItem(STORAGE_PREFIX + 'highscore') || '0', 10);
let activeTheme = localStorage.getItem(STORAGE_PREFIX + 'theme') || 'garden';

// =============================================================================
// 👤 HUMAN TARGET PICTURES (CODE CONFIGURATION)
// Active target pictures uploaded in Targets/ directory:
// =============================================================================
const HUMAN_TARGET_PATHS = [
  'Targets/aninda.jpg',
  'Targets/firoz.jpg',
  'Targets/moula.jpg',
  'Targets/sami.jpg',
  'Targets/shakib.jpg'
];

function isImageReady(img) {
  return Boolean(img && img.complete && img.naturalWidth > 0);
}

let targetImageElements = [];

function loadHumanTargetImages() {
  targetImageElements = [];
  const promises = HUMAN_TARGET_PATHS.map((path) => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = path;
      img.onload = () => {
        targetImageElements.push(img);
        if (window.gameInstance && window.gameInstance.fruit && !isImageReady(window.gameInstance.fruit.currentImage)) {
          window.gameInstance.fruit.assignRandomImage();
        }
        resolve(img);
      };
      img.onerror = () => {
        console.warn(`Could not load target image: ${path}`);
        resolve(null);
      };
    });
  });
  return Promise.all(promises);
}

// =============================================================================
// ⭐ SPECIAL DOT CONFIGURATION (NOKIA CLASSIC BONUS ITEM)
// Image files from special_dot/ directory (with Targets/ fallback):
// =============================================================================
const SPECIAL_DOT_PATHS = [
  'special_dot/special_dot.jpg',
  'Targets/special_dot.jpg'
];

let specialDotImageElements = [];

function loadSpecialDotImages() {
  specialDotImageElements = [];
  const promises = SPECIAL_DOT_PATHS.map((path) => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = path;
      img.onload = () => {
        // Only push once if duplicate paths resolve to the same image
        if (!specialDotImageElements.some((existing) => existing.src === img.src)) {
          specialDotImageElements.push(img);
        }
        if (window.gameInstance && window.gameInstance.specialDot && window.gameInstance.specialDot.active && !isImageReady(window.gameInstance.specialDot.currentImage)) {
          window.gameInstance.specialDot.currentImage = img;
        }
        resolve(img);
      };
      img.onerror = () => {
        resolve(null);
      };
    });
  });
  return Promise.all(promises);
}

// Helper for haptic vibration
function vibrate(pattern) {
  if (hapticsEnabled && 'vibrate' in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch (_) {}
  }
}

// Audio System - Enhanced with Custom Uploaded Sounds & Retro Nokia Synthesizer Fallbacks
class AudioManager {
  constructor() {
    this.initialized = false;
    this.eatAudioBuffer = null;
    this.eatFallbackAudio = null;
    this.gameOverAudioBuffer = null;
    this.gameOverFallbackAudio = null;
  }

  async init() {
    if (this.initialized) return;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        audioCtx = new AudioContextClass();
      }

      await this.loadEatSound();
      await this.loadGameOverSound();
    } catch (e) {
      console.warn('Web Audio init failed', e);
    }
    this.initialized = true;
  }

  async loadEatSound() {
    for (const path of EAT_SOUND_PATHS) {
      try {
        const res = await fetch(path);
        if (res.ok) {
          const contentType = res.headers.get('content-type') || '';
          if (contentType.includes('text/html')) continue; // Ignore Vite 404 HTML fallback
          const arrayBuf = await res.arrayBuffer();
          if (audioCtx) {
            this.eatAudioBuffer = await audioCtx.decodeAudioData(arrayBuf);
          }
          this.eatFallbackAudio = new Audio(path);
          console.log(`Loaded custom eat sound from: ${path}`);
          return;
        }
      } catch (_) {}
    }
  }

  async loadGameOverSound() {
    for (const path of GAMEOVER_SOUND_PATHS) {
      try {
        const res = await fetch(path);
        if (res.ok) {
          const contentType = res.headers.get('content-type') || '';
          if (contentType.includes('text/html')) continue; // Ignore Vite 404 HTML fallback
          const arrayBuf = await res.arrayBuffer();
          if (audioCtx) {
            this.gameOverAudioBuffer = await audioCtx.decodeAudioData(arrayBuf);
          }
          this.gameOverFallbackAudio = new Audio(path);
          console.log(`Loaded custom game over sound from: ${path}`);
          return;
        }
      } catch (_) {}
    }
  }

  async resume() {
    if (audioCtx && audioCtx.state === 'suspended') {
      try {
        await audioCtx.resume();
      } catch (_) {}
    }
  }

  playEatSound() {
    if (isSoundMuted) return;
    this.resume();

    // 1. Play decoded Web Audio buffer if available
    if (audioCtx && this.eatAudioBuffer) {
      try {
        const source = audioCtx.createBufferSource();
        source.buffer = this.eatAudioBuffer;
        source.connect(audioCtx.destination);
        source.start(0);
        return;
      } catch (err) {
        console.warn('AudioContext eat sound error', err);
      }
    }

    // 2. Play HTMLAudio fallback if available
    if (this.eatFallbackAudio) {
      this.eatFallbackAudio.currentTime = 0;
      this.eatFallbackAudio.play().catch(() => {});
      return;
    }

    // 3. Synthesized retro pop bite fallback
    if (audioCtx) {
      try {
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(320, now);
        osc.frequency.exponentialRampToValueAtTime(740, now + 0.08);

        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.13);
      } catch (_) {}
    }
  }

  playCrunch() {
    this.playEatSound();
  }

  playGameOverSound() {
    if (isSoundMuted) return;
    this.resume();

    // 1. Play user-uploaded custom game over sound buffer if loaded
    if (audioCtx && this.gameOverAudioBuffer) {
      try {
        const source = audioCtx.createBufferSource();
        source.buffer = this.gameOverAudioBuffer;
        source.connect(audioCtx.destination);
        source.start(0);
        return;
      } catch (err) {
        console.warn('AudioContext game over error', err);
      }
    }

    // 2. Play HTMLAudio fallback if loaded
    if (this.gameOverFallbackAudio) {
      this.gameOverFallbackAudio.currentTime = 0;
      this.gameOverFallbackAudio.play().catch(() => {});
      return;
    }

    // 3. Classic nostalgic 8-bit Nokia sad descending fanfare fallback
    if (audioCtx) {
      try {
        const now = audioCtx.currentTime;
        const notes = [329.63, 261.63, 220.00, 164.81]; // E4 -> C4 -> A3 -> E3
        notes.forEach((freq, i) => {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, now + i * 0.11);

          gain.gain.setValueAtTime(0.001, now + i * 0.11);
          gain.gain.exponentialRampToValueAtTime(0.24, now + i * 0.11 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.11 + 0.22);

          osc.connect(gain);
          gain.connect(audioCtx.destination);

          osc.start(now + i * 0.11);
          osc.stop(now + i * 0.11 + 0.24);
        });
      } catch (err) {
        console.warn('Synthesized game over sound error', err);
      }
    }
  }

  playSpecialBonusSound() {
    if (isSoundMuted) return;
    this.resume();

    if (audioCtx) {
      try {
        const now = audioCtx.currentTime;
        // Nostalgic retro 4-note ascending bonus arpeggio (C5, E5, G5, C6) with bell chime
        const notes = [523.25, 659.25, 783.99, 1046.50];
        notes.forEach((freq, i) => {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now + i * 0.065);

          gain.gain.setValueAtTime(0.001, now + i * 0.065);
          gain.gain.exponentialRampToValueAtTime(0.3, now + i * 0.065 + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.22);

          osc.connect(gain);
          gain.connect(audioCtx.destination);

          osc.start(now + i * 0.065);
          osc.stop(now + i * 0.065 + 0.23);
        });
        return;
      } catch (err) {
        console.warn('Special sound error', err);
      }
    }

    this.playEatSound();
  }
}

const audioManager = new AudioManager();

// Asset Loader
function loadAssets() {
  const spriteKeys = Object.keys(SPRITE_PATHS);
  const promises = spriteKeys.map((key) => {
    return new Promise((resolve) => {
      const img = new Image();
      img.src = SPRITE_PATHS[key];
      img.onload = () => {
        sprites[key] = img;
        resolve();
      };
      img.onerror = () => {
        console.error(`Failed to load sprite: ${SPRITE_PATHS[key]}`);
        resolve();
      };
    });
  });

  audioManager.init();
  const targetPromise = loadHumanTargetImages();
  const specialPromise = loadSpecialDotImages();
  return Promise.all([...promises, targetPromise, specialPromise]);
}

// Vector Equality & Wrap-Around Helpers
function vecEqual(a, b) {
  return a.x === b.x && a.y === b.y;
}

function wrapCoord(val, max = CELL_NUMBER) {
  return ((val % max) + max) % max;
}

function wrapDelta(delta, max = CELL_NUMBER) {
  if (delta > max / 2) return delta - max;
  if (delta < -max / 2) return delta + max;
  return delta;
}

// Particle & Visual Effects Engine
class ParticleSystem {
  constructor() {
    this.particles = [];
    this.floatingTexts = [];
    this.wrapRings = [];
  }

  spawnFruitBurst(x, y, theme) {
    if (!juiceEnabled) return;
    let colors = ['#ff3344', '#ff6677', '#ffcc00', '#76db2e', '#ffffff'];
    if (theme === 'nokia') {
      colors = ['#1a2404', '#2a3806', '#4a630a'];
    } else if (theme === 'neon') {
      colors = ['#ff007f', '#00ffcc', '#ffffff', '#ff00aa', '#00f0ff'];
    }

    for (let i = 0; i < 24; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 2 + Math.random() * 5.5;
      this.particles.push({
        x: x + CELL_SIZE / 2,
        y: y + CELL_SIZE / 2,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.2,
        size: 3 + Math.random() * 5,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        decay: 0.02 + Math.random() * 0.02,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.3
      });
    }
  }

  spawnSpecialBurst(x, y) {
    if (!juiceEnabled) return;
    const colors = ['#ffd700', '#ffea38', '#ff007f', '#00ffcc', '#ffffff', '#ff9900'];
    for (let i = 0; i < 36; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 7.5;
      this.particles.push({
        x: x + CELL_SIZE / 2,
        y: y + CELL_SIZE / 2,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.6,
        size: 4 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        decay: 0.014 + Math.random() * 0.016,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.35
      });
    }
  }

  spawnSpecialExpireEffect(x, y) {
    if (!juiceEnabled) return;
    const colors = ['rgba(230, 230, 230, 0.7)', 'rgba(255, 215, 0, 0.6)', 'rgba(180, 180, 180, 0.5)'];
    for (let i = 0; i < 18; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 1 + Math.random() * 3.5;
      this.particles.push({
        x: x + CELL_SIZE / 2,
        y: y + CELL_SIZE / 2,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.6,
        size: 3 + Math.random() * 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 0.8,
        decay: 0.03 + Math.random() * 0.03,
        rotation: 0,
        vRot: 0
      });
    }
  }

  spawnFloatingText(text, x, y) {
    if (!juiceEnabled) return;
    this.floatingTexts.push({
      text,
      x: x + CELL_SIZE / 2,
      y: y + CELL_SIZE * 0.25,
      vy: -2.2,
      alpha: 1,
      scale: 1.4,
      decay: 0.022
    });
  }

  spawnConfetti() {
    if (!juiceEnabled) return;
    const colors = ['#ff2a6d', '#05d9e8', '#ffdb15', '#01ff89', '#ff9900', '#ffffff'];
    for (let i = 0; i < 70; i++) {
      this.particles.push({
        x: Math.random() * CANVAS_WIDTH,
        y: -10 - Math.random() * 30,
        vx: (Math.random() - 0.5) * 4,
        vy: 2.5 + Math.random() * 4.5,
        size: 5 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
        decay: 0.007 + Math.random() * 0.008,
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.25
      });
    }
  }

  spawnWrapRing(x, y) {
    if (!juiceEnabled) return;
    this.wrapRings.push({
      x: x * CELL_SIZE + CELL_SIZE / 2,
      y: y * CELL_SIZE + CELL_SIZE / 2,
      radius: 8,
      maxRadius: 36,
      alpha: 0.85
    });
  }

  update() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.12;
      p.vx *= 0.98;
      p.rotation += p.vRot;
      p.alpha -= p.decay;
      if (p.alpha <= 0) {
        this.particles.splice(i, 1);
      }
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y += ft.vy;
      ft.vy *= 0.96;
      ft.alpha -= ft.decay;
      if (ft.scale > 1) ft.scale -= 0.025;
      if (ft.alpha <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }

    for (let i = this.wrapRings.length - 1; i >= 0; i--) {
      const r = this.wrapRings[i];
      r.radius += 1.8;
      r.alpha -= 0.04;
      if (r.alpha <= 0 || r.radius >= r.maxRadius) {
        this.wrapRings.splice(i, 1);
      }
    }
  }

  draw(ctx, theme) {
    for (const r of this.wrapRings) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.lineWidth = 3;
      ctx.strokeStyle = theme === 'neon' ? `rgba(0, 255, 204, ${r.alpha})` : `rgba(255, 255, 255, ${r.alpha})`;
      ctx.stroke();
      ctx.restore();
    }

    for (const p of this.particles) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    }

    for (const ft of this.floatingTexts) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, ft.alpha);
      ctx.font = `bold ${Math.round(24 * ft.scale)}px PoetsenOne, -apple-system, "Kohinoor Bangla", "Bangla Sangam MN", "Noto Sans Bengali", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 4;
      ctx.strokeStyle = theme === 'neon' ? '#180d36' : '#2c3d0b';
      ctx.fillStyle = theme === 'neon' ? '#00ffff' : '#ffea38';
      ctx.strokeText(ft.text, ft.x, ft.y);
      ctx.fillText(ft.text, ft.x, ft.y);
      ctx.restore();
    }
  }
}

// Snake Class
class Snake {
  constructor() {
    this.reset();
  }

  reset() {
    this.body = [
      { x: 5, y: 8 },
      { x: 4, y: 8 },
      { x: 3, y: 8 }
    ];
    this.direction = { ...DIR_NONE };
    this.new_block = false;
    this.head = sprites.head_right;
    this.tail = sprites.tail_left;

    this.bulges = [];
    this.tongueTimer = 0;
    this.isFlickingTongue = false;
  }

  updateHeadGraphics() {
    const headRelation = {
      x: wrapDelta(this.body[1].x - this.body[0].x, CELL_NUMBER),
      y: wrapDelta(this.body[1].y - this.body[0].y, CELL_NUMBER)
    };

    if (headRelation.x === 1 && headRelation.y === 0) this.head = sprites.head_left;
    else if (headRelation.x === -1 && headRelation.y === 0) this.head = sprites.head_right;
    else if (headRelation.x === 0 && headRelation.y === 1) this.head = sprites.head_up;
    else if (headRelation.x === 0 && headRelation.y === -1) this.head = sprites.head_down;
  }

  updateTailGraphics() {
    const tailRelation = {
      x: wrapDelta(this.body[this.body.length - 2].x - this.body[this.body.length - 1].x, CELL_NUMBER),
      y: wrapDelta(this.body[this.body.length - 2].y - this.body[this.body.length - 1].y, CELL_NUMBER)
    };

    if (tailRelation.x === 1 && tailRelation.y === 0) this.tail = sprites.tail_left;
    else if (tailRelation.x === -1 && tailRelation.y === 0) this.tail = sprites.tail_right;
    else if (tailRelation.x === 0 && tailRelation.y === 1) this.tail = sprites.tail_up;
    else if (tailRelation.x === 0 && tailRelation.y === -1) this.tail = sprites.tail_down;
  }

  draw(ctx, theme, now) {
    this.updateHeadGraphics();
    this.updateTailGraphics();

    // 1. Drop shadows
    if (theme === 'garden') {
      ctx.save();
      ctx.fillStyle = 'rgba(25, 45, 10, 0.22)';
      for (const block of this.body) {
        ctx.beginPath();
        ctx.ellipse(
          block.x * CELL_SIZE + CELL_SIZE / 2 + 2,
          block.y * CELL_SIZE + CELL_SIZE / 2 + 4,
          CELL_SIZE * 0.44,
          CELL_SIZE * 0.38,
          0,
          0,
          Math.PI * 2
        );
        ctx.fill();
      }
      ctx.restore();
    } else if (theme === 'neon') {
      ctx.save();
      ctx.shadowColor = '#00ffcc';
      ctx.shadowBlur = 12;
      ctx.restore();
    }

    // 2. Snake segments
    for (let index = 0; index < this.body.length; index++) {
      const block = this.body[index];
      const x_pos = block.x * CELL_SIZE;
      const y_pos = block.y * CELL_SIZE;

      const hasBulge = this.bulges.includes(index);
      ctx.save();
      if (hasBulge) {
        ctx.translate(x_pos + CELL_SIZE / 2, y_pos + CELL_SIZE / 2);
        ctx.scale(1.22, 1.22);
        ctx.translate(-(x_pos + CELL_SIZE / 2), -(y_pos + CELL_SIZE / 2));
      }

      if (theme === 'nokia') {
        ctx.fillStyle = '#1c2405';
        ctx.fillRect(x_pos + 3, y_pos + 3, CELL_SIZE - 6, CELL_SIZE - 6);
        ctx.fillStyle = '#32400a';
        ctx.fillRect(x_pos + 9, y_pos + 9, CELL_SIZE - 18, CELL_SIZE - 18);
        if (index === 0) {
          ctx.fillStyle = '#839818';
          ctx.fillRect(x_pos + 12, y_pos + 12, 6, 6);
          ctx.fillRect(x_pos + CELL_SIZE - 18, y_pos + 12, 6, 6);
        }
      } else if (theme === 'neon') {
        ctx.shadowColor = index === 0 ? '#ff00aa' : '#00ffcc';
        ctx.shadowBlur = 12;
        ctx.fillStyle = index === 0 ? '#ff007f' : '#00e5ff';
        ctx.beginPath();
        ctx.roundRect(x_pos + 4, y_pos + 4, CELL_SIZE - 8, CELL_SIZE - 8, 12);
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      } else {
        let drawnSprite = false;
        if (index === 0) {
          if (isImageReady(this.head)) {
            ctx.drawImage(this.head, x_pos, y_pos, CELL_SIZE, CELL_SIZE);
            drawnSprite = true;
          }
        } else if (index === this.body.length - 1) {
          if (isImageReady(this.tail)) {
            ctx.drawImage(this.tail, x_pos, y_pos, CELL_SIZE, CELL_SIZE);
            drawnSprite = true;
          }
        } else {
          const previous_block = {
            x: wrapDelta(this.body[index + 1].x - block.x, CELL_NUMBER),
            y: wrapDelta(this.body[index + 1].y - block.y, CELL_NUMBER)
          };
          const next_block = {
            x: wrapDelta(this.body[index - 1].x - block.x, CELL_NUMBER),
            y: wrapDelta(this.body[index - 1].y - block.y, CELL_NUMBER)
          };

          let bodySprite = null;
          if (previous_block.x === next_block.x) {
            bodySprite = sprites.body_vertical;
          } else if (previous_block.y === next_block.y) {
            bodySprite = sprites.body_horizontal;
          } else if (
            (previous_block.x === -1 && next_block.y === -1) ||
            (previous_block.y === -1 && next_block.x === -1)
          ) {
            bodySprite = sprites.body_tl;
          } else if (
            (previous_block.x === -1 && next_block.y === 1) ||
            (previous_block.y === 1 && next_block.x === -1)
          ) {
            bodySprite = sprites.body_bl;
          } else if (
            (previous_block.x === 1 && next_block.y === -1) ||
            (previous_block.y === -1 && next_block.x === 1)
          ) {
            bodySprite = sprites.body_tr;
          } else if (
            (previous_block.x === 1 && next_block.y === 1) ||
            (previous_block.y === 1 && next_block.x === 1)
          ) {
            bodySprite = sprites.body_br;
          }

          if (isImageReady(bodySprite)) {
            ctx.drawImage(bodySprite, x_pos, y_pos, CELL_SIZE, CELL_SIZE);
            drawnSprite = true;
          }
        }

        if (!drawnSprite) {
          this.drawFallbackSegment(ctx, x_pos, y_pos, index);
        }
      }
      ctx.restore();
    }

    // 3. Snake Tongue Flick Animation
    if (this.isFlickingTongue && theme !== 'nokia') {
      const head = this.body[0];
      const hx = head.x * CELL_SIZE + CELL_SIZE / 2;
      const hy = head.y * CELL_SIZE + CELL_SIZE / 2;
      const dir = this.direction.x !== 0 || this.direction.y !== 0 ? this.direction : DIR_RIGHT;

      ctx.save();
      ctx.strokeStyle = '#e62424';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';

      const reach = 28;
      const tipX = hx + dir.x * (CELL_SIZE / 2 + reach);
      const tipY = hy + dir.y * (CELL_SIZE / 2 + reach);
      const startX = hx + dir.x * (CELL_SIZE / 2 - 2);
      const startY = hy + dir.y * (CELL_SIZE / 2 - 2);

      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(tipX, tipY);
      ctx.stroke();

      const perpX = -dir.y * 6;
      const perpY = dir.x * 6;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(tipX + dir.x * 5 + perpX, tipY + dir.y * 5 + perpY);
      ctx.moveTo(tipX, tipY);
      ctx.lineTo(tipX + dir.x * 5 - perpX, tipY + dir.y * 5 - perpY);
      ctx.stroke();
      ctx.restore();
    }
  }

  move() {
    if (this.direction.x === 0 && this.direction.y === 0) return;

    for (let i = 0; i < this.bulges.length; i++) {
      this.bulges[i]++;
    }
    this.bulges = this.bulges.filter((idx) => idx < this.body.length);

    this.tongueTimer++;
    if (this.tongueTimer > 18) {
      this.isFlickingTongue = true;
      if (this.tongueTimer > 21) {
        this.isFlickingTongue = false;
        this.tongueTimer = 0;
      }
    }

    const nextRawX = this.body[0].x + this.direction.x;
    const nextRawY = this.body[0].y + this.direction.y;

    const newHead = {
      x: wrapCoord(nextRawX, CELL_NUMBER),
      y: wrapCoord(nextRawY, CELL_NUMBER)
    };

    if (this.new_block) {
      this.body.unshift(newHead);
      this.new_block = false;
    } else {
      this.body.pop();
      this.body.unshift(newHead);
    }
  }

  addBlock() {
    this.new_block = true;
    this.bulges.push(0);
  }

  /** Draw vector snake segment while PNG sprites are loading or unavailable. */
  drawFallbackSegment(ctx, x_pos, y_pos, index) {
    const pad = index === this.body.length - 1 ? 10 : 4;
    const radius = index === 0 ? 18 : 14;
    ctx.fillStyle = index === 0 ? '#4d73f8' : '#5f87ff';
    ctx.beginPath();
    ctx.roundRect(x_pos + pad, y_pos + pad, CELL_SIZE - pad * 2, CELL_SIZE - pad * 2, radius);
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#334fb8';
    ctx.stroke();

    if (index === 0) {
      const dir = this.direction.x !== 0 || this.direction.y !== 0 ? this.direction : DIR_RIGHT;
      const cx = x_pos + CELL_SIZE / 2 + dir.x * 10;
      const cy = y_pos + CELL_SIZE / 2 + dir.y * 10;
      const perpX = -dir.y * 11;
      const perpY = dir.x * 11;

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx + perpX, cy + perpY, 6, 0, Math.PI * 2);
      ctx.arc(cx - perpX, cy - perpY, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1b2440';
      ctx.beginPath();
      ctx.arc(cx + perpX + dir.x * 2, cy + perpY + dir.y * 2, 3, 0, Math.PI * 2);
      ctx.arc(cx - perpX + dir.x * 2, cy - perpY + dir.y * 2, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Fruit Class - Supports Custom Uploaded Human Photos & Default Themes!
class Fruit {
  constructor() {
    this.pos = { x: 0, y: 0 };
    this.currentImage = null;
    this.randomize();
  }

  assignRandomImage() {
    if (targetImageElements.length > 0) {
      const idx = Math.floor(Math.random() * targetImageElements.length);
      this.currentImage = targetImageElements[idx];
    } else {
      this.currentImage = null;
    }
  }

  randomize(snakeBody = [], specialDotPos = null) {
    let valid = false;
    let attempts = 0;
    while (!valid && attempts < 1000) {
      attempts++;
      this.pos = {
        x: Math.floor(Math.random() * CELL_NUMBER),
        y: Math.floor(Math.random() * CELL_NUMBER)
      };
      const onSnake = snakeBody.some((b) => vecEqual(b, this.pos));
      const onSpecial = specialDotPos && vecEqual(specialDotPos, this.pos);
      valid = !onSnake && !onSpecial;
    }

    // Select random custom human photo if uploaded, otherwise use default
    this.assignRandomImage();
  }

  draw(ctx, theme, now) {
    const px = this.pos.x * CELL_SIZE;
    const py = this.pos.y * CELL_SIZE;

    const bounceOffset = Math.sin(now * 0.005) * 2.5;
    const pulseScale = 1 + Math.sin(now * 0.006) * 0.07;

    ctx.save();
    ctx.translate(px + CELL_SIZE / 2, py + CELL_SIZE / 2 + bounceOffset);
    ctx.scale(pulseScale, pulseScale);

    // CUSTOM HUMAN PHOTO RENDERING
    if (this.currentImage && this.currentImage.complete && this.currentImage.naturalWidth > 0) {
      // 1. Soft ground drop shadow (scaled for prominent target photo)
      ctx.save();
      ctx.scale(1 / pulseScale, 1 / pulseScale);
      ctx.fillStyle = 'rgba(25, 45, 10, 0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 33 - bounceOffset, 30, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // 2. Ambient radial glow
      const glowGrad = ctx.createRadialGradient(0, 0, 20, 0, 0, 52);
      glowGrad.addColorStop(0, theme === 'neon' ? 'rgba(0, 255, 204, 0.6)' : 'rgba(255, 225, 90, 0.6)');
      glowGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(0, 0, 52, 0, Math.PI * 2);
      ctx.fill();

      // 3. Draw circular human avatar badge (enlarged to 68px diameter)
      const radius = 34;
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.clip();
      const img = this.currentImage;
      const nw = img.naturalWidth || img.width;
      const nh = img.naturalHeight || img.height;
      const minDim = Math.min(nw, nh);
      const sx = (nw - minDim) / 2;
      const sy = (nh - minDim) / 2;
      ctx.drawImage(img, sx, sy, minDim, minDim, -radius, -radius, radius * 2, radius * 2);
      ctx.restore();

      // 4. Stylish avatar ring border
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.lineWidth = 4;
      if (theme === 'nokia') {
        ctx.strokeStyle = '#1c2405';
      } else if (theme === 'neon') {
        ctx.strokeStyle = '#00ffcc';
        ctx.shadowColor = '#00ffcc';
        ctx.shadowBlur = 16;
      } else {
        ctx.strokeStyle = '#ffd700'; // Rich golden border
        ctx.shadowColor = 'rgba(255, 215, 0, 0.7)';
        ctx.shadowBlur = 12;
      }
      ctx.stroke();

      // 5. Star twinkle sparkle
      const twinkle = Math.sin(now * 0.008);
      if (twinkle > 0.4) {
        ctx.fillStyle = `rgba(255, 255, 255, ${(twinkle - 0.4) * 1.8})`;
        ctx.beginPath();
        ctx.arc(-15, -15, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (theme === 'nokia') {
      ctx.fillStyle = '#1c2405';
      ctx.fillRect(-30, -30, 60, 60);
      ctx.fillStyle = '#9db324';
      ctx.fillRect(-14, -14, 28, 28);
    } else if (theme === 'neon') {
      ctx.shadowColor = '#ff00aa';
      ctx.shadowBlur = 22;
      ctx.fillStyle = '#ff007f';
      ctx.beginPath();
      ctx.arc(0, 0, 31, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();

      ctx.fillStyle = '#00ffcc';
      ctx.beginPath();
      ctx.ellipse(7, -26, 7, 14, Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.save();
      ctx.scale(1 / pulseScale, 1 / pulseScale);
      ctx.fillStyle = 'rgba(25, 45, 10, 0.3)';
      ctx.beginPath();
      ctx.ellipse(0, 30 - bounceOffset, 28, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const grad = ctx.createRadialGradient(0, 0, 16, 0, 0, 44);
      grad.addColorStop(0, 'rgba(255, 255, 200, 0.4)');
      grad.addColorStop(1, 'rgba(255, 255, 200, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 44, 0, Math.PI * 2);
      ctx.fill();

      if (isImageReady(sprites.apple)) {
        ctx.drawImage(sprites.apple, -34, -34, 68, 68);
      } else {
        ctx.fillStyle = '#e63333';
        ctx.beginPath();
        ctx.arc(0, 2, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#991b1b';
        ctx.stroke();

        ctx.fillStyle = '#5bb82f';
        ctx.beginPath();
        ctx.ellipse(6, -24, 6, 12, Math.PI / 4, 0, Math.PI * 2);
        ctx.fill();
      }

      const twinkle = Math.sin(now * 0.008);
      if (twinkle > 0.4) {
        ctx.fillStyle = `rgba(255, 255, 255, ${(twinkle - 0.4) * 1.5})`;
        ctx.beginPath();
        ctx.arc(-12, -12, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

// =============================================================================
// ⭐ SpecialDot Class - Classic Nokia Bonus Creature / Dot with Countdown Timer
// Displays image from the special_dot/ directory, stays for 9 seconds with
// an animated circular progress ring, and awards +5 bonus points!
// =============================================================================
class SpecialDot {
  constructor() {
    this.pos = { x: -1, y: -1 };
    this.active = false;
    this.currentImage = null;
    this.spawnTime = 0;
    this.duration = 9000; // 9 seconds lifetime
    this.remainingRatio = 1;
    this.points = 5; // 5 bonus points
    this.lastNow = 0;
  }

  spawn(snakeBody = [], regularFruitPos = null) {
    let valid = false;
    let attempts = 0;
    while (!valid && attempts < 1000) {
      attempts++;
      this.pos = {
        x: Math.floor(Math.random() * CELL_NUMBER),
        y: Math.floor(Math.random() * CELL_NUMBER)
      };
      const onSnake = snakeBody.some((b) => vecEqual(b, this.pos));
      const onFruit = regularFruitPos && vecEqual(regularFruitPos, this.pos);
      valid = !onSnake && !onFruit;
    }

    if (specialDotImageElements.length > 0) {
      const idx = Math.floor(Math.random() * specialDotImageElements.length);
      this.currentImage = specialDotImageElements[idx];
    } else {
      this.currentImage = null;
    }

    this.active = true;
    this.spawnTime = performance.now();
    this.lastNow = performance.now();
    this.remainingRatio = 1;
  }

  update(now, isPaused = false) {
    if (!this.active) return false;
    if (isPaused) {
      if (this.lastNow > 0) {
        this.spawnTime += (now - this.lastNow);
      }
      this.lastNow = now;
      return false;
    }
    this.lastNow = now;

    const elapsed = now - this.spawnTime;
    this.remainingRatio = Math.max(0, 1 - elapsed / this.duration);

    if (this.remainingRatio <= 0) {
      this.active = false;
      return true; // Expired!
    }
    return false;
  }

  reset() {
    this.active = false;
    this.pos = { x: -1, y: -1 };
    this.remainingRatio = 0;
  }

  draw(ctx, theme, now) {
    if (!this.active) return;

    const px = this.pos.x * CELL_SIZE;
    const py = this.pos.y * CELL_SIZE;

    const bounceOffset = Math.sin(now * 0.008) * 3.5;
    const pulseScale = 1 + Math.sin(now * 0.01) * 0.08;

    ctx.save();
    ctx.translate(px + CELL_SIZE / 2, py + CELL_SIZE / 2 + bounceOffset);
    ctx.scale(pulseScale, pulseScale);

    // 1. Ground Drop Shadow
    ctx.save();
    ctx.scale(1 / pulseScale, 1 / pulseScale);
    ctx.fillStyle = 'rgba(20, 30, 8, 0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 34 - bounceOffset, 32, 14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Cosmic / Golden Pulsing Outer Glow
    const glowGrad = ctx.createRadialGradient(0, 0, 20, 0, 0, 56);
    if (theme === 'neon') {
      glowGrad.addColorStop(0, 'rgba(255, 0, 128, 0.75)');
      glowGrad.addColorStop(0.5, 'rgba(0, 255, 204, 0.45)');
    } else if (theme === 'nokia') {
      glowGrad.addColorStop(0, 'rgba(157, 179, 36, 0.7)');
      glowGrad.addColorStop(0.7, 'rgba(74, 99, 10, 0.3)');
    } else {
      glowGrad.addColorStop(0, 'rgba(255, 215, 0, 0.8)');
      glowGrad.addColorStop(0.5, 'rgba(255, 140, 0, 0.45)');
    }
    glowGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glowGrad;
    ctx.beginPath();
    ctx.arc(0, 0, 56, 0, Math.PI * 2);
    ctx.fill();

    const radius = 34;

    // 3. Render Special Dot Avatar Image from special_dot/ folder
    if (this.currentImage && this.currentImage.complete && this.currentImage.naturalWidth > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.clip();
      const img = this.currentImage;
      const nw = img.naturalWidth || img.width;
      const nh = img.naturalHeight || img.height;
      const minDim = Math.min(nw, nh);
      const sx = (nw - minDim) / 2;
      const sy = (nh - minDim) / 2;
      ctx.drawImage(img, sx, sy, minDim, minDim, -radius, -radius, radius * 2, radius * 2);
      ctx.restore();
    } else {
      // High-contrast fallback
      ctx.fillStyle = theme === 'nokia' ? '#1c2405' : '#ffd700';
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Base Border Ring
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.lineWidth = 4;
    ctx.strokeStyle = theme === 'nokia' ? '#1c2405' : 'rgba(255, 255, 255, 0.85)';
    ctx.stroke();

    // 5. Dynamic Countdown Progress Ring (shrinks as timer counts down)
    const startAngle = -Math.PI / 2;
    const endAngle = startAngle + Math.PI * 2 * this.remainingRatio;
    ctx.beginPath();
    ctx.arc(0, 0, radius + 4, startAngle, endAngle);
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';

    const isUrgent = this.remainingRatio < 0.35;
    if (isUrgent) {
      // Rapid flash when time is running out!
      const flash = Math.sin(now * 0.02) > 0;
      ctx.strokeStyle = flash ? '#ff2233' : '#ffea38';
      ctx.shadowColor = '#ff2233';
      ctx.shadowBlur = 14;
    } else {
      ctx.strokeStyle = theme === 'neon' ? '#00ffcc' : '#ffd700';
      ctx.shadowColor = '#ffd700';
      ctx.shadowBlur = 10;
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // 6. Orbiting Sparkles
    for (let i = 0; i < 3; i++) {
      const angle = now * 0.0035 + i * (Math.PI * 2 / 3);
      const orbitR = radius + 8;
      const ox = Math.cos(angle) * orbitR;
      const oy = Math.sin(angle) * orbitR;
      ctx.fillStyle = theme === 'nokia' ? '#1c2405' : '#ffffff';
      ctx.beginPath();
      ctx.arc(ox, oy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Mini "+5" Bonus Badge floating overhead
    ctx.save();
    ctx.font = 'bold 15px PoetsenOne, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = theme === 'nokia' ? '#1c2405' : '#ffd700';
    ctx.strokeStyle = theme === 'nokia' ? '#839818' : '#1b2710';
    ctx.lineWidth = 3.5;
    ctx.strokeText('+5', 0, -radius - 12);
    ctx.fillText('+5', 0, -radius - 12);
    ctx.restore();

    ctx.restore();
  }
}

// Main Game Controller
class GameController {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.snake = new Snake();
    this.fruit = new Fruit();
    this.fruit.randomize(this.snake.body);

    this.specialDot = new SpecialDot();
    this.bonusScore = 0;
    this.dotsSinceSpecial = 0;
    this.targetDotsForSpecial = Math.floor(Math.random() * 3) + 4; // 4 to 6 dots
    this.lastSpecialDotTime = performance.now();
    this.specialDotSpawnInterval = 18000 + Math.random() * 7000; // 18-25 seconds

    this.particles = new ParticleSystem();

    this.state = 'IDLE';
    this.inputQueue = [];
    this.lastTickTime = performance.now();

    this.shakeIntensity = 0;
    this.shakeDuration = 0;
    this.shakeStartTime = 0;

    // UI elements
    this.currentScoreEl = document.getElementById('currentScore');
    this.highScoreEl = document.getElementById('highScore');
    this.startOverlay = document.getElementById('startOverlay');
    this.pauseOverlay = document.getElementById('pauseOverlay');
    this.gameOverOverlay = document.getElementById('gameOverOverlay');
    this.finalScoreEl = document.getElementById('finalScore');
    this.finalHighScoreEl = document.getElementById('finalHighScore');
    this.newRecordNotice = document.getElementById('newRecordNotice');
    this.pauseIcon = document.getElementById('pauseIcon');
    this.soundIcon = document.getElementById('soundIcon');

    this.highScoreEl.textContent = highScore;
    this.updateSoundIcon();
    this.applyTheme(activeTheme);
    this.bindEvents();

    this.loop = this.loop.bind(this);
    requestAnimationFrame(this.loop);
  }

  applyTheme(theme) {
    activeTheme = theme;
    localStorage.setItem(STORAGE_PREFIX + 'theme', theme);
    document.body.setAttribute('data-theme', theme);

    document.querySelectorAll('.theme-opt').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-theme') === theme);
    });
  }

  triggerShake(intensity = 5, duration = 140) {
    if (!shakeEnabled) return;
    this.shakeIntensity = intensity;
    this.shakeDuration = duration;
    this.shakeStartTime = performance.now();
  }

  start() {
    this.state = 'RUNNING';
    this.hideAllOverlays();
    this.pauseIcon.textContent = '⏸';
    audioManager.resume();

    if (this.snake.direction.x === 0 && this.snake.direction.y === 0) {
      this.snake.direction = { ...DIR_RIGHT };
    }
    this.inputQueue = [];
    this.lastTickTime = performance.now();
  }

  pause() {
    if (this.state !== 'RUNNING') return;
    this.state = 'PAUSED';
    this.pauseOverlay.classList.add('active');
    this.pauseIcon.textContent = '▶';
  }

  resume() {
    if (this.state !== 'PAUSED') return;
    this.state = 'RUNNING';
    this.pauseOverlay.classList.remove('active');
    this.pauseIcon.textContent = '⏸';
    this.lastTickTime = performance.now();
  }

  togglePause() {
    if (this.state === 'RUNNING') {
      this.pause();
    } else if (this.state === 'PAUSED') {
      this.resume();
    }
  }

  getScore() {
    return Math.max(0, this.snake.body.length - 3) + this.bonusScore;
  }

  restart() {
    this.snake.reset();
    this.bonusScore = 0;
    this.dotsSinceSpecial = 0;
    this.targetDotsForSpecial = Math.floor(Math.random() * 3) + 4;
    this.lastSpecialDotTime = performance.now();
    this.specialDotSpawnInterval = 18000 + Math.random() * 7000;
    this.specialDot.reset();
    this.fruit.randomize(this.snake.body);
    this.inputQueue = [];
    this.particles = new ParticleSystem();
    this.updateScoreDisplay();
    this.start();
  }

  checkSpecialDotSpawn(now) {
    if (this.state !== 'RUNNING') return;
    if (this.specialDot.active) return;

    const timeElapsed = now - this.lastSpecialDotTime;
    const reachedDotCount = this.dotsSinceSpecial >= this.targetDotsForSpecial;
    const reachedTime = timeElapsed >= this.specialDotSpawnInterval;

    if (reachedDotCount || reachedTime) {
      this.specialDot.spawn(this.snake.body, this.fruit.pos);
      this.particles.spawnWrapRing(this.specialDot.pos.x, this.specialDot.pos.y);
      this.dotsSinceSpecial = 0;
      this.targetDotsForSpecial = Math.floor(Math.random() * 3) + 4;
      this.lastSpecialDotTime = now;
      this.specialDotSpawnInterval = 18000 + Math.random() * 7000;
    }
  }

  setSpeed(speedMs) {
    currentSpeed = speedMs;
    localStorage.setItem(STORAGE_PREFIX + 'speed', speedMs);
  }

  hideAllOverlays() {
    if (this.startOverlay) this.startOverlay.classList.remove('active');
    if (this.pauseOverlay) this.pauseOverlay.classList.remove('active');
    if (this.gameOverOverlay) this.gameOverOverlay.classList.remove('active');
  }

  queueDirection(dir) {
    audioManager.resume();
    if (this.state === 'IDLE') {
      this.snake.direction = dir.x === -1 && dir.y === 0 ? { ...DIR_RIGHT } : { ...dir };
      this.start();
      vibrate(15);
      return;
    }

    if (this.state === 'GAMEOVER') {
      this.restart();
      if (!(dir.x === -1 && dir.y === 0)) {
        this.snake.direction = { ...dir };
      }
      vibrate(15);
      return;
    }

    if (this.state === 'PAUSED') {
      this.resume();
    }

    if (this.inputQueue.length >= 2) return;

    const lastDir = this.inputQueue.length > 0 
      ? this.inputQueue[this.inputQueue.length - 1] 
      : this.snake.direction;

    if (dir.x !== 0 && dir.x === -lastDir.x) return;
    if (dir.y !== 0 && dir.y === -lastDir.y) return;
    if (dir.x === lastDir.x && dir.y === lastDir.y) return;

    this.inputQueue.push(dir);
    vibrate(12);
  }

  tick() {
    if (this.state !== 'RUNNING') return;

    if (this.inputQueue.length > 0) {
      this.snake.direction = this.inputQueue.shift();
    }

    const head = this.snake.body[0];
    const nextX = head.x + this.snake.direction.x;
    const nextY = head.y + this.snake.direction.y;
    if (nextX < 0 || nextX >= CELL_NUMBER || nextY < 0 || nextY >= CELL_NUMBER) {
      this.particles.spawnWrapRing(head.x, head.y);
    }

    this.snake.move();
    this.checkCollision();
    this.checkFail();
  }

  checkCollision() {
    const head = this.snake.body[0];

    // Special Dot collision (Classic Nokia Bonus Item)
    if (this.specialDot.active && vecEqual(this.specialDot.pos, head)) {
      const eatX = this.specialDot.pos.x * CELL_SIZE;
      const eatY = this.specialDot.pos.y * CELL_SIZE;

      this.bonusScore += this.specialDot.points;
      this.snake.addBlock();
      audioManager.playSpecialBonusSound();
      vibrate([40, 40, 80]);

      this.particles.spawnSpecialBurst(eatX, eatY);
      this.particles.spawnFloatingText('+5 BONUS!', eatX, eatY);
      this.triggerShake(7, 200);

      this.specialDot.reset();
      this.lastSpecialDotTime = performance.now();
      this.dotsSinceSpecial = 0;
      this.targetDotsForSpecial = Math.floor(Math.random() * 3) + 4;
      this.specialDotSpawnInterval = 18000 + Math.random() * 7000;

      this.updateScoreDisplay();
    }

    if (vecEqual(this.fruit.pos, head)) {
      const eatX = this.fruit.pos.x * CELL_SIZE;
      const eatY = this.fruit.pos.y * CELL_SIZE;

      this.dotsSinceSpecial++;
      this.particles.spawnFruitBurst(eatX, eatY, activeTheme);
      this.particles.spawnFloatingText('+1', eatX, eatY);
      this.triggerShake(4.5, 130);

      this.fruit.randomize(this.snake.body, this.specialDot.active ? this.specialDot.pos : null);
      this.snake.addBlock();
      audioManager.playEatSound();
      vibrate(35);
      this.updateScoreDisplay();
    }

    for (let i = 1; i < this.snake.body.length; i++) {
      if (vecEqual(this.snake.body[i], this.fruit.pos)) {
        this.fruit.randomize(this.snake.body, this.specialDot.active ? this.specialDot.pos : null);
      }
      if (this.specialDot.active && vecEqual(this.snake.body[i], this.specialDot.pos)) {
        this.specialDot.spawn(this.snake.body, this.fruit.pos);
      }
    }
  }

  checkFail() {
    const head = this.snake.body[0];

    for (let i = 1; i < this.snake.body.length; i++) {
      if (vecEqual(this.snake.body[i], head)) {
        this.gameOver();
        return;
      }
    }
  }

  gameOver() {
    this.state = 'GAMEOVER';
    this.specialDot.reset();
    this.triggerShake(9, 280);
    vibrate([80, 50, 100]);
    audioManager.playGameOverSound();

    if (this.snake.body && this.snake.body.length > 0) {
      const head = this.snake.body[0];
      this.particles.spawnFloatingText('চুদলিংপং', head.x * CELL_SIZE, head.y * CELL_SIZE);
    }

    const score = this.getScore();
    const isNewHigh = score > highScore;
    if (isNewHigh) {
      highScore = score;
      localStorage.setItem(STORAGE_PREFIX + 'highscore', highScore);
      this.highScoreEl.textContent = highScore;
      this.particles.spawnConfetti();
    }

    this.finalScoreEl.textContent = score;
    this.finalHighScoreEl.textContent = highScore;
    this.newRecordNotice.style.display = isNewHigh && score > 0 ? 'block' : 'none';
    this.gameOverOverlay.classList.add('active');
  }

  updateScoreDisplay() {
    const score = this.getScore();
    this.currentScoreEl.textContent = score;
  }

  drawBoard(now) {
    if (activeTheme === 'nokia') {
      this.ctx.fillStyle = '#9db324';
      this.ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      this.ctx.fillStyle = 'rgba(28, 36, 5, 0.08)';
      for (let x = 0; x < CANVAS_WIDTH; x += 8) {
        for (let y = 0; y < CANVAS_HEIGHT; y += 8) {
          this.ctx.fillRect(x, y, 2, 2);
        }
      }
      return;
    }

    if (activeTheme === 'neon') {
      this.ctx.fillStyle = '#0f0a21';
      this.ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      this.ctx.strokeStyle = 'rgba(0, 255, 204, 0.12)';
      this.ctx.lineWidth = 1;
      for (let c = 0; c <= CELL_NUMBER; c++) {
        this.ctx.beginPath();
        this.ctx.moveTo(c * CELL_SIZE, 0);
        this.ctx.lineTo(c * CELL_SIZE, CANVAS_HEIGHT);
        this.ctx.stroke();

        this.ctx.beginPath();
        this.ctx.moveTo(0, c * CELL_SIZE);
        this.ctx.lineTo(CANVAS_WIDTH, c * CELL_SIZE);
        this.ctx.stroke();
      }

      const grad = this.ctx.createRadialGradient(
        CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH * 0.125,
        CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH * 0.56
      );
      grad.addColorStop(0, 'rgba(30, 16, 58, 0)');
      grad.addColorStop(1, 'rgba(5, 3, 12, 0.75)');
      this.ctx.fillStyle = grad;
      this.ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      return;
    }

    this.ctx.fillStyle = '#AFD746';
    this.ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    this.ctx.fillStyle = '#A7D13D';
    for (let row = 0; row < CELL_NUMBER; row++) {
      if (row % 2 === 0) {
        for (let col = 0; col < CELL_NUMBER; col++) {
          if (col % 2 === 0) {
            this.ctx.fillRect(col * CELL_SIZE, row * CELL_SIZE, CELL_SIZE, CELL_SIZE);
          }
        }
      } else {
        for (let col = 0; col < CELL_NUMBER; col++) {
          if (col % 2 !== 0) {
            this.ctx.fillRect(col * CELL_SIZE, row * CELL_SIZE, CELL_SIZE, CELL_SIZE);
          }
        }
      }
    }

    const vigGrad = this.ctx.createRadialGradient(
      CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH * 0.25,
      CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH * 0.65
    );
    vigGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vigGrad.addColorStop(1, 'rgba(15, 28, 6, 0.35)');
    this.ctx.fillStyle = vigGrad;
    this.ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  }

  drawInCanvasScore() {
    const scoreText = this.getScore().toString();

    this.ctx.font = '28px PoetsenOne, -apple-system, sans-serif';
    this.ctx.textBaseline = 'middle';
    this.ctx.textAlign = 'center';

    const scoreX = CELL_SIZE * CELL_NUMBER - 80;
    const scoreY = CELL_SIZE * CELL_NUMBER - 50;

    const textMetrics = this.ctx.measureText(scoreText);
    const textWidth = textMetrics.width;
    const scoreRectLeft = scoreX - textWidth / 2;

    const appleWidth = 48;
    const appleHeight = 48;
    const appleLeft = scoreRectLeft - appleWidth;
    const appleTop = scoreY - appleHeight / 2;

    const bgLeft = appleLeft;
    const bgTop = appleTop;
    const bgWidth = appleWidth + textWidth + 8;
    const bgHeight = appleHeight;

    if (activeTheme === 'nokia') {
      this.ctx.fillStyle = '#839818';
      this.ctx.fillRect(bgLeft, bgTop, bgWidth, bgHeight);
      this.ctx.fillStyle = '#1c2405';
      this.ctx.fillText(scoreText, scoreX, scoreY);
      this.ctx.lineWidth = 2;
      this.ctx.strokeStyle = '#1c2405';
      this.ctx.strokeRect(bgLeft, bgTop, bgWidth, bgHeight);
      return;
    }

    if (activeTheme === 'neon') {
      this.ctx.fillStyle = 'rgba(22, 14, 46, 0.85)';
      this.ctx.fillRect(bgLeft, bgTop, bgWidth, bgHeight);
      this.ctx.fillStyle = '#00ffcc';
      this.ctx.fillText(scoreText, scoreX, scoreY);
      this.ctx.lineWidth = 2;
      this.ctx.strokeStyle = '#00ffcc';
      this.ctx.strokeRect(bgLeft, bgTop, bgWidth, bgHeight);
      return;
    }

    this.ctx.fillStyle = '#A7D13D';
    this.ctx.fillRect(bgLeft, bgTop, bgWidth, bgHeight);

    this.ctx.fillStyle = '#384A0C';
    this.ctx.fillText(scoreText, scoreX, scoreY);

    // If custom human photo active, draw miniature circular avatar in score box
    if (isImageReady(this.fruit.currentImage)) {
      const img = this.fruit.currentImage;
      const nw = img.naturalWidth || img.width;
      const nh = img.naturalHeight || img.height;
      const minDim = Math.min(nw, nh);
      const sx = (nw - minDim) / 2;
      const sy = (nh - minDim) / 2;
      const avatarRadius = 18;
      const avatarCenterX = appleLeft + appleWidth / 2;
      const avatarCenterY = appleTop + appleHeight / 2;
      this.ctx.save();
      this.ctx.beginPath();
      this.ctx.arc(avatarCenterX, avatarCenterY, avatarRadius, 0, Math.PI * 2);
      this.ctx.clip();
      this.ctx.drawImage(img, sx, sy, minDim, minDim, avatarCenterX - avatarRadius, avatarCenterY - avatarRadius, avatarRadius * 2, avatarRadius * 2);
      this.ctx.restore();
      this.ctx.beginPath();
      this.ctx.arc(avatarCenterX, avatarCenterY, avatarRadius, 0, Math.PI * 2);
      this.ctx.lineWidth = 2;
      this.ctx.strokeStyle = '#384A0C';
      this.ctx.stroke();
    } else if (isImageReady(sprites.apple)) {
      this.ctx.drawImage(sprites.apple, appleLeft, appleTop, appleWidth, appleHeight);
    }

    this.ctx.lineWidth = 2;
    this.ctx.strokeStyle = '#384A0C';
    this.ctx.strokeRect(bgLeft, bgTop, bgWidth, bgHeight);
  }

  loop(timestamp) {
    try {
      if (this.state === 'RUNNING') {
        const elapsed = timestamp - this.lastTickTime;
        if (elapsed >= currentSpeed) {
          this.tick();
          this.lastTickTime = timestamp;
        }
      }

      // Special Dot updates & expiry
      if (this.specialDot.active) {
        const expired = this.specialDot.update(timestamp, this.state !== 'RUNNING');
        if (expired) {
          const expX = this.specialDot.pos.x * CELL_SIZE;
          const expY = this.specialDot.pos.y * CELL_SIZE;
          this.particles.spawnSpecialExpireEffect(expX, expY);
          this.lastSpecialDotTime = timestamp;
          this.dotsSinceSpecial = 0;
          this.targetDotsForSpecial = Math.floor(Math.random() * 3) + 4;
          this.specialDotSpawnInterval = 18000 + Math.random() * 7000;
        }
      }
      this.checkSpecialDotSpawn(timestamp);

      this.particles.update();

      this.ctx.save();

      if (this.shakeIntensity > 0) {
        const shakeElapsed = timestamp - this.shakeStartTime;
        if (shakeElapsed < this.shakeDuration) {
          const progress = 1 - shakeElapsed / this.shakeDuration;
          const curIntensity = this.shakeIntensity * progress;
          const dx = (Math.random() - 0.5) * 2 * curIntensity;
          const dy = (Math.random() - 0.5) * 2 * curIntensity;
          this.ctx.translate(dx, dy);
        } else {
          this.shakeIntensity = 0;
        }
      }

      this.drawBoard(timestamp);
      this.fruit.draw(this.ctx, activeTheme, timestamp);
      this.specialDot.draw(this.ctx, activeTheme, timestamp);
      this.snake.draw(this.ctx, activeTheme, timestamp);
      this.particles.draw(this.ctx, activeTheme);
      this.drawInCanvasScore();

      this.ctx.restore();
    } catch (err) {
      console.error('Game loop frame error:', err);
    } finally {
      requestAnimationFrame(this.loop);
    }
  }

  toggleSound() {
    isSoundMuted = !isSoundMuted;
    localStorage.setItem(STORAGE_PREFIX + 'muted', isSoundMuted);
    this.updateSoundIcon();
  }

  updateSoundIcon() {
    this.soundIcon.textContent = isSoundMuted ? '🔇' : '🔊';
  }

  toggleFullscreen() {
    const stage = document.querySelector('.stage-container') || document.documentElement;
    if (!document.fullscreenElement) {
      if (stage.requestFullscreen) {
        stage.requestFullscreen().catch(() => {});
      } else if (stage.webkitRequestFullscreen) {
        stage.webkitRequestFullscreen();
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    }
  }

  bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          this.queueDirection(DIR_UP);
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          this.queueDirection(DIR_DOWN);
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          this.queueDirection(DIR_LEFT);
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          this.queueDirection(DIR_RIGHT);
          break;
        case ' ':
        case 'Enter':
          if (this.state === 'IDLE') {
            this.start();
          } else if (this.state === 'GAMEOVER') {
            this.restart();
          } else {
            this.togglePause();
          }
          break;
        case 'p':
        case 'P':
          this.togglePause();
          break;
        case 'r':
        case 'R':
          this.restart();
          break;
      }
    });

    let touchStartX = 0;
    let touchStartY = 0;
    let touchStartTime = 0;

    this.canvas.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length === 1) {
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
          touchStartTime = Date.now();
        }
      },
      { passive: true }
    );

    this.canvas.addEventListener(
      'touchend',
      (e) => {
        if (e.changedTouches.length === 1) {
          const deltaX = e.changedTouches[0].clientX - touchStartX;
          const deltaY = e.changedTouches[0].clientY - touchStartY;
          const timeElapsed = Date.now() - touchStartTime;

          const absX = Math.abs(deltaX);
          const absY = Math.abs(deltaY);
          const minDistance = 25;

          if (Math.max(absX, absY) > minDistance && timeElapsed < 500) {
            if (absX > absY) {
              if (deltaX > 0) this.queueDirection(DIR_RIGHT);
              else this.queueDirection(DIR_LEFT);
            } else {
              if (deltaY > 0) this.queueDirection(DIR_DOWN);
              else this.queueDirection(DIR_UP);
            }
          } else {
            if (this.state === 'IDLE') {
              this.start();
            } else if (this.state === 'GAMEOVER') {
              this.restart();
            } else if (this.state === 'PAUSED') {
              this.resume();
            }
          }
        }
      },
      { passive: true }
    );

    const bindDpadBtn = (btnId, dir) => {
      const btn = document.getElementById(btnId);
      if (!btn) return;
      const trigger = (e) => {
        e.preventDefault();
        btn.classList.add('pressed');
        this.queueDirection(dir);
        setTimeout(() => btn.classList.remove('pressed'), 120);
      };
      btn.addEventListener('pointerdown', trigger);
    };

    bindDpadBtn('dpadUp', DIR_UP);
    bindDpadBtn('dpadDown', DIR_DOWN);
    bindDpadBtn('dpadLeft', DIR_LEFT);
    bindDpadBtn('dpadRight', DIR_RIGHT);

    const attachButtonAction = (id, handler, useTouchPointerDown = true) => {
      const el = document.getElementById(id);
      if (!el) return;
      let lastPointerTime = 0;
      if (useTouchPointerDown) {
        el.addEventListener('pointerdown', (e) => {
          if (e.pointerType === 'touch' || e.pointerType === 'pen') {
            e.preventDefault();
            lastPointerTime = Date.now();
            handler();
          }
        });
      }
      el.addEventListener('click', (e) => {
        e.preventDefault();
        if (Date.now() - lastPointerTime < 450) return;
        handler();
      });
    };

    attachButtonAction('btnStartGame', () => this.start());
    attachButtonAction('btnResume', () => this.resume());
    attachButtonAction('btnPlayAgain', () => this.restart());
    attachButtonAction('btnRestart', () => this.restart());
    attachButtonAction('btnPause', () => this.togglePause());
    attachButtonAction('btnSound', () => this.toggleSound());
    attachButtonAction('btnFullscreen', () => this.toggleFullscreen(), false);

    const settingsDialog = document.getElementById('settingsDialog');
    const btnSettings = document.getElementById('btnSettings');
    const btnCloseSettings = document.getElementById('btnCloseSettings');
    const chkHaptics = document.getElementById('chkHaptics');
    const chkJuice = document.getElementById('chkJuice');
    const chkShake = document.getElementById('chkShake');
    const chkAlwaysDpad = document.getElementById('chkAlwaysDpad');
    const touchControls = document.getElementById('touchControls');

    chkJuice.checked = juiceEnabled;
    chkJuice.addEventListener('change', (e) => {
      juiceEnabled = e.target.checked;
      localStorage.setItem(STORAGE_PREFIX + 'juice', juiceEnabled);
    });

    chkShake.checked = shakeEnabled;
    chkShake.addEventListener('change', (e) => {
      shakeEnabled = e.target.checked;
      localStorage.setItem(STORAGE_PREFIX + 'shake', shakeEnabled);
    });

    chkHaptics.checked = hapticsEnabled;
    chkHaptics.addEventListener('change', (e) => {
      hapticsEnabled = e.target.checked;
      localStorage.setItem(STORAGE_PREFIX + 'haptics', hapticsEnabled);
    });

    document.querySelectorAll('.theme-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        const theme = btn.getAttribute('data-theme');
        this.applyTheme(theme);
      });
    });

    const isAlwaysDpad = localStorage.getItem(STORAGE_PREFIX + 'always_dpad') === 'true';
    chkAlwaysDpad.checked = isAlwaysDpad;
    if (isAlwaysDpad) {
      touchControls.style.display = 'flex';
    }

    chkAlwaysDpad.addEventListener('change', (e) => {
      localStorage.setItem(STORAGE_PREFIX + 'always_dpad', e.target.checked);
      if (e.target.checked) {
        touchControls.style.display = 'flex';
      } else {
        touchControls.style.display = '';
      }
    });

    const speedButtons = document.querySelectorAll('.speed-opt');
    speedButtons.forEach((btn) => {
      const sp = parseInt(btn.getAttribute('data-speed'), 10);
      if (sp === currentSpeed) {
        speedButtons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
      }
      btn.addEventListener('click', () => {
        speedButtons.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        this.setSpeed(sp);
      });
    });

    btnSettings.addEventListener('click', () => {
      if (this.state === 'RUNNING') this.pause();
      settingsDialog.showModal();
    });

    btnCloseSettings.addEventListener('click', () => {
      settingsDialog.close();
    });

    settingsDialog.addEventListener('click', (e) => {
      const rect = settingsDialog.getBoundingClientRect();
      const isInDialog = (
        rect.top <= e.clientY &&
        e.clientY <= rect.top + rect.height &&
        rect.left <= e.clientX &&
        e.clientX <= rect.left + rect.width
      );
      if (!isInDialog) {
        settingsDialog.close();
      }
    });
  }
}

// Initialise Game immediately so canvas, UI, and buttons respond without delay
function initGameApp() {
  const canvas = document.getElementById('gameCanvas');
  if (!canvas) return;
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;

  // Instantiate GameController immediately to ensure start button and controls work at once
  window.gameInstance = new GameController(canvas);

  // Concurrently load fonts and media assets in background
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.catch(() => {});
  }
  loadAssets().catch((err) => {
    console.warn('Asset loading warning:', err);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initGameApp);
} else {
  initGameApp();
}
