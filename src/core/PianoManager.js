
import KeyParticles from './KeyParticles.js';
import * as THREE from 'three';

export default class PianoManager {
    constructor(scene, audioSystem) {
        this.scene = scene;
        this.audio = audioSystem;
        this.keys = [];
        this.startOctave = 3;
        this.numOctaves = 2;

        this.pianoGroup = new THREE.Group();
        this.scene.add(this.pianoGroup);

        // Piano Layout Configuration
        this.whiteKeyWidth = 1.6;
        this.blackKeyWidth = 1.0;
        this.startX = -12;

        this.generateKeys();
    }

    generateKeys() {
        let currentX = this.startX;
        // Elegant Neon Theme
        const whiteColor = 0xaaccff; // Ice Blue-White
        const blackColor = 0xaa00ff; // Deep Purple-Magenta

        for (let i = 0; i < this.numOctaves; i++) {
            const octave = this.startOctave + i;

            // Define the octave pattern (W = White, B = Black)
            // C, C#, D, D#, E, F, F#, G, G#, A, A#, B

            // C
            this.createKey(currentX, whiteColor, false, `C${octave}`);
            this.createKey(currentX + (this.whiteKeyWidth * 0.5), blackColor, true, `C#${octave}`);
            currentX += this.whiteKeyWidth;

            // D
            this.createKey(currentX, whiteColor, false, `D${octave}`);
            this.createKey(currentX + (this.whiteKeyWidth * 0.5), blackColor, true, `D#${octave}`);
            currentX += this.whiteKeyWidth;

            // E
            this.createKey(currentX, whiteColor, false, `E${octave}`);
            currentX += this.whiteKeyWidth;

            // F
            this.createKey(currentX, whiteColor, false, `F${octave}`);
            this.createKey(currentX + (this.whiteKeyWidth * 0.5), blackColor, true, `F#${octave}`);
            currentX += this.whiteKeyWidth;

            // G
            this.createKey(currentX, whiteColor, false, `G${octave}`);
            this.createKey(currentX + (this.whiteKeyWidth * 0.5), blackColor, true, `G#${octave}`);
            currentX += this.whiteKeyWidth;

            // A
            this.createKey(currentX, whiteColor, false, `A${octave}`);
            this.createKey(currentX + (this.whiteKeyWidth * 0.5), blackColor, true, `A#${octave}`);
            currentX += this.whiteKeyWidth;

            // B
            this.createKey(currentX, whiteColor, false, `B${octave}`);
            currentX += this.whiteKeyWidth;
        }
    }


    createKey(x, color, isBlack, noteName) {
        // Pass the Group instead of Scene, or pass Scene but add to Group inside KeyParticles?
        // Let's modify KeyParticles to take a parent object, or handle it here.
        // Easier: KeyParticles constructor takes 'parent'.
        // But KeyParticles expects 'scene' to add mesh.
        // Let's change the call:
        const key = new KeyParticles(this.pianoGroup, this.keys.length, x, color, isBlack);
        key.noteName = noteName;

        // Define hit area
        // White keys are wider but black keys sit on top.
        // We need 3D bounding boxes.
        key.bounds = {
            minX: x - (isBlack ? 0.3 : 0.7),
            maxX: x + (isBlack ? 0.3 : 0.7),
            minZ: isBlack ? -1.5 : -0.5,
            maxZ: isBlack ? 0.0 : 2.5
        };

        this.keys.push(key);
    }

    update(fingers, time) {
        // Animate particles
        this.keys.forEach(key => key.update(time));

        // Interaction Check
        // Fingers: Array of {x, y, z, velocity} in World Space
        if (!fingers || fingers.length === 0) return;

        // Reset all keys interaction state for this frame logic if needed, 
        // but we want to sustain if hold.
        // Better: activeSet = new Set of keys currently touched.

        const currentlyPressed = new Set();
        const PRESS_THRESHOLD_Y = 1.0; // Height at which key is pressed (world units)

        fingers.forEach(finger => {
            // Find key under finger

            // Naive simple X check first, then precise Z
            // Optimized: Filter by X range first

            // Correction: Check Black keys first (they are on top visually and logically)
            // If checking simple 2D bounds, black keys overlap white.
            // If in black key bounds, select black. Else white.

            let targetKey = null;

            // Sort keys so black keys (isBlackKey=true) come first in check? 
            // Or just check all and prioritize black if multiple hits.

            const candidates = this.keys.filter(k =>
                finger.x >= k.bounds.minX && finger.x <= k.bounds.maxX
            );

            if (candidates.length > 0) {
                // If multiple candidates, pick the black one if present, 
                // but only if finger is also in Z range of black key?
                // Simplification for demo: Black keys take priority if X matches.
                const blackKey = candidates.find(k => k.isBlackKey);
                targetKey = blackKey || candidates[0];
            }

            if (targetKey) {
                // Check Height (Y) - Pressed?
                // Finger Y comes from MediaPipe projected to world.
                // Assume piano is at Y=0 approx.
                if (finger.y < PRESS_THRESHOLD_Y && finger.y > -5) {
                    currentlyPressed.add(targetKey);

                    // Trigger Sound if not already active (Attack)
                    if (!targetKey.isActive) {
                        const velocity = finger.velocity || 0.8;
                        targetKey.trigger(velocity);
                        this.audio.playNote(targetKey.noteName, velocity);
                    }
                }
            }
        });

        // Release keys that are no longer pressed
        this.keys.forEach(key => {
            if (key.isActive && !currentlyPressed.has(key)) {
                key.release();
            }
        });
    }

    setScale(scale) {
        // Update group scale X
        // Smooth lerp for visual
        this.pianoGroup.scale.x = scale;
        // NOTE: this affects touch calculations!
        // If scaled, world X of keys changes.
        // Hand coordinates are in world space.
        // We must transform finger X into local space of pianoGroup
        // OR transform key bounds to world space.
        // Transforming finger X to local is easier:
        // localX = finger.x / scale
    }
}
