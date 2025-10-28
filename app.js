(() => {
  const canvas = document.getElementById("particle-canvas");
  if (!canvas) return;

  const context = canvas.getContext("2d");
  const state = {
    width: window.innerWidth,
    height: window.innerHeight,
    dpr: Math.min(window.devicePixelRatio || 1, 2)
  };

  const config = {
    density: 0.00022,
    minParticles: 60,
    maxParticles: 210,
    baseRadius: 1.4,
    radiusVariance: 1.4,
    maxInitialSpeed: 0.7,
    maxSpeed: 1.6,
    drag: 0.98,
    bounceDamping: 0.9,
    connectionDistance: 150,
    connectionOpacity: 0.55,
    minLineWidth: 0.3,
    maxLineWidth: 1.4,
    particleColor: "rgba(226, 232, 240, 0.9)",
    lineColor: { r: 148, g: 163, b: 184 },
    mouseRadius: 190,
    mouseForce: 0.035
  };

  const mouse = {
    x: undefined,
    y: undefined,
    active: false
  };

  class Particle {
    constructor(bounds, cfg) {
      this.config = cfg;
      this.radius = cfg.baseRadius + Math.random() * cfg.radiusVariance;
      this.x = Math.random() * bounds.width;
      this.y = Math.random() * bounds.height;
      this.vx = (Math.random() * 2 - 1) * cfg.maxInitialSpeed;
      this.vy = (Math.random() * 2 - 1) * cfg.maxInitialSpeed;
    }

    applyForce(fx, fy) {
      this.vx += fx;
      this.vy += fy;
    }

    update(bounds) {
      this.vx *= this.config.drag;
      this.vy *= this.config.drag;

      const speed = Math.hypot(this.vx, this.vy);
      if (speed > this.config.maxSpeed) {
        const scale = this.config.maxSpeed / speed;
        this.vx *= scale;
        this.vy *= scale;
      }

      this.x += this.vx;
      this.y += this.vy;

      if (this.x <= this.radius) {
        this.x = this.radius;
        this.vx = Math.abs(this.vx) * this.config.bounceDamping;
      } else if (this.x >= bounds.width - this.radius) {
        this.x = bounds.width - this.radius;
        this.vx = -Math.abs(this.vx) * this.config.bounceDamping;
      }

      if (this.y <= this.radius) {
        this.y = this.radius;
        this.vy = Math.abs(this.vy) * this.config.bounceDamping;
      } else if (this.y >= bounds.height - this.radius) {
        this.y = bounds.height - this.radius;
        this.vy = -Math.abs(this.vy) * this.config.bounceDamping;
      }
    }

    draw(ctx) {
      ctx.beginPath();
      ctx.fillStyle = this.config.particleColor;
      ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  let particles = [];

  function syncParticleCount() {
    const target = Math.max(
      config.minParticles,
      Math.min(
        config.maxParticles,
        Math.round(state.width * state.height * config.density)
      )
    );

    const difference = target - particles.length;

    if (difference > 0) {
      for (let i = 0; i < difference; i += 1) {
        particles.push(new Particle(state, config));
      }
    } else if (difference < 0) {
      particles.splice(target);
    }
  }

  function connectParticles() {
    const thresholdSq = config.connectionDistance * config.connectionDistance;
    for (let i = 0; i < particles.length; i += 1) {
      const current = particles[i];
      for (let j = i + 1; j < particles.length; j += 1) {
        const compare = particles[j];
        const dx = current.x - compare.x;
        const dy = current.y - compare.y;
        const distanceSq = dx * dx + dy * dy;

        if (distanceSq <= thresholdSq) {
          const distance = Math.sqrt(distanceSq);
          const opacity = config.connectionOpacity * (1 - distance / config.connectionDistance);
          const lineWidth = config.minLineWidth +
            (1 - distance / config.connectionDistance) * (config.maxLineWidth - config.minLineWidth);

          context.strokeStyle = `rgba(${config.lineColor.r}, ${config.lineColor.g}, ${config.lineColor.b}, ${opacity})`;
          context.lineWidth = lineWidth;
          context.beginPath();
          context.moveTo(current.x, current.y);
          context.lineTo(compare.x, compare.y);
          context.stroke();
        }
      }
    }
  }

  function applyMouseAttraction(particle) {
    if (!mouse.active) return;
    const dx = mouse.x - particle.x;
    const dy = mouse.y - particle.y;
    const distanceSq = dx * dx + dy * dy;
    const influenceRadiusSq = config.mouseRadius * config.mouseRadius;

    if (distanceSq > influenceRadiusSq || distanceSq === 0) return;

    const distance = Math.sqrt(distanceSq);
    const intensity = 1 - distance / config.mouseRadius;
    const force = intensity * config.mouseForce;

    particle.applyForce((dx / distance) * force, (dy / distance) * force);
  }

  function drawParticles() {
    context.clearRect(0, 0, state.width, state.height);

    for (let i = 0; i < particles.length; i += 1) {
      const particle = particles[i];
      applyMouseAttraction(particle);
      particle.update(state);
    }

    connectParticles();

    for (let i = 0; i < particles.length; i += 1) {
      particles[i].draw(context);
    }
  }

  function animate() {
    drawParticles();
    window.requestAnimationFrame(animate);
  }

  function resizeCanvas() {
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    state.dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.style.width = `${state.width}px`;
    canvas.style.height = `${state.height}px`;
    canvas.width = state.width * state.dpr;
    canvas.height = state.height * state.dpr;

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.scale(state.dpr, state.dpr);

    syncParticleCount();

    for (let i = 0; i < particles.length; i += 1) {
      const particle = particles[i];
      particle.x = Math.min(Math.max(particle.radius, particle.x), state.width - particle.radius);
      particle.y = Math.min(Math.max(particle.radius, particle.y), state.height - particle.radius);
    }
  }

  function handleMouseMove(event) {
    mouse.active = true;
    mouse.x = event.clientX;
    mouse.y = event.clientY;
  }

  function handleTouchMove(event) {
    if (!event.touches.length) return;
    mouse.active = true;
    const touch = event.touches[0];
    mouse.x = touch.clientX;
    mouse.y = touch.clientY;
  }

  function deactivateMouse() {
    mouse.active = false;
  }

  window.addEventListener("resize", resizeCanvas);
  window.addEventListener("mousemove", handleMouseMove, { passive: true });
  window.addEventListener("touchstart", handleTouchMove, { passive: true });
  window.addEventListener("touchmove", handleTouchMove, { passive: true });
  window.addEventListener("touchend", deactivateMouse);
  window.addEventListener("touchcancel", deactivateMouse);
  window.addEventListener("blur", deactivateMouse);
  window.addEventListener("mouseleave", deactivateMouse);
  window.addEventListener("mouseout", event => {
    if (!event.relatedTarget) deactivateMouse();
  });

  resizeCanvas();
  animate();
})();
