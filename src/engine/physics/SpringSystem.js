import { dist, lerp } from 'math';
import { COLORS } from 'constants';

/**
 * Manages soft-body constraints (springs) and generates structural triangles for rendering.
 */
export class SpringSystem {
  static update(state) {
    const s = state.settings;
    const particles = state.particles;

    // 1. Manage and Snap Springs
    state.springs = state.springs.filter(spring => {
      const p1 = particles[spring.p1];
      const p2 = particles[spring.p2];
      if (!p1 || !p2) return false;
      
      const avgTemp = (p1.temperature + p2.temperature) / 2;
      if (avgTemp >= s.softToLiquidThreshold) return false;
      
      const d = dist(p1.pos, p2.pos);
      const maxDist = spring.restLength * s.springStretchLimit;
      if (d > maxDist) return false;
      
      return true;
    });

    // 2. Proactively form bonds for cold, stable particles
    if (Math.random() < 0.08) {
      for (let i = 0; i < particles.length; i += 3) {
        const p1 = particles[i];
        if (p1.temperature > s.solidToSoftThreshold) continue;
        
        const p1Speed = Math.sqrt(p1.vel.x**2 + p1.vel.y**2);
        if (p1Speed > s.maxVelocity * 0.3) continue;
        
        let bondCount = 0;
        for(const sp of state.springs) if(sp.p1 === i || sp.p2 === i) bondCount++;
        if (bondCount > 4) continue;

        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          if (p2.temperature > s.solidToSoftThreshold) continue;
          
          const p2Speed = Math.sqrt(p2.vel.x**2 + p2.vel.y**2);
          if (p2Speed > s.maxVelocity * 0.3) continue;
          
          const d = dist(p1.pos, p2.pos);
          if (d < s.particleSpacing * 1.3 && d > s.particleSpacing * 0.6) {
            const exists = state.springs.some(sp => (sp.p1 === i && sp.p2 === j) || (sp.p1 === j && sp.p2 === i));
            if (!exists) {
              const rest = d * 1.02;
              state.springs.push({ p1: i, p2: j, restLength: rest, stiffness: s.springStiffness });
              if (++bondCount > 4) break;
            }
          }
        }
      }
    }
  }

  static generateTriangles(state) {
    const s = state.settings;
    const particles = state.particles;
    state.triangles = [];
    if (!state.showParticles) return;

    for (let i = 0; i < particles.length; i++) {
      if (particles[i].temperature >= s.softToLiquidThreshold) continue;
      for (let j = i + 1; j < particles.length; j++) {
        if (particles[j].temperature >= s.softToLiquidThreshold) continue;
        if (dist(particles[i].pos, particles[j].pos) > 26) continue;
        for (let k = j + 1; k < particles.length; k++) {
          if (particles[k].temperature >= s.softToLiquidThreshold) continue;
          if (dist(particles[j].pos, particles[k].pos) > 26 || dist(particles[k].pos, particles[i].pos) > 26) continue;
          
          const c1 = COLORS[parseInt(particles[i].color)];
          const c2 = COLORS[parseInt(particles[j].color)];
          const c3 = COLORS[parseInt(particles[k].color)];
          state.triangles.push({
            p1: i, p2: j, p3: k,
            color: `hsl(${(c1.h+c2.h+c3.h)/3}, ${(c1.s+c2.s+c3.s)/3}%, ${(c1.l+c2.l+c3.l)/3}%)`
          });
        }
      }
    }
  }
}