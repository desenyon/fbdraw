// fbdraw - Renderer: Geometric Object Rendering
import * as THREE from 'three';
import { OBJECT_COLORS } from '../utils/colors.js';

export function renderObjects(state, diagramGroup) {
    const meshes = {};

    for (const obj of state.objects) {
        const mesh = createObjectMesh(obj);
        if (mesh) {
            diagramGroup.add(mesh);
            meshes[obj.id] = mesh;
        }

        const comMarker = createCenterOfMassMarker(obj);
        if (comMarker) {
            diagramGroup.add(comMarker);
        }
    }

    for (const obj of state.objects) {
        if (obj.surface && obj.surface.type === 'incline') {
            const surface = createInclineSurface(obj);
            if (surface) diagramGroup.add(surface);
        } else if (obj.surface) {
            const surface = createFlatSurface(obj);
            if (surface) diagramGroup.add(surface);
        }
    }

    return meshes;
}

function createObjectMesh(obj) {
    let geometry;
    const dims = obj.dimensions;

    switch (obj.shape) {
        case 'block': {
            const w = dims.width || 1;
            const h = dims.height || 0.6;
            const d = dims.length || 0.8;
            geometry = new THREE.BoxGeometry(w, h, d);
            break;
        }
        case 'sphere':
        case 'particle': {
            const r = dims.radius || 0.3;
            geometry = new THREE.SphereGeometry(r, 32, 32);
            break;
        }
        case 'disk': {
            const r = dims.radius || 0.5;
            const h = 0.08;
            geometry = new THREE.CylinderGeometry(r, r, h, 48);
            break;
        }
        case 'cylinder': {
            const r = dims.radius || 0.3;
            const h = dims.height || 1;
            geometry = new THREE.CylinderGeometry(r, r, h, 32);
            break;
        }
        default: {
            const w = dims.width || 0.8;
            const h = dims.height || 0.5;
            const d = dims.length || 0.6;
            geometry = new THREE.BoxGeometry(w, h, d);
        }
    }

    const color = OBJECT_COLORS[obj.shape] || OBJECT_COLORS.default;
    const material = new THREE.MeshStandardMaterial({
        color,
        roughness: 0.35,
        metalness: 0.1,
        transparent: true,
        opacity: 0.9,
        envMapIntensity: 0.5
    });

    if (obj.shape === 'particle') {
        const charge = obj.properties?.charge;
        if (charge > 0) {
            material.color.set(0xef4444);
            material.emissive = new THREE.Color(0xef4444);
            material.emissiveIntensity = 0.3;
        } else if (charge < 0) {
            material.color.set(0x3b82f6);
            material.emissive = new THREE.Color(0x3b82f6);
            material.emissiveIntensity = 0.3;
        }
    }

    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(obj.position[0], obj.position[1], obj.position[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.userData = { objectId: obj.id, type: 'physics-object' };

    const edges = new THREE.EdgesGeometry(geometry);
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x6a7a8e, opacity: 0.4, transparent: true });
    const edgeLines = new THREE.LineSegments(edges, edgeMat);
    mesh.add(edgeLines);

    return mesh;
}

function createCenterOfMassMarker(obj) {
    const com = obj.centerOfMass;
    if (!com) return null;

    const group = new THREE.Group();
    const size = 0.06;

    const matX = new THREE.LineBasicMaterial({ color: 0xf43f5e });
    const matY = new THREE.LineBasicMaterial({ color: 0xf43f5e });

    const geoX = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-size, 0, 0),
        new THREE.Vector3(size, 0, 0)
    ]);
    const geoY = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, -size, 0),
        new THREE.Vector3(0, size, 0)
    ]);

    group.add(new THREE.Line(geoX, matX));
    group.add(new THREE.Line(geoY, matY));
    group.position.set(com[0], com[1], com[2]);

    const dotGeo = new THREE.SphereGeometry(0.025, 8, 8);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    const dot = new THREE.Mesh(dotGeo, dotMat);
    group.add(dot);

    group.userData = { type: 'com-marker', objectId: obj.id };

    return group;
}

