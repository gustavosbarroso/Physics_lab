class StefanBoltzmann {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.params = { T: 6000, R: 7, epsilon: 1 };
    this.SIGMA = 5.670374419e-8;
    this.WIEN = 2.897771955e-3;
    this.LSUN = 3.828e26;
    this.stars = this.makeStars();
    this.setupControls();
    this.update();
  }

  power(T, R) {
    const radius = R * 1e8;
    return this.params.epsilon * 4 * Math.PI * radius ** 2 * this.SIGMA * T ** 4;
  }

  flux(T) {
    return this.params.epsilon * this.SIGMA * T ** 4;
  }

  blackbodyColor(temp) {
    const T = Math.max(1000, Math.min(40000, temp)) / 100;
    let r, g, b;

    if (T <= 66) {
      r = 255;
      g = 99.4708025861 * Math.log(T) - 161.1195681661;
      b = T <= 19 ? 0 : 138.5177312231 * Math.log(T - 10) - 305.0447927307;
    } else {
      r = 329.698727446 * ((T - 60) ** -0.1332047592);
      g = 288.1221695283 * ((T - 60) ** -0.0755148492);
      b = 255;
    }

    let rgb = [r, g, b].map(v => Math.max(0, Math.min(255, v)) / 255);
    const lum = 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];

    return rgb.map(v =>
      Math.round(Math.max(0, Math.min(1, lum + 3 * (v - lum))) * 255)
    );
  }

  makeStars() {
    let seed = 10;

    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    return Array.from({ length: 115 }, () => ({
      x: 45 + rand() * 485,
      y: 85 + rand() * 440,
      r: 0.7 + rand() * 1.8,
      a: 0.25 + rand() * 0.55
    }));
  }

  setupControls() {
    const t = document.getElementById("sliderT");
    const r = document.getElementById("sliderR");

    const update = () => {
      this.params.T = Number(t.value);
      this.params.R = Number(r.value);

      document.getElementById("valT").textContent = t.value;
      document.getElementById("valR").textContent =
        Number(r.value).toFixed(1).replace(".", ",");

      this.update();
    };

    [t, r].forEach(el => el.addEventListener("input", update));

    document.getElementById("restartBtn").addEventListener("click", () => {
      t.value = 6000;
      r.value = 7;
      update();
    });
  }

  drawStar(ctx) {
    const { T, R } = this.params;
    const [red, green, blue] = this.blackbodyColor(T);
    const color = `rgb(${red},${green},${blue})`;
    const cx = 300, cy = 300;

    ctx.save();

    this.stars.forEach(s => {
      ctx.globalAlpha = s.a;
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.globalAlpha = 1;

    const radius = 65 + (R - 1) / 14 * 36;

    for (let i = 4; i >= 1; i--) {
      const grad = ctx.createRadialGradient(
        cx, cy, radius * .55,
        cx, cy, radius * (1 + i * .34)
      );

      grad.addColorStop(0, `rgba(${red},${green},${blue},${0.16 + i * .025})`);
      grad.addColorStop(1, `rgba(${red},${green},${blue},0)`);

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * (1 + i * .34), 0, Math.PI * 2);
      ctx.fill();
    }

    const grad = ctx.createRadialGradient(
      cx - radius * .25, cy - radius * .3, 4,
      cx, cy, radius
    );

    grad.addColorStop(0, "#fff8d8");
    grad.addColorStop(.28, color);
    grad.addColorStop(1, `rgb(${Math.round(red*.68)},${Math.round(green*.68)},${Math.round(blue*.68)})`);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#fff0a8";
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.fillStyle = "#fff";
    ctx.font = "bold 22px Arial";
    ctx.fillText(`T = ${T.toFixed(0)} K`, cx, 475);

    ctx.fillStyle = "#d4dbea";
    ctx.font = "16px Arial";
    ctx.fillText(`R = ${R.toFixed(1).replace(".", ",")} × 10⁸ m`, cx, 502);

    ctx.fillStyle = "#f5d67b";
    ctx.font = "bold 17px Arial";
    ctx.fillText(`λmáx = ${(this.WIEN / T * 1e9).toFixed(1)} nm`, cx, 535);

    ctx.restore();
  }

  drawGraph(ctx) {
    const x0 = 690, y0 = 485, w = 440, h = 330;
    const Tmax = 15000;
    const maxP = this.power(Tmax, this.params.R) / this.LSUN * 1.08;

    ctx.fillStyle = "#fff";
    ctx.fillRect(625, 95, 535, 445);

    ctx.fillStyle = "#33465a";
    ctx.font = "bold 20px Arial";
    ctx.textAlign = "center";
    ctx.fillText("Potência radiada × Temperatura", 890, 75);

    const mapX = T => x0 + (T - 2500) / (Tmax - 2500) * w;
    const mapY = P => y0 - P / maxP * h;

    for (let i = 0; i <= 5; i++) {
      const T = 2500 + i * 2500;
      const x = mapX(T);

      ctx.strokeStyle = "#e7edf2";
      ctx.beginPath();
      ctx.moveTo(x, y0-h);
      ctx.lineTo(x, y0);
      ctx.stroke();

      ctx.fillStyle = "#536477";
      ctx.font = "12px Arial";
      ctx.textAlign = "center";
      ctx.fillText((T/1000).toFixed(1), x, y0+20);

      const p = maxP * i / 5;
      const y = mapY(p);

      ctx.beginPath();
      ctx.moveTo(x0, y);
      ctx.lineTo(x0+w, y);
      ctx.stroke();

      ctx.textAlign = "right";
      ctx.fillText(p.toFixed(1), x0-9, y+4);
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
    ctx.fillText("Temperatura (10³ K)", x0+w/2, y0+48);

    ctx.save();
    ctx.translate(x0-55, y0-h/2);
    ctx.rotate(-Math.PI/2);
    ctx.fillText("Potência (L☉)", 0, 0);
    ctx.restore();

    ctx.beginPath();

    for (let i = 0; i <= 300; i++) {
      const T = 2500 + i / 300 * (Tmax - 2500);
      const x = mapX(T);
      const y = mapY(this.power(T, this.params.R) / this.LSUN);

      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }

    ctx.strokeStyle = "#e5a83b";
    ctx.lineWidth = 3;
    ctx.stroke();

    const px = mapX(this.params.T);
    const py = mapY(this.power(this.params.T, this.params.R) / this.LSUN);

    ctx.fillStyle = "#d64b42";
    ctx.beginPath();
    ctx.arc(px, py, 7, 0, Math.PI*2);
    ctx.fill();

    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  update() {
    const { T, R } = this.params;
    const P = this.power(T, R);
    const F = this.flux(T);
    const L = P / this.LSUN;

    document.getElementById("hud").textContent =
      `Temperatura: ${T.toFixed(0)} K · Luminosidade: ${L.toExponential(2)} L☉`;

    const ctx = this.ctx;
    ctx.clearRect(0, 0, 1200, 610);

    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(20, 20, 555, 570);
    ctx.fillRect(600, 20, 580, 570);

    ctx.strokeStyle = "#e2e8ef";
    ctx.strokeRect(20, 20, 555, 570);
    ctx.strokeRect(600, 20, 580, 570);

    ctx.fillStyle = "#33465a";
    ctx.font = "bold 22px Arial";
    ctx.textAlign = "center";
    ctx.fillText("Estrela de corpo negro", 297, 60);

    this.drawStar(ctx);
    this.drawGraph(ctx);

    ctx.fillStyle = "#627386";
    ctx.font = "14px Arial";
    ctx.textAlign = "left";
    ctx.fillText(`Fluxo radiativo: ${F.toExponential(3)} W/m²`, 635, 565);
    ctx.fillText(`Potência total: ${P.toExponential(3)} W`, 635, 585);

    ctx.textAlign = "right";
    ctx.fillText(`Emissividade ε = ${this.params.epsilon.toFixed(1)}`, 1145, 585);
  }
}

window.addEventListener("DOMContentLoaded", () =>
  new StefanBoltzmann(document.getElementById("simCanvas"))
);
