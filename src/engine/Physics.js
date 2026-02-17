import { state } from 'state';
import { SpatialHash } from './physics/SpatialHash.js';
import { ThermalSystem } from './physics/ThermalSystem.js';
import { SpringSystem } from './physics/SpringSystem.js';
import { CollisionSystem } from './physics/CollisionSystem.js';
import { WheelSystem } from './physics/WheelSystem.js';

/**
 * Main physics engine orchestration. 
 * Orchestrates sub-systems for spatial partitioning, thermal dynamics, soft-bodies, and collision.
 */
export class PhysicsEngine {
  constructor() {
    // Spatial Hash Cell size should be roughly the interaction radius
    this.hash = new SpatialHash(state.settings.particleSpacing * 2.2);
  }

  update() {
    if (state.paused) return;

    const s = state.settings;
    const particles = state.particles;
    const subSteps = 4;
    const dt = 1.0 / subSteps;

    // 1. Build Spatial Index (once per frame)
    this.hash.cellSize = s.particleSpacing * 2.2;
    this.hash.build(particles);

    // 2. Thermal & State Processor
    ThermalSystem.update(state, this.hash);

    // 3. Spring/Constraint Processor
    SpringSystem.update(state);
    
    // 4. Power Wheels logic (pass frame dt in seconds; ~1/60s per frame)
    WheelSystem.update(state, 1 / 60);

    // 5. Physics Integration with Sub-stepping
    const damping = Math.pow(s.damping, dt);

    for (let step = 0; step < subSteps; step++) {
      // Apply Forces & Springs
      for (const p of particles) {
        if (p.isFixed) continue;
        
        // Buoyancy vs Gravity
        if (p.temperature >= s.liquidToGasThreshold) {
          const buoyancyFactor = 0.5 + ((p.temperature - s.liquidToGasThreshold) / (1 - s.liquidToGasThreshold)) * 1.5;
          p.force.y -= s.gravity * p.mass * buoyancyFactor;
        } else {
          p.force.y += s.gravity * p.mass;
        }
        
        // Brownian motion/jitter
        const jitter = p.temperature * 0.3;
        p.vel.x += (Math.random() - 0.5) * jitter * dt;
        p.vel.y += (Math.random() - 0.5) * jitter * dt;
      }

      // Solve Springs
      for (const spring of state.springs) {
        const p1 = particles[spring.p1];
        const p2 = particles[spring.p2];
        if (!p1 || !p2) continue;

        const dx = p2.pos.x - p1.pos.x;
        const dy = p2.pos.y - p1.pos.y;
        const dSq = dx * dx + dy * dy + 0.001;
        const d = Math.sqrt(dSq);
        const diff = (d - spring.restLength) / d;
        const avgTemp = (p1.temperature + p2.temperature) / 2;
        const stiffness = (spring.stiffness || s.springStiffness) * (1 - avgTemp * 0.7);
        
        const fx = dx * diff * stiffness;
        const fy = dy * diff * stiffness;

        if (!p1.isFixed) { p1.force.x += fx * dt; p1.force.y += fy * dt; }
        if (!p2.isFixed) { p2.force.x -= fx * dt; p2.force.y -= fy * dt; }
      }

      // Finalize Integration and check Boundaries/Props
      for (const p of particles) {
        if (!p.isFixed) {
          p.vel.x += (p.force.x / p.mass);
          p.vel.y += (p.force.y / p.mass);
          p.vel.x *= damping;
          p.vel.y *= damping;
          
          const speed = Math.sqrt(p.vel.x**2 + p.vel.y**2);
          if (speed > s.maxVelocity) {
            p.vel.x = (p.vel.x / speed) * s.maxVelocity;
            p.vel.y = (p.vel.y / speed) * s.maxVelocity;
          }
          
          p.pos.x += p.vel.x * dt;
          p.pos.y += p.vel.y * dt;
        }
        p.force = { x: 0, y: 0 };

        // Resolve collisions with fixed boundaries and props
        CollisionSystem.resolveStaticCollisions(p, state, dt);
        
        // Wheel collisions
        WheelSystem.resolveCollisions(p, state, dt);
      }
    }

    // 6. Dynamic Particle-Particle Collisions (once per frame for performance)
    CollisionSystem.resolveDynamicCollisions(state, this.hash);

    // 6. Visual Post-processing
    SpringSystem.generateTriangles(state);
    
    // Update floating texts
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y += ft.velY;
      ft.life -= 0.02;
      if (ft.life <= 0) {
        state.floatingTexts.splice(i, 1);
      }
    }
    state.heatEffects = state.heatEffects.filter(e => {
      e.intensity *= 0.92;
      return e.intensity > 0.02;
    });
  }
}