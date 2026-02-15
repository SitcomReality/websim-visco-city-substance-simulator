import { state } from 'state';
import { ToolController } from './components/ToolController.js';
import { BrushController } from './components/BrushController.js';
import { SidebarController } from './components/SidebarController.js';
import { SettingsController } from './components/SettingsController.js';
import { ModeSelector } from './components/ModeSelector.js';

export class UIManager {
  constructor(onReady) {
    // Show mode selector first
    new ModeSelector((mode) => {
      this.initUI();
      if (onReady) onReady();
    });
  }

  initUI() {
    // Component instances
    this.tools = new ToolController((toolId) => {
        // Shared logic if needed
    });
    
    this.brush = new BrushController((requestedTool) => {
        state.tool = requestedTool;
        this.tools.updateToolUI();
    });
    
    this.sidebar = new SidebarController();
    this.settings = new SettingsController();
    
    this.startStatsLoop();
  }

  startStatsLoop() {
    const stats = document.getElementById('stats-panel');
    const updateStats = () => {
      if (state.particles.length === 0) {
        stats.innerHTML = '';
      } else {
        const avgTemp = state.particles.reduce((s, p) => s + p.temperature, 0) / state.particles.length;
        const phase = avgTemp > state.settings.liquidToGasThreshold ? 'Gas' : 
                      avgTemp > state.settings.softToLiquidThreshold ? 'Liquid' : 
                      avgTemp > state.settings.solidToSoftThreshold ? 'Sludge' : 'Frozen';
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