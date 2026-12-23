const canvas = document.querySelector("#flightScene");
const context = canvas.getContext("2d");
const flightButton = document.querySelector("#flightButton");
const flightButtonText = document.querySelector("#flightButtonText");
const altitudeReadout = document.querySelector("#altitudeReadout");
const viewButton = document.querySelector("#viewButton");
const soundButton = document.querySelector("#soundButton");
const copilotButton = document.querySelector("#copilotButton");
const copilotMessage = document.querySelector("#copilotMessage");
const altitudeStat = document.querySelector("#altitudeStat");
const headingReadout = document.querySelector("#headingReadout");
const missionStatus = document.querySelector("#missionStatus");
const progressReadout = document.querySelector("#progressReadout");
const progressBar = document.querySelector("#progressBar");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let progress = 0.18;
let playing = !reducedMotion.matches;
let orbitView = false;
let lastFrame = 0;
let width = 0;
let height = 0;
let pixelRatio = 1;
let audioContext;
let oscillator;
let gain;
let soundStarted = false;
let steerX = 0;
let steerY = 0;

const stars = Array.from({ length: 95 }, (_, index) => ({
  x: ((index * 127 + 31) % 997) / 997,
  y: ((index * 191 + 13) % 397) / 1000,
  size: index % 8 === 0 ? 1.4 : 0.7,
  alpha: 0.25 + (index % 5) * 0.1
}));

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  width = bounds.width;
  height = bounds.height;
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  drawScene(performance.now());
}

