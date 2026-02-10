// fbdraw - Utility: SI Unit Handling

export const SI_UNITS = {
    mass: 'kg',
    length: 'm',
    time: 's',
    force: 'N',
    velocity: 'm/s',
    acceleration: 'm/s^2',
    angle: 'rad',
    angular_velocity: 'rad/s',
    angular_acceleration: 'rad/s^2',
    energy: 'J',
    pressure: 'Pa',
    charge: 'C',
    electric_field: 'N/C',
    magnetic_field: 'T',
    current: 'A',
    voltage: 'V',
    frequency: 'Hz',
    spring_constant: 'N/m',
    damping: 'N*s/m',
    density: 'kg/m^3',
    moment_of_inertia: 'kg*m^2',
    torque: 'N*m'
};

const ANGLE_CONVERSIONS = {
    deg: Math.PI / 180,
    degrees: Math.PI / 180,
    rad: 1,
    radians: 1,
    rev: 2 * Math.PI,
    revolutions: 2 * Math.PI
};

export function parseValue(str) {
    if (typeof str === 'number') return { value: str, unit: null };

    const s = String(str).trim();

    const vectorMatch = s.match(/^<\s*([^,]+)\s*,\s*([^,]+)\s*,\s*([^>]+)\s*>\s*(.*)$/);
    if (vectorMatch) {
        const x = parseFloat(vectorMatch[1]);
        const y = parseFloat(vectorMatch[2]);
        const z = parseFloat(vectorMatch[3]);
        const unit = vectorMatch[4].trim() || null;
        return { value: [x, y, z], unit, isVector: true };
    }

    const scalarMatch = s.match(/^([+-]?\d*\.?\d+(?:e[+-]?\d+)?)\s*(.*)$/i);
    if (scalarMatch) {
        let value = parseFloat(scalarMatch[1]);
        const unit = scalarMatch[2].trim() || null;

        if (unit && ANGLE_CONVERSIONS[unit]) {
            value *= ANGLE_CONVERSIONS[unit];
            return { value, unit: 'rad', converted: true };
        }

        return { value, unit };
    }

    return { value: s, unit: null, raw: true };
}

export function formatValue(value, unit) {
    if (Array.isArray(value)) {
        const formatted = value.map(v => typeof v === 'number' ? v.toFixed(2) : v);
        return `<${formatted.join(', ')}>${unit ? ' ' + unit : ''}`;
    }
    if (typeof value === 'number') {
        const formatted = Math.abs(value) < 0.01 ? value.toExponential(2) : value.toFixed(2);
        return `${formatted}${unit ? ' ' + unit : ''}`;
    }
    return String(value);
}

export const G = 9.80665;
export const COULOMB_K = 8.9875517873681764e9;
export const EPSILON_0 = 8.854187817e-12;
export const MU_0 = 1.2566370614e-6;
export const ELEMENTARY_CHARGE = 1.602176634e-19;
