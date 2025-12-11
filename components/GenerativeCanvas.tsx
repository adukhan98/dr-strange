import React, { useRef, useEffect } from 'react';
import { DetectionResult, PatternConfig } from '../types';

interface GenerativeCanvasProps {
  detectionResult: DetectionResult | null;
  config: PatternConfig;
}

class Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  type: string;
  rotation: number;
  rotationSpeed: number;

  constructor(x: number, y: number, config: PatternConfig) {
    this.x = x;
    this.y = y;
    const angle = Math.random() * Math.PI * 2;
    // Speed varies by particle type
    const baseSpeed = config.particleType === 'spark' ? 3 : 1.5;
    const speed = (Math.random() * 2 + 0.5) * baseSpeed;
    
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.life = 1.0;
    this.maxLife = 1.0;
    this.color = config.colors[Math.floor(Math.random() * config.colors.length)];
    this.size = Math.random() * 8 + 2;
    this.type = config.particleType;
    this.rotation = Math.random() * Math.PI * 2;
    this.rotationSpeed = (Math.random() - 0.5) * 0.2;
  }

  update(decaySpeed: number) {
    this.x += this.vx;
    this.y += this.vy;
    
    // Slight drag
    this.vx *= 0.96;
    this.vy *= 0.96;

    this.life -= decaySpeed;
    this.rotation += this.rotationSpeed;
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.globalAlpha = Math.max(0, this.life);
    ctx.fillStyle = this.color;
    
    ctx.save();
    ctx.translate(this.x, this.y);
    ctx.rotate(this.rotation);

    if (this.type === 'spark' || this.type === 'orb') {
      ctx.beginPath();
      // Orbs are softer, sparks are smaller
      const drawSize = this.type === 'orb' ? this.size * this.life : this.size * 0.5;
      ctx.arc(0, 0, drawSize, 0, Math.PI * 2);
      ctx.fill();
    } else if (this.type === 'rune') {
      ctx.font = `${Math.floor(this.size * 3)}px monospace`;
      ctx.fillStyle = this.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      // Random rune-like characters
      const chars = ['✴', '✦', '✧', '✺', '❈', '∆'];
      const char = chars[Math.floor(Math.abs(this.x) % chars.length)];
      ctx.fillText(char, 0, 0);
    } else if (this.type === 'shard') {
      ctx.beginPath();
      ctx.moveTo(0, -this.size * 1.5);
      ctx.lineTo(this.size, this.size);
      ctx.lineTo(-this.size, this.size);
      ctx.fill();
    }
    
    ctx.restore();
    ctx.globalAlpha = 1.0;
  }
}

