
import * as THREE from 'three';
import PianoManager from './PianoManager.js';

export default class SceneManager {
    constructor(canvasContainer) {
        this.container = canvasContainer;
        this.width = window.innerWidth;
        this.height = window.innerHeight;

        // Scene Setup
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x050505);
        this.scene.fog = new THREE.FogExp2(0x050505, 0.02);

        // Camera
        this.camera = new THREE.PerspectiveCamera(60, this.width / this.height, 0.1, 100);
        this.camera.position.set(0, 12, 18);
        this.camera.lookAt(0, 0, 0);

        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        this.renderer.setSize(this.width, this.height);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.container.appendChild(this.renderer.domElement);

        // Lights
        const ambientLight = new THREE.AmbientLight(0xffffff, 0.5);
        this.scene.add(ambientLight);

        const spotLight = new THREE.SpotLight(0xffffff, 1);
        spotLight.position.set(0, 20, 10);
        spotLight.angle = 0.5;
        spotLight.penumbra = 0.5;
        this.scene.add(spotLight);

        // Grid (optional, for reference)
        // const gridHelper = new THREE.GridHelper(40, 40, 0x222222, 0x111111);
        // this.scene.add(gridHelper);

        // Managers
        this.piano = null; // initialized externally with Audio
        this.clock = new THREE.Clock();

        // Interaction
        this.fingers = [];

        window.addEventListener('resize', this.onResize.bind(this));
    }

    init(audioSystem) {
        this.piano = new PianoManager(this.scene, audioSystem);

        // Create a floor/reflection?
        const planeGeo = new THREE.PlaneGeometry(100, 100);
        const planeMat = new THREE.MeshStandardMaterial({
            color: 0x000000,
            roughness: 0.1,
            metalness: 0.5
        });
        const plane = new THREE.Mesh(planeGeo, planeMat);
        plane.rotation.x = -Math.PI / 2;
        plane.position.y = -2;
        this.scene.add(plane);

        this.animate();
    }

    updateFingers(fingers) {
        this.fingers = fingers;
        // Optional: Visualize fingers
        // Could add spheres at finger positions here for debug
    }

    onResize() {
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        this.camera.aspect = this.width / this.height;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(this.width, this.height);
    }

    animate() {
        requestAnimationFrame(this.animate.bind(this));

        const time = this.clock.getElapsedTime();

        if (this.piano) {
            this.piano.update(this.fingers, time);
        }

        this.renderer.render(this.scene, this.camera);
    }
}
