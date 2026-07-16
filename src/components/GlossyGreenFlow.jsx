import React, { useEffect, useRef } from 'react';

const GlossyGreenFlow = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;
    let time = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);
    resize();

    // Dark glossy green background color
    const bgColor = '#021a0b';

    class FlowPoint {
      constructor() {
        this.reset();
        // Randomize initial phase so they don't all start at 0
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
      }
      
      reset() {
        this.x = Math.random() * canvas.width;
        this.y = canvas.height + 200 + Math.random() * 200;
        this.vx = (Math.random() - 0.5) * 1.5;
        this.vy = -(1 + Math.random() * 2);
        this.radius = 200 + Math.random() * 300;
        
        // Deep glossy green variants
        const colorTypes = [
          { r: 12, g: 83, b: 36 },    // #0C5324 Dark Parrot
          { r: 21, g: 115, b: 54 },   // #157336 Glossy Green
          { r: 35, g: 153, b: 76 },   // Lighter Glossy Green
          { r: 8, g: 61, b: 26 }      // Deepest Green
        ];
        
        const col = colorTypes[Math.floor(Math.random() * colorTypes.length)];
        this.r = col.r;
        this.g = col.g;
        this.b = col.b;
        
        // Very high opacity to make it rich and solid
        this.alpha = 0.8 + Math.random() * 0.2;
        
        this.wobblePhase = Math.random() * Math.PI * 2;
        this.wobbleSpeed = 0.01 + Math.random() * 0.02;
      }

      update() {
        this.wobblePhase += this.wobbleSpeed;
        this.x += this.vx + Math.sin(this.wobblePhase) * 1.5;
        this.y += this.vy;
        
        if (this.y < -this.radius * 2) {
          this.reset();
        }
        if (this.x < -this.radius || this.x > canvas.width + this.radius) {
          this.vx *= -1;
        }
      }

      draw(ctx) {
        const grad = ctx.createRadialGradient(
          this.x, this.y, 0,
          this.x, this.y, this.radius
        );
        
        // Glossy solid center, smoothly fading outwards
        grad.addColorStop(0, `rgba(${this.r}, ${this.g}, ${this.b}, ${this.alpha})`);
        grad.addColorStop(0.5, `rgba(${this.r}, ${this.g}, ${this.b}, ${this.alpha * 0.5})`);
        grad.addColorStop(1, `rgba(${this.r}, ${this.g}, ${this.b}, 0)`);
        
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Use fewer, much larger points for a fluid glossy look instead of smoke
    const points = Array.from({ length: 15 }, () => new FlowPoint());

    const animate = () => {
      time++;
      
      // Draw solid dark green background first to prevent trails and dimming
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // 'lighter' gives that bright glossy overlap effect when colors mix
      ctx.globalCompositeOperation = 'lighter';
      
      points.forEach(p => {
        p.update();
        p.draw(ctx);
      });
      
      // Reset composite operation
      ctx.globalCompositeOperation = 'source-over';
      
      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    />
  );
};

export default GlossyGreenFlow;
