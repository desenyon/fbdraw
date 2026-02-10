// fbdraw - Main Application Entry
import { EditorView, basicSetup } from 'codemirror';
import { EditorState } from '@codemirror/state';
import { yaml } from '@codemirror/lang-yaml';
import { oneDark } from '@codemirror/theme-one-dark';
import { keymap } from '@codemirror/view';
import katex from 'katex';

import { parse } from './engine/parser.js';
import { validate } from './engine/validator.js';
import { buildState } from './engine/state-builder.js';
import { generateSpec } from './engine/spec-generator.js';

import { SceneManager } from './renderer/scene.js';
import { renderObjects } from './renderer/objects.js';
import { renderForces, renderNetForce, renderForceComponents, toggleForceType, toggleNetForce, toggleComponents } from './renderer/forces.js';
import { renderFields } from './renderer/fields.js';
import { renderCoordinateAxes } from './renderer/coordinates.js';
import { renderLabels, toggleLabels } from './renderer/labels.js';

import { exportPNG } from './export/png.js';
import { exportSVG } from './export/svg.js';
import { exportPDF } from './export/pdf.js';

import { FORCE_COLORS } from './utils/colors.js';
import { TEMPLATES } from './templates.js';

class FBDrawApp {
    constructor() {
        this.sceneManager = null;
        this.editor = null;
        this.currentState = null;
        this.currentSpec = null;
        this.forceGroups = {};
        this.netForceGroups = {};
        this.componentGroups = [];
        this.labels = [];
        this.showGrid = true;
        this.showLabels = true;
        this.showAxes = true;
        this.showNet = false;
        this.showDecomp = false;
        this.hasRendered = false;
        this.renderHistory = [];
        this.autoRender = false;
        this.darkMode = true;

        this.init();
    }

    init() {
        this.initEditor();
        this.initScene();
        this.bindToolbar();
        this.bindOutputTabs();
        this.bindKeyboard();
        this.bindElectronIPC();
        this.setStatus('Ready', false);
        console.log('[fbdraw] Initialized successfully');
    }

    initEditor() {
        const container = document.getElementById('editor-container');
        if (!container) {
            console.error('[fbdraw] Editor container not found');
            return;
        }

        const self = this;
        const renderKeymap = keymap.of([{
            key: 'Mod-Enter',
            run() {
                self.render();
                return true;
            }
        }]);

        this.editor = new EditorView({
            state: EditorState.create({
                doc: TEMPLATES['incline'],
                extensions: [
                    basicSetup,
                    yaml(),
                    oneDark,
                    renderKeymap,
                    EditorView.theme({
                        '&': { height: '100%', background: 'transparent' },
                        '.cm-scroller': { overflow: 'auto', fontFamily: "'JetBrains Mono', 'SF Mono', monospace" },
                        '.cm-content': { caretColor: '#6366f1' },
                        '.cm-gutters': { background: '#0c0c14', borderRight: '1px solid #1a1a2a' },
                        '.cm-activeLineGutter': { background: '#16161f' }
                    }),
                    EditorView.updateListener.of((update) => {
                        if (update.docChanged && this.autoRender) {
                            clearTimeout(this._autoRenderTimer);
                            this._autoRenderTimer = setTimeout(() => this.render(), 500);
                        }
                    })
                ]
            }),
            parent: container
        });
    }

    initScene() {
        const container = document.getElementById('viewport-container');
        if (!container) {
            console.error('[fbdraw] Viewport container not found');
            return;
        }

        this.sceneManager = new SceneManager(container);
        this.sceneManager.startAnimation();
    }

