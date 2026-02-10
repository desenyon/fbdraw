// fbdraw - Renderer: Field Visualization
import * as THREE from 'three';
import { FIELD_COLORS } from '../utils/colors.js';

const FIELD_GRID_SIZE = 6;
const FIELD_GRID_STEP = 1.2;
const ARROW_SCALE = 0.6;

export function renderFields(state, diagramGroup) {
    for (const field of state.fields) {
        switch (field.type) {
            case 'electric':
                renderVectorField(field, diagramGroup, FIELD_COLORS.electric);
                break;
            case 'magnetic':
                renderMagneticField(field, diagramGroup, FIELD_COLORS.magnetic);
                break;
            case 'gravitational':
                renderVectorField(field, diagramGroup, FIELD_COLORS.gravitational);
                break;
        }
    }
}

function renderVectorField(field, group, color) {
    const fieldGroup = new THREE.Group();
    fieldGroup.userData = { type: 'field-vis', fieldType: field.type };

    const dir = new THREE.Vector3(
        field.vector[0],
        field.vector[1],
        field.vector[2]
    );

    if (dir.length() === 0) return;
    const normDir = dir.clone().normalize();

    const halfGrid = FIELD_GRID_SIZE / 2;

    for (let x = -halfGrid; x <= halfGrid; x += FIELD_GRID_STEP) {
        for (let y = -halfGrid; y <= halfGrid; y += FIELD_GRID_STEP) {
            for (let z = -halfGrid; z <= halfGrid; z += FIELD_GRID_STEP) {
                const pos = new THREE.Vector3(x, y, z);
                const arrowLen = ARROW_SCALE;
                const headLen = arrowLen * 0.25;
                const headWidth = arrowLen * 0.1;

                const arrow = new THREE.ArrowHelper(
                    normDir, pos, arrowLen, color, headLen, headWidth
                );

                arrow.line.material.transparent = true;
                arrow.line.material.opacity = 0.35;
                arrow.cone.material.transparent = true;
                arrow.cone.material.opacity = 0.45;

                fieldGroup.add(arrow);
            }
        }
    }

    group.add(fieldGroup);
}

function renderMagneticField(field, group, color) {
    const fieldGroup = new THREE.Group();
    fieldGroup.userData = { type: 'field-vis', fieldType: 'magnetic' };

    const dir = new THREE.Vector3(
        field.vector[0],
        field.vector[1],
        field.vector[2]
    );

    if (dir.length() === 0) return;
    const normDir = dir.clone().normalize();

    const isOutOfPage = Math.abs(normDir.z) > 0.9;
    const isIntoPage = isOutOfPage && normDir.z > 0;

    if (isOutOfPage) {
        const halfGrid = FIELD_GRID_SIZE / 2;
        for (let x = -halfGrid; x <= halfGrid; x += FIELD_GRID_STEP) {
            for (let y = -halfGrid; y <= halfGrid; y += FIELD_GRID_STEP) {
                const markerGroup = new THREE.Group();
                markerGroup.position.set(x, y, 0);

                if (isIntoPage) {
                    const size = 0.15;
                    const mat = new THREE.LineBasicMaterial({ color, opacity: 0.5, transparent: true });

                    const g1 = new THREE.BufferGeometry().setFromPoints([
                        new THREE.Vector3(-size, -size, 0),
                        new THREE.Vector3(size, size, 0)
                    ]);
                    const g2 = new THREE.BufferGeometry().setFromPoints([
                        new THREE.Vector3(-size, size, 0),
                        new THREE.Vector3(size, -size, 0)
                    ]);
                    markerGroup.add(new THREE.Line(g1, mat));
                    markerGroup.add(new THREE.Line(g2, mat));

                    const circleGeo = new THREE.RingGeometry(0.18, 0.2, 16);
                    const circleMat = new THREE.MeshBasicMaterial({
                        color, side: THREE.DoubleSide, transparent: true, opacity: 0.4
                    });
                    markerGroup.add(new THREE.Mesh(circleGeo, circleMat));
                } else {
                    const dotGeo = new THREE.CircleGeometry(0.06, 16);
                    const dotMat = new THREE.MeshBasicMaterial({
                        color, side: THREE.DoubleSide, transparent: true, opacity: 0.6
                    });
                    markerGroup.add(new THREE.Mesh(dotGeo, dotMat));

                    const circleGeo = new THREE.RingGeometry(0.18, 0.2, 16);
                    const circleMat = new THREE.MeshBasicMaterial({
                        color, side: THREE.DoubleSide, transparent: true, opacity: 0.4
                    });
                    markerGroup.add(new THREE.Mesh(circleGeo, circleMat));
                }

                fieldGroup.add(markerGroup);
            }
        }
    } else {
        renderVectorField(field, group, color);
        return;
    }

    group.add(fieldGroup);
}

export function renderStreamlines(field, group, color, count = 8) {
    const dir = new THREE.Vector3(
        field.vector[0],
        field.vector[1],
        field.vector[2]
    ).normalize();

    const perp1 = new THREE.Vector3();
    if (Math.abs(dir.x) < 0.9) {
        perp1.crossVectors(dir, new THREE.Vector3(1, 0, 0)).normalize();
    } else {
        perp1.crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
    }

    for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const radius = 2;
        const offset = perp1.clone().applyAxisAngle(dir, angle).multiplyScalar(radius);

        const points = [];
        for (let t = -5; t <= 5; t += 0.3) {
            points.push(new THREE.Vector3().copy(dir).multiplyScalar(t).add(offset));
        }

        const curve = new THREE.CatmullRomCurve3(points);
        const curvePoints = curve.getPoints(50);
        const geo = new THREE.BufferGeometry().setFromPoints(curvePoints);
        const mat = new THREE.LineBasicMaterial({
            color,
            transparent: true,
            opacity: 0.25
        });

        group.add(new THREE.Line(geo, mat));
    }
}
