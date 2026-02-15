import { state } from 'state';
import { COLORS, TOOLS, DEFAULT_SETTINGS } from 'constants';

export class UIManager {
  constructor() {
    this.initTools();
    this.initGlobalControls();
    this.initQuickBrush();
    this.initColors();
    this.initSettings();
    this.updateLoop();
  }

  initTools() {
    const manipGroup = document.getElementById('group-manipulation');
    const propGroup = document.getElementById('group-props');
    
    const createBtn = (tool) => {
      const btn = document.createElement('button');
      // Slightly smaller on mobile for density
      btn.className = `tool-btn w-8 h-8 md:w-11 md:h-11 rounded-lg flex items-center justify-center text-lg md:text-xl transition-all text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200 border border-transparent`;
      btn.innerHTML = tool.icon;
      btn.title = tool.label;
      btn.onclick = () => {
        state.tool = tool.id;
        this.updateToolUI();
      };
      btn.dataset.id = tool.id;
      return btn;
    };

    const manipTools = ['add', 'heat', 'cool', 'grab', 'erase_substance'];
    const propTools = ['wall', 'heater', 'cooler', 'erase_props'];

    TOOLS.forEach(tool => {
        const btn = createBtn(tool);
        if (manipTools.includes(tool.id)) manipGroup.appendChild(btn);
        else if (propTools.includes(tool.id)) propGroup.appendChild(btn);
    });
    
    this.updateToolUI();
  }

  initGlobalControls() {
    // Collapsible Logic
    const sections = ['section-environment', 'section-simulation', 'section-danger'];
    const isMobile = window.innerWidth < 768;

    sections.forEach(id => {
      const container = document.getElementById(id);
      const header = container.querySelector('.section-header');
      const content = container.querySelector('.section-content');
      const chevron = container.querySelector('.chevron');

      const toggle = (force) => {
        const isCollapsed = force !== undefined ? !force : !content.classList.contains('collapsed');
        content.classList.toggle('collapsed', isCollapsed);
        chevron.classList.toggle('collapsed', isCollapsed);
      };

      header.onclick = () => toggle();

      // Start collapsed on mobile
      if (isMobile) {
        toggle(false);
      }
    });

    // Ambient Temp Slider
    const ambientSlider = document.getElementById('slider-ambient');
    const ambientVal = document.getElementById('val-ambient');
    ambientSlider.value = state.settings.ambientTemperature;
    ambientVal.innerText = state.settings.ambientTemperature.toFixed(2);
    
    ambientSlider.oninput = (e) => {
        const val = parseFloat(e.target.value);
        state.settings.ambientTemperature = val;
        ambientVal.innerText = val.toFixed(2);
        // Sync setting modal if open
        const modalInput = document.getElementById('input-ambientTemperature');
        if (modalInput) modalInput.value = val;
    };

    // Buttons
    document.getElementById('btn-freeze').onclick = () => state.particles.forEach(p => p.temperature = 0);
    document.getElementById('btn-melt').onclick = () => state.particles.forEach(p => p.temperature = 1);
    
    document.getElementById('btn-clear-substance').onclick = () => {
        if(confirm('Clear all substance particles?')) state.clearSubstance();
    };
    document.getElementById('btn-clear-props').onclick = () => {
        if(confirm('Clear all walls and props?')) {
            state.clearProps();
            // Re-init boundary wall
            const w = state.canvas.width;
            const h = state.canvas.height;
            const wallThickness = 20;
            state.walls.push({ 
                points: [
                    { x: wallThickness, y: wallThickness }, 
                    { x: w - wallThickness, y: wallThickness }, 
                    { x: w - wallThickness, y: h - wallThickness }, 
                    { x: wallThickness, y: h - wallThickness }
                ], 
                color: '#333',
                isBoundary: true
            });
        }
    };

    const pauseBtn = document.getElementById('btn-pause');
    pauseBtn.onclick = () => {
      state.paused = !state.paused;
      pauseBtn.innerHTML = state.paused ? '▶ Resume Simulation' : '⏸ Pause Simulation';
      pauseBtn.classList.toggle('bg-emerald-900', state.paused);
      pauseBtn.classList.toggle('text-emerald-300', state.paused);
      pauseBtn.classList.toggle('border-emerald-700', state.paused);
    };

    const particleBtn = document.getElementById('btn-toggle-particles');
    particleBtn.onclick = () => {
      state.showParticles = !state.showParticles;
      particleBtn.innerText = state.showParticles ? '◉ Particles' : '○ Contiguous';
      particleBtn.classList.toggle('bg-violet-600', state.showParticles);
      particleBtn.classList.toggle('text-white', state.showParticles);
      particleBtn.classList.toggle('border-violet-500', state.showParticles);
    };

    const heatBtn = document.getElementById('btn-toggle-heatmap');
    heatBtn.onclick = () => {
      state.showHeatMap = !state.showHeatMap;
      heatBtn.classList.toggle('bg-gradient-to-r', state.showHeatMap);
      heatBtn.classList.toggle('from-blue-900', state.showHeatMap);
      heatBtn.classList.toggle('to-red-900', state.showHeatMap);
      heatBtn.classList.toggle('text-white', state.showHeatMap);
      heatBtn.classList.toggle('border-red-900', state.showHeatMap);
    };

    // Settings Modal
    document.getElementById('btn-settings').onclick = () => document.getElementById('settings-modal').classList.remove('hidden');
    document.getElementById('btn-close-settings').onclick = () => document.getElementById('settings-modal').classList.add('hidden');
    document.getElementById('btn-reset-settings').onclick = () => {
      state.settings = { ...DEFAULT_SETTINGS };
      this.syncSettingsUI();
      // Update global controls too
      ambientSlider.value = state.settings.ambientTemperature;
      ambientVal.innerText = state.settings.ambientTemperature.toFixed(2);
    };
  }

