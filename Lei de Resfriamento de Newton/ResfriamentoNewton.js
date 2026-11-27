
class ResfriamentoNewton {

  constructor(canvas) {

    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    this.params = {
      T0: 90,
      Tamb: 25,
      k: 0.08,
      tMax: 30,
      N: 600
    };

    this.dt = this.params.tMax / this.params.N;

    this.elapsed = 0;
    this.paused = false;
    this.lastTick = 0;
    this.frame = 0;

    this.setupControls();
    this.recalculate();

    this.animate = this.animate.bind(this);
    requestAnimationFrame(this.animate);
  }


  // ============================================================
  // MODELO FÍSICO
  // ============================================================

  // dT/dt = -k(T - Tamb)

  derivative(T, t, p) {

    return -p.k * (T - p.Tamb);

  }


  // ============================================================
  // INTEGRADOR RK4
  // ============================================================

  rk4Step(T, t, h, p) {

    const k1 = h * this.derivative(T, t, p);

    const k2 = h * this.derivative(
      T + k1 / 2,
      t + h / 2,
      p
    );

    const k3 = h * this.derivative(
      T + k2 / 2,
      t + h / 2,
      p
    );

    const k4 = h * this.derivative(
      T + k3,
      t + h,
      p
    );

    return T + (k1 + 2*k2 + 2*k3 + k4) / 6;

  }


  // ============================================================
  // SOLVER RK4
  // ============================================================

  solveRK4() {

    const { tMax, N } = this.params;

    const h = tMax / N;

    const t = Array.from(
      { length: N + 1 },
      (_, i) => i * h
    );

    const T = new Array(N + 1);

    T[0] = this.params.T0;

    for (let i = 0; i < N; i++) {

      T[i + 1] = this.rk4Step(
        T[i],
        t[i],
        h,
        this.params
      );

    }

    return { t, T };

  }


  // ============================================================
  // SOLUÇÃO ANALÍTICA
  // ============================================================

  analytic(t) {

    const { T0, Tamb, k } = this.params;

    return Tamb + (T0 - Tamb) * Math.exp(-k * t);

  }


  // ============================================================
  // RECÁLCULO
  // ============================================================

  recalculate() {

    const solution = this.solveRK4();

    this.time = solution.t;
    this.temperature = solution.T;

    this.analytical = this.time.map(
      t => this.analytic(t)
    );

    this.elapsed = 0;
    this.frame = 0;
    this.lastTick = 0;
    this.paused = false;

    const pauseButton = document.getElementById('pauseBtn');

    if (pauseButton) {
      pauseButton.textContent = 'Pausar';
    }

    this.updateHud();
    this.draw();

  }


  // ============================================================
  // CONTROLES
  // ============================================================

  setupControls() {

    const t0 = document.getElementById('sliderT0');
    const tamb = document.getElementById('sliderTamb');
    const k = document.getElementById('sliderK');

    const update = () => {

      this.params.T0 = Number(t0.value);
      this.params.Tamb = Number(tamb.value);
      this.params.k = Number(k.value);

      document.getElementById('valT0').textContent = t0.value;

      document.getElementById('valTamb').textContent = tamb.value;

      document.getElementById('valK').textContent =
        Number(k.value).toFixed(2).replace('.', ',');

      this.recalculate();

    };

    [t0, tamb, k].forEach(
      el => el.addEventListener('input', update)
    );

    document.getElementById('restartBtn')
      .addEventListener('click', () => this.recalculate());

    document.getElementById('pauseBtn')
      .addEventListener('click', (e) => {

        this.paused = !this.paused;

        e.currentTarget.textContent =
          this.paused ? 'Continuar' : 'Pausar';

      });

  }


  // ============================================================
  // HUD
  // ============================================================

  updateHud() {

    const temp = this.temperature
      ? this.temperature[this.frame]
      : this.params.T0;

    document.getElementById('hud').textContent =
      `Tempo: ${this.elapsed.toFixed(2).replace('.', ',')} s · ` +
      `Temperatura: ${temp.toFixed(2).replace('.', ',')} °C`;

  }


  // ============================================================
  // COLORAÇÃO DO LÍQUIDO
  // ============================================================

