
import React, { useEffect, useRef } from 'react';

// Specialized classes for creative botanical drawing
class Leaf {
  side: number;
  progress: number = 0;
  size: number;
  angle: number;

  constructor(side: number, size: number, angle: number) {
    this.side = side; // -1 for left, 1 for right
    this.size = size;
    this.angle = angle;
  }

  update() {
    if (this.progress < 1) this.progress += 0.01;
  }

  draw(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const s = this.size * this.progress;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.angle + (this.side * Math.PI / 4));
    
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(s * this.side, -s, 0, -s * 2);
    ctx.quadraticCurveTo(-s * this.side, -s, 0, 0);
    ctx.fillStyle = '#2e7d32';
    ctx.fill();
    ctx.restore();
  }
}

class Petal {
  angle: number;
  size: number;
  color: string;
  bloomProgress: number = 0;

  constructor(angle: number, size: number, color: string) {
    this.angle = angle;
    this.size = size;
    this.color = color;
  }

  update() {
    if (this.bloomProgress < 1) {
      this.bloomProgress += 0.015;
    }
  }

  draw(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const s = this.size * this.bloomProgress;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(this.angle);
    
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(s / 2, -s, s * 1.5, -s / 2, 0, 0);
    ctx.fillStyle = this.color;
    ctx.fill();
    ctx.restore();
  }
}

class Bloom {
  x: number;
  y: number;
  petals: Petal[] = [];
  isBlooming: boolean = false;
  color: string;
  centerSize: number = 0;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
    const hue = Math.floor(Math.random() * 60) + 280; // Botanical palette
    this.color = `hsla(${hue}, 85%, 65%, 0.8)`;
    
    const petalCount = 10 + Math.floor(Math.random() * 8);
    for (let i = 0; i < petalCount; i++) {
      this.petals.push(new Petal((Math.PI * 2 / petalCount) * i, 15 + Math.random() * 25, this.color));
    }
  }

  start() {
    this.isBlooming = true;
  }

  update() {
    if (!this.isBlooming) return;
    this.petals.forEach(p => p.update());
    if (this.centerSize < 6) this.centerSize += 0.1;
  }

  draw(ctx: CanvasRenderingContext2D) {
    if (!this.isBlooming) return;
    
    // Glow effect
    ctx.shadowBlur = 15;
    ctx.shadowColor = this.color;
    
    this.petals.forEach(p => p.draw(ctx, this.x, this.y));
    
    // Center
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.centerSize, 0, Math.PI * 2);
    ctx.fillStyle = '#f9a825';
    ctx.fill();
    
    ctx.shadowBlur = 0; // Reset shadow
  }
}

class Stem {
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  cp1X: number;
  cp1Y: number;
  cp2X: number;
  cp2Y: number;
  progress: number = 0;
  growthSpeed: number = 0.008;
  leaves: { leaf: Leaf; t: number }[] = [];

