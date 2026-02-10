// fbdraw - Physics Engine: Specification Generator

import { generateEquations } from './equations.js';

export function generateSpec(state) {
    const equations = generateEquations(state);

    const spec = {
        system: {
            frame: state.frame.type,
            coordinateSystem: state.coordinateSystem
        },
        objects: state.objects.map(obj => ({
            id: obj.id,
            shape: obj.shape,
            mass: obj.mass,
            dimensions: obj.dimensions,
            position: obj.position,
            velocity: obj.velocity,
            centerOfMass: obj.centerOfMass
        })),
        forces: state.forces.map(f => ({
            type: f.type,
            objectId: f.objectId,
            origin: f.origin,
            direction: f.direction,
            magnitude: f.magnitude,
            vector: f.vector,
            source: f.source,
            label: f.label
        })),
        fields: state.fields.map(f => ({
            type: f.type,
            vector: f.vector,
            magnitude: f.magnitude,
            unit: f.unit,
            region: f.region
        })),
        constraints: state.constraints,
        frames: [{
            type: state.frame.type,
            omega: state.frame.omega || 0,
            axis: state.frame.axis || [0, 1, 0]
        }],
        equations: equations.map(eq => ({
            objectId: eq.objectId,
            type: eq.type,
            symbolic: eq.symbolic,
            numeric: eq.numeric,
            latex: eq.latex,
            latexResult: eq.latexResult,
            latexMagnitude: eq.latexMagnitude
        })),
        assumptions: buildAssumptions(state),
        units: 'SI'
    };

    return spec;
}

function buildAssumptions(state) {
    const assumptions = [];

    if (state.frame.type === 'inertial') {
        assumptions.push('Inertial reference frame');
    }

    for (const obj of state.objects) {
        if (obj.shape === 'particle' || (obj.dimensions && Object.keys(obj.dimensions).length === 0)) {
            assumptions.push(`Object "${obj.id}" treated as point mass`);
        }
    }

    const hasGravity = state.forces.some(f => f.type === 'gravity');
    if (hasGravity) {
        assumptions.push('Uniform gravitational field (g = 9.80665 m/s^2)');
        assumptions.push('Near Earth surface approximation');
    }

    for (const field of state.fields) {
        if (field.region === 'uniform') {
            assumptions.push(`Uniform ${field.type} field`);
        }
    }

    return assumptions;
}
