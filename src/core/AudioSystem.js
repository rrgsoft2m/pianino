
import * as Tone from 'tone';

export default class AudioSystem {
    constructor() {
        this.ready = false;
        this.sustain = true;

        // Piano Sampler
        this.piano = new Tone.Sampler({
            urls: {
                A0: "A0.mp3",
                C1: "C1.mp3",
                "D#1": "Ds1.mp3",
                "F#1": "Fs1.mp3",
                A1: "A1.mp3",
                C2: "C2.mp3",
                "D#2": "Ds2.mp3",
                "F#2": "Fs2.mp3",
                A2: "A2.mp3",
                C3: "C3.mp3",
                "D#3": "Ds3.mp3",
                "F#3": "Fs3.mp3",
                A3: "A3.mp3",
                C4: "C4.mp3",
                "D#4": "Ds4.mp3",
                "F#4": "Fs4.mp3",
                A4: "A4.mp3",
                C5: "C5.mp3",
                "D#5": "Ds5.mp3",
                "F#5": "Fs5.mp3",
                A5: "A5.mp3",
                C6: "C6.mp3",
                "D#6": "Ds6.mp3",
                "F#6": "Fs6.mp3",
                A6: "A6.mp3",
                C7: "C7.mp3",
                "D#7": "Ds7.mp3",
                "F#7": "Fs7.mp3",
                A7: "A7.mp3",
                C8: "C8.mp3"
            },
            release: 1,
            baseUrl: "https://tonejs.github.io/audio/salamander/",
            onload: () => {
                console.log("Piano samples loaded");
                this.ready = true;
            }
        }).toDestination();

        // Reverb for atmosphere
        const reverb = new Tone.Reverb({
            decay: 4,
            wet: 0.3
        }).toDestination();

        this.piano.connect(reverb);
    }

    async init() {
        await Tone.start();
        console.log("Audio Context Started");
    }

    playNote(note, velocity = 0.5) {
        if (!this.ready) return;
        // Map 0-1 velocity to reasonable gain range if needed, but Tone handles it
        this.piano.triggerAttackRelease(note, "8n", undefined, velocity);
    }

    setSustain(isActive) {
        this.sustain = isActive;
        if (isActive) {
            this.piano.release = 2.0;
        } else {
            this.piano.release = 0.5;
        }
    }
}
