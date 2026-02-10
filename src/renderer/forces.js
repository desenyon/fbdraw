// fbdraw - Renderer: Force Vector Rendering
import * as THREE from 'three';
import { FORCE_COLORS } from '../utils/colors.js';

const FORCE_SCALE = 0.25;
const MIN_ARROW_LENGTH = 0.6;
const MAX_ARROW_LENGTH = 5.0;
const ARROW_HEAD_LENGTH_RATIO = 0.18;
const ARROW_HEAD_WIDTH_RATIO = 0.1;

export function renderForces(state, diagramGroup) {
    const forceGroups = {};

    for (const force of state.forces) {
        const arrow = createForceArrow(force);
        if (arrow) {
            diagramGroup.add(arrow);
            if (!forceGroups[force.type]) {
                forceGroups[force.type] = [];
            }
            forceGroups[force.type].push(arrow);
        }
    }

    return forceGroups;
}

export function renderNetForce(state, diagramGroup) {
    const netForceGroups = {};

    for (const obj of state.objects) {
        const objForces = state.forces.filter(f => f.objectId === obj.id);
        if (objForces.length === 0) continue;

        const totalForce = [0, 0, 0];
        for (const f of objForces) {
            if (f.vector) {
                totalForce[0] += f.vector[0];
                totalForce[1] += f.vector[1];
                totalForce[2] += f.vector[2];
            }
        }

        const magnitude = Math.sqrt(totalForce[0] ** 2 + totalForce[1] ** 2 + totalForce[2] ** 2);
        if (magnitude < 1e-6) continue;

        const direction = new THREE.Vector3(totalForce[0], totalForce[1], totalForce[2]).normalize();
        const origin = new THREE.Vector3(obj.position[0], obj.position[1], obj.position[2]);

        let length = magnitude * FORCE_SCALE;
        length = Math.max(MIN_ARROW_LENGTH, Math.min(MAX_ARROW_LENGTH, length));

        const headLength = length * ARROW_HEAD_LENGTH_RATIO;
        const headWidth = length * ARROW_HEAD_WIDTH_RATIO * 1.5;

        const arrow = new THREE.ArrowHelper(direction, origin, length, 0xffffff, headLength, headWidth);
        arrow.line.material.linewidth = 3;
        arrow.line.material.transparent = true;
        arrow.line.material.opacity = 0.9;

        const dashMat = new THREE.LineDashedMaterial({
            color: 0xffffff,
            dashSize: 0.1,
            gapSize: 0.05,
            transparent: true,
            opacity: 0.7
        });
        arrow.line.material = dashMat;
        arrow.line.computeLineDistances();

        arrow.userData = {
            type: 'net-force',
            objectId: obj.id,
            magnitude,
            totalForce
        };

        diagramGroup.add(arrow);
        if (!netForceGroups[obj.id]) netForceGroups[obj.id] = [];
        netForceGroups[obj.id].push(arrow);
    }

    return netForceGroups;
}

export function renderForceComponents(state, diagramGroup) {
    const componentGroups = [];

    for (const force of state.forces) {
        if (!force.vector) continue;

        const fx = force.vector[0];
        const fy = force.vector[1];
        const fz = force.vector[2];

        const hasX = Math.abs(fx) > 1e-6;
        const hasY = Math.abs(fy) > 1e-6;
        const hasZ = Math.abs(fz) > 1e-6;

        const componentCount = (hasX ? 1 : 0) + (hasY ? 1 : 0) + (hasZ ? 1 : 0);
        if (componentCount < 2) continue;

        const origin = new THREE.Vector3(force.origin[0], force.origin[1], force.origin[2]);
        const color = FORCE_COLORS[force.type] || FORCE_COLORS.default;

        const axes = [
            { component: fx, dir: new THREE.Vector3(1, 0, 0), label: 'x' },
            { component: fy, dir: new THREE.Vector3(0, 1, 0), label: 'y' },
            { component: fz, dir: new THREE.Vector3(0, 0, 1), label: 'z' }
        ];

        const componentEnds = [];

        for (const axis of axes) {
            if (Math.abs(axis.component) < 1e-6) continue;

            const len = Math.abs(axis.component) * FORCE_SCALE;
            const clampedLen = Math.max(0.2, Math.min(3.5, len));
            const dir = axis.component >= 0 ? axis.dir.clone() : axis.dir.clone().negate();

            const arrow = new THREE.ArrowHelper(
                dir, origin, clampedLen, color, clampedLen * 0.15, clampedLen * 0.05
            );

            const dashMat = new THREE.LineDashedMaterial({
                color,
                dashSize: 0.08,
                gapSize: 0.04,
                transparent: true,
                opacity: 0.5
            });
            arrow.line.material = dashMat;
            arrow.line.computeLineDistances();
            arrow.cone.material.transparent = true;
            arrow.cone.material.opacity = 0.5;

            arrow.userData = { type: 'force-component', forceType: force.type, axis: axis.label };
            diagramGroup.add(arrow);
            componentGroups.push(arrow);

            componentEnds.push(dir.clone().multiplyScalar(clampedLen).add(origin));
        }

        if (hasX && hasY && !hasZ) {
            const tri = buildDecompTriangle(
                origin,
                fx, fy,
                new THREE.Vector3(1, 0, 0),
                new THREE.Vector3(0, 1, 0),
                color
            );
            if (tri) {
                diagramGroup.add(tri);
                componentGroups.push(tri);
            }
        }
        if (hasX && hasZ && !hasY) {
            const tri = buildDecompTriangle(
                origin,
                fx, fz,
                new THREE.Vector3(1, 0, 0),
                new THREE.Vector3(0, 0, 1),
                color
            );
            if (tri) {
                diagramGroup.add(tri);
                componentGroups.push(tri);
            }
        }
        if (hasY && hasZ && !hasX) {
            const tri = buildDecompTriangle(
                origin,
                fy, fz,
                new THREE.Vector3(0, 1, 0),
                new THREE.Vector3(0, 0, 1),
                color
            );
            if (tri) {
                diagramGroup.add(tri);
                componentGroups.push(tri);
            }
        }
        if (hasX && hasY && hasZ) {
            const triXY = buildDecompTriangle(
                origin,
                fx, fy,
                new THREE.Vector3(1, 0, 0),
                new THREE.Vector3(0, 1, 0),
                color
            );
            if (triXY) {
                diagramGroup.add(triXY);
                componentGroups.push(triXY);
            }
        }
    }

    return componentGroups;
}

