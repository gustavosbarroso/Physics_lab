
class FornoSolar {

  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");

    // ============================================================
    // CONSTANTES FÍSICAS E PARÂMETROS
    // ============================================================

    this.constants = {
      sigma: 5.670374419e-8,
      c1: 900,
      tau: 0.95,
      kappa: 1.0,
      epsilon: 0.90,
      hConv: 2.0,
      phi: Math.PI / 6
    };

    this.params = {
      T0: 293.15,       // K
      G: 1362,          // W/m²
      m: 0.243,         // kg
      alpha: 0.90,
      A: 0.0660,        // m²
      tMax: 4 * 3600,   // s
      N: 1000
    };

    this.dt = this.params.tMax / this.params.N;
    this.elapsed = 0;
    this.frame = 0;
    this.paused = false;
    this.lastTick = 0;

    // Geometria do refletor parabólico.
    this.n = { x: 0.35, y: 0.936 };
    const norm = Math.hypot(this.n.x, this.n.y);
    this.n.x /= norm;
    this.n.y /= norm;

    this.v = { x: -this.n.y, y: this.n.x };
    this.focal = 1.15;

    this.setupControls();
    this.recalculate();

    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }


  // ============================================================
  // MODELO FÍSICO
  // ============================================================

  ambientTemperature(t) {
    return 293.15 + 5 * Math.sin(2 * Math.PI * t / 86400);
  }

  derivative(T, t, p) {
    const c = this.constants;
    const Tamb = this.ambientTemperature(t);

    const solar =
      c.tau * p.A * p.alpha * c.kappa * p.G * Math.cos(c.phi);

    const radiation =
      -c.tau * c.epsilon * p.A * c.sigma *
      (Math.pow(T, 4) - Math.pow(Tamb, 4));

    const convection =
      c.hConv * p.A * (Tamb - T);

    return (solar + radiation + convection) / (p.m * c.c1);
  }


  // ============================================================
  // INTEGRADOR RK4
  // ============================================================

  rk4Step(T, t, h, p) {
    const k1 = h * this.derivative(T, t, p);
    const k2 = h * this.derivative(T + k1 / 2, t + h / 2, p);
    const k3 = h * this.derivative(T + k2 / 2, t + h / 2, p);
    const k4 = h * this.derivative(T + k3, t + h, p);

    return T + (k1 + 2 * k2 + 2 * k3 + k4) / 6;
  }


  // ============================================================
  // SOLVER RK4
  // ============================================================

  solveRK4() {
    const { tMax, N } = this.params;
    const h = tMax / N;

    const time = new Array(N + 1);
    const temperature = new Array(N + 1);

    temperature[0] = this.params.T0;
    time[0] = 0;

    for (let i = 0; i < N; i++) {
      time[i] = i * h;
      temperature[i + 1] = this.rk4Step(
        temperature[i], time[i], h, this.params
      );
    }

    time[N] = tMax;
    return { time, temperature };
  }


  // ============================================================
  // RECÁLCULO
  // ============================================================

  recalculate() {
    const solution = this.solveRK4();

    this.time = solution.time;
    this.temperature = solution.temperature;
    this.temperatureC = this.temperature.map(T => T - 273.15);

    this.elapsed = 0;
    this.frame = 0;
    this.lastTick = 0;
    this.paused = false;

    const pauseButton = document.getElementById("pauseBtn");
    if (pauseButton) pauseButton.textContent = "Pausar";

    this.updateHud();
    this.draw();
  }


  // ============================================================
  // CONTROLES
  // ============================================================

  setupControls() {
    const controls = {
      T0: document.getElementById("sliderT0"),
      G: document.getElementById("sliderG"),
      m: document.getElementById("sliderM"),
      alpha: document.getElementById("sliderAlpha"),
      A: document.getElementById("sliderA")
    };

    const update = () => {
      this.params.T0 = Number(controls.T0.value) + 273.15;
      this.params.G = Number(controls.G.value);
      this.params.m = Number(controls.m.value);
      this.params.alpha = Number(controls.alpha.value);
      this.params.A = Number(controls.A.value);

      document.getElementById("valT0").textContent = controls.T0.value;
      document.getElementById("valG").textContent = controls.G.value;
      document.getElementById("valM").textContent =
        Number(controls.m.value).toFixed(3).replace(".", ",");
      document.getElementById("valAlpha").textContent =
        Number(controls.alpha.value).toFixed(2).replace(".", ",");
      document.getElementById("valA").textContent =
        Number(controls.A.value).toFixed(3).replace(".", ",");

      this.recalculate();
    };

    Object.values(controls).forEach(el =>
      el.addEventListener("input", update)
    );

    document.getElementById("restartBtn")
      .addEventListener("click", () => this.recalculate());

    document.getElementById("pauseBtn")
      .addEventListener("click", e => {
        this.paused = !this.paused;
        e.currentTarget.textContent =
          this.paused ? "Continuar" : "Pausar";
      });
  }


  // ============================================================
  // HUD
  // ============================================================

  updateHud() {
    const T = this.temperature
      ? this.temperature[this.frame]
      : this.params.T0;

    this.hudText =
      `Tempo: ${(this.elapsed / 3600).toFixed(2).replace(".", ",")} h · ` +
      `Temperatura: ${(T - 273.15).toFixed(2).replace(".", ",")} °C`;

    document.getElementById("hud").textContent = this.hudText;
  }


  // ============================================================
  // CORES DA PANELA
  // ============================================================

  tempColor(tempC) {
    const u = Math.max(0, Math.min(1, (tempC - 20) / 160));
    let r, g, b;

    // Gradiente azul -> claro -> vermelho, semelhante ao coolwarm.
    if (u < 0.5) {
      const q = u * 2;
      r = 59 + q * 196;
      g = 76 + q * 159;
      b = 192 - q * 132;
    } else {
      const q = (u - 0.5) * 2;
      r = 245 - q * 25;
      g = 235 - q * 150;
      b = 60 + q * 35;
    }

    return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
  }


  // ============================================================
  // GEOMETRIA DO REFLETOR
  // ============================================================

  parabolaPoint(u) {
    return {
      x: u * this.v.x + (u * u / (4 * this.focal)) * this.n.x,
      y: u * this.v.y + (u * u / (4 * this.focal)) * this.n.y
    };
  }

  focusPoint() {
    return {
      x: this.focal * this.n.x,
      y: this.focal * this.n.y
    };
  }

  worldToCanvas(x, y) {
    const scale = 77;
    return {
      x: 300 + x * scale,
      y: 330 - y * scale
    };
  }


  // ============================================================
  // DESENHO DO FORNO SOLAR
  // ============================================================

  drawSolarOven(ctx, tempC, time) {
    const focus = this.focusPoint();
    const color = this.tempColor(tempC);
    const p = (x, y) => this.worldToCanvas(x, y);

    ctx.save();

    // Sol e halo.
    let s = p(2.15, 3.55);
    ctx.beginPath();
    ctx.arc(s.x, s.y, 39, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(249,231,159,0.30)";
    ctx.fill();

    ctx.beginPath();
    ctx.arc(s.x, s.y, 29, 0, Math.PI * 2);
    ctx.fillStyle = "#FFD700";
    ctx.strokeStyle = "#F39C12";
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();

    // Raios estáticos incidentes e refletidos.
    const rayUs = [];
    for (let i = 0; i < 7; i++) rayUs.push(-1.2 + i * 0.4);

    rayUs.forEach((u, i) => {
      const hit = this.parabolaPoint(u);
      const start = {
        x: hit.x + 2.5 * this.n.x,
        y: hit.y + 2.5 * this.n.y
      };

      const a = p(start.x, start.y);
      const b = p(hit.x, hit.y);
      const f = p(focus.x, focus.y);

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = "rgba(245,176,65,0.58)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(f.x, f.y);
      ctx.strokeStyle = "rgba(243,156,18,0.75)";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Partícula luminosa percorrendo o raio e a reflexão.
      const len1 = Math.hypot(start.x - hit.x, start.y - hit.y);
      const len2 = Math.hypot(focus.x - hit.x, focus.y - hit.y);
      const phase = (time * 0.00055 + i / 7) % 1;
      const distance = phase * (len1 + len2);
      let pos;

      if (distance <= len1) {
        const q = distance / len1;
        pos = {
          x: start.x + q * (hit.x - start.x),
          y: start.y + q * (hit.y - start.y)
        };
      } else {
        const q = (distance - len1) / len2;
        pos = {
          x: hit.x + q * (focus.x - hit.x),
          y: hit.y + q * (focus.y - hit.y)
        };
      }

      const dot = p(pos.x, pos.y);
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = "#F39C12";
      ctx.fill();
    });

    // Refletor parabólico.
    ctx.beginPath();
    for (let i = 0; i <= 160; i++) {
      const u = -1.45 + (2.9 * i / 160);
      const point = this.parabolaPoint(u);
      const q = p(point.x, point.y);
      if (i === 0) ctx.moveTo(q.x, q.y);
      else ctx.lineTo(q.x, q.y);
    }
    ctx.strokeStyle = "#7F8C8D";
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.stroke();

    ctx.beginPath();
    for (let i = 0; i <= 160; i++) {
      const u = -1.45 + (2.9 * i / 160);
      const point = this.parabolaPoint(u);
      const q = p(point.x, point.y);
      if (i === 0) ctx.moveTo(q.x, q.y);
      else ctx.lineTo(q.x, q.y);
    }
    ctx.strokeStyle = "#D5D8DC";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Suporte e base.
    const support = [
      [-0.10, 0.05], [-0.60, -1.45],
      [-0.42, -1.45], [0.10, -0.05]
    ].map(v => p(v[0], v[1]));

    ctx.beginPath();
    ctx.moveTo(support[0].x, support[0].y);
    support.slice(1).forEach(q => ctx.lineTo(q.x, q.y));
    ctx.closePath();
    ctx.fillStyle = "#566573";
    ctx.strokeStyle = "#34495E";
    ctx.lineWidth = 1.5;
    ctx.fill();
    ctx.stroke();

    const base = p(-1.1, -1.55);
    ctx.fillStyle = "#34495E";
    ctx.fillRect(base.x, base.y, 100, 10);

    // Panela no foco.
    const fc = p(focus.x, focus.y);
    ctx.beginPath();
    ctx.moveTo(fc.x - 33, fc.y + 50);
    ctx.lineTo(fc.x + 33, fc.y + 50);
    ctx.lineTo(fc.x + 26, fc.y + 4);
    ctx.lineTo(fc.x - 26, fc.y + 4);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.strokeStyle = "#34495E";
    ctx.lineWidth = 2;
    ctx.fill();
    ctx.stroke();

    // Tampa.
    ctx.beginPath();
    ctx.ellipse(fc.x, fc.y + 4, 27, 6.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = "#BDC3C7";
    ctx.fill();
    ctx.stroke();

    // Alças.
    [-1, 1].forEach(sign => {
      ctx.beginPath();
      ctx.ellipse(fc.x + sign * 35, fc.y + 16, 12, 6, 0, 0, Math.PI * 2);
      ctx.strokeStyle = "#34495E";
      ctx.lineWidth = 3;
      ctx.stroke();
    });

    // Termômetro.
    const tx = 465, ty = 300, th = 145;
    ctx.beginPath();
    ctx.roundRect(tx - 7, ty - th, 14, th + 5, 7);
    ctx.fillStyle = "#ECF0F1";
    ctx.strokeStyle = "#34495E";
    ctx.lineWidth = 1.5;
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(tx, ty + 5, 11, 0, Math.PI * 2);
    ctx.fillStyle = "#ECF0F1";
    ctx.fill();
    ctx.stroke();

    const ambientC = this.ambientTemperature(time) - 273.15;
    const fraction = Math.max(0.03, Math.min(1, (tempC - ambientC) / (180 - ambientC)));
    ctx.fillStyle = "#E74C3C";
    ctx.fillRect(tx - 3, ty - th + th * (1 - fraction), 6, th * fraction);

    ctx.beginPath();
    ctx.arc(tx, ty + 5, 7, 0, Math.PI * 2);
    ctx.fill();

    // Vapor: intensidade crescente acima de 70 °C.
    const intensity = Math.max(0, Math.min(1, (tempC - 70) / 40));
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      for (let j = 0; j <= 30; j++) {
        const u = j / 30;
        const x = fc.x + (i - 1) * 13 +
          10 * Math.sin(u * 2 * Math.PI + time * 0.0018 + i * 2.1);
        const y = fc.y - 10 - u * 58;
        if (j === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = `rgba(125,140,150,${0.55 * intensity})`;
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Leituras junto à panela.
    ctx.textAlign = "center";
    ctx.font = "bold 20px Arial";
    ctx.fillStyle = color;
    ctx.fillText(`${tempC.toFixed(1)} °C`, fc.x, fc.y + 95);

    ctx.font = "14px Arial";
    ctx.fillStyle = "#6B7A89";
    ctx.fillText(`Ambiente: ${ambientC.toFixed(1)} °C`, 300, 485);

    ctx.restore();
  }


  // ============================================================
  // GRÁFICO DE TEMPERATURA
  // ============================================================

  drawGraph(ctx, currentIndex) {
    const x0 = 680;
    const y0 = 500;
    const w = 450;
    const h = 350;

    const values = this.temperatureC;
    const minData = Math.min(...values);
    const maxData = Math.max(...values);
    const yMin = Math.min(0, Math.floor((minData - 5) / 20) * 20);
    const yMax = Math.max(120, Math.ceil((maxData + 10) / 20) * 20);

    const mapX = t => x0 + t / this.params.tMax * w;
    const mapY = T => y0 - (T - yMin) / (yMax - yMin) * h;

    ctx.save();

    // Fundo do gráfico.
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(x0 - 48, y0 - h - 45, w + 75, h + 85);

    // Grade horizontal.
    const yStep = Math.max(20, Math.ceil((yMax - yMin) / 6 / 20) * 20);
    for (let val = Math.ceil(yMin / yStep) * yStep; val <= yMax; val += yStep) {
      const y = mapY(val);
      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x0 + w, y);
      ctx.strokeStyle = "#E7EDF2";
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = "#536477";
      ctx.font = "12px Arial";
      ctx.textAlign = "right";
      ctx.fillText(String(val), x0 - 9, y + 4);
    }

    // Grade vertical: tempo em horas.
    for (let hour = 0; hour <= 4; hour++) {
      const x = x0 + hour / 4 * w;
      ctx.beginPath();
      ctx.moveTo(x, y0 - h);
      ctx.lineTo(x, y0);
      ctx.strokeStyle = "#EDF1F5";
      ctx.stroke();

      ctx.fillStyle = "#536477";
      ctx.font = "12px Arial";
      ctx.textAlign = "center";
      ctx.fillText(String(hour), x, y0 + 21);
    }

    // Eixos.
    ctx.strokeStyle = "#5A6B7C";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x0, y0 - h);
    ctx.lineTo(x0, y0);
    ctx.lineTo(x0 + w, y0);
    ctx.stroke();

    // Rótulos.
    ctx.fillStyle = "#33465A";
    ctx.font = "14px Arial";
    ctx.textAlign = "center";
    ctx.fillText("Tempo (h)", x0 + w / 2, y0 + 48);

    ctx.save();
    ctx.translate(x0 - 48, y0 - h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillText("Temperatura (°C)", 0, 0);
    ctx.restore();

    // Linhas de referência.
    [
      { value: 60, color: "#2980B9", dash: [7, 5], label: "60 °C" },
      { value: 100, color: "#27AE60", dash: [3, 4], label: "100 °C" }
    ].forEach(ref => {
      if (ref.value >= yMin && ref.value <= yMax) {
        const y = mapY(ref.value);
        ctx.beginPath();
        ctx.setLineDash(ref.dash);
        ctx.moveTo(x0, y);
        ctx.lineTo(x0 + w, y);
        ctx.strokeStyle = ref.color;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.setLineDash([]);
      }
    });

    // Curva RK4 percorrida até o instante atual.
    ctx.beginPath();
    for (let i = 0; i <= currentIndex; i++) {
      const x = mapX(this.time[i]);
      const y = mapY(this.temperatureC[i]);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = "#E74C3C";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Ponto atual.
    const currentX = mapX(this.time[currentIndex]);
    const currentY = mapY(this.temperatureC[currentIndex]);
    ctx.beginPath();
    ctx.arc(currentX, currentY, 6, 0, Math.PI * 2);
    ctx.fillStyle = "#E74C3C";
    ctx.fill();
    ctx.strokeStyle = "#FFFFFF";
    ctx.lineWidth = 2;
    ctx.stroke();

    // Legenda.
    ctx.font = "13px Arial";
    ctx.textAlign = "left";
    ctx.fillStyle = "#E74C3C";
    ctx.fillRect(x0 + 12, y0 - h - 25, 22, 3);
    ctx.fillStyle = "#33465A";
    ctx.fillText("RK4", x0 + 41, y0 - h - 20);

    ctx.restore();
  }


  // ============================================================
  // DESENHO GERAL
  // ============================================================

  draw() {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const tempC = this.temperatureC[this.frame] ?? (this.params.T0 - 273.15);

    ctx.clearRect(0, 0, W, H);

    // Painéis.
    ctx.fillStyle = "#F8FAFC";
    ctx.fillRect(20, 20, 555, 570);
    ctx.fillRect(600, 20, 580, 570);

    ctx.strokeStyle = "#E2E8EF";
    ctx.strokeRect(20, 20, 555, 570);
    ctx.strokeRect(600, 20, 580, 570);

    // Títulos.
    ctx.fillStyle = "#33465A";
    ctx.font = "bold 21px Arial";
    ctx.textAlign = "center";
    ctx.fillText("Forno solar parabólico", 297, 65);
    ctx.fillText("Temperatura × Tempo", 890, 65);

    this.drawSolarOven(ctx, tempC, this.elapsed);
    this.drawGraph(ctx, this.frame);
  }


  // ============================================================
  // ANIMAÇÃO
  // ============================================================

  animate(timestamp) {
    if (!this.lastTick) this.lastTick = timestamp;

    const dtReal = (timestamp - this.lastTick) / 1000;
    this.lastTick = timestamp;

    if (!this.paused) {
      // Avança um passo do solver a cada quadro, como na referência.
      this.frame = Math.min(this.params.N, this.frame + 1);
      this.elapsed = this.time[this.frame];

      this.updateHud();
      this.draw();

      if (this.frame >= this.params.N) {
        this.paused = true;
        document.getElementById("pauseBtn").textContent = "Continuar";
      }
    }

    requestAnimationFrame(this.animate);
  }
}


// ============================================================
// INICIALIZAÇÃO
// ============================================================

window.addEventListener("DOMContentLoaded", () => {
  const canvas = document.getElementById("simCanvas");
  new FornoSolar(canvas);
});
