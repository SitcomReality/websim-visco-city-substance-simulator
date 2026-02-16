import { state } from 'state';

export class SidebarController {
  constructor() {
    this.render();
    this.initCollapsibles();
    this.initEnvironment();
    this.initSimulation();
    this.initDangerZone();
  }

  render() {
    const sidebar = document.getElementById('sidebar');
    const isChallenge = state.gameMode === 'challenge';
    
    sidebar.innerHTML = `
        <!-- Branding (Desktop only) -->
        <div class="hidden md:block">
            <div class="flex items-center justify-between">
                <div>
                    <h1 class="text-lg font-bold text-neutral-200 tracking-tight flex items-center gap-2">
                        <span class="text-violet-500 text-xl">❖</span> Visco-City
                    </h1>
                    <p class="text-xs text-neutral-500 mt-1">${isChallenge ? 'Challenge Mode' : 'Creative Mode'}</p>
                </div>
            </div>
        </div>

        ${isChallenge ? `
        <!-- Currency Counter -->
        <div class="bg-neutral-800/80 rounded-xl p-3 border border-amber-500/30 shadow-lg mb-2">
            <div class="flex items-center justify-between">
                <div class="flex items-center gap-2">
                    <img src="/icons/cash_gold.png" class="w-6 h-6 object-contain">
                    <span class="text-[10px] font-bold text-neutral-400 uppercase">Currency</span>
                </div>
                <span id="currency-value" class="text-lg font-mono font-bold text-amber-400">1000</span>
            </div>
        </div>
        ` : ''}

        <!-- Power Counter -->
        <div class="bg-neutral-800/80 rounded-xl p-3 border border-violet-500/30 shadow-lg mb-2">
            <div class="flex items-center justify-between">
                <div class="flex items-center gap-2">
                    <img src="/icons/lightning_blue.png" class="w-6 h-6 object-contain">
                    <span class="text-[10px] font-bold text-neutral-400 uppercase">${isChallenge ? 'Total Generated' : 'Generated Power'}</span>
                </div>
                <span id="power-value" class="text-lg font-mono font-bold text-cyan-400">0</span>
            </div>
        </div>

        ${state.gameMode === 'creative' ? `
        <!-- Global Environment -->
        <div class="space-y-3 section-container" id="section-environment">
            <button class="section-header w-full flex items-center justify-between text-[10px] md:text-xs font-bold text-neutral-500 uppercase tracking-wider group hover:text-neutral-300">
                <span>Environment</span>
                <span class="chevron">▼</span>
            </button>
            <div class="section-content space-y-3">
                <div class="bg-neutral-800/50 rounded-lg p-3 space-y-3 border border-neutral-800">
                    <div class="flex items-center justify-between">
                        <label class="text-xs text-neutral-400">Ambient Temp</label>
                        <span id="val-ambient" class="text-xs font-mono text-violet-400">0.00</span>
                    </div>
                    <input id="slider-ambient" type="range" min="0" max="1" step="0.01" class="w-full h-1.5 bg-neutral-700 rounded-lg appearance-none cursor-pointer">
                </div>
                <div class="grid grid-cols-2 gap-2">
                    <button id="btn-freeze" class="group flex items-center justify-center gap-2 px-3 py-2 rounded-lg font-medium text-xs bg-cyan-950/30 text-cyan-400 border border-cyan-900/50 hover:bg-cyan-900/50">
                        <img src="/icons/crystal_blue.png" class="w-4 h-4 object-contain"> Freeze
                    </button>
                    <button id="btn-melt" class="group flex items-center justify-center gap-2 px-3 py-2 rounded-lg font-medium text-xs bg-orange-950/30 text-orange-400 border border-orange-900/50 hover:bg-orange-900/50">
                        <img src="/icons/fire_red_orange.png" class="w-4 h-4 object-contain"> Melt
                    </button>
                </div>
            </div>
        </div>
        ` : ''}

        <!-- View & Sim Options -->
        <div class="space-y-3 section-container" id="section-simulation">
            <button class="section-header w-full flex items-center justify-between text-[10px] md:text-xs font-bold text-neutral-500 uppercase tracking-wider group hover:text-neutral-300">
                <span>Simulation</span>
                <span class="chevron">▼</span>
            </button>
            <div class="section-content space-y-3">
                <div class="grid grid-cols-2 gap-2">
                    <button id="btn-toggle-particles" class="px-3 py-2 rounded-lg text-xs bg-neutral-800 text-neutral-300 border border-neutral-700 transition-colors">○ View</button>
                    <button id="btn-toggle-heatmap" class="px-3 py-2 rounded-lg text-xs bg-neutral-800 text-neutral-300 border border-neutral-700 transition-colors">🌡️ Heat</button>
                </div>
                <div class="grid grid-cols-2 gap-2">
                    <button id="btn-toggle-grid" class="px-3 py-2 rounded-lg text-xs bg-neutral-800 text-neutral-300 border border-neutral-700 transition-colors"># Grid</button>
                    ${state.gameMode === 'creative' ? `<button id="btn-pause" class="px-3 py-2 rounded-lg text-xs bg-neutral-800 text-neutral-300 border border-neutral-700">⏸ Pause</button>` : ''}
                </div>
                <div class="grid grid-cols-2 gap-2">
                    <button id="btn-export-level" class="px-3 py-2 rounded-lg text-xs bg-neutral-800 text-blue-400 border border-blue-900/30 hover:bg-blue-900/20 transition-colors flex items-center justify-center gap-1">
                        <img src="/icons/book_blue.png" class="w-3 h-3 object-contain"> Export
                    </button>
                    <button id="btn-import-level" class="px-3 py-2 rounded-lg text-xs bg-neutral-800 text-emerald-400 border border-emerald-900/30 hover:bg-emerald-900/20 transition-colors flex items-center justify-center gap-1">
                        <img src="/icons/book_green.png" class="w-3 h-3 object-contain"> Import
                    </button>
                </div>
            </div>
        </div>

        ${state.gameMode === 'creative' ? `
        <!-- Reset Actions -->
        <div class="space-y-3 md:mt-auto pt-2 md:pt-4 border-t border-neutral-800 section-container" id="section-danger">
            <button class="section-header w-full flex items-center justify-between text-[10px] md:text-xs font-bold text-neutral-500 uppercase tracking-wider group hover:text-neutral-300">
                <span>Danger Zone</span>
                <span class="chevron">▼</span>
            </button>
            <div class="section-content space-y-3">
                <div class="grid grid-cols-2 gap-2">
                    <button id="btn-clear-substance" class="px-3 py-2 rounded-lg text-xs text-red-400 bg-red-950/20 border border-red-900/30 hover:bg-red-900/40">Clear Matter</button>
                    <button id="btn-clear-props" class="px-3 py-2 rounded-lg text-xs text-orange-400 bg-orange-950/20 border border-orange-900/30 hover:bg-orange-900/40">Clear Props</button>
                </div>
                <button id="btn-settings" class="group w-full px-3 py-2 rounded-lg text-xs text-neutral-400 bg-neutral-800 border border-neutral-700 hover:bg-neutral-700 flex items-center justify-center gap-2">
                    <img src="/icons/settings_cog.png" class="w-4 h-4 object-contain opacity-70 group-hover:opacity-100"> Settings
                </button>
            </div>
        </div>
        ` : ''}
    `;
  }

