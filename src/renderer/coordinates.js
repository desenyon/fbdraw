// fbdraw - Renderer: Coordinate System Rendering
import * as THREE from 'three';

const AXIS_LENGTH = 2.5;
const AXIS_COLORS = { x: 0xef4444, y: 0x22c55e, z: 0x3b82f6 };
const AXIS_OPACITY = 0.7;

export function renderCoordinateAxes(state, diagramGroup) {
    const axisGroup = new THREE.Group();
    axisGroup.userData = { type: 'coordinate-axes' };

    createAxis(axisGroup, [1, 0, 0], AXIS_COLORS.x, state.coordinateSystem.xLabel || 'x');
    createAxis(axisGroup, [0, 1, 0], AXIS_COLORS.y, state.coordinateSystem.yLabel || 'y');
    createAxis(axisGroup, [0, 0, 1], AXIS_COLORS.z, state.coordinateSystem.zLabel || 'z');

    const originGeo = new THREE.SphereGeometry(0.04, 12, 12);
    const originMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.6 });
    axisGroup.add(new THREE.Mesh(originGeo, originMat));

    diagramGroup.add(axisGroup);

    if (state.frame.type === 'non-inertial' && state.frame.omega) {
        const omegaIndicator = createAngularVelocityIndicator(state.frame);
        diagramGroup.add(omegaIndicator);
    }

    return axisGroup;
}

function createAxis(group, dir, color, label) {
    const direction = new THREE.Vector3(dir[0], dir[1], dir[2]);
    const arrow = new THREE.ArrowHelper(
        direction,
        new THREE.Vector3(0, 0, 0),
        AXIS_LENGTH,
        color,
        AXIS_LENGTH * 0.08,
        AXIS_LENGTH * 0.04
    );

    arrow.line.material.transparent = true;
    arrow.line.material.opacity = AXIS_OPACITY;
    arrow.cone.material.transparent = true;
    arrow.cone.material.opacity = AXIS_OPACITY;

    group.add(arrow);
}

function createAngularVelocityIndicator(frame) {
    const group = new THREE.Group();
    group.userData = { type: 'omega-indicator' };

    const axis = new THREE.Vector3(
        frame.axis[0],
        frame.axis[1],
        frame.axis[2]
    ).normalize();

    const radius = 1.5;
    const segments = 48;
    const arcAngle = Math.PI * 1.5;

    const perp = new THREE.Vector3();
    if (Math.abs(axis.x) < 0.9) {
        perp.crossVectors(axis, new THREE.Vector3(1, 0, 0)).normalize();
    } else {
        perp.crossVectors(axis, new THREE.Vector3(0, 1, 0)).normalize();
    }

    const points = [];
    for (let i = 0; i <= segments; i++) {
        const angle = (i / segments) * arcAngle;
        const p = perp.clone().applyAxisAngle(axis, angle).multiplyScalar(radius);
        p.add(axis.clone().multiplyScalar(2));
        points.push(p);
    }

    const curve = new THREE.CatmullRomCurve3(points);
    const curvePoints = curve.getPoints(64);
    const geo = new THREE.BufferGeometry().setFromPoints(curvePoints);

    const mat = new THREE.LineBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.6
    });

    group.add(new THREE.Line(geo, mat));

    const lastPoint = curvePoints[curvePoints.length - 1];
    const prevPoint = curvePoints[curvePoints.length - 3];
    const arrowDir = new THREE.Vector3().subVectors(lastPoint, prevPoint).normalize();

    const arrowHead = new THREE.ArrowHelper(
        arrowDir,
        lastPoint,
        0.01,
        0xfbbf24,
        0.15,
        0.08
    );
    group.add(arrowHead);

    return group;
}

export function renderLocalFrame(obj, diagramGroup) {
    const localGroup = new THREE.Group();
    localGroup.userData = { type: 'local-frame', objectId: obj.id };

    const pos = new THREE.Vector3(obj.position[0], obj.position[1], obj.position[2]);
    const localLength = 1.2;

    const dirs = [
        { dir: [1, 0, 0], color: 0xef4444 },
        { dir: [0, 1, 0], color: 0x22c55e },
        { dir: [0, 0, 1], color: 0x3b82f6 }
    ];

    for (const { dir, color } of dirs) {
        const arrow = new THREE.ArrowHelper(
            new THREE.Vector3(dir[0], dir[1], dir[2]),
            pos,
            localLength,
            color,
            localLength * 0.1,
            localLength * 0.05
        );
        arrow.line.material.transparent = true;
        arrow.line.material.opacity = 0.4;
        arrow.cone.material.transparent = true;
        arrow.cone.material.opacity = 0.4;
        localGroup.add(arrow);
    }

    diagramGroup.add(localGroup);
    return localGroup;
}