    bindToolbar() {
        this._bind('btn-render', 'click', () => this.render());
        this._bind('btn-clear', 'click', () => this.clear());

        this._bind('btn-toggle-grid', 'click', () => {
            this.showGrid = !this.showGrid;
            if (this.sceneManager) this.sceneManager.setGridVisible(this.showGrid);
            this._toggleBtn('btn-toggle-grid', this.showGrid);
        });

        this._bind('btn-toggle-labels', 'click', () => {
            this.showLabels = !this.showLabels;
            toggleLabels(this.labels, this.showLabels);
            this._toggleBtn('btn-toggle-labels', this.showLabels);
        });

        this._bind('btn-toggle-axes', 'click', () => {
            this.showAxes = !this.showAxes;
            if (this.sceneManager) {
                const axes = this.sceneManager.diagramGroup.children.find(
                    c => c.userData && c.userData.type === 'coordinate-axes'
                );
                if (axes) axes.visible = this.showAxes;
            }
            this._toggleBtn('btn-toggle-axes', this.showAxes);
        });

        this._bind('btn-toggle-net', 'click', () => {
            this.showNet = !this.showNet;
            this._toggleBtn('btn-toggle-net', this.showNet);
            if (this.showNet && this.hasRendered && this.currentState) {
                this.netForceGroups = renderNetForce(this.currentState, this.sceneManager.diagramGroup);
            } else {
                toggleNetForce(this.netForceGroups, false);
                this.netForceGroups = {};
            }
        });

        this._bind('btn-toggle-decomp', 'click', () => {
            this.showDecomp = !this.showDecomp;
            this._toggleBtn('btn-toggle-decomp', this.showDecomp);
            if (this.showDecomp && this.hasRendered && this.currentState) {
                this.componentGroups = renderForceComponents(this.currentState, this.sceneManager.diagramGroup);
            } else {
                toggleComponents(this.componentGroups, false);
                this.componentGroups = [];
            }
        });

        this._bind('btn-reset-camera', 'click', () => {
            if (!this.sceneManager) return;
            if (this.hasRendered) {
                this.sceneManager.fitToContent();
            } else {
                this.sceneManager.resetCamera();
            }
        });

        this._bind('btn-auto-render', 'click', () => {
            this.autoRender = !this.autoRender;
            this._toggleBtn('btn-auto-render', this.autoRender);
        });

        // Camera preset views
        this._bind('btn-view-front', 'click', () => this.sceneManager?.setView('front'));
        this._bind('btn-view-top', 'click', () => this.sceneManager?.setView('top'));
        this._bind('btn-view-side', 'click', () => this.sceneManager?.setView('side'));
        this._bind('btn-view-iso', 'click', () => this.sceneManager?.setView('isometric'));

        // Export
        this._bind('btn-export-png', 'click', () => this.doExport('png'));
        this._bind('btn-export-svg', 'click', () => this.doExport('svg'));
        this._bind('btn-export-pdf', 'click', () => this.doExport('pdf'));

        // Shortcuts modal
        this._bind('btn-shortcuts', 'click', () => this.toggleShortcuts());
        this._bind('shortcuts-close', 'click', () => this.toggleShortcuts(false));

        this._bind('template-select', 'change', (e) => {
            const key = e.target.value;
            if (key && TEMPLATES[key]) {
                this.setEditorContent(TEMPLATES[key]);
                e.target.selectedIndex = 0;
            }
        });

        this._bind('error-close', 'click', () => this.hideError());
    }

