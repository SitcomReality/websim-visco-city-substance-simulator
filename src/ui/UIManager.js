import { state } from 'state';
import { COLORS, TOOLS, DEFAULT_SETTINGS } from 'constants';

export class UIManager {
  constructor() {
    this.initTools();
    this.initQuickBrush();
    this.initColors();
    this.initSettings();
    this.initButtons();
    this.updateLoop();
  }

  initTools() {
    const bar = document.getElementById('tool-bar');
    TOOLS.forEach(tool => {
      const btn = document.createElement('button');
      btn.className = `tool-btn w-10 h-10 rounded-lg flex items-center justify-center text-lg transition-all text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200`;
      btn.innerHTML = tool.icon;
      btn.title = tool.label;
      btn.onclick = () => {
        state.tool = tool.id;
        this.updateToolUI();
      };
      btn.dataset.id = tool.id;
      bar.appendChild(btn);
    });
    this.updateToolUI();
  }

  initQuickBrush() {
    // Brush size quick control
    const sizeSlider = document.getElementById('brush-size-quick');
    sizeSlider.value = state.settings.brushSize;
    sizeSlider.oninput = (e) => {
      const val = parseFloat(e.target.value);
      state.settings.brushSize = val;
      // Sync with settings modal slider if it's open or exists
      const modalSlider = document.getElementById('input-brushSize');
      if (modalSlider) modalSlider.value = val;
      const modalValDisplay = document.getElementById('val-brushSize');
      if (modalValDisplay) modalValDisplay.innerText = val.toFixed(0);
    };

    // Brush temperature quick control
    const tempSlider = document.getElementById('brush-temp-quick');
    const tempVal = document.getElementById('brush-temp-val');
    tempSlider.value = state.settings.brushTemperature;
    tempVal.innerText = state.settings.brushTemperature.toFixed(2);
    tempSlider.oninput = (e) => {
      const val = parseFloat(e.target.value);
      state.settings.brushTemperature = val;
      tempVal.innerText = val.toFixed(2);
      // Sync with settings modal slider if it's open or exists
      const modalSlider = document.getElementById('input-brushTemperature');
      if (modalSlider) modalSlider.value = val;
      const modalValDisplay = document.getElementById('val-brushTemperature');
      if (modalValDisplay) modalValDisplay.innerText = val.toFixed(2);
    };
  }

  updateToolUI() {
    // Update button active states
    document.querySelectorAll('.tool-btn').forEach(btn => {
      const active = btn.dataset.id === state.tool;
      btn.classList.toggle('bg-violet-600', active);
      btn.classList.toggle('text-white', active);
      btn.classList.toggle('shadow-lg', active);
    });

    // Update the floating indicator for heating/cooling tools
    const indicator = document.getElementById('tool-indicator');
    const dot = indicator.querySelector('.indicator-dot');
    const txt = indicator.querySelector('.indicator-text');

    if (['heat', 'cool'].includes(state.tool)) {
      indicator.classList.remove('hidden');
      dot.className = `indicator-dot w-3 h-3 rounded-full animate-pulse ${state.tool === 'heat' ? 'bg-orange-500' : 'bg-cyan-500'}`;
      txt.innerText = `${state.tool === 'heat' ? '🔥 Heating' : '❄ Cooling'} — Affecting substance`;
    } else {
      indicator.classList.add('hidden');
    }
  }

  initColors() {
    const bar = document.getElementById('color-bar');
    COLORS.forEach((color, idx) => {
      const btn = document.createElement('button');
      btn.className = `color-btn w-8 h-8 rounded-full transition-all hover:scale-110`;
      btn.style.backgroundColor = `hsl(${color.h}, ${color.s}%, ${color.l}%)`;
      btn.onclick = () => {
        state.colorIndex = idx;
        this.updateColorUI();
      };
      btn.dataset.idx = idx;
      bar.appendChild(btn);
    });
    this.updateColorUI();
  }

