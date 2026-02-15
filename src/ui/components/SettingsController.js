import { state } from 'state';
import { DEFAULT_SETTINGS } from 'constants';

export class SettingsController {
  constructor() {
    this.render();
    this.initSettings();
    this.setupModalEvents();
  }

  render() {
    const modal = document.getElementById('settings-modal');
    modal.innerHTML = `
        <div class="bg-neutral-900 rounded-2xl p-6 w-full max-w-md max-h-[85vh] overflow-y-auto shadow-2xl border border-neutral-700 custom-scrollbar">
            <div class="flex items-center justify-between mb-6">
                <h2 class="text-xl font-bold text-white">Physics Settings</h2>
                <button id="btn-close-settings" class="text-neutral-400 hover:text-white text-2xl px-2">×</button>
            </div>
            <div id="settings-controls" class="space-y-5">
                <!-- Settings sliders injected here -->
            </div>
            <button id="btn-reset-settings" class="w-full mt-6 py-3 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-neutral-300 font-medium transition-colors">Reset to Defaults</button>
        </div>
    `;
  }

  setupModalEvents() {
    document.getElementById('btn-close-settings').onclick = () => document.getElementById('settings-modal').classList.add('hidden');
    document.getElementById('btn-reset-settings').onclick = () => {
      state.settings = { ...DEFAULT_SETTINGS };
      this.syncSettingsUI();
      
      const ambientSlider = document.getElementById('slider-ambient');
      const ambientVal = document.getElementById('val-ambient');
      if (ambientSlider) {
          ambientSlider.value = state.settings.ambientTemperature;
          ambientVal.innerText = state.settings.ambientTemperature.toFixed(2);
      }
    };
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
      ambientTemperature: [0, 1, 0.01],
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
      if(!input) return;

      const [min, max, step] = ranges[key];
      input.min = min; input.max = max; input.step = step;
      input.value = state.settings[key];
      valDisplay.innerText = state.settings[key].toFixed(key.toLowerCase().includes('rate') ? 3 : 2);
      
      input.oninput = (e) => {
        const val = parseFloat(e.target.value);
        state.settings[key] = val;
        valDisplay.innerText = val.toFixed(key.toLowerCase().includes('rate') ? 3 : 2);
        
        if (key === 'brushSize') {
          const quick = document.getElementById('brush-size-quick');
          if (quick) quick.value = val;
          const display = document.getElementById('display-brush-size');
          if (display) display.innerText = val;
        }
        if (key === 'brushTemperature') {
           const quick = document.getElementById('brush-temp-quick');
           if (quick) {
               quick.value = val;
               quick.dispatchEvent(new Event('input'));
           }
        }
        if (key === 'ambientTemperature') {
            const slider = document.getElementById('slider-ambient');
            const valAmb = document.getElementById('val-ambient');
            if (slider) slider.value = val;
            if (valAmb) valAmb.innerText = val.toFixed(2);
        }
      };
    });
  }
}