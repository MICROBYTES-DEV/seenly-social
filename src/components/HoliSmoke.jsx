import React, { useEffect, useRef } from 'react';

const HoliSmoke = () => {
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

    // Vibrant Holi colors - Sky Blue, Red, Pink, Green, Yellow, Purple (Baigni)
    const smokeColors = [
      { r: 0, g: 180, b: 255 },    // Sky Blue
      { r: 255, g: 30, b: 30 },     // Red
      { r: 255, g: 50, b: 150 },    // Pink
      { r: 0, g: 220, b: 80 },      // Green
      { r: 255, g: 220, b: 0 },     // Yellow
      { r: 160, g: 32, b: 240 },    // Purple (Baigni)
      { r: 255, g: 100, b: 0 },     // Orange
      { r: 0, g: 255, b: 200 },     // Cyan-Teal
    ];

    // Create smoke blobs - large fluid blobs that flow left to right
    class SmokeBlob {
      constructor(init) {
        this.reset(init);
      }

      reset(init = false) {
        const col = smokeColors[Math.floor(Math.random() * smokeColors.length)];
        this.r = col.r;
        this.g = col.g;
        this.b = col.b;
        
        // Size - large blobs for fluid smoke feel
        this.radius = 60 + Math.random() * 140;
        
        // Start position - from left side
        this.x = init ? Math.random() * canvas.width : -this.radius * 1.5;
        this.y = Math.random() * canvas.height;
        
        // Speed - flowing left to right like wind
        this.vx = 0.3 + Math.random() * 0.8;
        this.vy = 0;
        
        // Wobble for organic smoke movement
        this.wobblePhase = Math.random() * Math.PI * 2;
        this.wobbleAmp = 20 + Math.random() * 40;
        this.wobbleFreq = 0.005 + Math.random() * 0.01;
        
        // Opacity - BRIGHT and visible
        this.alpha = 0.8 + Math.random() * 0.2;
        
        // Vertical drift
        this.driftY = (Math.random() - 0.5) * 0.3;
        
        // Scale pulse
        this.pulsePhase = Math.random() * Math.PI * 2;
        this.pulseSpeed = 0.002 + Math.random() * 0.003;
      }

      update() {
        this.x += this.vx;
        this.wobblePhase += this.wobbleFreq;
        this.pulsePhase += this.pulseSpeed;
        
        // Flowing wave motion
        this.y += this.driftY + Math.sin(this.wobblePhase) * 0.8;
        
        // Subtle size breathing
        const pulse = 1 + Math.sin(this.pulsePhase) * 0.15;
        this.currentRadius = this.radius * pulse;
        
        // Reset when off screen right
        if (this.x > canvas.width + this.radius * 2) {
          this.reset(false);
        }
        // Keep in vertical bounds with soft bounce
        if (this.y < -this.radius) this.y = canvas.height + this.radius;
        if (this.y > canvas.height + this.radius) this.y = -this.radius;
      }

      draw(ctx) {
        const grad = ctx.createRadialGradient(
          this.x, this.y, 0,
          this.x, this.y, this.currentRadius
        );
        // Bright vivid center, fading out smoothly
        grad.addColorStop(0, `rgba(${this.r}, ${this.g}, ${this.b}, ${this.alpha})`);
        grad.addColorStop(0.3, `rgba(${this.r}, ${this.g}, ${this.b}, ${this.alpha * 0.7})`);
        grad.addColorStop(0.6, `rgba(${this.r}, ${this.g}, ${this.b}, ${this.alpha * 0.3})`);
        grad.addColorStop(1, `rgba(${this.r}, ${this.g}, ${this.b}, 0)`);
        
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.currentRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Many blobs for dense fluid smoke
    const blobs = Array.from({ length: 55 }, () => new SmokeBlob(true));

    const animate = () => {
      time++;
      
      // Clear with dark translucent overlay for trailing smoke effect
      ctx.fillStyle = 'rgba(5, 8, 18, 0.05)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Use 'lighter' blend for vivid color mixing like real glowing powder
      ctx.globalCompositeOperation = 'lighter';

      for (let i = 0; i < blobs.length; i++) {
        blobs[i].update();
        blobs[i].draw(ctx);
      }

      ctx.globalCompositeOperation = 'source-over';
      animationFrameId = requestAnimationFrame(animate);
    };

    // Initial fill to black
    ctx.fillStyle = '#05080f';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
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

export default HoliSmoke;
