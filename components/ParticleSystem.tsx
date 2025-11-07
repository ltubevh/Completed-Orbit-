import React, { useEffect, useState } from 'react';
import { IconDiamond, IconStar, IconLike } from '../constants';

type ParticleType = 'diamond' | 'star' | 'like';

interface Particle {
  id: number;
  x: number;
  y: number;
  size: number;
  rotation: number;
  opacity: number;
  color: string;
  type: ParticleType;
}

interface ParticleSystemProps {
  type: ParticleType;
  count?: number;
  active: boolean;
}

const PARTICLE_COLORS = {
    diamond: ['#ffffff', '#f0f8ff', '#e6e6fa'],
    star: ['#ffd700', '#ffec8b', '#fffacd'],
    like: ['#ef4444', '#3b82f6', '#22c55e', '#eab308', '#8b5cf6'],
};

const iconMap = {
    diamond: IconDiamond,
    star: IconStar,
    like: IconLike,
};

const createParticle = (id: number, type: ParticleType): Particle => ({
  id,
  type,
  x: Math.random() * 100,
  y: Math.random() * 100 + 100, // Start below the screen
  size: Math.random() * 20 + 10,
  rotation: Math.random() * 360,
  opacity: 1,
  color: PARTICLE_COLORS[type][Math.floor(Math.random() * PARTICLE_COLORS[type].length)],
});

export const ParticleSystem: React.FC<ParticleSystemProps> = ({ type, count = 50, active }) => {
  const [particles, setParticles] = useState<Particle[]>([]);
  // Fix: Add state to trigger the animation after the initial render.
  const [isAnimating, setIsAnimating] = useState(false);
  const IconComponent = iconMap[type];

  useEffect(() => {
    if (active) {
      setParticles(Array.from({ length: count }, (_, i) => createParticle(i, type)));
      // Trigger animation after a short delay to allow for initial render
      const timer = setTimeout(() => {
        setIsAnimating(true);
      }, 10);
      
      return () => {
        clearTimeout(timer);
      };
    } else {
        // Reset state when component is deactivated
        setIsAnimating(false);
        // Delay clearing to allow animation to finish
        setTimeout(() => setParticles([]), 2000);
    }
  }, [active, count, type]);

  if (!active || particles.length === 0) return null;

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none z-50">
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute"
          style={{
            left: `${p.x}%`,
            // Fix: Use state to toggle between start and end animation values.
            // This resolves the error of having duplicate 'top' and 'opacity' style properties.
            top: isAnimating ? `${p.y - 150}%` : `${p.y}%`, // Animate upwards
            width: `${p.size}px`,
            height: `${p.size}px`,
            transform: `translate(-50%, -50%) rotate(${p.rotation}deg)`,
            transition: 'top 2s cubic-bezier(0.1, 0.7, 1.0, 0.1), opacity 2s ease-out',
            opacity: isAnimating ? 0 : p.opacity,
            color: p.color,
          }}
        >
          <IconComponent className="w-full h-full" />
        </div>
      ))}
    </div>
  );
};
