// fbdraw - Utility: Color Scheme Definitions

export const FORCE_COLORS = {
    gravity: 0xf59e0b,
    weight: 0xf59e0b,
    normal: 0x06b6d4,
    contact: 0x06b6d4,
    friction: 0xf97316,
    tension: 0x6366f1,
    spring: 0x22c55e,
    drag: 0x94a3b8,
    buoyancy: 0x38bdf8,
    electric: 0xe879f9,
    magnetic: 0xc084fc,
    lorentz: 0xc084fc,
    constraint: 0x10b981,
    centripetal: 0xfbbf24,
    coriolis: 0xfb7185,
    centrifugal: 0xfbbf24,
    applied: 0xf43f5e,
    default: 0x94a3b8
};

export const FORCE_CATEGORY = {
    gravity: 'gravity',
    weight: 'gravity',
    normal: 'contact',
    friction: 'contact',
    tension: 'contact',
    spring: 'contact',
    drag: 'contact',
    buoyancy: 'contact',
    electric: 'field',
    magnetic: 'field',
    lorentz: 'field',
    centripetal: 'constraint',
    coriolis: 'constraint',
    centrifugal: 'constraint',
    constraint: 'constraint',
    applied: 'contact'
};

export const OBJECT_COLORS = {
    default: 0x4a5568,
    surface: 0x2a3a4e,
    incline: 0x2a3a4e,
    block: 0x5a6a7e,
    sphere: 0x5a6a7e,
    disk: 0x5a6a7e,
    cylinder: 0x5a6a7e,
    particle: 0xa0aec0
};

export const FIELD_COLORS = {
    electric: 0xe879f9,
    magnetic: 0xc084fc,
    gravitational: 0xf59e0b
};

export const UI_COLORS = {
    background: '#0a0a0f',
    surface: '#111118',
    surfaceAlt: '#16161f',
    border: '#1e1e2e',
    borderActive: '#3b3b5c',
    text: '#e2e8f0',
    textMuted: '#64748b',
    textDim: '#475569',
    accent: '#6366f1',
    accentGlow: '#6366f140',
    error: '#ef4444',
    errorGlow: '#ef444420',
    success: '#10b981',
    warning: '#f59e0b'
};
