import { state } from 'state';
import { TOOLS } from 'constants';

export class ToolController {
  constructor(onToolChange) {
    this.onToolChange = onToolChange;
    this.initTools();
  }

  initTools() {
    const manipGroup = document.getElementById('group-manipulation');
    const propGroup = document.getElementById('group-props');
    
    const createBtn = (tool) => {
      const btn = document.createElement('button');
      btn.className = `tool-btn w-9 h-9 md:w-11 md:h-11 rounded-lg flex items-center justify-center transition-all bg-neutral-800/20 hover:bg-neutral-800/60 border border-white/5 overflow-hidden group`;
      btn.innerHTML = `<img src="${tool.icon}" class="w-6 h-6 md:w-7 md:h-7 object-contain opacity-70 group-hover:opacity-100 transition-opacity" alt="${tool.label}">`;
      btn.title = tool.label;
      btn.onclick = () => {
        state.tool = tool.id;
        this.updateToolUI();
        if (this.onToolChange) this.onToolChange(tool.id);
      };
      btn.dataset.id = tool.id;
      return btn;
    };

    const manipTools = ['add', 'heat', 'cool', 'grab', 'erase_substance'];
    const propTools = ['wall', 'wheel', 'heater', 'cooler', 'erase_props'];

    TOOLS.forEach(tool => {
        const btn = createBtn(tool);
        if (manipTools.includes(tool.id)) manipGroup.appendChild(btn);
        else if (propTools.includes(tool.id)) propGroup.appendChild(btn);
    });
    
    this.updateToolUI();
  }

  updateToolUI() {
    document.querySelectorAll('.tool-btn').forEach(btn => {
      const active = btn.dataset.id === state.tool;
      const img = btn.querySelector('img');
      if (active) {
          btn.classList.add('bg-violet-600/80', 'border-violet-400', 'shadow-[0_0_15px_rgba(124,58,237,0.3)]');
          btn.classList.remove('bg-neutral-800/20');
          if (img) img.classList.add('opacity-100', 'scale-110');
          if (img) img.classList.remove('opacity-70');
      } else {
          btn.classList.remove('bg-violet-600/80', 'border-violet-400', 'shadow-[0_0_15px_rgba(124,58,237,0.3)]');
          btn.classList.add('bg-neutral-800/20');
          if (img) img.classList.remove('opacity-100', 'scale-110');
          if (img) img.classList.add('opacity-70');
      }
    });

    const indicator = document.getElementById('tool-indicator');
    if (!indicator) return;
    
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
}