  initCollapsibles() {
    const sections = ['section-environment', 'section-simulation', 'section-danger'];
    const isMobile = window.innerWidth < 768;

    sections.forEach(id => {
      const container = document.getElementById(id);
      if (!container) return;
      const header = container.querySelector('.section-header');
      const content = container.querySelector('.section-content');
      const chevron = container.querySelector('.chevron');

      if (!header || !content || !chevron) return;

      const toggle = (force) => {
        const isCollapsed = force !== undefined ? !force : !content.classList.contains('collapsed');
        content.classList.toggle('collapsed', isCollapsed);
        chevron.classList.toggle('collapsed', isCollapsed);
      };

      header.onclick = () => toggle();
      if (isMobile) toggle(false);
    });
  }

  initEnvironment() {
    const powerValue = document.getElementById('power-value');
    const currencyValue = document.getElementById('currency-value');
    
    const updateCounters = () => {
        if (powerValue) {
            powerValue.innerText = Math.floor(state.electricity).toLocaleString();
        }
        if (currencyValue) {
            currencyValue.innerText = Math.floor(state.currency).toLocaleString();
        }
        requestAnimationFrame(updateCounters);
    };
    updateCounters();

    if (state.gameMode === 'creative') {
        this.initCreativeEnvironmentControls();
    }
  }