  initQuickBrush() {
    const sizeSlider = document.getElementById('brush-size-quick');
    const sizeDisplay = document.getElementById('display-brush-size');
    sizeSlider.value = state.settings.brushSize;
    sizeDisplay.innerText = state.settings.brushSize;

    sizeSlider.oninput = (e) => {
      const val = parseFloat(e.target.value);
      state.settings.brushSize = val;
      sizeDisplay.innerText = val;
      const modalSlider = document.getElementById('input-brushSize');
      if (modalSlider) modalSlider.value = val;
      const modalValDisplay = document.getElementById('val-brushSize');
      if (modalValDisplay) modalValDisplay.innerText = val.toFixed(0);
    };

    const tempSlider = document.getElementById('brush-temp-quick');
    const tempDisplay = document.getElementById('display-brush-temp');
    const tempTrack = document.getElementById('temp-track-fill');
    
    const updateTempUI = (val) => {
        state.settings.brushTemperature = val;
        tempDisplay.innerText = val.toFixed(2);
        
        // Colorize track based on temp
        tempTrack.style.width = `${val * 100}%`;
        if (val < 0.3) tempTrack.style.backgroundColor = '#22d3ee'; // Cyan
        else if (val < 0.55) tempTrack.style.backgroundColor = '#fb923c'; // Orange
        else tempTrack.style.backgroundColor = '#ef4444'; // Red

        const modalSlider = document.getElementById('input-brushTemperature');
        if (modalSlider) modalSlider.value = val;
        const modalValDisplay = document.getElementById('val-brushTemperature');
        if (modalValDisplay) modalValDisplay.innerText = val.toFixed(2);
    };

    tempSlider.value = state.settings.brushTemperature;
    updateTempUI(state.settings.brushTemperature);

    tempSlider.oninput = (e) => {
      updateTempUI(parseFloat(e.target.value));
      // Auto-switch to Add tool
      if (state.tool !== 'add') {
          state.tool = 'add';
          this.updateToolUI();
      }
    };
  }

