// fbdraw - Physics Engine: Input Parser
import yaml from 'js-yaml';
import { parseValue } from '../utils/units.js';

export class ParseError extends Error {
    constructor(message, line = null) {
        super(message);
        this.name = 'ParseError';
        this.line = line;
    }
}

export function parse(input) {
    const trimmed = input.trim();
    if (!trimmed) {
        throw new ParseError('Empty input: no physics description provided');
    }

    let raw;
    try {
        raw = yaml.load(trimmed);
    } catch (e) {
        throw new ParseError(`Syntax error: ${e.message}`, e.mark?.line);
    }

    if (!raw || typeof raw !== 'object') {
        throw new ParseError('Input must be a structured physics description (key-value pairs)');
    }

    return normalizeInput(raw);
}

function normalizeInput(raw) {
    const state = {
        type: 'unknown',
        objects: [],
        fields: [],
        charges: [],
        constraints: [],
        frame: null,
        rawInput: raw
    };

    if (raw.system) {
        state.type = 'system';
        state.system = normalizeSystem(raw);
    } else if (raw.charge !== undefined) {
        state.type = 'charge';
        state.charges.push(normalizeCharge(raw));
    } else if (raw.object) {
        state.type = 'object';
        state.objects.push(normalizeObject(raw));
    } else if (raw.objects && Array.isArray(raw.objects)) {
        state.type = 'multi-object';
        for (const obj of raw.objects) {
            state.objects.push(normalizeObject(obj));
        }
    } else if (raw.field) {
        state.type = 'field';
        state.fields.push(normalizeField(raw));
    } else {
        state.type = 'object';
        state.objects.push(normalizeObject(raw));
    }

    if (raw.magnetic_field || raw.electric_field) {
        if (raw.magnetic_field) {
            const parsed = parseValue(raw.magnetic_field);
            state.fields.push({
                type: 'magnetic',
                vector: parsed.isVector ? parsed.value : [0, 0, parsed.value],
                unit: parsed.unit || 'T'
            });
        }
        if (raw.electric_field) {
            const parsed = parseValue(raw.electric_field);
            state.fields.push({
                type: 'electric',
                vector: parsed.isVector ? parsed.value : [0, parsed.value, 0],
                unit: parsed.unit || 'N/C'
            });
        }
    }

    if (raw.frame) {
        state.frame = normalizeFrame(raw);
    }

    return state;
}

function normalizeObject(raw) {
    const obj = {
        id: raw.object || raw.name || raw.id || 'object_' + Math.random().toString(36).substr(2, 5),
        shape: raw.shape || inferShape(raw),
        mass: null,
        dimensions: {},
        position: [0, 0, 0],
        velocity: [0, 0, 0],
        forces: [],
        surface: null,
        properties: {}
    };

    if (raw.mass) {
        const parsed = parseValue(raw.mass);
        obj.mass = parsed.value;
    }

    if (raw.radius) {
        const parsed = parseValue(raw.radius);
        obj.dimensions.radius = parsed.value;
    }
    if (raw.length) {
        const parsed = parseValue(raw.length);
        obj.dimensions.length = parsed.value;
    }
    if (raw.width) {
        const parsed = parseValue(raw.width);
        obj.dimensions.width = parsed.value;
    }
    if (raw.height) {
        const parsed = parseValue(raw.height);
        obj.dimensions.height = parsed.value;
    }

    if (raw.position) {
        const parsed = parseValue(raw.position);
        if (parsed.isVector) obj.position = parsed.value;
    }
    if (raw.velocity) {
        const parsed = parseValue(raw.velocity);
        if (parsed.isVector) obj.velocity = parsed.value;
    }

    if (raw.surface) {
        obj.surface = {
            type: raw.surface,
            angle: 0,
            friction: null,
            mu_s: null,
            mu_k: null
        };
        if (raw.angle) {
            const parsed = parseValue(raw.angle);
            obj.surface.angle = parsed.value;
        }
        if (raw.friction) {
            obj.surface.friction = raw.friction;
        }
        if (raw.mu_s !== undefined) {
            obj.surface.mu_s = parseFloat(raw.mu_s);
        }
        if (raw.mu_k !== undefined) {
            obj.surface.mu_k = parseFloat(raw.mu_k);
        }
    }

    if (raw.forces) {
        if (Array.isArray(raw.forces)) {
            obj.forces = raw.forces.map(f => typeof f === 'string' ? { type: f } : f);
        }
    }

    if (raw.pivot) obj.properties.pivot = raw.pivot;
    if (raw.rotation) obj.properties.rotation = raw.rotation;
    if (raw.omega !== undefined) {
        const parsed = parseValue(raw.omega);
        obj.properties.omega = parsed.value;
    }
    if (raw.spring_constant !== undefined) {
        const parsed = parseValue(raw.spring_constant);
        obj.properties.springConstant = parsed.value;
    }
    if (raw.displacement !== undefined) {
        const parsed = parseValue(raw.displacement);
        obj.properties.displacement = parsed.value;
    }
    if (raw.damping !== undefined) {
        const parsed = parseValue(raw.damping);
        obj.properties.damping = parsed.value;
    }

    return obj;
}

function normalizeSystem(raw) {
    const system = {
        type: raw.system,
        objects: []
    };

    const obj = normalizeObject(raw);
    system.objects.push(obj);

    if (raw.frame) {
        system.frame = normalizeFrame(raw);
    }

    return system;
}

function normalizeCharge(raw) {
    const charge = {
        value: 0,
        position: [0, 0, 0],
        velocity: [0, 0, 0]
    };

    if (typeof raw.charge === 'string') {
        const match = raw.charge.match(/^([+-]?\d*\.?\d+)\s*e$/i);
        if (match) {
            charge.value = parseFloat(match[1]) * 1.602176634e-19;
        } else {
            const parsed = parseValue(raw.charge);
            charge.value = parsed.value;
        }
    } else {
        charge.value = raw.charge;
    }

    if (raw.position) {
        const parsed = parseValue(raw.position);
        if (parsed.isVector) charge.position = parsed.value;
    }
    if (raw.velocity) {
        const parsed = parseValue(raw.velocity);
        if (parsed.isVector) charge.velocity = parsed.value;
    }

    return charge;
}

function normalizeField(raw) {
    const field = {
        type: raw.field,
        vector: [0, 0, 0],
        region: 'uniform'
    };

    if (raw.direction) {
        const parsed = parseValue(raw.direction);
        if (parsed.isVector) field.vector = parsed.value;
    }
    if (raw.magnitude) {
        const parsed = parseValue(raw.magnitude);
        field.magnitude = parsed.value;
    }

    return field;
}

function normalizeFrame(raw) {
    const frame = {
        type: raw.frame || 'inertial',
        omega: 0,
        axis: [0, 1, 0]
    };

    if (raw.omega_frame) {
        const parsed = parseValue(raw.omega_frame);
        frame.omega = parsed.value;
    }
    if (raw.frame_axis) {
        const parsed = parseValue(raw.frame_axis);
        if (parsed.isVector) frame.axis = parsed.value;
    }

    return frame;
}

function inferShape(raw) {
    if (raw.radius && raw.height) return 'cylinder';
    if (raw.radius) return 'sphere';
    if (raw.shape) return raw.shape;
    return 'block';
}
