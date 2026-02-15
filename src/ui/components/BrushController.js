import { state } from 'state';
import { COLORS } from 'constants';

export class BrushController {
  constructor(onToolRequest) {
    this.onToolRequest = onToolRequest;
    this.initQuickBrush();
    this.initColors();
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
    const tempContainer = document.getElementById('brush-temp-container');
    tempSlider.value = state.settings.brushTemperature;
    
    if (state.gameMode === 'challenge') {
      if (tempContainer) tempContainer.style.display = 'none';
    } else {
      tempSlider.oninput = (e) => {
        this.updateTempUI(parseFloat(e.target.value));
        if (state.tool !== 'add') {
            this.onToolRequest('add');
        }
      };
    }

    this.updateTempUI(state.settings.brushTemperature);
  }

  updateTempUI(val) {
    const tempDisplay = document.getElementById('display-brush-temp');
    const tempTrack = document.getElementById('temp-track-fill');
    
    state.settings.brushTemperature = val;
    tempDisplay.innerText = val.toFixed(2);
    
    tempTrack.style.width = `${val * 100}%`;
    if (val < 0.3) tempTrack.style.backgroundColor = '#22d3ee';
    else if (val < 0.55) tempTrack.style.backgroundColor = '#fb923c';
    else tempTrack.style.backgroundColor = '#ef4444';

    const modalSlider = document.getElementById('input-brushTemperature');
    if (modalSlider) modalSlider.value = val;
    const modalValDisplay = document.getElementById('val-brushTemperature');
    if (modalValDisplay) modalValDisplay.innerText = val.toFixed(2);
  }

  initColors() {
    const bar = document.getElementById('color-bar');
    const activeBtn = document.getElementById('active-color-btn');
    const palette = document.getElementById('color-palette');

    activeBtn.onclick = (e) => {
        e.stopPropagation();
        palette.classList.toggle('hidden');
    };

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
        palette.classList.add('hidden');
        if (state.tool !== 'add') {
            this.onToolRequest('add');
        }
      };
      btn.dataset.idx = idx;
      bar.appendChild(btn);
    });
    this.updateColorUI();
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
}