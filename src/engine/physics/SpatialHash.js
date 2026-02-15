/**
 * SpatialHash provides a way to efficiently find neighboring particles
 * in a 2D space by partitioning the canvas into a grid of cells.
 */
export class SpatialHash {
  constructor(cellSize) {
    this.cellSize = cellSize;
    this.grid = new Map();
  }

  /**
   * Clears and rebuilds the spatial hash with the current particle positions.
   * @param {Array} particles 
   */
  build(particles) {
    this.grid.clear();
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const cx = Math.floor(p.pos.x / this.cellSize);
      const cy = Math.floor(p.pos.y / this.cellSize);
      const key = `${cx},${cy}`;
      if (!this.grid.has(key)) this.grid.set(key, []);
      this.grid.get(key).push(i);
    }
  }

  /**
   * Retrieves indices of particles in the same and adjacent cells.
   * @param {Object} pos - {x, y} position
   */
  getNearbyIndices(pos) {
    const cx = Math.floor(pos.x / this.cellSize);
    const cy = Math.floor(pos.y / this.cellSize);
    const neighbors = [];
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const cell = this.grid.get(`${cx + dx},${cy + dy}`);
        if (cell) neighbors.push(...cell);
      }
    }
    return neighbors;
  }
}