const GenerativeCanvas: React.FC<GenerativeCanvasProps> = ({ detectionResult, config }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const rotationRef = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    let animationFrameId: number;

    const render = () => {
      // 1. Fade out previous frame to transparent (AR Trail Effect)
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = `rgba(0, 0, 0, 0.15)`; 
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.restore();

      // 2. Set blend mode to additive for "Magical Glow"
      ctx.globalCompositeOperation = 'lighter';

      // 3. Handle Particles
      if (detectionResult && detectionResult.landmarks) {
        detectionResult.landmarks.forEach((hand) => {
          // --- Data Extraction ---
          const indexTip = hand[8];
          const thumbTip = hand[4];
          const palm = hand[9]; 

          // Convert to Canvas Coords
          const indexX = (1 - indexTip.x) * canvas.width; 
          const indexY = indexTip.y * canvas.height;
          
          const thumbX = (1 - thumbTip.x) * canvas.width;
          const thumbY = thumbTip.y * canvas.height;

          const palmX = (1 - palm.x) * canvas.width;
          const palmY = palm.y * canvas.height;

          // --- 1. Drawing (Always active on Index Tip) ---
          const rate = Math.max(1, config.emissionRate);
          for (let i = 0; i < rate; i++) {
            particlesRef.current.push(new Particle(indexX, indexY, config));
          }

          // --- 2. Mandala Logic (Radius depends on Pinch) ---
          
          // Calculate distance between Thumb and Index
          const dx = thumbX - indexX;
          const dy = thumbY - indexY;
          const distance = Math.sqrt(dx * dx + dy * dy);

          // Map distance to Mandala Radius
          // Distance when pinched is usually < 20px. 
          // Distance when open is usually > 100px depending on screen size/z-depth.
          // We amplify it to make the shield surround the hand.
          
          let radius = distance * 1.8; 
          
          // Minimum threshold to show the mandala (avoid glitching when fingers touch)
          if (radius > 40) {
             drawMandala(ctx, palmX, palmY, config, rotationRef.current, radius);
          }
        });
      }

      // Update and draw existing particles
      for (let i = particlesRef.current.length - 1; i >= 0; i--) {
        const p = particlesRef.current[i];
        p.update(config.decaySpeed);
        p.draw(ctx);
        if (p.life <= 0) {
          particlesRef.current.splice(i, 1);
        }
      }

      rotationRef.current += config.rotationSpeed;
      
      ctx.globalCompositeOperation = 'source-over';
      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationFrameId);
    };
  }, [detectionResult, config]);

  const drawMandala = (
    ctx: CanvasRenderingContext2D, 
    x: number, 
    y: number, 
    config: PatternConfig, 
    rotation: number,
    baseRadius: number
  ) => {
    const mainColor = config.colors[0];
    const secondaryColor = config.colors[1] || mainColor;
    const tertiaryColor = config.colors[2] || '#ffffff';
    
    ctx.save();
    ctx.translate(x, y);
    
    // Glow settings for the mandala
    ctx.shadowBlur = config.glowIntensity;
    ctx.shadowColor = mainColor;

    // --- Ring 1: Main Circle (Outer) ---
    ctx.save();
    ctx.rotate(rotation * 0.5);
    ctx.strokeStyle = mainColor;
    ctx.lineWidth = 2 + (baseRadius * 0.01); // Line width scales slightly
    ctx.beginPath();
    ctx.arc(0, 0, baseRadius, 0, Math.PI * 2);
    ctx.stroke();
    
    // Decorative arcs on ring 1
    ctx.lineWidth = 4 + (baseRadius * 0.02);
    for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        // Arc matches radius
        ctx.arc(0, 0, baseRadius * 0.95, 0, Math.PI / 3);
        ctx.stroke();
    }
    ctx.restore();

    // --- Ring 2: Geometric Square (Middle) ---
    ctx.save();
    ctx.rotate(-rotation);
    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = 1.5;
    const squareSize = baseRadius * 0.7; // 70% of radius
    ctx.beginPath();
    ctx.rect(-squareSize, -squareSize, squareSize * 2, squareSize * 2);
    ctx.stroke();
    
    // Rotated duplicate square
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.rect(-squareSize, -squareSize, squareSize * 2, squareSize * 2);
    ctx.stroke();
    ctx.restore();

    // --- Ring 3: Runes (Outer Orbit) ---
    ctx.save();
    ctx.rotate(rotation * 1.5);
    ctx.fillStyle = tertiaryColor;
    
    // Scale font size with radius
    const fontSize = Math.max(10, Math.floor(baseRadius * 0.15));
    ctx.font = `${fontSize}px monospace`;
    ctx.textAlign = 'center';
    
    const runeCount = 12;
    const runeRadius = baseRadius * 1.2; // Floating outside the main circle
    const runes = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᚾ', 'ᛁ', 'ᛃ'];
    
    for (let i = 0; i < runeCount; i++) {
        const angle = (Math.PI * 2 / runeCount) * i;
        ctx.save();
        ctx.rotate(angle);
        ctx.translate(0, -runeRadius);
        // Rotate text upright relative to the ring
        // ctx.rotate(-angle); 
        ctx.fillText(runes[i % runes.length], 0, 0);
        ctx.restore();
    }
    ctx.restore();

    ctx.restore();
  };

  return (
    <canvas 
      ref={canvasRef} 
      className="absolute inset-0 z-10 w-full h-full touch-none"
    />
  );
};

export default GenerativeCanvas;