  tempColor(temp) {

    const low = 20;
    const high = 100;

    const u = Math.max(
      0,
      Math.min(1, (temp - low) / (high - low))
    );

    let r, g, b;

    // Azul -> branco -> vermelho

    if (u < 0.5) {

      const q = u * 2;

      r = 70 + q * 185;
      g = 120 + q * 115;
      b = 220 - q * 160;

    } else {

      const q = (u - 0.5) * 2;

      r = 255;
      g = 235 - q * 175;
      b = 60 - q * 50;

    }

    return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;

  }


  // ============================================================
  // DESENHO DO COPO
  // ============================================================

  drawCup(ctx, temp, time) {

    const cx = 300;
    const top = 205;
    const bottom = 465;

    const color = this.tempColor(temp);

    ctx.save();

    // Alça atrás do copo

    ctx.strokeStyle = '#34495e';
    ctx.lineWidth = 15;

    ctx.beginPath();

    ctx.ellipse(
      432, 335,
      62, 88,
      0,
      -Math.PI/2,
      Math.PI/2
    );

    ctx.stroke();

    ctx.strokeStyle = '#fafbfd';
    ctx.lineWidth = 6;

    ctx.beginPath();

    ctx.ellipse(
      432, 335,
      62, 88,
      0,
      -Math.PI/2,
      Math.PI/2
    );

    ctx.stroke();


    // Corpo do copo

    ctx.beginPath();

    ctx.moveTo(cx-115, top);
    ctx.lineTo(cx+115, top);
    ctx.lineTo(cx+82, bottom);
    ctx.lineTo(cx-82, bottom);

    ctx.closePath();

    ctx.fillStyle = '#d9e2ec';
    ctx.fill();

    ctx.strokeStyle = '#34495e';
    ctx.lineWidth = 4;
    ctx.stroke();


    // Líquido

    ctx.save();

    ctx.beginPath();

    ctx.moveTo(cx-105, top+8);
    ctx.lineTo(cx+105, top+8);
    ctx.lineTo(cx+77, bottom-10);
    ctx.lineTo(cx-77, bottom-10);

    ctx.closePath();

    ctx.clip();

    ctx.fillStyle = color;
    ctx.globalAlpha = .94;

    ctx.fillRect(
      cx-120,
      top+40,
      240,
      280
    );

    ctx.globalAlpha = 1;

    // Superfície

    ctx.beginPath();

    ctx.ellipse(
      cx,
      top+42,
      105,
      12,
      0,
      0,
      Math.PI*2
    );

    ctx.fillStyle = color;
    ctx.fill();

    ctx.strokeStyle = '#34495e';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();


    // Reflexo lateral

    ctx.beginPath();

    ctx.moveTo(cx-95, top+18);
    ctx.lineTo(cx-70, bottom-25);

    ctx.strokeStyle = 'rgba(255,255,255,.75)';
    ctx.lineWidth = 8;
    ctx.stroke();


    // ==========================================================
    // TERMÔMETRO
    // ==========================================================

    const tx = 485;
    const ty = 215;
    const th = 250;

    ctx.fillStyle = '#ecf0f1';
    ctx.strokeStyle = '#34495e';
    ctx.lineWidth = 2;

    ctx.beginPath();

    ctx.roundRect(
      tx-9,
      ty,
      18,
      th,
      9
    );

    ctx.fill();
    ctx.stroke();


    // Bulbo

    ctx.beginPath();

    ctx.arc(
      tx,
      ty+th+12,
      19,
      0,
      Math.PI*2
    );

    ctx.fill();
    ctx.stroke();


    // Coluna de líquido

    const fraction = Math.max(
      .025,
      Math.min(
        1,
        (temp-this.params.Tamb)/(100-this.params.Tamb)
      )
    );

    ctx.fillStyle = '#e74c3c';

    ctx.beginPath();

    ctx.roundRect(
      tx-4,
      ty+th*(1-fraction),
      8,
      th*fraction,
      4
    );

    ctx.fill();


    // Bulbo vermelho

    ctx.beginPath();

    ctx.arc(
      tx,
      ty+th+12,
      12,
      0,
      Math.PI*2
    );

    ctx.fill();


    // ==========================================================
    // VAPOR
    // ==========================================================

    const intensity = Math.max(
      0,
      Math.min(1, (temp-this.params.Tamb)/50)
    );

    for (let i=0; i<3; i++) {

      const x0 = cx-38+i*38;

      ctx.beginPath();

      for(let j=0; j<=24; j++) {

        const u = j/24;

        const x =
          x0 + 13*Math.sin(
            u*2*Math.PI + time*1.8 + i*2.1
          );

        const y = top-18-u*75;

        if(j===0) {
          ctx.moveTo(x,y);
        } else {
          ctx.lineTo(x,y);
        }

      }

      ctx.strokeStyle =
        `rgba(125,140,150,${.5*intensity})`;

      ctx.lineWidth = 3;
      ctx.stroke();

    }


    // ==========================================================
    // TEXTOS
    // ==========================================================

    ctx.fillStyle = color;
    ctx.font = 'bold 25px Arial';
    ctx.textAlign = 'center';

    ctx.fillText(
      `${temp.toFixed(1)} °C`,
      cx,
      520
    );

    ctx.fillStyle = '#6b7a89';
    ctx.font = '16px Arial';

    ctx.fillText(
      `Ambiente: ${this.params.Tamb.toFixed(1)} °C`,
      cx,
      550
    );

    ctx.restore();

  }