function line(points, stroke, lineWidth, dash = []) {
  context.beginPath();
  points.forEach(([x, y], index) => {
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.strokeStyle = stroke;
  context.lineWidth = lineWidth;
  context.setLineDash(dash);
  context.stroke();
  context.setLineDash([]);
}

function drawGround() {
  const ground = context.createLinearGradient(0, height * 0.3, width, height);
  ground.addColorStop(0, "#394d4b");
  ground.addColorStop(0.45, "#263e3e");
  ground.addColorStop(1, "#142d37");
  context.fillStyle = ground;
  context.beginPath();
  context.moveTo(0, height * 0.46);
  context.bezierCurveTo(width * 0.23, height * 0.39, width * 0.7, height * 0.49, width, height * 0.34);
  context.lineTo(width, height);
  context.lineTo(0, height);
  context.closePath();
  context.fill();

  const hillSets = [
    { color: "rgba(102, 127, 105, .52)", points: [[0, .54], [.13, .45], [.22, .5], [.35, .39], [.5, .52], [.66, .42], [.82, .5], [1, .41]] },
    { color: "rgba(61, 91, 83, .67)", points: [[0, .65], [.13, .55], [.27, .61], [.43, .48], [.57, .6], [.75, .48], [.89, .57], [1, .5]] },
    { color: "rgba(34, 69, 66, .82)", points: [[0, .74], [.18, .64], [.34, .71], [.48, .57], [.67, .69], [.82, .58], [1, .66]] }
  ];
  hillSets.forEach(({ color, points }, layer) => {
    context.beginPath();
    points.forEach(([x, y], index) => {
      const px = x * width;
      const py = y * height + (orbitView ? (layer - 1) * 9 : 0);
      if (index === 0) context.moveTo(px, py);
      else context.lineTo(px, py);
    });
    context.lineTo(width, height);
    context.lineTo(0, height);
    context.closePath();
    context.fillStyle = color;
    context.fill();
  });

  for (let row = 0; row < 7; row += 1) {
    const y = height * (0.65 + row * 0.065);
    context.beginPath();
    context.moveTo(-20, y);
    context.bezierCurveTo(width * 0.27, y - 25, width * 0.6, y + 22, width + 20, y - 13);
    context.strokeStyle = `rgba(177, 175, 124, ${0.08 - row * 0.006})`;
    context.lineWidth = 1;
    context.stroke();
  }
}

function drawRiver() {
  context.beginPath();
  context.moveTo(width * 0.23, height * 0.46);
  context.bezierCurveTo(width * 0.42, height * 0.54, width * 0.32, height * 0.69, width * 0.54, height * 0.74);
  context.bezierCurveTo(width * 0.7, height * 0.78, width * 0.7, height * 0.58, width * 0.88, height * 0.51);
  context.strokeStyle = "rgba(49, 132, 151, .45)";
  context.lineWidth = 19;
  context.stroke();
  context.strokeStyle = "rgba(106, 192, 202, .65)";
  context.lineWidth = 2;
  context.stroke();
  context.strokeStyle = "rgba(174, 218, 210, .16)";
  context.lineWidth = 1;
  context.setLineDash([2, 7]);
  context.stroke();
  context.setLineDash([]);
}

function drawCity() {
  const startX = width * 0.09;
  const startY = height * 0.72;
  context.save();
  context.translate(startX, startY);
  context.rotate(-0.15);
  context.fillStyle = "rgba(19, 37, 43, .75)";
  context.fillRect(-20, 10, width * 0.33, 33);
  context.fillStyle = "rgba(238, 152, 88, .2)";
  for (let row = 0; row < 3; row += 1) {
    for (let column = 0; column < 19; column += 1) {
      const x = column * 15 + (row % 2) * 6;
      const y = row * 11 + 16;
      context.fillRect(x, y, 2, 2);
    }
  }
  context.fillStyle = "rgba(174, 191, 176, .4)";
  context.fillRect(0, 6, 62, 3);
  context.fillRect(83, 2, 29, 3);
  context.restore();

  context.save();
  context.translate(width * 0.16, height * 0.63);
  context.rotate(-0.15);
  context.fillStyle = "rgba(9, 22, 32, .68)";
  context.fillRect(0, 0, width * 0.16, 4);
  context.fillStyle = "rgba(236, 234, 207, .7)";
  context.fillRect(9, 1, 12, 1);
  context.fillRect(39, 1, 12, 1);
  context.fillRect(69, 1, 12, 1);
  context.restore();
}

function drawStatue(time) {
  const baseX = width * (orbitView ? 0.72 : 0.735);
  const baseY = height * (orbitView ? 0.58 : 0.575);
  const statueHeight = Math.min(height * 0.43, width * 0.23);
  const scale = statueHeight / 158;
  const glow = context.createRadialGradient(baseX, baseY - statueHeight * 0.62, 2, baseX, baseY - statueHeight * 0.46, statueHeight * 0.75);
  glow.addColorStop(0, "rgba(248, 192, 111, .14)");
  glow.addColorStop(1, "rgba(248, 192, 111, 0)");
  context.fillStyle = glow;
  context.fillRect(baseX - statueHeight, baseY - statueHeight * 1.25, statueHeight * 2, statueHeight * 1.5);

  context.save();
  context.translate(baseX, baseY);
  context.scale(scale, scale);
  context.fillStyle = "rgba(11, 25, 30, .58)";
  context.beginPath();
  context.ellipse(4, 4, 28, 8, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#675f4b";
  context.beginPath();
  context.moveTo(-25, 0);
  context.lineTo(-18, -9);
  context.lineTo(17, -9);
  context.lineTo(26, 0);
  context.lineTo(17, 7);
  context.lineTo(-19, 7);
  context.closePath();
  context.fill();
  context.fillStyle = "#b99b62";
  context.beginPath();
  context.moveTo(-18, -8);
  context.lineTo(18, -8);
  context.lineTo(22, -2);
  context.lineTo(-22, -2);
  context.closePath();
  context.fill();

  const metal = context.createLinearGradient(-18, -140, 16, -25);
  metal.addColorStop(0, "#e5bd78");
  metal.addColorStop(0.48, "#ad8650");
  metal.addColorStop(1, "#746140");
  context.fillStyle = "#634e35";
  context.beginPath();
  context.moveTo(-14, -29);
  context.lineTo(-24, -45);
  context.lineTo(-27, -76);
  context.lineTo(-21, -103);
  context.lineTo(-17, -129);
  context.lineTo(-7, -137);
  context.lineTo(8, -137);
  context.lineTo(18, -126);
  context.lineTo(21, -103);
  context.lineTo(28, -78);
  context.lineTo(24, -46);
  context.lineTo(13, -28);
  context.lineTo(11, -9);
  context.lineTo(-11, -9);
  context.closePath();
  context.fill();

  context.fillStyle = metal;
  context.beginPath();
  context.moveTo(-12, -30);
  context.lineTo(-21, -47);
  context.lineTo(-23, -77);
  context.lineTo(-18, -101);
  context.lineTo(-13, -126);
  context.lineTo(-5, -133);
  context.lineTo(8, -133);
  context.lineTo(15, -124);
  context.lineTo(17, -101);
  context.lineTo(22, -77);
  context.lineTo(18, -48);
  context.lineTo(9, -30);
  context.lineTo(8, -11);
  context.lineTo(-8, -11);
  context.closePath();
  context.fill();

  context.fillStyle = "#b58e56";
  context.beginPath();
  context.ellipse(1, -143, 9, 12, 0, 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  context.moveTo(-8, -149);
  context.lineTo(-2, -157);
  context.lineTo(8, -155);
  context.lineTo(11, -149);
  context.closePath();
  context.fill();
  context.fillStyle = "#534631";
  context.fillRect(8, -147, 2, 1.5);

  context.strokeStyle = "rgba(246, 216, 156, .6)";
  context.lineWidth = 1.2;
  context.beginPath();
  context.moveTo(-11, -115);
  context.lineTo(8, -107);
  context.lineTo(-5, -87);
  context.lineTo(14, -67);
  context.lineTo(-9, -46);
  context.stroke();
  context.strokeStyle = "rgba(63, 54, 39, .7)";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(-21, -76);
  context.lineTo(-27, -48);
  context.lineTo(-24, -34);
  context.moveTo(19, -76);
  context.lineTo(25, -49);
  context.lineTo(20, -35);
  context.stroke();

  const pulse = 0.4 + (Math.sin(time / 650) + 1) * 0.1;
  context.beginPath();
  context.arc(0, -160, 1.5, 0, Math.PI * 2);
  context.fillStyle = `rgba(255, 222, 164, ${pulse})`;
  context.fill();
  context.restore();
}

function routePosition(t) {
  const start = { x: width * 0.13, y: height * 0.63 };
  const control = { x: width * 0.49, y: height * 0.24 };
  const end = { x: width * 0.71, y: height * 0.47 };
  const inverse = 1 - t;
  return {
    x: inverse * inverse * start.x + 2 * inverse * t * control.x + t * t * end.x,
    y: inverse * inverse * start.y + 2 * inverse * t * control.y + t * t * end.y
  };
}

function drawPlane(point, t, bank = 0) {
  const before = routePosition(Math.max(0, t - 0.01));
  const after = routePosition(Math.min(1, t + 0.01));
  const angle = Math.atan2(after.y - before.y, after.x - before.x) + bank * 0.28;
  context.save();
  context.translate(point.x, point.y);
  context.rotate(angle);
  const halo = context.createRadialGradient(0, 0, 1, 0, 0, 24);
  halo.addColorStop(0, "rgba(255, 209, 137, .65)");
  halo.addColorStop(1, "rgba(255, 209, 137, 0)");
  context.fillStyle = halo;
  context.fillRect(-24, -24, 48, 48);
  context.fillStyle = "#f4d197";
  context.beginPath();
  context.moveTo(12, 0);
  context.lineTo(-6, -3);
  context.lineTo(-1, 0);
  context.lineTo(-6, 3);
  context.closePath();
  context.fill();
  context.restore();
}

function drawScene(time = 0) {
  if (!width || !height) return;
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

  const sky = context.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#0b1c31");
  sky.addColorStop(0.5, "#29435a");
  sky.addColorStop(1, "#687561");
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);

  const sunX = width * 0.72;
  const sunY = height * 0.3;
  const sun = context.createRadialGradient(sunX, sunY, 2, sunX, sunY, height * 0.44);
  sun.addColorStop(0, "rgba(243, 190, 126, .26)");
  sun.addColorStop(1, "rgba(243, 190, 126, 0)");
  context.fillStyle = sun;
  context.fillRect(0, 0, width, height);

  stars.forEach(star => {
    context.fillStyle = `rgba(238, 230, 203, ${star.alpha})`;
    context.fillRect(star.x * width, star.y * height, star.size, star.size);
  });

  if (orbitView) {
    context.save();
    context.translate(width / 2, height / 2);
    context.rotate(-0.035);
    context.translate(-width / 2, -height / 2);
  }
  drawGround();
  drawRiver();
  drawCity();
  drawStatue(time);

  const routeSteps = 55;
  const routePoints = [];
  for (let index = 0; index <= routeSteps; index += 1) {
    routePoints.push(routePosition(index / routeSteps));
  }
  context.beginPath();
  routePoints.forEach(({ x, y }, index) => {
    if (index === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  });
  context.strokeStyle = "rgba(10, 23, 30, .62)";
  context.lineWidth = 4;
  context.stroke();
  context.strokeStyle = "rgba(246, 190, 119, .88)";
  context.lineWidth = 1.2;
  context.setLineDash([4, 5]);
  context.lineDashOffset = -time / 90;
  context.stroke();
  context.setLineDash([]);
  context.lineDashOffset = 0;

  const plane = routePosition(progress);
  plane.x += steerX * width * 0.12;
  plane.y += steerY * height * 0.08;
  drawPlane(plane, progress, steerX);

  const waypoint = routePosition(1);
  context.beginPath();
  context.arc(waypoint.x, waypoint.y, 3, 0, Math.PI * 2);
  context.fillStyle = "#f5d399";
  context.fill();
  if (orbitView) context.restore();
}

function updateFlightButton() {
  const arrived = progress >= 1;
  flightButtonText.textContent = arrived ? "REPLAY MISSION" : playing ? "PAUSE FLIGHT" : "RESUME FLIGHT";
  flightButton.querySelector(".play-icon").textContent = playing ? "Ⅱ" : "▶";
  flightButton.setAttribute("aria-label", arrived ? "Replay flight mission" : playing ? "Pause simulated flight" : "Resume simulated flight");
}

function animate(time) {
  const delta = lastFrame ? Math.min(time - lastFrame, 50) : 0;
  lastFrame = time;
  if (playing && !reducedMotion.matches) {
    progress = Math.min(1, progress + delta / 65000);
    if (progress === 1) {
      playing = false;
      missionStatus.textContent = "ARRIVED";
      updateFlightButton();
    }
  }
  steerX *= Math.exp(-delta / 1000);
  steerY *= Math.exp(-delta / 1000);
  const altitude = Math.round(3200 + Math.sin(progress * Math.PI * 2) * 240 - steerY * 900);
  const heading = (91 + Math.round(steerX * 35) + 360) % 360;
  altitudeReadout.textContent = altitude.toLocaleString("en-IN");
  altitudeStat.textContent = altitude.toLocaleString("en-IN");
  headingReadout.textContent = String(heading).padStart(3, "0");
  progressReadout.textContent = `${Math.round(progress * 100)}%`;
  progressBar.style.width = `${Math.round(progress * 100)}%`;
  drawScene(time);
  window.requestAnimationFrame(animate);
}

flightButton.addEventListener("click", () => {
  if (progress >= 1) {
    progress = 0;
    missionStatus.textContent = "ACTIVE";
  }
  playing = !playing;
  updateFlightButton();
});

function toggleCamera() {
  orbitView = !orbitView;
  viewButton.setAttribute("aria-pressed", String(orbitView));
  viewButton.querySelector("span").textContent = orbitView ? "CLOSE ORBIT" : "ORBIT VIEW";
}

viewButton.addEventListener("click", () => {
  toggleCamera();
});

function getCopilotHint() {
  if (progress >= 1) return "Mission complete. You reached the Statue of Unity—restart to take another scenic run.";
  if (Math.abs(steerX) > 0.18) return "Crosswind correction detected in this sim. Ease off the turn to bring the flight path back into view.";
  if (progress < 0.34) return "Route scan: keep a steady climb from Ahmedabad. The Narmada corridor is coming up ahead.";
  if (progress < 0.72) return "River bend ahead. Follow the gold route line and use short, gentle inputs to keep your approach smooth.";
  return "Landmark in sight. Ease the aircraft toward the gold marker for a clean pass by the Statue of Unity.";
}

copilotButton.addEventListener("click", () => {
  copilotMessage.textContent = getCopilotHint();
});

window.addEventListener("keydown", event => {
  if (event.target instanceof HTMLElement && event.target.closest("button, a, input, select")) return;
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
  if (key === "arrowleft" || key === "a") steerX = Math.max(-1, steerX - 0.08);
  else if (key === "arrowright" || key === "d") steerX = Math.min(1, steerX + 0.08);
  else if (key === "arrowup" || key === "w") steerY = Math.max(-1, steerY - 0.08);
  else if (key === "arrowdown" || key === "s") steerY = Math.min(1, steerY + 0.08);
  else if (key === "c") toggleCamera();
  else if (key === " " && !event.repeat) flightButton.click();
  else if (key === "r" && !event.repeat) {
    progress = 0;
    steerX = 0;
    steerY = 0;
    playing = true;
    missionStatus.textContent = "ACTIVE";
    updateFlightButton();
  }
});

soundButton.addEventListener("click", async () => {
  const enabling = soundButton.getAttribute("aria-pressed") !== "true";
  if (enabling) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      soundButton.title = "Ambient sound is unavailable in this browser";
      return;
    }
    audioContext ||= new AudioContextClass();
    if (audioContext.state === "suspended") await audioContext.resume();
    oscillator ||= audioContext.createOscillator();
    gain ||= audioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.value = 110;
    gain.gain.setTargetAtTime(0.0025, audioContext.currentTime, 0.08);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    if (!soundStarted) {
      oscillator.start();
      soundStarted = true;
    }
    soundButton.title = "Turn ambient sound off";
  } else {
    if (gain) gain.gain.setTargetAtTime(0, audioContext.currentTime, 0.04);
    soundButton.title = "Turn ambient sound on";
  }
  soundButton.setAttribute("aria-pressed", String(enabling));
});

reducedMotion.addEventListener("change", () => {
  if (reducedMotion.matches) {
    playing = false;
    updateFlightButton();
  }
});

new ResizeObserver(resizeCanvas).observe(canvas);
updateFlightButton();
window.requestAnimationFrame(animate);
