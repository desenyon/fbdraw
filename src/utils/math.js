// fbdraw - Utility: Vector Math

export function vec3(x = 0, y = 0, z = 0) {
    return [x, y, z];
}

export function add(a, b) {
    return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

export function sub(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

export function scale(v, s) {
    return [v[0] * s, v[1] * s, v[2] * s];
}

export function dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export function cross(a, b) {
    return [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0]
    ];
}

export function magnitude(v) {
    return Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
}

export function normalize(v) {
    const m = magnitude(v);
    if (m === 0) return [0, 0, 0];
    return [v[0] / m, v[1] / m, v[2] / m];
}

export function negate(v) {
    return [-v[0], -v[1], -v[2]];
}

export function rotateAroundAxis(v, axis, angle) {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const k = normalize(axis);
    const kdotv = dot(k, v);
    const kcrossv = cross(k, v);

    return [
        v[0] * c + kcrossv[0] * s + k[0] * kdotv * (1 - c),
        v[1] * c + kcrossv[1] * s + k[1] * kdotv * (1 - c),
        v[2] * c + kcrossv[2] * s + k[2] * kdotv * (1 - c)
    ];
}

export function angleBetween(a, b) {
    const d = dot(normalize(a), normalize(b));
    return Math.acos(Math.max(-1, Math.min(1, d)));
}

export function projectOnto(v, onto) {
    const n = normalize(onto);
    return scale(n, dot(v, n));
}

export function rejectFrom(v, from) {
    return sub(v, projectOnto(v, from));
}

export function isZero(v, epsilon = 1e-10) {
    return magnitude(v) < epsilon;
}
