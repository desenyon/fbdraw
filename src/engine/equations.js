// fbdraw - Physics Engine: Equation Generator

export function generateEquations(state) {
    const equations = [];

    for (const obj of state.objects) {
        const objForces = state.forces.filter(f => f.objectId === obj.id);
        if (objForces.length === 0) continue;

        const newtonEqs = generateNewtonEquations(obj, objForces);
        equations.push(...newtonEqs);

        const vectorEq = generateVectorEquation(obj, objForces);
        equations.push(vectorEq);

        const energyEq = generateEnergyEquation(obj, objForces, state);
        if (energyEq) equations.push(energyEq);

        const accelEq = generateAccelerationEquation(obj, objForces);
        if (accelEq) equations.push(accelEq);
    }

    return equations;
}

function generateNewtonEquations(obj, forces) {
    const equations = [];
    const mass = obj.mass || 'm';

    const sumFx = forces.reduce((sum, f) => sum + (f.vector?.[0] || 0), 0);
    const sumFy = forces.reduce((sum, f) => sum + (f.vector?.[1] || 0), 0);
    const sumFz = forces.reduce((sum, f) => sum + (f.vector?.[2] || 0), 0);

    const forceLabelsX = forces
        .filter(f => f.vector && Math.abs(f.vector[0]) > 1e-10)
        .map(f => ({ label: f.label || f.type, value: f.vector[0] }));

    const forceLabelsY = forces
        .filter(f => f.vector && Math.abs(f.vector[1]) > 1e-10)
        .map(f => ({ label: f.label || f.type, value: f.vector[1] }));

    const forceLabelsZ = forces
        .filter(f => f.vector && Math.abs(f.vector[2]) > 1e-10)
        .map(f => ({ label: f.label || f.type, value: f.vector[2] }));

    const ax = typeof mass === 'number' && mass > 0 ? (sumFx / mass).toFixed(3) : 'a_x';
    const ay = typeof mass === 'number' && mass > 0 ? (sumFy / mass).toFixed(3) : 'a_y';
    const az = typeof mass === 'number' && mass > 0 ? (sumFz / mass).toFixed(3) : 'a_z';

    const buildLatexSum = (forceList) => {
        if (forceList.length === 0) return '0';
        return forceList.map((f, i) => {
            const sign = f.value >= 0 ? (i === 0 ? '' : '+') : '-';
            const val = Math.abs(f.value).toFixed(2);
            return `${sign} ${val}`;
        }).join(' ');
    };

    const mStr = typeof mass === 'number' ? mass : 'm';

    equations.push({
        objectId: obj.id,
        type: 'newton_x',
        symbolic: `Sum(F_x) = ${mass} * a_x`,
        numeric: `${sumFx.toFixed(3)} = ${mass} * ${ax}`,
        latex: `\\sum F_x = ${buildLatexSum(forceLabelsX)} = ${sumFx.toFixed(2)} \\text{ N}`,
        latexResult: `a_x = \\frac{${sumFx.toFixed(2)}}{${mStr}} = ${ax} \\text{ m/s}^2`,
        forceTerms: forceLabelsX.map(f => `${f.value >= 0 ? '+' : ''}${f.value.toFixed(3)}`),
        result: { sumF: sumFx, acceleration: typeof mass === 'number' ? sumFx / mass : null }
    });

    equations.push({
        objectId: obj.id,
        type: 'newton_y',
        symbolic: `Sum(F_y) = ${mass} * a_y`,
        numeric: `${sumFy.toFixed(3)} = ${mass} * ${ay}`,
        latex: `\\sum F_y = ${buildLatexSum(forceLabelsY)} = ${sumFy.toFixed(2)} \\text{ N}`,
        latexResult: `a_y = \\frac{${sumFy.toFixed(2)}}{${mStr}} = ${ay} \\text{ m/s}^2`,
        forceTerms: forceLabelsY.map(f => `${f.value >= 0 ? '+' : ''}${f.value.toFixed(3)}`),
        result: { sumF: sumFy, acceleration: typeof mass === 'number' ? sumFy / mass : null }
    });

    if (Math.abs(sumFz) > 1e-10 || forceLabelsZ.length > 0) {
        equations.push({
            objectId: obj.id,
            type: 'newton_z',
            symbolic: `Sum(F_z) = ${mass} * a_z`,
            numeric: `${sumFz.toFixed(3)} = ${mass} * ${az}`,
            latex: `\\sum F_z = ${buildLatexSum(forceLabelsZ)} = ${sumFz.toFixed(2)} \\text{ N}`,
            latexResult: `a_z = \\frac{${sumFz.toFixed(2)}}{${mStr}} = ${az} \\text{ m/s}^2`,
            forceTerms: forceLabelsZ.map(f => `${f.value >= 0 ? '+' : ''}${f.value.toFixed(3)}`),
            result: { sumF: sumFz, acceleration: typeof mass === 'number' ? sumFz / mass : null }
        });
    }

    return equations;
}

