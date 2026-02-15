import { state } from 'state';

export class SidebarController {
  constructor() {
    this.initCollapsibles();
    this.initEnvironment();
    this.initSimulation();
    this.initDangerZone();
  }

  initCollapsibles() {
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
      if (isMobile) toggle(false);
    });
  }

  initEnvironment() {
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
  }

  initDangerZone() {
    document.getElementById('btn-clear-substance').onclick = () => {
        if(confirm('Clear all substance particles?')) state.clearSubstance();
    };
    document.getElementById('btn-clear-props').onclick = () => {
        if(confirm('Clear all walls and props?')) {
            state.clearProps();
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

    document.getElementById('btn-settings').onclick = () => document.getElementById('settings-modal').classList.remove('hidden');
  }
}