import { state } from 'state';

export class GridRenderer {
  static draw(ctx) {
    const cellSize = state.grid.cellSize;
    const gridSize = state.grid.size;
    
    // Main grid lines (visible at all zooms)
    ctx.strokeStyle = 'rgba(100, 100, 120, 0.32)';
    ctx.lineWidth = 1 / state.camera.zoom;
    
    // Vertical main lines
    for (let i = 0; i <= gridSize; i++) {
      const x = i * cellSize;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, gridSize * cellSize);
      ctx.stroke();
    }
    
    // Horizontal main lines
    for (let i = 0; i <= gridSize; i++) {
      const y = i * cellSize;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(gridSize * cellSize, y);
      ctx.stroke();
    }

    // Subgrid: half-cell lines, subtle styling, hidden when zoomed out too far.
    if (state.camera.zoom >= 0.5) {
      const sub = cellSize / 2;
      ctx.strokeStyle = 'rgba(120, 120, 140, 0.12)';
      ctx.lineWidth = 0.6 / state.camera.zoom;

      for (let i = 0; i <= gridSize * 2; i++) {
        if (i % 2 === 0) continue;
        const x = i * sub;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, gridSize * cellSize);
        ctx.stroke();
      }

      for (let i = 0; i <= gridSize * 2; i++) {
        if (i % 2 === 0) continue;
        const y = i * sub;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(gridSize * cellSize, y);
        ctx.stroke();
      }
    }
  }
}