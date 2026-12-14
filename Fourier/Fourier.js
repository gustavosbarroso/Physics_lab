
class FourierSimulation {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");

    this.defaults = {
      T1_0: 100,
      T2_0: 20,
      k: 50,
      A: .01,
      L: .10,
      C1: 500,
      C2: 500,
      N: 400
    };

    this.params = { ...this.defaults };

    this.paused = false;
    this.frame = 0;
    this.lastTime = 0;
    this.accumulator = 0;

    this.setupControls();
    this.recalculate();

    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }

  conductance() {
    return this.params.k * this.params.A / this.params.L;
  }

  heatFlow(T1, T2) {
    return this.conductance() * (T1 - T2);
  }

  derivative(state) {
    const q = this.heatFlow(state[0], state[1]);

    return [
      -q / this.params.C1,
      q / this.params.C2
    ];
  }

  rk4Step(y, h) {
    const add = (a, b, f) =>
      a.map((v, i) => v + f * b[i]);

    const k1 = this.derivative(y);
    const k2 = this.derivative(add(y, k1, h / 2));
    const k3 = this.derivative(add(y, k2, h / 2));
    const k4 = this.derivative(add(y, k3, h));

    return y.map((v, i) =>
      v + h * (k1[i] + 2*k2[i] + 2*k3[i] + k4[i]) / 6
    );
  }

  solve() {
    const p = this.params;
    const G = this.conductance();

    const tau = 1 / (G * (1/p.C1 + 1/p.C2));

    this.tMax = 5 * tau;
    this.dt = this.tMax / p.N;

    this.time = Array.from(
      { length: p.N + 1 },
      (_, i) => i * this.dt
    );

    this.T1 = new Array(p.N + 1);
    this.T2 = new Array(p.N + 1);

    let state = [p.T1_0, p.T2_0];

    this.T1[0] = state[0];
    this.T2[0] = state[1];

    for (let i = 0; i < p.N; i++) {
      state = this.rk4Step(state, this.dt);

      this.T1[i + 1] = state[0];
      this.T2[i + 1] = state[1];
    }

    const Teq =
      (p.C1*p.T1_0 + p.C2*p.T2_0) /
      (p.C1 + p.C2);

    const rate = G * (1/p.C1 + 1/p.C2);

    this.T1a = this.time.map(t =>
      Teq +
      p.C2/(p.C1+p.C2) *
      (p.T1_0-p.T2_0) *
      Math.exp(-rate*t)
    );

    this.T2a = this.time.map(t =>
      Teq -
      p.C1/(p.C1+p.C2) *
      (p.T1_0-p.T2_0) *
      Math.exp(-rate*t)
    );
  }

  setupControls() {
    const ids = ["T1", "T2", "K", "A", "L"];

    const map = {
      T1: "T1_0",
      T2: "T2_0",
      K: "k",
      A: "A",
      L: "L"
    };

    const fmt = {
      T1: v => v.toFixed(0),
      T2: v => v.toFixed(0),
      K: v => v.toFixed(0),
      A: v => v.toFixed(3).replace(".", ","),
      L: v => v.toFixed(2).replace(".", ",")
    };

    ids.forEach(key => {
      const el = document.getElementById("slider" + key);

      el.addEventListener("input", () => {
        this.params[map[key]] = Number(el.value);

        document.getElementById("val" + key).textContent =
          fmt[key](Number(el.value));

        this.recalculate();
      });
    });

    document.getElementById("restartBtn").addEventListener("click", () => {
      Object.assign(this.params, this.defaults);

      const values = {
        T1: 100,
        T2: 20,
        K: 50,
        A: .01,
        L: .10
      };

      ids.forEach(key => {
        document.getElementById("slider" + key).value =
          values[key];

        document.getElementById("val" + key).textContent =
          fmt[key](values[key]);
      });

      this.recalculate();
    });

    document.getElementById("pauseBtn").addEventListener("click", e => {
      this.paused = !this.paused;

      e.currentTarget.textContent =
        this.paused ? "Continuar" : "Pausar";

      this.lastTime = 0;
    });
  }

  recalculate() {
    this.solve();

    this.frame = 0;
    this.accumulator = 0;
    this.lastTime = 0;
    this.paused = false;

    document.getElementById("pauseBtn").textContent = "Pausar";

    this.draw();
  }

  roundedRect(ctx, x, y, w, h, r, fill, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);

    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }

    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }

  tempColor(temp) {
    const u = Math.max(0, Math.min(1, temp / 150));

    const cold = [8, 169, 220];
    const hot = [229, 28, 42];

    return `rgb(
      ${Math.round(cold[0] + u*(hot[0]-cold[0]))},
      ${Math.round(cold[1] + u*(hot[1]-cold[1]))},
      ${Math.round(cold[2] + u*(hot[2]-cold[2]))}
    )`;
  }

  drawThermometer(ctx, x, temp) {
    const top = 175;
    const height = 190;

    const fraction = Math.max(
      .025,
      Math.min(1, temp / 150)
    );

    this.roundedRect(
      ctx, x-9, top, 18, height, 9,
      "#edf1f4", "#34495e"
    );

    ctx.beginPath();
    ctx.arc(x, top+height+12, 19, 0, Math.PI*2);
    ctx.fillStyle = "#edf1f4";
    ctx.fill();
    ctx.strokeStyle = "#34495e";
    ctx.stroke();

    this.roundedRect(
      ctx,
      x-4,
      top+height*(1-fraction),
      8,
      height*fraction,
      4,
      this.tempColor(temp)
    );

    ctx.beginPath();
    ctx.arc(x, top+height+12, 12, 0, Math.PI*2);
    ctx.fillStyle = this.tempColor(temp);
    ctx.fill();

    ctx.fillStyle = "#34495e";
    ctx.font = "bold 16px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
      `${temp.toFixed(1)} °C`,
      x,
      410
    );
  }

  drawScene(ctx, T1, T2, q) {
    const hot = this.tempColor(T1);
    const cold = this.tempColor(T2);

    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(20, 20, 555, 570);

    ctx.strokeStyle = "#e2e8ef";
    ctx.strokeRect(20, 20, 555, 570);

    ctx.fillStyle = "#33465a";
    ctx.font = "bold 22px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
      "Condução entre dois corpos",
      297,
      62
    );

    // Barra e blocos em perspectiva
    ctx.fillStyle = "#aebbc5";
    ctx.fillRect(170, 285, 260, 92);

    ctx.fillStyle = "#d4a7a7";
    ctx.fillRect(170, 315, 260, 32);

    ctx.fillStyle = hot;
    ctx.fillRect(75, 255, 125, 155);

    ctx.fillStyle = "#b91525";
    ctx.beginPath();
    ctx.moveTo(75, 255);
    ctx.lineTo(105, 232);
    ctx.lineTo(230, 232);
    ctx.lineTo(200, 255);
    ctx.fill();

    ctx.fillStyle = cold;
    ctx.fillRect(400, 255, 125, 155);

    ctx.fillStyle = "#0785b4";
    ctx.beginPath();
    ctx.moveTo(400, 255);
    ctx.lineTo(430, 232);
    ctx.lineTo(555, 232);
    ctx.lineTo(525, 255);
    ctx.fill();

    // Fluxo orientado do quente para o frio
    ctx.strokeStyle = "#34495e";
    ctx.lineWidth = 4;

    ctx.beginPath();
    ctx.moveTo(225, 300);
    ctx.lineTo(375, 300);
    ctx.stroke();

    ctx.fillStyle = "#34495e";
    ctx.beginPath();
    ctx.moveTo(375, 300);
    ctx.lineTo(359, 290);
    ctx.lineTo(359, 310);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#33465a";
    ctx.font = "bold 15px Arial";

    ctx.fillText(
      `q = ${q.toFixed(2)} W`,
      300,
      278
    );

    ctx.font = "14px Arial";

    ctx.fillText(
      `Comprimento da barra: L = ${this.params.L.toFixed(2)} m`,
      300,
      445
    );

    // Termômetros
    this.drawThermometer(ctx, 137, T1);
    this.drawThermometer(ctx, 462, T2);

    // Identificação dos corpos: texto preto
    ctx.save();

    ctx.fillStyle = "#000000";
    ctx.font = "bold 17px Arial";
    ctx.textAlign = "center";

    ctx.fillText("QUENTE", 137, 445);
    ctx.fillText("FRIO", 462, 445);

    ctx.restore();

    ctx.fillStyle = "#657487";
    ctx.font = "13px Arial";

    ctx.fillText(
      "A energia flui espontaneamente do corpo de maior",
      297,
      500
    );

    ctx.fillText(
      "temperatura para o de menor temperatura.",
      297,
      520
    );
  }

  drawGraph(ctx) {
    const x0 = 675;
    const y0 = 485;
    const w = 455;
    const h = 330;

    ctx.fillStyle = "#fff";
    ctx.fillRect(610, 95, 555, 445);

    ctx.fillStyle = "#33465a";
    ctx.font = "bold 20px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
      "Evolução das temperaturas",
      890,
      72
    );

    const maxT = Math.max(
      100,
      ...this.T1,
      ...this.T2
    ) * 1.12;

    const mapX = t => x0 + t/this.tMax*w;
    const mapY = T => y0 - T/maxT*h;

    for (let i = 0; i <= 5; i++) {
      const x = x0 + i*w/5;
      const t = this.tMax*i/5;

      ctx.strokeStyle = "#edf1f5";
      ctx.beginPath();
      ctx.moveTo(x, y0-h);
      ctx.lineTo(x, y0);
      ctx.stroke();

      ctx.fillStyle = "#536477";
      ctx.font = "12px Arial";
      ctx.textAlign = "center";

      ctx.fillText(t.toFixed(1), x, y0+20);

      const temp = maxT*i/5;
      const y = mapY(temp);

      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x0+w, y);
      ctx.stroke();

      ctx.textAlign = "right";
      ctx.fillText(temp.toFixed(0), x0-9, y+4);
    }

    ctx.strokeStyle = "#5a6b7c";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.moveTo(x0, y0-h);
    ctx.lineTo(x0, y0);
    ctx.lineTo(x0+w, y0);
    ctx.stroke();

    ctx.fillStyle = "#33465a";
    ctx.font = "14px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
      "Tempo (s)",
      x0+w/2,
      y0+48
    );

    ctx.save();
    ctx.translate(x0-48, y0-h/2);
    ctx.rotate(-Math.PI/2);
    ctx.fillText("Temperatura (°C)", 0, 0);
    ctx.restore();

    const drawLine = (
      data,
      color,
      dash = [],
      limit = this.frame
    ) => {
      ctx.beginPath();

      for (let i = 0; i <= limit; i++) {
        const x = mapX(this.time[i]);
        const y = mapY(data[i]);

        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.setLineDash(dash);
      ctx.stroke();
      ctx.setLineDash([]);
    };

    drawLine(this.T1a, "#8e1721", [6, 4], this.params.N);
    drawLine(this.T2a, "#086a91", [6, 4], this.params.N);

    drawLine(this.T1, "#e51c2a");
    drawLine(this.T2, "#08a9dc");

    [
      [this.T1[this.frame], "#e51c2a"],
      [this.T2[this.frame], "#08a9dc"]
    ].forEach(([v, c]) => {
      ctx.beginPath();

      ctx.arc(
        mapX(this.time[this.frame]),
        mapY(v),
        6,
        0,
        Math.PI*2
      );

      ctx.fillStyle = c;
      ctx.fill();

      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2;
      ctx.stroke();
    });

    ctx.font = "12px Arial";
    ctx.textAlign = "left";

    const legends = [
      ["#e51c2a", "T₁ RK4"],
      ["#08a9dc", "T₂ RK4"],
      ["#8e1721", "T₁ analítica"],
      ["#086a91", "T₂ analítica"]
    ];

    legends.forEach(([c, label], i) => {
      const x = x0 + 10 + (i%2)*155;
      const y = 120 + Math.floor(i/2)*20;

      ctx.strokeStyle = c;
      ctx.lineWidth = 3;

      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x+22, y);
      ctx.stroke();

      ctx.fillStyle = "#33465a";
      ctx.fillText(label, x+28, y+4);
    });
  }

  draw() {
    const ctx = this.ctx;

    const T1 = this.T1[this.frame];
    const T2 = this.T2[this.frame];
    const q = this.heatFlow(T1, T2);

    ctx.clearRect(0, 0, 1200, 610);

    this.drawScene(ctx, T1, T2, q);
    this.drawGraph(ctx);

    const diff = Math.max(
      Math.abs(T1-this.T1a[this.frame]),
      Math.abs(T2-this.T2a[this.frame])
    );

    ctx.fillStyle = "#627386";
    ctx.font = "14px Arial";
    ctx.textAlign = "center";

    ctx.fillText(
      `Tempo: ${this.time[this.frame].toFixed(2)} s   ·   Diferença máxima RK4/analítica: ${diff.toExponential(2)} °C`,
      890,
      570
    );

    document.getElementById("hud").textContent =
      `Tempo: ${this.time[this.frame].toFixed(2)} s · T₁: ${T1.toFixed(2)} °C · T₂: ${T2.toFixed(2)} °C`;
  }

  animate(timestamp) {
    if (!this.lastTime) {
      this.lastTime = timestamp;
    }

    const delta = Math.min(100, timestamp-this.lastTime);
    this.lastTime = timestamp;

    if (!this.paused && this.frame < this.params.N) {
      this.accumulator += delta;

      const interval = 25;

      while (
        this.accumulator >= interval &&
        this.frame < this.params.N
      ) {
        this.frame++;
        this.accumulator -= interval;
      }

      this.draw();

      if (this.frame >= this.params.N) {
        this.paused = true;
        document.getElementById("pauseBtn").textContent = "Continuar";
      }
    }

    requestAnimationFrame(this.animate);
  }
}

window.addEventListener("DOMContentLoaded", () =>
  new FourierSimulation(document.getElementById("simCanvas"))
);