  updateColorUI() {
    document.querySelectorAll('.color-btn').forEach(btn => {
      const active = parseInt(btn.dataset.idx) === state.colorIndex;
      btn.style.boxShadow = active ? '0 0 0 2px white, 0 0 0 4px #171717' : 'none';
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
      ambientTemperature: [0, 0.5, 0.01],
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
      const [min, max, step] = ranges[key];
      input.min = min; input.max = max; input.step = step;
      input.value = state.settings[key];
      valDisplay.innerText = state.settings[key].toFixed(key.toLowerCase().includes('rate') ? 3 : 2);
      
      input.oninput = (e) => {
        const val = parseFloat(e.target.value);
        state.settings[key] = val;
        valDisplay.innerText = val.toFixed(key.toLowerCase().includes('rate') ? 3 : 2);
        // Sync quick brush if this is the brush size setting
        if (key === 'brushSize') {
          document.getElementById('brush-size-quick').value = val;
        }
      };
    });
  }

  initButtons() {
    document.getElementById('btn-settings').onclick = () => document.getElementById('settings-modal').classList.remove('hidden');
    document.getElementById('btn-close-settings').onclick = () => document.getElementById('settings-modal').classList.add('hidden');
    document.getElementById('btn-reset-settings').onclick = () => {
      state.settings = { ...DEFAULT_SETTINGS };
      this.syncSettingsUI();
    };
    document.getElementById('btn-freeze').onclick = () => state.particles.forEach(p => p.temperature = 0);
    document.getElementById('btn-melt').onclick = () => state.particles.forEach(p => p.temperature = 1);
    document.getElementById('btn-clear-substance').onclick = () => state.clearSubstance();
    document.getElementById('btn-clear-props').onclick = () => state.clearProps();
    
    const pauseBtn = document.getElementById('btn-pause');
    pauseBtn.onclick = () => {
      state.paused = !state.paused;
      pauseBtn.innerText = state.paused ? '▶ Resume' : '⏸ Pause';
      pauseBtn.classList.toggle('bg-emerald-600', state.paused);
      pauseBtn.classList.toggle('text-white', state.paused);
    };

    const particleBtn = document.getElementById('btn-toggle-particles');
    particleBtn.onclick = () => {
      state.showParticles = !state.showParticles;
      particleBtn.innerText = state.showParticles ? '◉ Particles' : '○ Contiguous';
      particleBtn.classList.toggle('bg-violet-600', state.showParticles);
      particleBtn.classList.toggle('text-white', state.showParticles);
    };

    const heatBtn = document.getElementById('btn-toggle-heatmap');
    heatBtn.onclick = () => {
      state.showHeatMap = !state.showHeatMap;
      heatBtn.classList.toggle('bg-gradient-to-r', state.showHeatMap);
      heatBtn.classList.toggle('from-blue-600', state.showHeatMap);
      heatBtn.classList.toggle('to-red-500', state.showHeatMap);
      heatBtn.classList.toggle('text-white', state.showHeatMap);
    };
  }

  updateLoop() {
    const stats = document.getElementById('stats-panel');
    const updateStats = () => {
      if (state.particles.length === 0) {
        stats.innerHTML = 'Add substance to begin';
      } else {
        const avgTemp = state.particles.reduce((s, p) => s + p.temperature, 0) / state.particles.length;
        const phase = avgTemp > state.settings.liquidToGasThreshold ? 'Gas' : avgTemp > state.settings.softToLiquidThreshold ? 'Liquid' : avgTemp > state.settings.solidToSoftThreshold ? 'Sludge' : 'Frozen';
        stats.innerHTML = `
          <div>Particles: ${state.particles.length}</div>
          <div class="${state.showHeatMap ? 'text-cyan-400' : ''}">State: ${phase} (${Math.round(avgTemp * 100)}%)</div>
          <div class="text-neutral-500">${state.showHeatMap ? '🌡️ Heat map on' : '🎨 Color on'}</div>
        `;
      }
      requestAnimationFrame(updateStats);
    };
    updateStats();
  }
}