  initCreativeEnvironmentControls() {

    const ambientSlider = document.getElementById('slider-ambient');
    const ambientVal = document.getElementById('val-ambient');
    ambientSlider.value = state.settings.ambientTemperature;
    ambientVal.innerText = state.settings.ambientTemperature.toFixed(2);
    
    ambientSlider.oninput = (e) => {
        const val = parseFloat(e.target.value);
        state.settings.ambientTemperature = val;
        ambientVal.innerText = val.toFixed(2);
        const modalInput = document.getElementById('input-ambientTemperature');
        if (modalInput) modalInput.value = val;
    };

    document.getElementById('btn-freeze').onclick = () => state.particles.forEach(p => p.temperature = 0);
    document.getElementById('btn-melt').onclick = () => state.particles.forEach(p => p.temperature = 1);
  }

  initSimulation() {
    this.initSimulationControls();
    this.initSystemControls();
  }

  initSystemControls() {
    const exportBtn = document.getElementById('btn-export-level');
    const importBtn = document.getElementById('btn-import-level');

    if (exportBtn) {
        exportBtn.onclick = () => {
            const data = state.exportLevelData();
            const json = JSON.stringify(data, null, 2);
            navigator.clipboard.writeText(json).then(() => {
                alert('Level data copied to clipboard! You can now paste this into a message.');
            }).catch(err => {
                console.error('Failed to copy level data:', err);
                alert('Failed to copy. Data is in console.');
                console.log(json);
            });
        };
    }

    if (importBtn) {
        importBtn.onclick = () => {
            const input = prompt('Paste level JSON data here:');
            if (input) {
                try {
                    const data = JSON.parse(input);
                    state.importLevelData(data);
                    alert('Level imported successfully!');
                } catch (e) {
                    alert('Invalid JSON data provided.');
                    console.error(e);
                }
            }
        };
    }
  }

  initSimulationControls() {
    const pauseBtn = document.getElementById('btn-pause');
    if (!pauseBtn) return;
    pauseBtn.onclick = () => {
      state.paused = !state.paused;
      pauseBtn.innerHTML = state.paused ? '▶ Resume' : '⏸ Pause';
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

    const gridBtn = document.getElementById('btn-toggle-grid');
    gridBtn.onclick = () => {
      state.showGrid = !state.showGrid;
      gridBtn.classList.toggle('bg-violet-600', state.showGrid);
      gridBtn.classList.toggle('text-white', state.showGrid);
      gridBtn.classList.toggle('border-violet-500', state.showGrid);
    };
  }

  initDangerZone() {
    if (state.gameMode !== 'creative') return;
    
    document.getElementById('btn-clear-substance').onclick = () => {
        if(confirm('Clear all substance particles?')) state.clearSubstance();
    };
    document.getElementById('btn-clear-props').onclick = () => {
        if(confirm('Clear all walls and props?')) {
            state.clearProps();
            state.saveLevel();
        }
    };

    document.getElementById('btn-settings').onclick = () => document.getElementById('settings-modal').classList.remove('hidden');
  }
}