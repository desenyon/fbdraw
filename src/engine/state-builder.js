// fbdraw - Physics Engine: State Builder
import { G } from '../utils/units.js';
import * as v from '../utils/math.js';

export function buildState(parsedInput) {
    const state = {
        objects: [],
        forces: [],
        fields: parsedInput.fields || [],
        constraints: [],
        frame: parsedInput.frame || { type: 'inertial' },
        coordinateSystem: { origin: [0, 0, 0], axes: 'standard' }
    };

    if (parsedInput.system) {
        for (const obj of parsedInput.system.objects) {
            processObject(obj, state);
        }
        if (parsedInput.system.frame) {
            state.frame = parsedInput.system.frame;
        }
    }

    for (const obj of parsedInput.objects) {
        processObject(obj, state);
    }

    for (const charge of parsedInput.charges) {
        processCharge(charge, state);
    }

    if (state.frame.type === 'non-inertial') {
        addPseudoForces(state);
    }

    inferCoordinateSystem(state);

    return state;
}

function processObject(obj, state) {
    const builtObj = {
        id: obj.id,
        shape: obj.shape,
        mass: obj.mass,
        dimensions: obj.dimensions,
        position: obj.position,
        velocity: obj.velocity,
        centerOfMass: computeCenterOfMass(obj),
        properties: obj.properties,
        surface: obj.surface || null
    };

    state.objects.push(builtObj);

    const explicitForces = new Set(obj.forces.map(f => f.type || f));
    const hasExplicitList = obj.forces.length > 0;

    if (!hasExplicitList || explicitForces.has('gravity')) {
        if (obj.mass && obj.mass > 0) {
            state.forces.push(createGravityForce(obj));
        }
    }

    if (obj.surface) {
        if (!hasExplicitList || explicitForces.has('normal')) {
            state.forces.push(createNormalForce(obj));
        }

        if (obj.surface.friction) {
            if (!hasExplicitList || explicitForces.has('friction')) {
                state.forces.push(createFrictionForce(obj));
            }
        }
    }

    if (obj.properties.springConstant) {
        state.forces.push(createSpringForce(obj));
    }

    if (obj.properties.pivot) {
        state.constraints.push({
            type: 'pivot',
            objectId: obj.id,
            pivot: obj.properties.pivot,
            rotation: obj.properties.rotation || 'fixed'
        });
    }
}

function processCharge(charge, state) {
    const chargeObj = {
        id: 'charge_' + Math.random().toString(36).substr(2, 5),
        shape: 'particle',
        mass: 0,
        dimensions: { radius: 0.05 },
        position: charge.position,
        velocity: charge.velocity,
        centerOfMass: charge.position,
        properties: { charge: charge.value }
    };

    state.objects.push(chargeObj);

    for (const field of state.fields) {
        if (field.type === 'electric') {
            const eForce = v.scale(field.vector, charge.value);
            state.forces.push({
                type: 'electric',
                objectId: chargeObj.id,
                origin: charge.position,
                direction: v.normalize(eForce),
                magnitude: v.magnitude(eForce),
                vector: eForce,
                source: 'electric_field',
                label: 'F_E'
            });
        }

        if (field.type === 'magnetic') {
            const lorentzForce = v.scale(v.cross(charge.velocity, field.vector), charge.value);
            if (!v.isZero(lorentzForce)) {
                state.forces.push({
                    type: 'lorentz',
                    objectId: chargeObj.id,
                    origin: charge.position,
                    direction: v.normalize(lorentzForce),
                    magnitude: v.magnitude(lorentzForce),
                    vector: lorentzForce,
                    source: 'magnetic_field',
                    label: 'F_B'
                });
            }
        }
    }
}

function createGravityForce(obj) {
    const mag = obj.mass * G;
    const com = computeCenterOfMass(obj);
    return {
        type: 'gravity',
        objectId: obj.id,
        origin: com,
        direction: [0, -1, 0],
        magnitude: mag,
        vector: [0, -mag, 0],
        source: 'earth',
        label: 'W'
    };
}

