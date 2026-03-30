/* ============================================================
   myLolCoach — script.js
   Handles: Nav scroll, Rellax parallax, Canvas vectors,
            Intersection Observer reveals, Bar chart trigger
   ============================================================ */

'use strict';

/* ── Wait for DOM ── */
document.addEventListener('DOMContentLoaded', () => {

  /* ============================================================
     1. RELLAX — Smooth parallax on all .rellax elements
     ============================================================ */
  if (typeof Rellax !== 'undefined') {
    const rellax = new Rellax('.rellax', {
      speed: -2,
      center: true,
      wrapper: null,
      round: true,
      vertical: true,
      horizontal: false,
    });
  }

  /* ============================================================
     2. NAVBAR — Add .scrolled class on scroll for opaque bg
     ============================================================ */
  const nav = document.getElementById('main-nav');

  const onNavScroll = () => {
    if (window.scrollY > 60) {
      nav.classList.add('scrolled');
    } else {
      nav.classList.remove('scrolled');
    }
  };

  window.addEventListener('scroll', onNavScroll, { passive: true });

  /* ============================================================
     3. INTERSECTION OBSERVER — Reveal elements on scroll
     ============================================================ */
  const revealTargets = document.querySelectorAll(
    '.section-header, .feature-card, .comparison-wrap, .download-actions, .platform-badges, .hero-stats'
  );

  revealTargets.forEach((el, i) => {
    el.classList.add('reveal');
    // Cascade delay for cards
    if (el.classList.contains('feature-card')) {
      el.style.transitionDelay = `${i * 0.06}s`;
    }
  });

  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: '0px 0px -60px 0px' }
  );

  revealTargets.forEach((el) => revealObserver.observe(el));

  /* ============================================================
     4. BAR CHART ANIMATION — Trigger when comparison section enters view
     ============================================================ */
  const bars = document.querySelectorAll('.bar-animated');

  const barObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          bars.forEach((bar) => bar.classList.add('in-view'));
          barObserver.disconnect();
        }
      });
    },
    { threshold: 0.2 }
  );

  const comparisonSection = document.getElementById('comparison');
  if (comparisonSection) barObserver.observe(comparisonSection);

  /* ============================================================
     5. INTERACTIVE VECTOR CANVAS — Reacts to mouse movement
     ============================================================ */
  const canvas = document.getElementById('vector-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  let mouse = { x: 0, y: 0 };
  let animFrame;

  // Resize canvas to section size
  const resizeCanvas = () => {
    const section = document.getElementById('differential');
    if (!section) return;
    canvas.width  = section.offsetWidth;
    canvas.height = section.offsetHeight;
  };

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas, { passive: true });

  // Mouse tracking (relative to differential section)
  const differentialSection = document.getElementById('differential');

  document.addEventListener('mousemove', (e) => {
    if (!differentialSection) return;
    const rect = differentialSection.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  }, { passive: true });

  // Nodes definition
  const NODE_COUNT = 28;
  const nodes = [];

  class VectorNode {
    constructor() {
      this.reset();
    }

    reset() {
      this.x   = Math.random() * (canvas.width  || 1200);
      this.y   = Math.random() * (canvas.height || 700);
      this.vx  = (Math.random() - 0.5) * 0.35;
      this.vy  = (Math.random() - 0.5) * 0.35;
      this.r   = Math.random() * 2 + 1;
      this.gold = Math.random() < 0.25;
    }

    update() {
      // Gentle drift
      this.x += this.vx;
      this.y += this.vy;

      // Mouse repulsion
      const dx = this.x - mouse.x;
      const dy = this.y - mouse.y;
      const dist = Math.sqrt(dx * dx + dy * dy) || 1;

      if (dist < 120) {
        const force = (120 - dist) / 120;
        this.vx += (dx / dist) * force * 0.4;
        this.vy += (dy / dist) * force * 0.4;
      }

      // Dampen
      this.vx *= 0.98;
      this.vy *= 0.98;

      // Clamp speed
      const speed = Math.sqrt(this.vx * this.vx + this.vy * this.vy);
      if (speed > 1.5) {
        this.vx = (this.vx / speed) * 1.5;
        this.vy = (this.vy / speed) * 1.5;
      }

      // Wrap around edges
      const w = canvas.width;
      const h = canvas.height;
      if (this.x < -20)    this.x = w + 20;
      if (this.x > w + 20) this.x = -20;
      if (this.y < -20)    this.y = h + 20;
      if (this.y > h + 20) this.y = -20;
    }

    draw() {
      const color = this.gold ? '#d4af37' : '#00ffff';
      ctx.beginPath();
      ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 8;
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  // Init nodes
  for (let i = 0; i < NODE_COUNT; i++) {
    nodes.push(new VectorNode());
  }

  // Draw connections
  const drawConnections = () => {
    const MAX_DIST = 180;

    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const dx   = nodes[i].x - nodes[j].x;
        const dy   = nodes[i].y - nodes[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < MAX_DIST) {
          const alpha = (1 - dist / MAX_DIST) * 0.35;
          const isCyan = !nodes[i].gold && !nodes[j].gold;
          const isGold =  nodes[i].gold &&  nodes[j].gold;

          let color;
          if (isGold)      color = `rgba(212,175,55,${alpha})`;
          else if (isCyan) color = `rgba(0,255,255,${alpha})`;
          else             color = `rgba(100,200,200,${alpha * 0.6})`;

          ctx.beginPath();
          ctx.moveTo(nodes[i].x, nodes[i].y);
          ctx.lineTo(nodes[j].x, nodes[j].y);
          ctx.strokeStyle = color;
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      }
    }
  };

  // Animation loop
  let isCanvasVisible = false;

  const canvasObserver = new IntersectionObserver(
    (entries) => {
      isCanvasVisible = entries[0].isIntersecting;
      if (isCanvasVisible) animate();
      else cancelAnimationFrame(animFrame);
    },
    { threshold: 0.05 }
  );

  canvasObserver.observe(differentialSection || canvas);

  const animate = () => {
    if (!isCanvasVisible) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    nodes.forEach((node) => {
      node.update();
      node.draw();
    });

    drawConnections();

    animFrame = requestAnimationFrame(animate);
  };

  /* ============================================================
     6. SMOOTH SCROLL — Internal anchor links
     ============================================================ */
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (e) => {
      const targetId = anchor.getAttribute('href');
      if (targetId === '#') return;
      const target = document.querySelector(targetId);
      if (!target) return;

      e.preventDefault();

      const navHeight = nav ? nav.offsetHeight : 64;
      const top = target.getBoundingClientRect().top + window.scrollY - navHeight;

      window.scrollTo({ top, behavior: 'smooth' });
    });
  });

  /* ============================================================
     7. HERO — Subtle parallax fallback for the SVG background
        (in case Rellax isn't available on mobile etc.)
     ============================================================ */
  const heroSVG = document.querySelector('.runeterra-map');

  if (heroSVG && window.matchMedia('(pointer: fine)').matches) {
    document.addEventListener('mousemove', (e) => {
      const xRatio = (e.clientX / window.innerWidth  - 0.5) * 12;
      const yRatio = (e.clientY / window.innerHeight - 0.5) * 8;
      heroSVG.style.transform = `translate(${xRatio}px, ${yRatio}px) scale(1.04)`;
      heroSVG.style.transition = 'transform 0.6s cubic-bezier(0.22,1,0.36,1)';
    }, { passive: true });
  }

  /* ============================================================
     8. CTA BUTTONS — Ripple micro-interaction
     ============================================================ */
  const ctaBtns = document.querySelectorAll('.btn-primary');

  ctaBtns.forEach((btn) => {
    btn.addEventListener('click', function (e) {
      const rect   = btn.getBoundingClientRect();
      const ripple = document.createElement('span');
      const size   = Math.max(rect.width, rect.height) * 2;
      const x      = e.clientX - rect.left - size / 2;
      const y      = e.clientY - rect.top  - size / 2;

      ripple.style.cssText = `
        position: absolute;
        width: ${size}px;
        height: ${size}px;
        left: ${x}px;
        top: ${y}px;
        border-radius: 50%;
        background: rgba(0,0,0,0.2);
        transform: scale(0);
        animation: ripple-anim 0.55s ease-out forwards;
        pointer-events: none;
      `;

      btn.appendChild(ripple);
      setTimeout(() => ripple.remove(), 600);
    });
  });

  // Inject ripple keyframe once
  if (!document.getElementById('ripple-style')) {
    const style = document.createElement('style');
    style.id = 'ripple-style';
    style.textContent = `
      @keyframes ripple-anim {
        to { transform: scale(1); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
  }

  /* ============================================================
     9. DOWNLOAD BUTTON — simple scroll-to action (demo)
     ============================================================ */
  const downloadMainBtn = document.getElementById('download-main-btn');
  if (downloadMainBtn) {
    downloadMainBtn.addEventListener('click', (e) => {
      e.preventDefault();
      // Placeholder: show a coming-soon toast
      showToast('¡Muy pronto! La Beta 2026 estará disponible en breve. 🚀');
    });
  }

  /* ── Simple toast notification ── */
  const showToast = (message) => {
    const existing = document.getElementById('mlc-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'mlc-toast';
    toast.setAttribute('role', 'alert');
    toast.setAttribute('aria-live', 'polite');
    toast.textContent = message;

    toast.style.cssText = `
      position: fixed;
      bottom: 2rem;
      left: 50%;
      transform: translateX(-50%) translateY(20px);
      background: rgba(10,10,10,0.95);
      color: #00ffff;
      border: 1px solid rgba(0,255,255,0.25);
      backdrop-filter: blur(12px);
      padding: 0.85rem 1.8rem;
      border-radius: 12px;
      font-family: Inter, sans-serif;
      font-size: 0.9rem;
      font-weight: 500;
      z-index: 9999;
      box-shadow: 0 4px 40px rgba(0,255,255,0.12);
      opacity: 0;
      transition: opacity 0.35s ease, transform 0.35s ease;
      max-width: 90vw;
      text-align: center;
    `;

    document.body.appendChild(toast);

    // Animate in
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        toast.style.opacity = '1';
        toast.style.transform = 'translateX(-50%) translateY(0)';
      });
    });

    // Animate out & remove
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(-50%) translateY(10px)';
      setTimeout(() => toast.remove(), 400);
    }, 3800);
  };

}); // end DOMContentLoaded