  // ============================================================
  // GRÁFICO
  // ============================================================

  drawGraph(ctx, currentIndex) {

    const x0 = 650;
    const y0 = 500;
    const w = 475;
    const h = 340;

    ctx.save();

    ctx.fillStyle = '#ffffff';

    ctx.fillRect(
      x0-48,
      y0-h-45,
      w+75,
      h+85
    );


    // ==========================================================
    // EIXOS
    // ==========================================================

    ctx.strokeStyle = '#d7e0e8';
    ctx.lineWidth = 1;

    const yMin = 0;
    const yMax = 110;

    // Grade vertical e horizontal

    for(let val=0; val<=100; val+=20) {

      const y =
        y0-(val-yMin)/(yMax-yMin)*h;

      ctx.beginPath();

      ctx.moveTo(x0,y);
      ctx.lineTo(x0+w,y);

      ctx.strokeStyle = '#e7edf2';
      ctx.stroke();

      ctx.fillStyle = '#536477';
      ctx.font = '13px Arial';
      ctx.textAlign = 'right';

      ctx.fillText(
        `${val}`,
        x0-10,
        y+4
      );

    }


    for(let val=0; val<=30; val+=5) {

      const x = x0+val/30*w;

      ctx.beginPath();

      ctx.moveTo(x,y0-h);
      ctx.lineTo(x,y0);

      ctx.strokeStyle = '#edf1f5';
      ctx.stroke();

      ctx.fillStyle = '#536477';
      ctx.font = '13px Arial';
      ctx.textAlign = 'center';

      ctx.fillText(
        `${val}`,
        x,
        y0+22
      );

    }


    // Eixos

    ctx.strokeStyle = '#5a6b7c';
    ctx.lineWidth = 2;

    ctx.beginPath();

    ctx.moveTo(x0,y0-h);
    ctx.lineTo(x0,y0);
    ctx.lineTo(x0+w,y0);

    ctx.stroke();


    // Nomes dos eixos

    ctx.fillStyle = '#33465a';
    ctx.font = '15px Arial';
    ctx.textAlign = 'center';

    ctx.fillText(
      'Tempo (s)',
      x0+w/2,
      y0+48
    );

    ctx.save();

    ctx.translate(
      x0-50,
      y0-h/2
    );

    ctx.rotate(-Math.PI/2);

    ctx.fillText(
      'Temperatura (°C)',
      0,
      0
    );

    ctx.restore();


    const mapX = t => x0+t/this.params.tMax*w;

    const mapY = T =>
      y0-(T-yMin)/(yMax-yMin)*h;


    // ==========================================================
    // CURVA ANALÍTICA COMPLETA
    // ==========================================================

    ctx.beginPath();

    for(let i=0; i<this.time.length; i++) {

      const x = mapX(this.time[i]);
      const y = mapY(this.analytical[i]);

      if(i===0) {
        ctx.moveTo(x,y);
      } else {
        ctx.lineTo(x,y);
      }

    }

    ctx.strokeStyle = '#b7c8d8';
    ctx.lineWidth = 2;
    ctx.setLineDash([6,5]);
    ctx.stroke();
    ctx.setLineDash([]);


    // ==========================================================
    // CURVA RK4
    // ==========================================================

    ctx.beginPath();

    for(let i=0; i<=currentIndex; i++) {

      const x = mapX(this.time[i]);
      const y = mapY(this.temperature[i]);

      if(i===0) {
        ctx.moveTo(x,y);
      } else {
        ctx.lineTo(x,y);
      }

    }

    ctx.strokeStyle = '#e74c3c';
    ctx.lineWidth = 3;
    ctx.stroke();


    // ==========================================================
    // CURVA ANALÍTICA PERCORRIDA
    // ==========================================================

    ctx.beginPath();

    for(let i=0; i<=currentIndex; i++) {

      const x = mapX(this.time[i]);
      const y = mapY(this.analytical[i]);

      if(i===0) {
        ctx.moveTo(x,y);
      } else {
        ctx.lineTo(x,y);
      }

    }

    ctx.strokeStyle = '#2980b9';
    ctx.lineWidth = 2;
    ctx.setLineDash([7,4]);
    ctx.stroke();
    ctx.setLineDash([]);


    // ==========================================================
    // PONTO ATUAL
    // ==========================================================

    const t = this.time[currentIndex];
    const temp = this.temperature[currentIndex];

    ctx.beginPath();

    ctx.arc(
      mapX(t),
      mapY(temp),
      6,
      0,
      Math.PI*2
    );

    ctx.fillStyle = '#e74c3c';
    ctx.fill();

    ctx.strokeStyle = 'white';
    ctx.lineWidth = 2;
    ctx.stroke();


    // ==========================================================
    // LEGENDA
    // ==========================================================

    ctx.font = '14px Arial';
    ctx.textAlign = 'left';

    ctx.fillStyle = '#e74c3c';

    ctx.fillRect(
      x0+15,
      y0-h-25,
      22,
      3
    );

    ctx.fillText(
      'RK4',
      x0+44,
      y0-h-20
    );


    ctx.strokeStyle = '#2980b9';
    ctx.setLineDash([6,4]);

    ctx.beginPath();

    ctx.moveTo(
      x0+110,
      y0-h-23
    );

    ctx.lineTo(
      x0+132,
      y0-h-23
    );

    ctx.stroke();

    ctx.setLineDash([]);

    ctx.fillStyle = '#2980b9';

    ctx.fillText(
      'Analítica',
      x0+140,
      y0-h-20
    );

    ctx.restore();

  }


