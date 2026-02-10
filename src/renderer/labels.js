// fbdraw - Renderer: Occlusion-Aware Labels
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { FORCE_COLORS } from '../utils/colors.js';

export function renderLabels(state, diagramGroup) {
    const labels = [];

    for (const force of state.forces) {
        const label = createForceLabel(force);
        if (label) {
            diagramGroup.add(label);
            labels.push(label);
        }
    }

    for (const obj of state.objects) {
        const label = createObjectLabel(obj);
        if (label) {
            diagramGroup.add(label);
            labels.push(label);
        }
    }

    return labels;
}

function createForceLabel(force) {
    const el = document.createElement('div');
    el.className = 'force-label';

    const color = FORCE_COLORS[force.type] || FORCE_COLORS.default;
    const hexColor = '#' + new THREE.Color(color).getHexString();

    el.innerHTML = `
    <span class="force-label-name" style="color: ${hexColor}">${formatForceLabel(force.label)}</span>
    <span class="force-label-mag">${formatMagnitude(force.magnitude)} N</span>
  `;

    el.style.cssText = `
    font-family: 'SF Mono', 'Fira Code', 'Cascadia Code', monospace;
    font-size: 11px;
    padding: 3px 8px;
    background: rgba(10, 10, 15, 0.85);
    border: 1px solid ${hexColor}40;
    border-radius: 4px;
    pointer-events: none;
    white-space: nowrap;
    backdrop-filter: blur(4px);
    letter-spacing: 0.3px;
  `;

    const labelObj = new CSS2DObject(el);

    const offset = getLabelOffset(force);
    labelObj.position.set(
        force.origin[0] + force.direction[0] * (force.magnitude * 0.15 + 0.3) + offset[0],
        force.origin[1] + force.direction[1] * (force.magnitude * 0.15 + 0.3) + offset[1],
        force.origin[2] + force.direction[2] * (force.magnitude * 0.15 + 0.3) + offset[2]
    );

    labelObj.userData = { type: 'force-label', forceType: force.type };

    return labelObj;
}

function createObjectLabel(obj) {
    const el = document.createElement('div');
    el.className = 'object-label';

    let text = obj.id;
    if (obj.mass) {
        text += ` (${obj.mass} kg)`;
    }
    if (obj.properties?.charge) {
        const q = obj.properties.charge;
        const eCharge = q / 1.602176634e-19;
        text = `q = ${eCharge.toFixed(0)}e`;
    }

    el.textContent = text;
    el.style.cssText = `
    font-family: 'SF Mono', 'Fira Code', monospace;
    font-size: 10px;
    color: #94a3b8;
    padding: 2px 6px;
    background: rgba(10, 10, 15, 0.7);
    border-radius: 3px;
    pointer-events: none;
    white-space: nowrap;
  `;

    const labelObj = new CSS2DObject(el);
    labelObj.position.set(
        obj.position[0],
        obj.position[1] + (obj.dimensions?.height || 0.5) / 2 + 0.3,
        obj.position[2]
    );

    labelObj.userData = { type: 'object-label', objectId: obj.id };

    return labelObj;
}

function formatForceLabel(label) {
    if (!label) return 'F';
    return label
        .replace(/F_(\w+)/, 'F<sub>$1</sub>')
        .replace(/f_(\w+)/, 'f<sub>$1</sub>')
        .replace(/mu_(\w+)/, '&mu;<sub>$1</sub>');
}

function formatMagnitude(mag) {
    if (mag === undefined || mag === null) return '?';
    if (mag < 0.01) return mag.toExponential(2);
    if (mag < 100) return mag.toFixed(2);
    return mag.toFixed(1);
}

function getLabelOffset(force) {
    const offset = [0.15, 0.1, 0];

    if (force.type === 'gravity' || force.type === 'weight') {
        offset[0] = 0.25;
        offset[1] = -0.1;
    } else if (force.type === 'normal') {
        offset[0] = -0.2;
        offset[1] = 0.15;
    } else if (force.type === 'friction') {
        offset[0] = 0.15;
        offset[1] = 0.2;
    }

    return offset;
}

export function toggleLabels(labels, visible) {
    for (const label of labels) {
        label.visible = visible;
    }
}