function generateVectorEquation(obj, forces) {
    const totalForce = [0, 0, 0];
    for (const f of forces) {
        if (f.vector) {
            totalForce[0] += f.vector[0];
            totalForce[1] += f.vector[1];
            totalForce[2] += f.vector[2];
        }
    }

    const forceLabels = forces.map(f => latexForceLabel(f.label || f.type));
    const latexSum = forceLabels.join(' + ');
    const magnitude = Math.sqrt(totalForce[0] ** 2 + totalForce[1] ** 2 + totalForce[2] ** 2);

    return {
        objectId: obj.id,
        type: 'vector_sum',
        symbolic: `F_net = sum of forces`,
        numeric: `F_net = <${totalForce[0].toFixed(3)}, ${totalForce[1].toFixed(3)}, ${totalForce[2].toFixed(3)}> N`,
        latex: `\\vec{F}_{\\text{net}} = ${latexSum}`,
        latexResult: `\\vec{F}_{\\text{net}} = \\langle ${totalForce[0].toFixed(2)},\\; ${totalForce[1].toFixed(2)},\\; ${totalForce[2].toFixed(2)} \\rangle \\text{ N}`,
        latexMagnitude: `\\left|\\vec{F}_{\\text{net}}\\right| = ${magnitude.toFixed(3)} \\text{ N}`,
        totalForce,
        magnitude
    };
}

function generateEnergyEquation(obj, forces, state) {
    if (!obj.mass || obj.mass <= 0) return null;

    const v = obj.velocity || [0, 0, 0];
    const speed2 = v[0] * v[0] + v[1] * v[1] + v[2] * v[2];
    const KE = 0.5 * obj.mass * speed2;
    const PE = obj.mass * 9.80665 * (obj.position?.[1] || 0);

    const hasSpring = obj.properties?.springConstant;
    let springPE = 0;
    if (hasSpring) {
        const k = obj.properties.springConstant;
        const x = obj.properties.displacement || 0;
        springPE = 0.5 * k * x * x;
    }

    const total = KE + PE + springPE;

    let latex = `KE = \\tfrac{1}{2}mv^2 = ${KE.toFixed(3)} \\text{ J}`;
    let latexResult = `PE_g = mgh = ${PE.toFixed(3)} \\text{ J}`;

    if (hasSpring) {
        latexResult += `,\\quad PE_s = \\tfrac{1}{2}kx^2 = ${springPE.toFixed(3)} \\text{ J}`;
    }

    return {
        objectId: obj.id,
        type: 'energy',
        symbolic: `E = KE + PE`,
        numeric: `E = ${total.toFixed(3)} J`,
        latex,
        latexResult: latexResult + `,\\quad E_{\\text{total}} = ${total.toFixed(3)} \\text{ J}`,
        KE, PE, springPE, total
    };
}

function generateAccelerationEquation(obj, forces) {
    if (!obj.mass || obj.mass <= 0) return null;

    const totalForce = [0, 0, 0];
    for (const f of forces) {
        if (f.vector) {
            totalForce[0] += f.vector[0];
            totalForce[1] += f.vector[1];
            totalForce[2] += f.vector[2];
        }
    }

    const a = totalForce.map(c => c / obj.mass);
    const aMag = Math.sqrt(a[0] ** 2 + a[1] ** 2 + a[2] ** 2);

    return {
        objectId: obj.id,
        type: 'acceleration',
        symbolic: `a = F_net / m`,
        numeric: `a = <${a[0].toFixed(3)}, ${a[1].toFixed(3)}, ${a[2].toFixed(3)}> m/s^2`,
        latex: `\\vec{a} = \\frac{\\vec{F}_{\\text{net}}}{m} = \\frac{1}{${obj.mass}} \\langle ${totalForce[0].toFixed(2)},\\; ${totalForce[1].toFixed(2)},\\; ${totalForce[2].toFixed(2)} \\rangle`,
        latexResult: `\\vec{a} = \\langle ${a[0].toFixed(3)},\\; ${a[1].toFixed(3)},\\; ${a[2].toFixed(3)} \\rangle \\text{ m/s}^2,\\quad \\left|\\vec{a}\\right| = ${aMag.toFixed(3)} \\text{ m/s}^2`,
        acceleration: a,
        magnitude: aMag
    };
}

function latexForceLabel(label) {
    if (!label) return 'F';
    if (label === 'W') return 'W';
    if (label === 'N') return 'N';
    if (label === 'T') return 'T';
    if (/^F_/.test(label)) {
        const sub = label.substring(2);
        return `F_{${sub}}`;
    }
    if (/^f_/.test(label)) {
        const sub = label.substring(2);
        return `f_{${sub}}`;
    }
    return label;
}
