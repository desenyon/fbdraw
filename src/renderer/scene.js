// fbdraw - Renderer: Three.js Scene Setup
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';

export class SceneManager {
    constructor(container) {
        this.container = container;
        this.scene = new THREE.Scene();
        this.diagramGroup = new THREE.Group();
        this.scene.add(this.diagramGroup);
        this.animating = false;

        this.initCamera();
        this.initRenderer();
        this.initLighting();
        this.initGrid();
        this.initControls();
        this.initLabelRenderer();

        this._onResize = this.resize.bind(this);
        window.addEventListener('resize', this._onResize);
    }

    initCamera() {
        const w = this.container.clientWidth || 800;
        const h = this.container.clientHeight || 600;
        this.camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 1000);
        this.camera.position.set(5, 4, 6);
        this.camera.lookAt(0, 0, 0);
    }

    initRenderer() {
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true,
            preserveDrawingBuffer: true
        });
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.setClearColor(0x0a0a0f, 1);
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.2;

        const w = this.container.clientWidth || 800;
        const h = this.container.clientHeight || 600;
        this.renderer.setSize(w, h);
        this.container.appendChild(this.renderer.domElement);
    }

    initLighting() {
        const ambient = new THREE.AmbientLight(0x404060, 0.6);
        this.scene.add(ambient);

        const directional = new THREE.DirectionalLight(0xfff5ee, 1.2);
        directional.position.set(8, 12, 8);
        directional.castShadow = true;
        directional.shadow.mapSize.width = 2048;
        directional.shadow.mapSize.height = 2048;
        directional.shadow.camera.near = 0.5;
        directional.shadow.camera.far = 50;
        directional.shadow.camera.left = -10;
        directional.shadow.camera.right = 10;
        directional.shadow.camera.top = 10;
        directional.shadow.camera.bottom = -10;
        this.scene.add(directional);

        const fill = new THREE.DirectionalLight(0x8888ff, 0.3);
        fill.position.set(-5, 3, -5);
        this.scene.add(fill);

        const rim = new THREE.DirectionalLight(0xff8844, 0.2);
        rim.position.set(0, 0, -10);
        this.scene.add(rim);
    }

    initGrid() {
        this.gridHelper = new THREE.GridHelper(20, 40, 0x1a1a2e, 0x111122);
        this.gridHelper.material.opacity = 0.4;
        this.gridHelper.material.transparent = true;
        this.scene.add(this.gridHelper);

        const planeGeo = new THREE.PlaneGeometry(20, 20);
        const planeMat = new THREE.ShadowMaterial({ opacity: 0.15 });
        this.shadowPlane = new THREE.Mesh(planeGeo, planeMat);
        this.shadowPlane.rotation.x = -Math.PI / 2;
        this.shadowPlane.receiveShadow = true;
        this.scene.add(this.shadowPlane);
    }

    initControls() {
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.08;
        this.controls.rotateSpeed = 0.8;
        this.controls.panSpeed = 0.6;
        this.controls.zoomSpeed = 1.0;
        this.controls.minDistance = 2;
        this.controls.maxDistance = 50;
        this.controls.maxPolarAngle = Math.PI * 0.85;
    }

    initLabelRenderer() {
        this.labelRenderer = new CSS2DRenderer();
        const w = this.container.clientWidth || 800;
        const h = this.container.clientHeight || 600;
        this.labelRenderer.setSize(w, h);
        this.labelRenderer.domElement.style.position = 'absolute';
        this.labelRenderer.domElement.style.top = '0';
        this.labelRenderer.domElement.style.left = '0';
        this.labelRenderer.domElement.style.pointerEvents = 'none';
        this.container.appendChild(this.labelRenderer.domElement);
    }

    resize() {
        const w = this.container.clientWidth;
        const h = this.container.clientHeight;
        if (!w || !h || !this.camera || !this.renderer) return;

        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);
        if (this.labelRenderer) {
            this.labelRenderer.setSize(w, h);
        }
    }

    clear() {
        while (this.diagramGroup.children.length > 0) {
            const child = this.diagramGroup.children[0];
            this.disposeObject(child);
            this.diagramGroup.remove(child);
        }
    }

    disposeObject(obj) {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
            if (Array.isArray(obj.material)) {
                obj.material.forEach(m => m.dispose());
            } else {
                obj.material.dispose();
            }
        }
        if (obj.children) {
            for (let i = obj.children.length - 1; i >= 0; i--) {
                this.disposeObject(obj.children[i]);
            }
        }
    }

    startAnimation() {
        if (this.animating) return;
        this.animating = true;
        this.animate();
    }

    animate() {
        if (!this.animating) return;
        requestAnimationFrame(() => this.animate());
        this.controls.update();
        this.renderer.render(this.scene, this.camera);
        this.labelRenderer.render(this.scene, this.camera);
    }

    stopAnimation() {
        this.animating = false;
    }

    renderOnce() {
        this.controls.update();
        this.renderer.render(this.scene, this.camera);
        this.labelRenderer.render(this.scene, this.camera);
    }

    getScreenshot() {
        this.renderOnce();
        return this.renderer.domElement.toDataURL('image/png');
    }

    setGridVisible(visible) {
        this.gridHelper.visible = visible;
        this.shadowPlane.visible = visible;
    }

    resetCamera() {
        this.camera.position.set(5, 4, 6);
        this.camera.lookAt(0, 0, 0);
        this.controls.target.set(0, 0, 0);
        this.controls.update();
    }

    fitToContent() {
        const box = new THREE.Box3().setFromObject(this.diagramGroup);
        if (box.isEmpty()) return;

        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        const distance = Math.max(maxDim * 3.0, 6);

        this.camera.position.set(
            center.x + distance * 0.6,
            center.y + distance * 0.45,
            center.z + distance * 0.7
        );
        this.camera.lookAt(center);
        this.controls.target.copy(center);
        this.controls.update();
    }

    destroy() {
        this.stopAnimation();
        window.removeEventListener('resize', this._onResize);
        this.controls.dispose();
        this.renderer.dispose();
        if (this.renderer.domElement.parentNode) {
            this.renderer.domElement.parentNode.removeChild(this.renderer.domElement);
        }
        if (this.labelRenderer.domElement.parentNode) {
            this.labelRenderer.domElement.parentNode.removeChild(this.labelRenderer.domElement);
        }
    }

    setView(preset) {
        const box = new THREE.Box3().setFromObject(this.diagramGroup);
        const center = box.isEmpty() ? new THREE.Vector3(0, 0, 0) : box.getCenter(new THREE.Vector3());
        const size = box.isEmpty() ? new THREE.Vector3(4, 4, 4) : box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);
        const dist = Math.max(maxDim * 2.5, 5);

        const positions = {
            front: new THREE.Vector3(center.x, center.y, center.z + dist),
            top: new THREE.Vector3(center.x, center.y + dist, center.z + 0.01),
            side: new THREE.Vector3(center.x + dist, center.y, center.z),
            isometric: new THREE.Vector3(center.x + dist * 0.6, center.y + dist * 0.5, center.z + dist * 0.7)
        };

        const targetPos = positions[preset] || positions.isometric;

        this._animateCamera(targetPos, center);
    }

    _animateCamera(targetPos, targetLookAt) {
        const startPos = this.camera.position.clone();
        const startTarget = this.controls.target.clone();
        const duration = 600;
        const startTime = performance.now();

        const animate = () => {
            const elapsed = performance.now() - startTime;
            const t = Math.min(elapsed / duration, 1);
            const ease = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

            this.camera.position.lerpVectors(startPos, targetPos, ease);
            this.controls.target.lerpVectors(startTarget, targetLookAt, ease);
            this.controls.update();

            if (t < 1) requestAnimationFrame(animate);
        };
        requestAnimationFrame(animate);
    }

    getCameraInfo() {
        const pos = this.camera.position;
        const dist = pos.distanceTo(this.controls.target);
        const azimuth = Math.atan2(pos.x - this.controls.target.x, pos.z - this.controls.target.z);
        const elevation = Math.asin((pos.y - this.controls.target.y) / dist);
        return {
            distance: dist.toFixed(1),
            azimuth: (azimuth * 180 / Math.PI).toFixed(0) + '°',
            elevation: (elevation * 180 / Math.PI).toFixed(0) + '°'
        };
    }
}
