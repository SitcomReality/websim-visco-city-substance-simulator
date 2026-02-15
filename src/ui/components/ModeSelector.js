import { state } from 'state';

export class ModeSelector {
  constructor(onModeSelected) {
    this.onModeSelected = onModeSelected;
    this.render();
    this.initListeners();
  }

  render() {
    const container = document.createElement('div');
    container.id = 'mode-selector';
    container.className = 'fixed inset-0 bg-black/90 backdrop-blur-sm z-50 flex items-center justify-center p-4';
    container.innerHTML = `
      <div class="bg-neutral-900 rounded-2xl p-8 max-w-2xl w-full border border-neutral-700 shadow-2xl">
        <div class="text-center mb-8">
          <h1 class="text-3xl md:text-4xl font-bold text-white mb-2 flex items-center justify-center gap-3">
            <span class="text-violet-500 text-4xl">❖</span> Visco-City
          </h1>
          <p class="text-neutral-400">Choose Your Game Mode</p>
        </div>

        <div class="grid md:grid-cols-2 gap-4">
          <!-- Creative Mode -->
          <button id="btn-mode-creative" class="group bg-gradient-to-br from-violet-600/20 to-purple-600/20 hover:from-violet-600/40 hover:to-purple-600/40 border-2 border-violet-500/50 hover:border-violet-400 rounded-xl p-6 text-left transition-all transform hover:scale-105">
            <div class="flex items-center gap-3 mb-3">
              <img src="/icons/star_green.png" class="w-10 h-10 object-contain">
              <h2 class="text-xl font-bold text-white">Creative</h2>
            </div>
            <p class="text-sm text-neutral-300 mb-4">Unlimited resources and complete freedom to experiment with physics and build whatever you imagine.</p>
            <ul class="text-xs text-neutral-400 space-y-1">
              <li>✓ Unlimited substance</li>
              <li>✓ Free walls & props</li>
              <li>✓ All controls available</li>
            </ul>
          </button>

          <!-- Challenge Mode -->
          <button id="btn-mode-challenge" class="group bg-gradient-to-br from-orange-600/20 to-red-600/20 hover:from-orange-600/40 hover:to-red-600/40 border-2 border-orange-500/50 hover:border-orange-400 rounded-xl p-6 text-left transition-all transform hover:scale-105">
            <div class="flex items-center gap-3 mb-3">
              <img src="/icons/lightning_red.png" class="w-10 h-10 object-contain">
              <h2 class="text-xl font-bold text-white">Challenge</h2>
            </div>
            <p class="text-sm text-neutral-300 mb-4">Build efficient power systems to generate electricity and earn resources for expansion.</p>
            <ul class="text-xs text-neutral-400 space-y-1">
              <li>✓ Resource management</li>
              <li>✓ Power generation goals</li>
              <li>✓ Strategic building</li>
            </ul>
          </button>
        </div>
      </div>
    `;
    document.body.appendChild(container);
  }

  initListeners() {
    document.getElementById('btn-mode-creative').onclick = () => {
      state.gameMode = 'creative';
      document.getElementById('mode-selector').remove();
      if (this.onModeSelected) this.onModeSelected('creative');
    };

    document.getElementById('btn-mode-challenge').onclick = () => {
      state.gameMode = 'challenge';
      state.currency = 1000;
      document.getElementById('mode-selector').remove();
      if (this.onModeSelected) this.onModeSelected('challenge');
    };
  }
}