  // ============================================================
  // DESENHO GERAL
  // ============================================================

  draw() {

    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;

    ctx.clearRect(0,0,W,H);


    // Painéis

    ctx.fillStyle = '#f8fafc';

    ctx.fillRect(20,20,555,570);
    ctx.fillRect(600,20,580,570);

    ctx.strokeStyle = '#e2e8ef';

    ctx.strokeRect(20,20,555,570);
    ctx.strokeRect(600,20,580,570);


    // Títulos

    ctx.fillStyle = '#33465a';
    ctx.font = 'bold 22px Arial';
    ctx.textAlign = 'center';

    ctx.fillText(
      'Resfriamento do líquido',
      297,
      65
    );

    ctx.fillText(
      'Temperatura × Tempo',
      890,
      65
    );


    // Copo

    this.drawCup(
      ctx,
      this.temperature[this.frame] ?? this.params.T0,
      this.elapsed
    );


    // Gráfico

    this.drawGraph(
      ctx,
      this.frame
    );


    // Erro numérico

    const diff = Math.abs(
      this.temperature[this.frame] -
      this.analytical[this.frame]
    );

    ctx.fillStyle = '#627386';
    ctx.font = '14px Arial';
    ctx.textAlign = 'center';

    ctx.fillText(
      `Diferença |RK4 − Analítica|: ${diff.toExponential(2)} °C`,
      890,
      570
    );

  }


  // ============================================================
  // ANIMAÇÃO
  // ============================================================

  animate(timestamp) {

    if (!this.lastTick) {
      this.lastTick = timestamp;
    }

    const dtReal = (timestamp-this.lastTick)/1000;

    this.lastTick = timestamp;

    if(!this.paused) {

      // Um passo numérico a cada atualização

      this.elapsed = Math.min(
        this.params.tMax,
        this.elapsed + this.dt
      );

      this.frame = Math.min(
        this.params.N,
        Math.round(this.elapsed/this.dt)
      );

      if(this.elapsed >= this.params.tMax) {
        this.paused = true;
      }

      this.updateHud();
      this.draw();

    }

    requestAnimationFrame(this.animate);

  }

}


// ============================================================
// INICIALIZAÇÃO
// ============================================================

window.addEventListener('DOMContentLoaded', () => {

  const canvas = document.getElementById('simCanvas');

  new ResfriamentoNewton(canvas);

});
