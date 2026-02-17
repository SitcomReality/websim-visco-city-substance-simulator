import { state } from 'state';
import { HeatEffectRenderer } from './particle/HeatEffectRenderer.js';
import { DiscreteRenderer } from './particle/DiscreteRenderer.js';
import { ContiguousRenderer } from './particle/ContiguousRenderer.js';

export class ParticleRenderer {
  static draw(ctx) {
    HeatEffectRenderer.draw(ctx);
    
    if (state.showParticles) {
      DiscreteRenderer.draw(ctx);
    } else {
      ContiguousRenderer.draw(ctx);
    }
  }
}