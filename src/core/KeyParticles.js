
import * as THREE from 'three';
import { lerp } from '../utils/MathUtils.js';


// Shared texture
const particleTexture = (() => {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const context = canvas.getContext('2d');
    const gradient = context.createRadialGradient(16, 16, 0, 16, 16, 16);
    gradient.addColorStop(0, 'rgba(255,255,255,1)');
    gradient.addColorStop(0.2, 'rgba(255,255,255,0.8)');
    gradient.addColorStop(0.5, 'rgba(255,255,255,0.2)');
    gradient.addColorStop(1, 'rgba(0,0,0,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(canvas);
})();

export default class KeyParticles {
    constructor(scene, index, xPos, color = 0x00ffff, isBlackKey = false) {
        this.scene = scene;
        this.index = index;
        this.isBlackKey = isBlackKey;
        this.baseColor = new THREE.Color(color);
        this.activeColor = new THREE.Color(0xffffff); // Glow color

        // Configuration
        this.particleCount = 50;
        // Adjusted Dimensions for realistic look
        this.width = isBlackKey ? 0.8 : 1.5;
        this.height = 0.4; // Ticker keys
        this.yOffset = isBlackKey ? 0.6 : 0;
        this.zOffset = isBlackKey ? -1.2 : 0;

        // Geometry
        const geometry = new THREE.BufferGeometry();
        const positions = [];
        const managers = []; // To store original positions or velocities

        for (let i = 0; i < this.particleCount; i++) {
            const x = (Math.random() - 0.5) * this.width;
            const y = (Math.random() - 0.5) * this.height;
            const z = (Math.random() - 0.5) * 4.0; // Long keys
            positions.push(x, y, z);
            managers.push({
                x: x, y: y, z: z,
                phase: Math.random() * Math.PI * 2,
                speed: 0.5 + Math.random() * 0.5
            });
        }

        geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));


        // Texture
        const sprite = particleTexture;

        // Material
        this.material = new THREE.PointsMaterial({
            color: this.baseColor,
            size: 0.25,
            map: sprite,
            transparent: true,
            opacity: 0.8,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
        });


        this.mesh = new THREE.Points(geometry, this.material);
        // this.mesh.position.set(xPos, this.yOffset, this.zOffset); // We'll group them instead

        // --- NEW: Add physical key body for better visibility ---
        const keyWidth = this.width;
        const keyLength = isBlackKey ? 2.5 : 4.0;
        const keyHeight = 0.2;

        const keyGeo = new THREE.BoxGeometry(keyWidth, keyHeight, keyLength);

        // Premium Glass/Crystal Look
        const keyMat = new THREE.MeshPhysicalMaterial({
            color: this.baseColor,
            emissive: this.baseColor,
            emissiveIntensity: 0.1,
            metalness: 0.1,
            roughness: 0.1,
            transmission: 0.6,  // Glass-like transparency
            thickness: 1.0,     // Refraction volume
            clearcoat: 1.0,     // Glossy finish
            clearcoatRoughness: 0.1,
            transparent: true,
            opacity: 0.8
        });

        this.keyMesh = new THREE.Mesh(keyGeo, keyMat);
        // Add subtle edge glow (wireframe helper?) - Optional but nice.
        // For now, simple mesh is clean.

        // Group both meshes
        this.group = new THREE.Group();
        this.group.add(this.mesh);
        this.group.add(this.keyMesh);

        this.group.position.set(xPos, this.yOffset, this.zOffset);

        this.scene.add(this.group);

        this.managers = managers; // Logic data
        this.isActive = false;
        this.intensity = 0;
    }


    trigger(velocity = 0.8) {
        this.isActive = true;
        this.intensity = velocity;
        this.material.color.copy(this.activeColor);
        this.material.size = 0.3 * (1 + velocity);

        // Key body glow
        if (this.keyMesh) {
            this.keyMesh.material.emissiveIntensity = 2.0;
            this.keyMesh.material.opacity = 0.8;
            this.keyMesh.scale.y = 0.8; // Compress slightly
            this.keyMesh.position.y = -0.1;
        }

        // Visual feedback immediate
        // Could spawn a burst here if we had a burst system
    }

    release() {
        this.isActive = false;
    }


    update(time) {
        // Decay intensity
        if (!this.isActive) {
            this.intensity = lerp(this.intensity, 0, 0.1);
            this.material.color.lerp(this.baseColor, 0.1);
            this.material.size = lerp(this.material.size, 0.15, 0.1);

            if (this.keyMesh) {
                this.keyMesh.material.emissiveIntensity = lerp(this.keyMesh.material.emissiveIntensity, 0.2, 0.1);
                this.keyMesh.material.opacity = lerp(this.keyMesh.material.opacity, 0.3, 0.1);
                this.keyMesh.scale.y = lerp(this.keyMesh.scale.y, 1.0, 0.2);
                this.keyMesh.position.y = lerp(this.keyMesh.position.y, 0, 0.2);
            }
        }

        const positions = this.mesh.geometry.attributes.position.array;

        for (let i = 0; i < this.particleCount; i++) {
            const data = this.managers[i];

            // Idle animation - gently float
            // If active, vibrate more
            const vibration = this.isActive ? 0.1 : 0.02;

            let y = data.y + Math.sin(time * data.speed + data.phase) * vibration;

            // Pressed effect: move down slightly
            if (this.isActive) {
                y -= 0.2 * this.intensity;
            }

            positions[i * 3 + 1] = y;
        }



        this.mesh.geometry.attributes.position.needsUpdate = true;
    }
}