  initColors() {
    const bar = document.getElementById('color-bar');
    const activeBtn = document.getElementById('active-color-btn');
    const palette = document.getElementById('color-palette');

    // Toggle palette visibility
    activeBtn.onclick = (e) => {
        e.stopPropagation();
        palette.classList.toggle('hidden');
    };

    // Close palette when clicking elsewhere
    window.addEventListener('click', () => {
        palette.classList.add('hidden');
    });

    palette.onclick = (e) => e.stopPropagation();

    COLORS.forEach((color, idx) => {
      const btn = document.createElement('button');
      btn.className = `color-btn w-8 h-8 md:w-8 md:h-8 rounded-full transition-all hover:scale-110 border-2 border-transparent`;
      btn.style.backgroundColor = `hsl(${color.h}, ${color.s}%, ${color.l}%)`;
      btn.onclick = () => {
        state.colorIndex = idx;
        this.updateColorUI();
        palette.classList.add('hidden'); // Close on select
        if (state.tool !== 'add') {
            state.tool = 'add';
            this.updateToolUI();
        }
      };
      btn.dataset.idx = idx;
      bar.appendChild(btn);
    });
    this.updateColorUI();
  }

  updateToolUI() {
    document.querySelectorAll('.tool-btn').forEach(btn => {
      const active = btn.dataset.id === state.tool;
      if (active) {
          btn.classList.add('bg-violet-600', 'text-white', 'shadow-lg');
          btn.classList.remove('text-neutral-400', 'hover:bg-neutral-800');
      } else {
          btn.classList.remove('bg-violet-600', 'text-white', 'shadow-lg');
          btn.classList.add('text-neutral-400', 'hover:bg-neutral-800');
      }
    });

    const indicator = document.getElementById('tool-indicator');
    const dot = indicator.querySelector('.indicator-dot');
    const txt = indicator.querySelector('.indicator-text');

    // Show indicator for non-standard tools that affect the canvas invisibly
    if (['heat', 'cool'].includes(state.tool)) {
      indicator.classList.remove('hidden');
      dot.className = `indicator-dot w-3 h-3 rounded-full animate-pulse ${state.tool === 'heat' ? 'bg-orange-500' : 'bg-cyan-500'}`;
      txt.innerText = `${state.tool === 'heat' ? '🔥 Heating' : '❄ Cooling'} — Affecting substance`;
    } else {
      indicator.classList.add('hidden');
    }
  }

  updateColorUI() {
    const activeBtn = document.getElementById('active-color-btn');
    const color = COLORS[state.colorIndex];
    activeBtn.style.backgroundColor = `hsl(${color.h}, ${color.s}%, ${color.l}%)`;

    document.querySelectorAll('.color-btn').forEach(btn => {
      const active = parseInt(btn.dataset.idx) === state.colorIndex;
      btn.classList.toggle('border-white', active);
      btn.style.transform = active ? 'scale(1.1)' : 'scale(1)';
    });
  }

  initSettings() {
    const container = document.getElementById('settings-controls');
    const groups = [
      { name: '🌡️ Temperature', keys: ['ambientTemperature', 'tempReturnSpeed', 'heatingRate', 'coolingRate'] },
      { name: '🔄 Phase Thresholds', keys: ['solidToSoftThreshold', 'softToLiquidThreshold', 'liquidToGasThreshold'] },
      { name: '⚡ Physics', keys: ['gravity', 'damping', 'maxVelocity', 'springStiffness', 'springStretchLimit'] },
      { name: '⚪ Particles', keys: ['particleSpacing', 'particleBaseSize', 'collisionPushFactor', 'particleMass'] },
      // Brush size moved to main UI mostly, but kept here for fine tuning
      { name: '👆 Interaction', keys: ['brushSize', 'brushTemperature'] }
    ];

    groups.forEach(group => {
      const div = document.createElement('div');
      div.className = 'bg-neutral-800/50 rounded-xl p-4';
      div.innerHTML = `<h3 class="text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-3">${group.name}</h3>`;
      
      group.keys.forEach(key => {
        const settingDiv = document.createElement('div');
        settingDiv.className = 'mb-3 last:mb-0';
        const label = key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase());
        
        settingDiv.innerHTML = `
          <div class="flex items-center justify-between mb-1">
            <span class="text-sm text-neutral-400">${label}</span>
            <span class="text-sm text-neutral-300 font-mono" id="val-${key}"></span>
          </div>
          <input type="range" class="w-full h-2 bg-neutral-700 rounded-lg appearance-none cursor-pointer" id="input-${key}">
        `;
        div.appendChild(settingDiv);
      });
      container.appendChild(div);
    });

