import { state } from 'state';
import { GridRenderer } from './render/GridRenderer.js';
import { PropRenderer } from './render/PropRenderer.js';
import { ParticleRenderer } from './render/ParticleRenderer.js';
import { OverlayRenderer } from './render/OverlayRenderer.js';

/**
 * Main rendering orchestrator. Refactored to delegate to sub-renderers.
 */
export class Renderer {
  constructor() {
    this.canvas = state.canvas;
    this.ctx = state.ctx;
  }

  draw() {
    const { ctx, canvas } = state;
    if (!ctx) return;

    // Clear background
    ctx.fillStyle = '#0a0a0f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Apply camera transform
    ctx.save();
    ctx.scale(state.camera.zoom, state.camera.zoom);
    ctx.translate(-state.camera.x, -state.camera.y);
    
    if (state.showGrid) GridRenderer.draw(ctx);
    PropRenderer.draw(ctx);
    ParticleRenderer.draw(ctx);
    OverlayRenderer.drawFloatingTexts(ctx);

    ctx.restore();
    OverlayRenderer.drawCursor(ctx);
  }

  // removed function drawGrid() {}
  // removed function drawDiscrete() {}
  // removed function drawContiguous() {}
  // removed function drawFloatingTexts() {}
  // removed function drawCursor() {}
}