function buildDecompTriangle(origin, comp1, comp2, axis1, axis2, color) {
    const s1 = comp1 * FORCE_SCALE;
    const s2 = comp2 * FORCE_SCALE;
    const clamp1 = Math.sign(s1) * Math.max(0.2, Math.min(3.5, Math.abs(s1)));
    const clamp2 = Math.sign(s2) * Math.max(0.2, Math.min(3.5, Math.abs(s2)));

    const pOrigin = origin.clone();
    const pA = origin.clone().add(axis1.clone().multiplyScalar(clamp1));
    const pB = origin.clone().add(axis1.clone().multiplyScalar(clamp1)).add(axis2.clone().multiplyScalar(clamp2));

    const group = new THREE.Group();

    const triGeo = new THREE.BufferGeometry();
    const vertices = new Float32Array([
        pOrigin.x, pOrigin.y, pOrigin.z,
        pA.x, pA.y, pA.z,
        pB.x, pB.y, pB.z
    ]);
    triGeo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    triGeo.setIndex([0, 1, 2]);
    triGeo.computeVertexNormals();

    const triMat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.08,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    group.add(new THREE.Mesh(triGeo, triMat));

    const connectGeo = new THREE.BufferGeometry().setFromPoints([pA, pB]);
    const connectMat = new THREE.LineDashedMaterial({
        color,
        dashSize: 0.06,
        gapSize: 0.04,
        transparent: true,
        opacity: 0.35
    });
    const connectLine = new THREE.Line(connectGeo, connectMat);
    connectLine.computeLineDistances();
    group.add(connectLine);

    const markerSize = Math.min(Math.abs(clamp1), Math.abs(clamp2)) * 0.12;
    const clamped = Math.max(0.04, Math.min(0.15, markerSize));

    const d1 = axis1.clone().multiplyScalar(-Math.sign(clamp1) * clamped);
    const d2 = axis2.clone().multiplyScalar(-Math.sign(clamp2) * clamped);

    const rp1 = pA.clone().add(d2);
    const rp2 = pA.clone().add(d1).add(d2);
    const rp3 = pA.clone().add(d1);

    const rightAngleGeo = new THREE.BufferGeometry().setFromPoints([rp1, rp2, rp3]);
    const rightAngleMat = new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity: 0.4
    });
    group.add(new THREE.Line(rightAngleGeo, rightAngleMat));

    group.userData = { type: 'decomp-triangle', forceType: 'component' };
    return group;
}

function createForceArrow(force) {
    const origin = new THREE.Vector3(
        force.origin[0],
        force.origin[1],
        force.origin[2]
    );

    const direction = new THREE.Vector3(
        force.direction[0],
        force.direction[1],
        force.direction[2]
    ).normalize();

    let length = force.magnitude * FORCE_SCALE;
    length = Math.max(MIN_ARROW_LENGTH, Math.min(MAX_ARROW_LENGTH, length));

    const headLength = length * ARROW_HEAD_LENGTH_RATIO;
    const headWidth = length * ARROW_HEAD_WIDTH_RATIO;

    const color = FORCE_COLORS[force.type] || FORCE_COLORS.default;

    const arrow = new THREE.ArrowHelper(
        direction,
        origin,
        length,
        color,
        headLength,
        headWidth
    );

    arrow.line.material.linewidth = 2;

    arrow.userData = {
        type: 'force-vector',
        forceType: force.type,
        objectId: force.objectId,
        magnitude: force.magnitude,
        label: force.label,
        source: force.source
    };

    return arrow;
}

export function toggleForceType(forceGroups, type, visible) {
    if (forceGroups[type]) {
        for (const arrow of forceGroups[type]) {
            arrow.visible = visible;
        }
    }
}

export function getForceTypes(state) {
    const types = new Set();
    for (const force of state.forces) {
        types.add(force.type);
    }
    return [...types];
}

export function toggleNetForce(netForceGroups, visible) {
    for (const key of Object.keys(netForceGroups)) {
        for (const arrow of netForceGroups[key]) {
            arrow.visible = visible;
        }
    }
}

export function toggleComponents(componentGroups, visible) {
    for (const arrow of componentGroups) {
        arrow.visible = visible;
    }
}