    this.syncSettingsUI();
  }

  syncSettingsUI() {
    const ranges = {
      ambientTemperature: [0, 1, 0.01], // Increased range to full
      tempReturnSpeed: [0, 0.01, 0.0005],
      heatingRate: [0.005, 0.08, 0.005],
      coolingRate: [0.001, 0.02, 0.001],
      solidToSoftThreshold: [0.1, 0.5, 0.05],
      softToLiquidThreshold: [0.4, 0.8, 0.05],
      liquidToGasThreshold: [0.6, 0.95, 0.05],
      gravity: [0, 0.8, 0.05],
      damping: [0.9, 0.999, 0.005],
      maxVelocity: [5, 30, 1],
      springStiffness: [0.05, 0.6, 0.02],
      springStretchLimit: [1.1, 2.5, 0.1],
      particleSpacing: [8, 25, 1],
      particleBaseSize: [3, 12, 1],
      collisionPushFactor: [0.1, 0.6, 0.05],
      particleMass: [0.5, 2, 0.1],
      brushSize: [10, 80, 5],
      brushTemperature: [0, 1, 0.05]
    };

    Object.keys(ranges).forEach(key => {
      const input = document.getElementById(`input-${key}`);
      const valDisplay = document.getElementById(`val-${key}`);
      if(!input) return; // ambient might be handled separately or double bound

      const [min, max, step] = ranges[key];
      input.min = min; input.max = max; input.step = step;
      input.value = state.settings[key];
      valDisplay.innerText = state.settings[key].toFixed(key.toLowerCase().includes('rate') ? 3 : 2);
      
      input.oninput = (e) => {
        const val = parseFloat(e.target.value);
        state.settings[key] = val;
        valDisplay.innerText = val.toFixed(key.toLowerCase().includes('rate') ? 3 : 2);
        
        // Sync quick controls
        if (key === 'brushSize') {
          document.getElementById('brush-size-quick').value = val;
          document.getElementById('display-brush-size').innerText = val;
        }
        if (key === 'brushTemperature') {
           document.getElementById('brush-temp-quick').value = val;
           // Trigger the update logic in quick brush to colorize track
           document.getElementById('brush-temp-quick').dispatchEvent(new Event('input'));
        }
        if (key === 'ambientTemperature') {
            document.getElementById('slider-ambient').value = val;
            document.getElementById('val-ambient').innerText = val.toFixed(2);
        }
      };
    });
  }

  updateLoop() {
    const stats = document.getElementById('stats-panel');
    const updateStats = () => {
      if (state.particles.length === 0) {
        stats.innerHTML = '';
      } else {
        const avgTemp = state.particles.reduce((s, p) => s + p.temperature, 0) / state.particles.length;
        const phase = avgTemp > state.settings.liquidToGasThreshold ? 'Gas' : avgTemp > state.settings.softToLiquidThreshold ? 'Liquid' : avgTemp > state.settings.solidToSoftThreshold ? 'Sludge' : 'Frozen';
        stats.innerHTML = `
          <div>Particles: ${state.particles.length}</div>
          <div class="${state.showHeatMap ? 'text-cyan-400' : ''}">State: ${phase} (${Math.round(avgTemp * 100)}%)</div>
          <div class="text-neutral-500 opacity-50">${state.showHeatMap ? 'Heat View' : 'Color View'}</div>
        `;
      }
      requestAnimationFrame(updateStats);
    };
    updateStats();
  }
}