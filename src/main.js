
import AudioSystem from './core/AudioSystem.js';
import SceneManager from './core/SceneManager.js';
import HandDetector from './core/HandDetector.js';
import { translations } from './locales/strings.js'; // Import translations

let audioSystem;
let sceneManager;
let handDetector;

const app = document.getElementById('app');
const videoElement = document.querySelector('.input_video');
const overlay = document.getElementById('overlay');
const startBtn = document.getElementById('start-btn');
const uiControls = document.getElementById('ui-controls');
const loadingText = document.getElementById('loading-text');

async function init() {
  startBtn.disabled = true;
  loadingText.textContent = "Requesting permissions...";

  try {
    // 1. Audio
    audioSystem = new AudioSystem();
    await audioSystem.init();

    // 2. Scene
    sceneManager = new SceneManager(app);
    sceneManager.init(audioSystem);

    // 3. Hand Detection
    handDetector = new HandDetector(videoElement);
    await handDetector.start(); // This triggers camera permission

    // Hide overlay with transition
    overlay.classList.add('hidden');
    uiControls.classList.add('visible');

    // Start Loops
    animate();

  } catch (e) {
    console.error(e);
    loadingText.innerHTML = `<span style="color: #ff5555">ERROR: ${e.message}<br>Check camera permissions.</span>`;
    startBtn.disabled = false;
  }
}

function animate() {
  requestAnimationFrame(animate);

  // Update Hand Data
  // We get fingers in World Space from HandDetector
  const fingers = handDetector.getFingers();

  // Pass to Scene
  sceneManager.updateFingers(fingers); // Scene updates PianoManager internally
}


// UI Event Listeners
startBtn.addEventListener('click', init);

// Language Selector Logic
const langSelect = document.getElementById('lang-select');

function setLanguage(lang) {
  const t = translations[lang];
  if (!t) return;

  // Update simple elements
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    // Handle nested keys like 'modes.classic'
    const keys = key.split('.');
    let value = t;
    keys.forEach(k => {
      value = value ? value[k] : null;
    });

    if (value) {
      if (el.tagName === 'OPTION') {
        el.innerText = value; // Options use innerText
      } else if (key === 'subtitle') {
        el.innerHTML = value; // Subtitle allows HTML
      } else {
        el.textContent = value;
      }
    }
  });

  // Update specific credits parts if needed, mostly static though
}

langSelect.addEventListener('change', (e) => {
  setLanguage(e.target.value);
});

// Set default language
setLanguage('uz');
langSelect.value = 'uz'; // Sync selector

// Mode Selector
const modeSelect = document.getElementById('mode-select');
modeSelect.addEventListener('change', (e) => {
  // TODO: Implement Mode switching in global state or SceneManager
  // For now, just log or simple color switch?
  // We haven't implemented modes in SceneManager yet.
  console.log("Mode changed:", e.target.value);
});

// Color Picker
const colorPicker = document.getElementById('particle-color');
const colorDot = document.querySelector('.color-dot');
colorPicker.addEventListener('input', (e) => {
  // Update visual feedback on control
  if (colorDot) {
    colorDot.style.background = e.target.value;
  }

  // Propagate to PianoManager -> Keys
  // Access via sceneManager.piano
  if (sceneManager && sceneManager.piano) {
    sceneManager.piano.keys.forEach(k => {
      if (!k.isBlackKey) {
        k.baseColor.set(e.target.value);
        // Also update key body color if possible
        if (k.keyMesh) k.keyMesh.material.color.set(e.target.value);
      }
    });
  }
});

// Sustain Toggle
const sustainCheck = document.getElementById('sustain-check');
sustainCheck.addEventListener('change', (e) => {
  if (audioSystem) {
    audioSystem.setSustain(e.target.checked);
  }
});

// Show Hands Toggle
const showHandsCheck = document.getElementById('show-hands-check');
const videoContainer = document.getElementById('video-container');
showHandsCheck.addEventListener('change', (e) => {
  if (videoContainer) {
    videoContainer.style.display = e.target.checked ? 'block' : 'none';
  }
});
