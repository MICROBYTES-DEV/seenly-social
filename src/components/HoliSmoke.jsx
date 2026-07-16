import React, { useEffect, useRef } from 'react';

const HoliSmoke = () => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let animationFrameId;

    // Set canvas to full screen
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);
    resize();

    // Holi colours: Cyan, Magenta, Yellow, Bright Green, Violet
    const colors = [
      'rgba(0, 240, 255, 0.6)',  // Cyan
      'rgba(255, 0, 122, 0.6)',  // Magenta
      'rgba(255, 204, 0, 0.6)',  // Yellow
      'rgba(0, 255, 102, 0.6)',  // Green
      'rgba(138, 43, 226, 0.6)'  // Violet
    ];

    class Particle {
      constructor() {
        this.reset(true);
      }
      
      reset(initial = false) {
        // Start from left side, slightly offscreen
        this.x = initial ? Math.random() * canvas.width : -100;
        this.y = Math.random() * canvas.height;
        // Move from left to right (air flow)
        this.vx = (Math.random() * 0.8) + 0.2; 
        this.vy = (Math.random() - 0.5) * 0.5; // slight vertical drift
        this.radius = Math.random() * 80 + 40; // large blurry circles like smoke
        this.color = colors[Math.floor(Math.random() * colors.length)];
        this.life = 0;
        this.maxLife = Math.random() * 200 + 100;
        this.wobble = Math.random() * Math.PI * 2;
        this.wobbleSpeed = Math.random() * 0.02;
      }

      update() {
        this.wobble += this.wobbleSpeed;
        this.x += this.vx;
        // Flowing wave effect
        this.y += this.vy + Math.sin(this.wobble) * 0.5;
        this.life++;

        if (this.x > canvas.width + this.radius * 2 || this.life >= this.maxLife) {
          this.reset();
        }
      }

      draw(ctx) {
        const opacity = Math.max(0, 1 - (this.life / this.maxLife)) * 0.8;
        ctx.save();
        ctx.globalAlpha = opacity;
        
        // Draw blurry particle
        ctx.beginPath();
        const gradient = ctx.createRadialGradient(
          this.x, this.y, 0, 
          this.x, this.y, this.radius
        );
        gradient.addColorStop(0, this.color);
        // fade out to transparent using the color's RGB
        const rgbaMatch = this.color.match(/rgba\((\d+),\s*(\d+),\s*(\d+)/);
        if (rgbaMatch) {
            gradient.addColorStop(1, `rgba(${rgbaMatch[1]}, ${rgbaMatch[2]}, ${rgbaMatch[3]}, 0)`);
        } else {
            gradient.addColorStop(1, 'transparent');
        }
        
        ctx.fillStyle = gradient;
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    const particles = Array.from({ length: 40 }, () => new Particle());

    const animate = () => {
      // Create a trailing effect by filling with semi-transparent dark background
      ctx.fillStyle = 'rgba(5, 8, 15, 0.2)'; 
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Enhance blur for smoky feel (requires decent performance)
      ctx.globalCompositeOperation = 'lighter';

      particles.forEach(p => {
        p.update();
        p.draw(ctx);
      });
      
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
        zIndex: -1, // Keep behind everything
        background: '#05080f' // Base dark ambient colour
      }}
    />
  );
};

export default HoliSmoke;