    bindOutputTabs() {
        document.querySelectorAll('.output-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                const tabName = tab.getAttribute('data-tab');
                if (tabName) this.switchOutputTab(tabName);
            });
        });
    }

    bindKeyboard() {
        document.addEventListener('keydown', (e) => {
            // Don't capture keys when typing in editor
            const isEditing = e.target.closest('.cm-editor');

            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                this.render();
                return;
            }
            if ((e.metaKey || e.ctrlKey) && e.key === 'e') {
                e.preventDefault();
                this.doExport('png');
                return;
            }

            if (e.key === 'Escape') {
                this.toggleShortcuts(false);
                return;
            }

            // Single-key shortcuts only when not in editor
            if (isEditing) return;

            switch (e.key) {
                case '?': this.toggleShortcuts(); break;
                case 'g': document.getElementById('btn-toggle-grid')?.click(); break;
                case 'l': document.getElementById('btn-toggle-labels')?.click(); break;
                case 'a': document.getElementById('btn-toggle-axes')?.click(); break;
                case 'n': document.getElementById('btn-toggle-net')?.click(); break;
                case 'd': document.getElementById('btn-toggle-decomp')?.click(); break;
                case 'r': this.sceneManager?.fitToContent(); break;
                case '1': this.sceneManager?.setView('front'); break;
                case '2': this.sceneManager?.setView('top'); break;
                case '3': this.sceneManager?.setView('side'); break;
                case '4': this.sceneManager?.setView('isometric'); break;
            }
        });
    }

    toggleShortcuts(forceState) {
        const modal = document.getElementById('shortcuts-modal');
        if (!modal) return;
        if (typeof forceState === 'boolean') {
            modal.style.display = forceState ? 'flex' : 'none';
        } else {
            modal.style.display = modal.style.display === 'flex' ? 'none' : 'flex';
        }
    }

    bindElectronIPC() {
        if (typeof window.fbdrawAPI === 'undefined') return;

        window.fbdrawAPI.onFileOpened((content) => {
            this.setEditorContent(content);
        });
        window.fbdrawAPI.onRequestSave(() => {
            const content = this.editor.state.doc.toString();
            window.fbdrawAPI.saveFile(content);
        });
        window.fbdrawAPI.onRequestExport((format) => {
            this.doExport(format);
        });
    }

    render() {
        if (!this.editor || !this.sceneManager) {
            this.showError('Application not fully initialized');
            return;
        }

        const input = this.editor.state.doc.toString().trim();
        if (!input) {
            this.showError('No input to render');
            return;
        }

        this.hideError();
        const startTime = performance.now();

        try {
            this.setStatus('Parsing...', false);
            const parsed = parse(input);

            this.setStatus('Validating...', false);
            validate(parsed);

            this.setStatus('Building physics state...', false);
            const state = buildState(parsed);
            this.currentState = state;

            this.setStatus('Generating specification...', false);
            this.currentSpec = generateSpec(state);

            this.setStatus('Rendering diagram...', false);
            this.renderDiagram(state);
            this.updateOutput(state, this.currentSpec);

            const elapsed = (performance.now() - startTime).toFixed(0);
            const nObj = state.objects.length;
            const nForce = state.forces.length;

            this._setText('badge-objects', nObj + ' object' + (nObj !== 1 ? 's' : ''));
            this._setText('badge-forces', nForce + ' force' + (nForce !== 1 ? 's' : ''));
            this._setText('status-frame', 'Frame: ' + state.frame.type);

            this.setStatus('Rendered in ' + elapsed + 'ms: ' + nObj + ' objects, ' + nForce + ' forces', false);
            this.hasRendered = true;

            const emptyEl = document.getElementById('viewport-empty');
            if (emptyEl) emptyEl.style.display = 'none';

            this.renderHistory.push({
                input: input,
                timestamp: Date.now(),
                objects: nObj,
                forces: nForce
            });

        } catch (err) {
            console.error('[fbdraw] Render error:', err);
            this.showError(err.message || String(err));
            this.setStatus('Error', true);
        }
    }

    renderDiagram(state) {
        this.sceneManager.clear();
        this.forceGroups = {};
        this.netForceGroups = {};
        this.componentGroups = [];
        this.labels = [];

        renderObjects(state, this.sceneManager.diagramGroup);
        this.forceGroups = renderForces(state, this.sceneManager.diagramGroup);
        renderFields(state, this.sceneManager.diagramGroup);

        if (this.showAxes) {
            renderCoordinateAxes(state, this.sceneManager.diagramGroup);
        }
        if (this.showLabels) {
            this.labels = renderLabels(state, this.sceneManager.diagramGroup);
        }
        if (this.showNet) {
            this.netForceGroups = renderNetForce(state, this.sceneManager.diagramGroup);
        }
        if (this.showDecomp) {
            this.componentGroups = renderForceComponents(state, this.sceneManager.diagramGroup);
        }

        this.sceneManager.fitToContent();
    }

    updateOutput(state, spec) {
        this.updateForceList(state);
        this.updateEquations(spec);
        this.updateSummary(state, spec);
        this.updateSpec(spec);
    }

    updateForceList(state) {
        const list = document.getElementById('force-list');
        if (!list) return;
        list.innerHTML = '';

        for (const force of state.forces) {
            const colorVal = FORCE_COLORS[force.type] || FORCE_COLORS.default;
            const hexStr = '#' + colorVal.toString(16).padStart(6, '0');

            const item = document.createElement('div');
            item.className = 'force-item animate-in';

            const toggle = document.createElement('div');
            toggle.className = 'force-toggle active';
            toggle.addEventListener('click', () => {
                toggle.classList.toggle('active');
                toggleForceType(this.forceGroups, force.type, toggle.classList.contains('active'));
            });

            const dot = document.createElement('span');
            dot.className = 'force-color-dot';
            dot.style.background = hexStr;

            const label = document.createElement('span');
            label.className = 'force-item-label';
            label.textContent = force.label || force.type;

            const mag = document.createElement('span');
            mag.className = 'force-item-mag';
            mag.textContent = force.magnitude.toFixed(2) + ' N';

            const dir = document.createElement('span');
            dir.className = 'force-item-dir';
            dir.textContent = '<' + force.direction.map(d => d.toFixed(2)).join(', ') + '>';
            dir.style.cssText = 'font-size:10px;color:var(--text-dim);margin-left:4px;font-family:var(--font-mono)';

            item.appendChild(toggle);
            item.appendChild(dot);
            item.appendChild(label);
            item.appendChild(mag);
            list.appendChild(item);

            const dirRow = document.createElement('div');
            dirRow.style.cssText = 'padding-left:40px;margin-bottom:4px;';
            dirRow.appendChild(dir);
            list.appendChild(dirRow);
        }
    }

    updateEquations(spec) {
        const list = document.getElementById('equation-list');
        if (!list) return;
        list.innerHTML = '';

        if (!spec.equations || spec.equations.length === 0) {
            list.innerHTML = '<div style="color:var(--text-dim);font-size:12px;padding:8px;">No equations generated</div>';
            return;
        }

        for (const eq of spec.equations) {
            const item = document.createElement('div');
            item.className = 'equation-item animate-in';

            // Equation type label
            const typeEl = document.createElement('div');
            typeEl.className = 'equation-type-label';
            typeEl.textContent = this._formatEquationType(eq.type);
            item.appendChild(typeEl);

            // Primary KaTeX equation
            const mathEl = document.createElement('div');
            mathEl.className = 'equation-math';
            try {
                katex.render(eq.latex || eq.symbolic, mathEl, {
                    throwOnError: false,
                    displayMode: true,
                    output: 'html'
                });
            } catch (e) {
                mathEl.textContent = eq.symbolic;
            }
            item.appendChild(mathEl);

            // Result / numeric line
            if (eq.latexResult) {
                const resultEl = document.createElement('div');
                resultEl.className = 'equation-result';
                try {
                    katex.render(eq.latexResult, resultEl, {
                        throwOnError: false,
                        displayMode: false,
                        output: 'html'
                    });
                } catch (e) {
                    resultEl.textContent = eq.numeric;
                }
                item.appendChild(resultEl);
            }

            // Magnitude line for vector sum
            if (eq.latexMagnitude) {
                const magEl = document.createElement('div');
                magEl.className = 'equation-magnitude';
                try {
                    katex.render(eq.latexMagnitude, magEl, {
                        throwOnError: false,
                        displayMode: false,
                        output: 'html'
                    });
                } catch (e) {
                    magEl.textContent = '';
                }
                item.appendChild(magEl);
            }

            // Copy button
            const copyBtn = document.createElement('button');
            copyBtn.className = 'equation-copy-btn';
            copyBtn.textContent = 'Copy LaTeX';
            copyBtn.title = 'Copy LaTeX source';
            copyBtn.addEventListener('click', () => {
                const latexSrc = eq.latex || eq.symbolic;
                navigator.clipboard.writeText(latexSrc).then(() => {
                    copyBtn.textContent = 'Copied!';
                    setTimeout(() => { copyBtn.textContent = 'Copy LaTeX'; }, 1500);
                });
            });
            item.appendChild(copyBtn);

            list.appendChild(item);
        }
    }

    _formatEquationType(type) {
        const labels = {
            newton_x: "Newton's 2nd Law — X",
            newton_y: "Newton's 2nd Law — Y",
            newton_z: "Newton's 2nd Law — Z",
            vector_sum: "Net Force Vector",
            energy: "Energy Conservation",
            acceleration: "Acceleration Vector"
        };
        return labels[type] || type.replace(/_/g, ' ').toUpperCase();
    }

    updateSummary(state, spec) {
        const container = document.getElementById('summary-content');
        if (!container) return;
        container.innerHTML = '';

        // Net force
        const totalForce = [0, 0, 0];
        for (const f of state.forces) {
            if (f.vector) {
                totalForce[0] += f.vector[0];
                totalForce[1] += f.vector[1];
                totalForce[2] += f.vector[2];
            }
        }
        const netMag = Math.sqrt(totalForce[0] ** 2 + totalForce[1] ** 2 + totalForce[2] ** 2);
        const isEquilibrium = netMag < 0.01;

        // Acceleration
        const totalMass = state.objects.reduce((s, o) => s + (o.mass || 0), 0);
        const accel = totalMass > 0 ? totalForce.map(c => c / totalMass) : [0, 0, 0];
        const accelMag = Math.sqrt(accel[0] ** 2 + accel[1] ** 2 + accel[2] ** 2);

        // Energy
        let totalKE = 0, totalPE = 0;
        for (const obj of state.objects) {
            if (obj.mass > 0) {
                const v = obj.velocity || [0, 0, 0];
                totalKE += 0.5 * obj.mass * (v[0] ** 2 + v[1] ** 2 + v[2] ** 2);
                totalPE += obj.mass * 9.80665 * (obj.position?.[1] || 0);
            }
        }

        const cards = [
            {
                title: 'System State',
                value: isEquilibrium ? 'EQUILIBRIUM' : 'ACCELERATING',
                color: isEquilibrium ? 'var(--accent-green)' : 'var(--accent-orange)',
                desc: isEquilibrium
                    ? 'Net force ~0 — static or constant velocity'
                    : `Net acceleration: ${accelMag.toFixed(3)} m/s^2`
            },
            {
                title: 'Net Force',
                value: `${netMag.toFixed(3)} N`,
                desc: `<${totalForce[0].toFixed(2)}, ${totalForce[1].toFixed(2)}, ${totalForce[2].toFixed(2)}>`
            },
            {
                title: 'Total Mass',
                value: `${totalMass.toFixed(2)} kg`,
                desc: `${state.objects.length} object${state.objects.length !== 1 ? 's' : ''}`
            },
            {
                title: 'Acceleration',
                value: `${accelMag.toFixed(3)} m/s^2`,
                desc: `<${accel[0].toFixed(3)}, ${accel[1].toFixed(3)}, ${accel[2].toFixed(3)}>`
            },
            {
                title: 'Kinetic Energy',
                value: `${totalKE.toFixed(3)} J`,
                desc: 'KE = 1/2 mv^2'
            },
            {
                title: 'Potential Energy',
                value: `${totalPE.toFixed(3)} J`,
                desc: 'PE = mgh (gravitational)'
            }
        ];

        for (const card of cards) {
            const el = document.createElement('div');
            el.className = 'summary-card animate-in';
            el.innerHTML = `
                <div class="summary-card-header">
                    <span class="summary-card-title">${card.title}</span>
                </div>
                <div class="summary-card-value" ${card.color ? `style="color:${card.color}"` : ''}>${card.value}</div>
                <div class="summary-card-desc">${card.desc}</div>
            `;
            container.appendChild(el);
        }

        // Assumptions
        if (spec.assumptions && spec.assumptions.length > 0) {
            const assumptionsCard = document.createElement('div');
            assumptionsCard.className = 'summary-card summary-card-wide animate-in';
            assumptionsCard.innerHTML = `
                <div class="summary-card-header">
                    <span class="summary-card-title">Assumptions</span>
                </div>
                <ul class="summary-assumptions">
                    ${spec.assumptions.map(a => `<li>${a}</li>`).join('')}
                </ul>
            `;
            container.appendChild(assumptionsCard);
        }
    }

    updateSpec(spec) {
        const el = document.getElementById('spec-json');
        if (el) el.textContent = JSON.stringify(spec, null, 2);
    }

    switchOutputTab(tab) {
        document.querySelectorAll('.output-tab').forEach(t => t.classList.remove('active'));
        const activeTab = document.querySelector('.output-tab[data-tab="' + tab + '"]');
        if (activeTab) activeTab.classList.add('active');

        const sections = { forces: 'output-forces', equations: 'output-equations', summary: 'output-summary', spec: 'output-spec' };
        for (const [key, id] of Object.entries(sections)) {
            const el = document.getElementById(id);
            if (el) el.style.display = key === tab ? 'block' : 'none';
        }
    }

    async doExport(format) {
        if (!this.sceneManager || !this.hasRendered) {
            this.showError('No diagram to export. Click Render first.');
            return;
        }

        try {
            let data;
            if (format === 'png') data = exportPNG(this.sceneManager);
            else if (format === 'svg') data = exportSVG(this.sceneManager);
            else if (format === 'pdf') data = exportPDF(this.sceneManager, this.currentSpec);
            else { data = exportPNG(this.sceneManager); format = 'png'; }

            if (typeof window.fbdrawAPI !== 'undefined') {
                const path = await window.fbdrawAPI.exportFile(data, format);
                if (path) this.setStatus('Exported to ' + path, false);
            } else {
                const link = document.createElement('a');
                if (format === 'svg') {
                    link.href = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(data);
                } else {
                    link.href = data;
                }
                link.download = 'fbdraw-diagram.' + format;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                this.setStatus('Exported as ' + format.toUpperCase(), false);
            }
        } catch (err) {
            console.error('[fbdraw] Export error:', err);
            this.showError('Export failed: ' + err.message);
        }
    }

    clear() {
        if (this.sceneManager) this.sceneManager.clear();
        this.currentState = null;
        this.currentSpec = null;
        this.forceGroups = {};
        this.netForceGroups = {};
        this.componentGroups = [];
        this.labels = [];
        this.hasRendered = false;

        this._setText('badge-objects', '0 objects');
        this._setText('badge-forces', '0 forces');

        const forceList = document.getElementById('force-list');
        if (forceList) forceList.innerHTML = '';
        const eqList = document.getElementById('equation-list');
        if (eqList) eqList.innerHTML = '';
        const summaryContent = document.getElementById('summary-content');
        if (summaryContent) summaryContent.innerHTML = '';
        const specJson = document.getElementById('spec-json');
        if (specJson) specJson.textContent = '';

        const emptyEl = document.getElementById('viewport-empty');
        if (emptyEl) emptyEl.style.display = '';

        this.setStatus('Cleared', false);
    }

    setEditorContent(content) {
        if (!this.editor) return;
        this.editor.dispatch({
            changes: { from: 0, to: this.editor.state.doc.length, insert: content }
        });
    }

    showError(message) {
        const bar = document.getElementById('error-bar');
        const text = document.getElementById('error-text');
        if (bar && text) {
            text.textContent = message;
            bar.classList.add('visible');
        }
    }

    hideError() {
        const bar = document.getElementById('error-bar');
        if (bar) bar.classList.remove('visible');
    }

    setStatus(text, isError) {
        this._setText('status-text', text);
        const dot = document.getElementById('status-dot');
        if (dot) {
            if (isError) dot.classList.add('error');
            else dot.classList.remove('error');
        }
    }

    _bind(id, event, handler) {
        const el = document.getElementById(id);
        if (el) {
            el.addEventListener(event, handler);
        } else {
            console.warn('[fbdraw] Element not found: #' + id);
        }
    }

    _setText(id, text) {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    }

    _toggleBtn(id, active) {
        const btn = document.getElementById(id);
        if (!btn) return;
        if (active) {
            btn.style.borderColor = 'var(--accent)';
            btn.style.color = 'var(--accent)';
        } else {
            btn.style.borderColor = '';
            btn.style.color = '';
        }
    }
}

// Initialize immediately - ES modules are deferred so DOM is ready
try {
    window.fbdrawApp = new FBDrawApp();
} catch (e) {
    console.error('[fbdraw] Fatal init error:', e);
    const errBar = document.getElementById('error-bar');
    const errText = document.getElementById('error-text');
    if (errBar && errText) {
        errText.textContent = 'Fatal: ' + e.message;
        errBar.classList.add('visible');
    }
}