  constructor(targetX: number, targetY: number, canvasHeight: number) {
    this.startX = targetX + (Math.random() - 0.5) * 150;
    this.startY = canvasHeight + 20;
    this.targetX = targetX;
    this.targetY = targetY;
    
    // Cubic Bezier for more organic flow
    this.cp1X = this.startX + (Math.random() - 0.5) * 200;
    this.cp1Y = this.startY - (this.startY - this.targetY) * 0.3;
    this.cp2X = this.targetX + (Math.random() - 0.5) * 200;
    this.cp2Y = this.targetY + (this.startY - this.targetY) * 0.3;

    // Add leaves at random intervals along the stem
    const leafCount = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < leafCount; i++) {
      this.leaves.push({
        leaf: new Leaf(i % 2 === 0 ? 1 : -1, 10 + Math.random() * 10, 0),
        t: 0.2 + (i / leafCount) * 0.6
      });
    }
  }

  update() {
    if (this.progress < 1) {
      this.progress += this.growthSpeed;
      // Update leaves that have been reached by growth
      this.leaves.forEach(item => {
        if (this.progress > item.t) item.leaf.update();
      });
      return false;
    }
    return true;
  }

  getPointAt(t: number) {
    const cx = 3 * (this.cp1X - this.startX);
    const bx = 3 * (this.cp2X - this.cp1X) - cx;
    const ax = this.targetX - this.startX - cx - bx;

    const cy = 3 * (this.cp1Y - this.startY);
    const by = 3 * (this.cp2Y - this.cp1Y) - cy;
    const ay = this.targetY - this.startY - cy - by;

    const x = (ax * Math.pow(t, 3)) + (bx * Math.pow(t, 2)) + (cx * t) + this.startX;
    const y = (ay * Math.pow(t, 3)) + (by * Math.pow(t, 2)) + (cy * t) + this.startY;
    
    return { x, y };
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.beginPath();
    ctx.moveTo(this.startX, this.startY);
    
    for (let i = 0; i <= this.progress; i += 0.01) {
      const p = this.getPointAt(i);
      ctx.lineTo(p.x, p.y);
    }

    const gradient = ctx.createLinearGradient(this.startX, this.startY, this.targetX, this.targetY);
    gradient.addColorStop(0, '#1b5e20');
    gradient.addColorStop(1, '#66bb6a');
    
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Draw Leaves
    this.leaves.forEach(item => {
      if (this.progress > item.t) {
        const p = this.getPointAt(item.t);
        item.leaf.draw(ctx, p.x, p.y);
      }
    });
  }
}

class Flower {
  stem: Stem;
  bloom: Bloom;
  finishedGrowing: boolean = false;

  constructor(x: number, y: number, canvasHeight: number) {
    this.stem = new Stem(x, y, canvasHeight);
    this.bloom = new Bloom(x, y);
  }

  update() {
    const done = this.stem.update();
    if (done && !this.finishedGrowing) {
      this.finishedGrowing = true;
      this.bloom.start();
    }
    this.bloom.update();
  }

  draw(ctx: CanvasRenderingContext2D) {
    this.stem.draw(ctx);
    this.bloom.draw(ctx);
  }
}

const GardenCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const flowersRef = useRef<Flower[]>([]);
  const requestRef = useRef<number>();

  const animate = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Full clear for smooth animation of redrawing all persistent flowers
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    flowersRef.current.forEach(f => {
      f.update();
      f.draw(ctx);
    });

    requestRef.current = requestAnimationFrame(animate);
  };

  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize();
    requestRef.current = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener('resize', handleResize);
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, []);

  const handleClick = (e: React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    flowersRef.current.push(new Flower(x, y, canvas.height));
  };

  const clearGarden = () => {
    flowersRef.current = [];
  };

  return (
    <div className="relative w-full h-full bg-black cursor-crosshair overflow-hidden">
      <canvas 
        ref={canvasRef} 
        onMouseDown={handleClick}
        className="w-full h-full block"
      />
      
      {/* HUD UI */}
      <div className="absolute top-6 left-6 pointer-events-none select-none">
        <h2 className="text-3xl font-extralight text-green-400 tracking-widest drop-shadow-[0_0_10px_rgba(74,222,128,0.5)]">
          BOTANICA <span className="text-zinc-600">v2.5</span>
        </h2>
        <p className="text-xs text-zinc-500 uppercase mt-2 tracking-widest">Procedural Growth Engine</p>
      </div>

      <div className="absolute bottom-6 right-6 flex items-center gap-4">
        <button 
          onClick={clearGarden}
          className="px-4 py-2 bg-zinc-900/80 border border-zinc-800 text-zinc-400 rounded-full text-xs font-bold hover:bg-zinc-800 hover:text-white transition-all backdrop-blur-md"
        >
          RESET GARDEN
        </button>
      </div>

      <div className="absolute top-6 right-6 pointer-events-none text-right">
        <div className="text-[10px] text-zinc-600 font-mono">POPULATION: {flowersRef.current.length}</div>
        <div className="text-[10px] text-zinc-600 font-mono">STATUS: OPTIMIZED</div>
      </div>
    </div>
  );
};

export default GardenCanvas;
