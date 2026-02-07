
import { Hands } from '@mediapipe/hands';
import { Camera } from '@mediapipe/camera_utils';
import { map } from '../utils/MathUtils.js';

export default class HandDetector {
    constructor(videoElement) {
        this.videoElement = videoElement;
        this.hands = new Hands({
            locateFile: (file) => {
                return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
            }
        });

        this.hands.setOptions({
            maxNumHands: 2,
            modelComplexity: 1,
            minDetectionConfidence: 0.5,
            minTrackingConfidence: 0.5
        });

        this.hands.onResults(this.onResults.bind(this));

        this.camera = null;
        this.landmarks = []; // Raw landmarks
        this.fingers = []; // Processed {x,y,z} for piano
        this.isActive = false;
    }

    start() {
        if (this.isActive) return Promise.resolve();

        this.camera = new Camera(this.videoElement, {
            onFrame: async () => {
                await this.hands.send({ image: this.videoElement });
            },
            width: 640,
            height: 480
        });

        return this.camera.start()
            .then(() => {
                console.log("Camera started");
                this.isActive = true;
            })
            .catch(err => {
                console.error("Camera failed", err);
                throw err;
            });
    }

    onResults(results) {
        this.landmarks = results.multiHandLandmarks || [];
        this.processLandmarks();
    }

    processLandmarks() {
        // Convert landmarks to World Space for Interaction
        // Standard Piano Range: X [-16, 16], Y around 0

        const activeFingers = [];

        if (this.landmarks.length > 0) {
            this.landmarks.forEach((hand) => {
                // We only care about fingertips:
                // 4: Thumb, 8: Index, 12: Middle, 16: Ring, 20: Pinky
                const tips = [4, 8, 12, 16, 20];

                tips.forEach(idx => {
                    const lm = hand[idx];

                    // Map X (0-1) to World X
                    // Note: MediaPipe X is mirrored? 0 is left (user's right in mirror)
                    // We flip logic: 1-x.
                    const worldX = map(1 - lm.x, 0, 1, -14, 14);

                    // Map Y (0-1) to World Y
                    // 0 is top. 1 is bottom.
                    // Piano is at Y=0.
                    // Raise hand: Y < 0.5 -> World Y > 0
                    // Lower hand: Y > 0.5 -> World Y < 0
                    const worldY = map(lm.y, 0, 1, 8, -8);

                    // Map Z?
                    // raw Z is relative to wrist.
                    // We can use generic depth or just Y for simple "press"
                    const worldZ = lm.z * 10; // Scaling factor

                    // Calculate velocity/changes? 
                    // For now, instant position.

                    activeFingers.push({
                        x: worldX,
                        y: worldY,
                        z: worldZ,
                        velocity: 0.8 // Default velocity
                    });
                });
            });
        }

        this.fingers = activeFingers;
    }

    getFingers() {
        return this.fingers;
    }
}