function createNormalForce(obj) {
    const surface = obj.surface;
    let normalDir;
    let mag;

    if (surface.type === 'incline') {
        const angle = surface.angle;
        normalDir = v.normalize([-Math.sin(angle), Math.cos(angle), 0]);
        mag = obj.mass * G * Math.cos(angle);
    } else {
        normalDir = [0, 1, 0];
        mag = obj.mass * G;
    }

    const com = computeCenterOfMass(obj);

    return {
        type: 'normal',
        objectId: obj.id,
        origin: com,
        direction: normalDir,
        magnitude: mag,
        vector: v.scale(normalDir, mag),
        source: surface.type,
        label: 'N'
    };
}

function createFrictionForce(obj) {
    const surface = obj.surface;
    const mu = surface.friction === 'kinetic' ? surface.mu_k : surface.mu_s;

    let frictionDir;
    let normalMag;

    if (surface.type === 'incline') {
        const angle = surface.angle;
        frictionDir = v.normalize([Math.cos(angle), Math.sin(angle), 0]);
        normalMag = obj.mass * G * Math.cos(angle);
    } else {
        frictionDir = [-1, 0, 0];
        normalMag = obj.mass * G;
    }

    const mag = mu * normalMag;
    const com = computeCenterOfMass(obj);

    return {
        type: 'friction',
        objectId: obj.id,
        origin: com,
        direction: frictionDir,
        magnitude: mag,
        vector: v.scale(frictionDir, mag),
        source: `${surface.friction}_friction`,
        label: 'f_k'
    };
}

function createSpringForce(obj) {
    const k = obj.properties.springConstant;
    const x = obj.properties.displacement || 0;
    const mag = k * Math.abs(x);
    const dir = x > 0 ? [0, 1, 0] : [0, -1, 0];

    return {
        type: 'spring',
        objectId: obj.id,
        origin: obj.position,
        direction: dir,
        magnitude: mag,
        vector: v.scale(dir, mag),
        source: 'spring',
        label: 'F_s'
    };
}

function addPseudoForces(state) {
    const omega = state.frame.omega;
    const axis = state.frame.axis || [0, 1, 0];

    for (const obj of state.objects) {
        if (!obj.mass || obj.mass <= 0) continue;

        const r = v.rejectFrom(obj.position, axis);
        if (!v.isZero(r)) {
            const centrifugalMag = obj.mass * omega * omega * v.magnitude(r);
            const centrifugalDir = v.normalize(r);
            state.forces.push({
                type: 'centrifugal',
                objectId: obj.id,
                origin: obj.centerOfMass,
                direction: centrifugalDir,
                magnitude: centrifugalMag,
                vector: v.scale(centrifugalDir, centrifugalMag),
                source: 'non-inertial_frame',
                label: 'F_cf'
            });
        }

        if (!v.isZero(obj.velocity)) {
            const omegaVec = v.scale(axis, omega);
            const coriolisVec = v.scale(v.cross(omegaVec, obj.velocity), -2 * obj.mass);
            if (!v.isZero(coriolisVec)) {
                state.forces.push({
                    type: 'coriolis',
                    objectId: obj.id,
                    origin: obj.centerOfMass,
                    direction: v.normalize(coriolisVec),
                    magnitude: v.magnitude(coriolisVec),
                    vector: coriolisVec,
                    source: 'non-inertial_frame',
                    label: 'F_cor'
                });
            }
        }
    }
}

function computeCenterOfMass(obj) {
    return [...obj.position];
}

function computeSurfaceContact(obj) {
    const pos = [...obj.position];
    if (obj.shape === 'sphere' && obj.dimensions.radius) {
        pos[1] -= obj.dimensions.radius;
    } else if (obj.shape === 'block') {
        const h = obj.dimensions.height || 0.5;
        pos[1] -= h / 2;
    }
    return pos;
}

function inferCoordinateSystem(state) {
    state.coordinateSystem = {
        origin: [0, 0, 0],
        axes: 'standard',
        xLabel: 'x',
        yLabel: 'y',
        zLabel: 'z'
    };
}
