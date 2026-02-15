import { state } from 'state';

export class ModeSelector {
  constructor(onModeSelected) {
    this.onModeSelected = onModeSelected;
    this.render();
    this.initListeners();
  }

  render() {
    const hasSave = localStorage.getItem('visco_city_save_v1');
    const container = document.createElement('div');
    container.id = 'mode-selector';
    container.className = 'fixed inset-0 bg-black/90 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto';
    container.innerHTML = `
      <div class="bg-neutral-900 rounded-2xl p-6 md:p-8 max-w-2xl w-full border border-neutral-700 shadow-2xl my-auto">
        <div class="text-center mb-6 md:mb-8">
          <h1 class="text-3xl md:text-4xl font-bold text-white mb-2 flex items-center justify-center gap-3">
            <span class="text-violet-500 text-4xl">❖</span> Visco-City
          </h1>
          <p class="text-neutral-400">Choose Your Path</p>
        </div>

        ${hasSave ? `
        <!-- Continue Saved Game -->
        <button id="btn-mode-continue" class="w-full mb-6 group bg-gradient-to-r from-emerald-600/20 to-teal-600/20 hover:from-emerald-600/30 hover:to-teal-600/30 border-2 border-emerald-500/50 hover:border-emerald-400 rounded-xl p-4 flex items-center justify-between transition-all transform hover:scale-[1.02] active:scale-95">
          <div class="flex items-center gap-4 text-left">
            <img src="/icons/checkmark_green.png" class="w-10 h-10 object-contain">
            <div>
              <h2 class="text-lg font-bold text-white leading-tight">Continue Simulation</h2>
              <p class="text-xs text-emerald-400/80 uppercase font-bold tracking-wider">Existing progress detected</p>
            </div>
          </div>
          <span class="text-emerald-400 text-2xl group-hover:translate-x-1 transition-transform">→</span>
        </button>
        <div class="flex items-center gap-4 mb-6">
          <div class="h-px bg-neutral-800 flex-1"></div>
          <span class="text-[10px] text-neutral-600 font-bold uppercase tracking-widest">Or Start Fresh</span>
          <div class="h-px bg-neutral-800 flex-1"></div>
        </div>
        ` : ''}

        <div class="grid md:grid-cols-2 gap-4">
          <!-- Creative Mode -->
          <button id="btn-mode-creative" class="group bg-gradient-to-br from-violet-600/20 to-purple-600/20 hover:from-violet-600/40 hover:to-purple-600/40 border-2 border-violet-500/50 hover:border-violet-400 rounded-xl p-5 md:p-6 text-left transition-all transform hover:scale-[1.02] active:scale-95">
            <div class="flex items-center gap-3 mb-3">
              <img src="/icons/star_green.png" class="w-8 h-8 md:w-10 md:h-10 object-contain">
              <h2 class="text-xl font-bold text-white">Creative</h2>
            </div>
            <p class="text-sm text-neutral-300 mb-4 line-clamp-2 md:line-clamp-none">Unlimited resources and complete freedom to experiment with physics.</p>
            <ul class="text-[11px] md:text-xs text-neutral-400 space-y-1">
              <li>✓ Unlimited substance</li>
              <li>✓ Free walls & props</li>
            </ul>
          </button>

          <!-- Challenge Mode -->
          <button id="btn-mode-challenge" class="group bg-gradient-to-br from-orange-600/20 to-red-600/20 hover:from-orange-600/40 hover:to-red-600/40 border-2 border-orange-500/50 hover:border-orange-400 rounded-xl p-5 md:p-6 text-left transition-all transform hover:scale-[1.02] active:scale-95">
            <div class="flex items-center gap-3 mb-3">
              <img src="/icons/lightning_red.png" class="w-8 h-8 md:w-10 md:h-10 object-contain">
              <h2 class="text-xl font-bold text-white">Challenge</h2>
            </div>
            <p class="text-sm text-neutral-300 mb-4 line-clamp-2 md:line-clamp-none">Build efficient power systems to generate electricity and earn resources.</p>
            <ul class="text-[11px] md:text-xs text-neutral-400 space-y-1">
              <li>✓ Resource management</li>
              <li>✓ Strategic building</li>
            </ul>
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(container);
  }

  initListeners() {
    const creativeBtn = document.getElementById('btn-mode-creative');
    const challengeBtn = document.getElementById('btn-mode-challenge');
    const continueBtn = document.getElementById('btn-mode-continue');

    if (continueBtn) {
      continueBtn.onclick = () => {
        if (state.loadLevel()) {
          document.getElementById('mode-selector').remove();
          if (this.onModeSelected) this.onModeSelected(state.gameMode);
        }
      };
    }

    creativeBtn.onclick = () => {
      state.clear();
      state.gameMode = 'creative';
      document.getElementById('mode-selector').remove();
      if (this.onModeSelected) this.onModeSelected('creative');
    };

    challengeBtn.onclick = () => {
      state.clear();
      state.gameMode = 'challenge';
      state.currency = 1000;
      state.electricity = 0;
      document.getElementById('mode-selector').remove();
      if (this.onModeSelected) this.onModeSelected('challenge');
    };
  }
}