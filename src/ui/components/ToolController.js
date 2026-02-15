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
      btn.className = `tool-btn w-8 h-8 md:w-11 md:h-11 rounded-lg flex items-center justify-center text-lg md:text-xl transition-all text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200 border border-transparent`;
      btn.innerHTML = tool.icon;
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
    const propTools = ['wall', 'heater', 'cooler', 'erase_props'];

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
      if (active) {
          btn.classList.add('bg-violet-600', 'text-white', 'shadow-lg');
          btn.classList.remove('text-neutral-400', 'hover:bg-neutral-800');
      } else {
          btn.classList.remove('bg-violet-600', 'text-white', 'shadow-lg');
          btn.classList.add('text-neutral-400', 'hover:bg-neutral-800');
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