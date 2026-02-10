// fbdraw - Physics Engine: Validation

export class ValidationError extends Error {
    constructor(message, rule = null) {
        super(message);
        this.name = 'ValidationError';
        this.rule = rule;
    }
}

export function validate(parsedState) {
    const errors = [];

    for (const obj of parsedState.objects) {
        validateObject(obj, parsedState, errors);
    }

    for (const charge of parsedState.charges) {
        validateCharge(charge, parsedState, errors);
    }

    for (const field of parsedState.fields) {
        validateField(field, errors);
    }

    if (parsedState.frame) {
        validateFrame(parsedState.frame, parsedState, errors);
    }

    if (parsedState.system) {
        validateSystem(parsedState.system, parsedState, errors);
    }

    if (errors.length > 0) {
        const msg = errors.map((e, i) => `[${i + 1}] ${e.message}`).join('\n');
        const err = new ValidationError(`Physics validation failed:\n${msg}`);
        err.errors = errors;
        throw err;
    }

    return true;
}

function validateObject(obj, state, errors) {
    if (obj.mass !== null && obj.mass <= 0) {
        errors.push(new ValidationError(
            `Object "${obj.id}": mass must be positive (got ${obj.mass})`,
            'positive_mass'
        ));
    }

    if (obj.surface) {
        if (obj.surface.type === 'incline' && (obj.surface.angle <= 0 || obj.surface.angle >= Math.PI / 2)) {
            if (obj.surface.angle <= 0 || obj.surface.angle >= Math.PI / 2) {
                errors.push(new ValidationError(
                    `Object "${obj.id}": incline angle must be between 0 and 90 degrees (exclusive)`,
                    'valid_angle'
                ));
            }
        }

        if (obj.surface.friction) {
            if (obj.surface.friction === 'kinetic' && (obj.surface.mu_k === null || obj.surface.mu_k === undefined)) {
                errors.push(new ValidationError(
                    `Object "${obj.id}": kinetic friction specified but mu_k not provided`,
                    'friction_coefficient'
                ));
            }
            if (obj.surface.friction === 'static' && (obj.surface.mu_s === null || obj.surface.mu_s === undefined)) {
                errors.push(new ValidationError(
                    `Object "${obj.id}": static friction specified but mu_s not provided`,
                    'friction_coefficient'
                ));
            }
            if (obj.surface.mu_k !== null && obj.surface.mu_k !== undefined && obj.surface.mu_k < 0) {
                errors.push(new ValidationError(
                    `Object "${obj.id}": mu_k must be non-negative`,
                    'positive_friction'
                ));
            }
            if (obj.surface.mu_s !== null && obj.surface.mu_s !== undefined && obj.surface.mu_s < 0) {
                errors.push(new ValidationError(
                    `Object "${obj.id}": mu_s must be non-negative`,
                    'positive_friction'
                ));
            }
        }
    }

    const forceTypes = obj.forces.map(f => f.type || f);
    const seen = new Set();
    for (const ft of forceTypes) {
        if (seen.has(ft)) {
            errors.push(new ValidationError(
                `Object "${obj.id}": duplicate force "${ft}" specified`,
                'no_duplicates'
            ));
        }
        seen.add(ft);
    }
}

function validateCharge(charge, state, errors) {
    if (charge.value === 0) {
        errors.push(new ValidationError(
            'Charge value is zero; no electromagnetic interaction',
            'nonzero_charge'
        ));
    }
}

function validateField(field, errors) {
    if (field.type === 'magnetic' || field.type === 'electric') {
        const mag = Math.sqrt(
            field.vector[0] ** 2 +
            field.vector[1] ** 2 +
            field.vector[2] ** 2
        );
        if (mag === 0 && !field.magnitude) {
            errors.push(new ValidationError(
                `${field.type} field has zero magnitude`,
                'nonzero_field'
            ));
        }
    }
}

function validateFrame(frame, state, errors) {
    if (frame.type === 'non-inertial' && frame.omega === 0) {
        errors.push(new ValidationError(
            'Non-inertial frame specified but omega_frame is zero',
            'nonzero_omega'
        ));
    }
}

function validateSystem(system, state, errors) {
    if (system.type === 'rigid body' || system.type === 'rigid_body') {
        for (const obj of system.objects) {
            if (obj.mass === null) {
                errors.push(new ValidationError(
                    `Rigid body "${obj.id}": mass is required`,
                    'rigid_body_mass'
                ));
            }
        }
    }
}
