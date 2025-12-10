import { AfterViewInit, Component, ElementRef, HostListener, ViewChild } from '@angular/core';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life?: number;
}

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.scss']
})
export class AppComponent implements AfterViewInit {
  @ViewChild('neuralCanvas', { static: true }) canvasRef!: ElementRef<HTMLCanvasElement>;
  @ViewChild('typingText', { static: true }) typingTextRef!: ElementRef<HTMLElement> | any;

  private ctx!: CanvasRenderingContext2D;
  private canvas!: HTMLCanvasElement;
  private w = 0;
  private h = 0;
  private particles: Particle[] = [];
  private particleCount = 150; // tune: more = denser lines
  private animationId = 0;

  // parallax targets
  private mouseX = 0;
  private mouseY = 0;
  private centerX = 0;
  private centerY = 0;

  // typing text
  private messages = ['Reinforcing Intelligence', 'Neural Data Streams', 'Realtime Insights'];
  private currentMessage = 0;
  private typingIndex = 0;
  private isDeleting = false;

  ngAfterViewInit(): void {
    this.canvas = this.canvasRef.nativeElement;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) return;
    this.ctx = ctx;
    this.onResize();
    this.initParticles();
    this.animate();

    // start typing
    this.startTyping();
  }

  @HostListener('window:resize', [])
  onResize() {
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = this.w * devicePixelRatio;
    this.canvas.height = this.h * devicePixelRatio;
    this.canvas.style.width = `${this.w}px`;
    this.canvas.style.height = `${this.h}px`;
    this.ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
    this.centerX = this.w * 0.25; // approximate center near head (left area)
    this.centerY = this.h * 0.35;
  }

  // mouse parallax handler from template
  onMouseMove(e: MouseEvent) {
    // normalize -1..1
    this.mouseX = (e.clientX / this.w - 0.5) * 2;
    this.mouseY = (e.clientY / this.h - 0.5) * 2;

    // update background and HUD transforms
    const bg = document.querySelector('.bg') as HTMLElement | null;
    const hud = document.querySelector('.hud') as HTMLElement | null;

    const bgTranslateX = this.mouseX * 8; // subtle
    const bgTranslateY = this.mouseY * 6;
    if (bg) bg.style.transform = `translate3d(${bgTranslateX}px, ${bgTranslateY}px, 0) scale(1.01)`;

    if (hud) {
      const hudTx = this.mouseX * -12;
      const hudTy = this.mouseY * -10;
      hud.style.transform = `translate3d(${hudTx}px, ${hudTy}px, 0) rotate(${this.mouseX * -8}deg)`;
    }
  }

  // create random particles around the head area (left side)
  initParticles() {
    this.particles = [];
    for (let i = 0; i < this.particleCount; i++) {
      // spawn near left area (head silhouette)
      const x = this.centerX + (Math.random() - 0.5) * 220;
      const y = this.centerY + (Math.random() - 0.5) * 220;
      this.particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        size: 1 + Math.random() * 2
      });
    }
  }

  // main animation loop
  animate = () => {
    this.animationId = requestAnimationFrame(this.animate);
    this.step();
  };

  // single frame
  step() {
    // fade background slightly for trailing effect
    this.ctx.clearRect(0, 0, this.w, this.h);
    // draw soft glow behind particles (very subtle)
    // update & draw particles
    for (let p of this.particles) {
      // simple motion + subtle perlin-like jitter using sin
      p.x += p.vx + Math.sin((p.x + performance.now() * 0.001) * 0.03) * 0.2;
      p.y += p.vy + Math.cos((p.y + performance.now() * 0.001) * 0.03) * 0.2;

      // slowly pull back toward center region to stay around head
      const dx = this.centerX - p.x;
      const dy = this.centerY - p.y;
      p.x += dx * 0.0006;
      p.y += dy * 0.0006;

      // draw particle
      this.ctx.beginPath();
      const grd = this.ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, 10);
      grd.addColorStop(0, 'rgba(120,255,255,0.95)');
      grd.addColorStop(0.2, 'rgba(80,200,255,0.6)');
      grd.addColorStop(1, 'rgba(80,200,255,0.02)');
      this.ctx.fillStyle = grd;
      this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      this.ctx.fill();
    }

    // draw connecting lines between close particles
    for (let i = 0; i < this.particles.length; i++) {
      for (let j = i + 1; j < this.particles.length; j++) {
        const a = this.particles[i];
        const b = this.particles[j];
        const dx = a.x - b.x;
        const dy = a.y - b.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 65) {
          const alpha = 1 - dist / 65;
          this.ctx.beginPath();
          this.ctx.strokeStyle = `rgba(130,235,255,${alpha * 0.55})`;
          this.ctx.lineWidth = 0.8;
          this.ctx.moveTo(a.x, a.y);
          this.ctx.lineTo(b.x, b.y);
          this.ctx.stroke();
        }
      }
    }

    // optional: draw tiny sparkles that react to mouse proximity
    // reactively push nearest particles slightly away
    // compute mouse pos in canvas coords (approx)
    const mx = (this.mouseX + 1) / 2 * this.w;
    const my = (this.mouseY + 1) / 2 * this.h;
    for (let p of this.particles) {
      const dx = p.x - mx;
      const dy = p.y - my;
      const d2 = dx * dx + dy * dy;
      if (d2 < 9000) {
        p.x += dx * 0.0009;
        p.y += dy * 0.0009;
      }
    }
  }

  // typing effect (simple)
  startTyping() {
    const el = document.querySelector('[#typingText]') as unknown as HTMLElement;
    // better to reference ViewChild but for simplicity:
    const span = document.querySelector('.typewriter span') as HTMLElement;
    if (!span) return;

    const tick = () => {
      const txt = this.messages[this.currentMessage];
      if (!this.isDeleting) {
        this.typingIndex++;
        span.textContent = txt.substring(0, this.typingIndex);
        if (this.typingIndex === txt.length) {
          this.isDeleting = true;
          setTimeout(tick, 1200);
          return;
        }
      } else {
        this.typingIndex--;
        span.textContent = txt.substring(0, this.typingIndex);
        if (this.typingIndex === 0) {
          this.isDeleting = false;
          this.currentMessage = (this.currentMessage + 1) % this.messages.length;
        }
      }
      const speed = this.isDeleting ? 40 : 80;
      setTimeout(tick, speed);
    };
    tick();
  }

  ngOnDestroy() {
    cancelAnimationFrame(this.animationId);
  }
}