function createInclineSurface(obj) {
    const angle = obj.surface.angle || 0;

    const width = 6;
    const depth = 3;
    const thickness = 0.08;

    const group = new THREE.Group();

    const planeGeo = new THREE.BoxGeometry(width, thickness, depth);
    const planeMat = new THREE.MeshStandardMaterial({
        color: OBJECT_COLORS.incline,
        roughness: 0.5,
        metalness: 0.05,
        transparent: true,
        opacity: 0.55
    });

    const plane = new THREE.Mesh(planeGeo, planeMat);
    plane.rotation.z = -angle;

    const objH = obj.dimensions?.height || 0.6;
    const offsetDown = objH / 2 + thickness / 2;
    plane.position.set(
        obj.position[0] - offsetDown * Math.sin(-angle),
        obj.position[1] - offsetDown * Math.cos(angle),
        obj.position[2]
    );
    plane.receiveShadow = true;

    const edges = new THREE.EdgesGeometry(planeGeo);
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x4a5a6e, opacity: 0.4, transparent: true });
    plane.add(new THREE.LineSegments(edges, edgeMat));

    group.add(plane);

    const triLength = width * 0.6;
    const triHeight = triLength * Math.tan(angle);

    if (triHeight > 0.05) {
        const baseX = plane.position.x - (width / 2) * Math.cos(angle);
        const baseY = plane.position.y - (width / 2) * Math.sin(angle) * Math.cos(angle);

        const triShape = new THREE.Shape();
        triShape.moveTo(0, 0);
        triShape.lineTo(triLength, 0);
        triShape.lineTo(0, triHeight);
        triShape.closePath();

        const triGeo = new THREE.ShapeGeometry(triShape);
        const triMat = new THREE.MeshBasicMaterial({
            color: OBJECT_COLORS.incline,
            transparent: true,
            opacity: 0.15,
            side: THREE.DoubleSide,
            depthWrite: false
        });
        const triMesh = new THREE.Mesh(triGeo, triMat);
        triMesh.position.set(
            plane.position.x + (width / 2) * Math.cos(angle) - triLength,
            plane.position.y - (width / 2) * Math.sin(angle),
            obj.position[2]
        );
        group.add(triMesh);

        const angleArcGeo = new THREE.BufferGeometry();
        const arcRadius = 0.4;
        const segments = 16;
        const arcPoints = [];
        for (let i = 0; i <= segments; i++) {
            const t = (i / segments) * angle;
            arcPoints.push(new THREE.Vector3(
                triMesh.position.x + arcRadius * Math.cos(t),
                triMesh.position.y + arcRadius * Math.sin(t),
                obj.position[2] + 0.01
            ));
        }
        angleArcGeo.setFromPoints(arcPoints);
        const arcMat = new THREE.LineBasicMaterial({
            color: 0x818cf8,
            transparent: true,
            opacity: 0.5
        });
        group.add(new THREE.Line(angleArcGeo, arcMat));
    }

    group.userData = { type: 'surface' };
    return group;
}

function createFlatSurface(obj) {
    const width = 5;
    const depth = 3;
    const thickness = 0.06;

    const geometry = new THREE.BoxGeometry(width, thickness, depth);
    const material = new THREE.MeshStandardMaterial({
        color: OBJECT_COLORS.surface,
        roughness: 0.5,
        metalness: 0.05,
        transparent: true,
        opacity: 0.5
    });

    const mesh = new THREE.Mesh(geometry, material);
    const objH = obj.dimensions?.height || 0.5;
    mesh.position.set(
        obj.position[0],
        obj.position[1] - objH / 2 - thickness / 2,
        obj.position[2]
    );
    mesh.receiveShadow = true;

    const edges = new THREE.EdgesGeometry(geometry);
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x4a5a6e, opacity: 0.4, transparent: true });
    mesh.add(new THREE.LineSegments(edges, edgeMat));

    mesh.userData = { type: 'surface' };
    return mesh;
}
