// WhatIf — Monte Carlo Simulation Dashboard
// Entirely client-side; no backend.

// ─── State ─────────────────────────────────────────────────────────────────────

let variables = []; // {name, type, params: {}}
let formula = "";
let simulationResults = null; // Array of outcome values
let worker = null;

// ─── Distribution Samplers ─────────────────────────────────────────────────────

function sampleUniform(params) {
  const min = parseFloat(params.min), max = parseFloat(params.max);
  return min + Math.random() * (max - min);
}

function sampleNormal(params) {
  const mean = parseFloat(params.mean), std = parseFloat(params.std);
  // Box-Muller
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  const z = Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
  return mean + z * std;
}

function sampleTriangular(params) {
  const min = parseFloat(params.min), mode = parseFloat(params.mode), max = parseFloat(params.max);
  const c = (mode - min) / (max - min);
  const u = Math.random();
  if (u < c) {
    return min + Math.sqrt(u * (max - min) * (mode - min));
  } else {
    return max - Math.sqrt((1 - u) * (max - min) * (max - mode));
  }
}

function sampleFixed(params) {
  return parseFloat(params.value);
}

const samplers = {
  uniform: sampleUniform,
  normal: sampleNormal,
  triangular: sampleTriangular,
  fixed: sampleFixed
};

// ─── Worker Script (as Blob) ───────────────────────────────────────────────────

const workerScript = `
self.onmessage = function(e) {
  const { variables, formula, iterations } = e.data;
  const samplers = {
    uniform: (p) => p.min + Math.random() * (p.max - p.min),
    normal: (p) => {
      let u=0,v=0; while(u===0) u=Math.random(); while(v===0) v=Math.random();
      return p.mean + Math.sqrt(-2*Math.log(u)) * Math.cos(2*Math.PI*v) * p.std;
    },
    triangular: (p) => {
      const c = (p.mode-p.min)/(p.max-p.min);
      const u = Math.random();
      return u < c ? p.min + Math.sqrt(u*(p.max-p.min)*(p.mode-p.min)) : p.max - Math.sqrt((1-u)*(p.max-p.min)*(p.max-p.mode));
    },
    fixed: (p) => p.value
  };

  // Compile formula function from variable names
  const argNames = variables.map(v => v.name);
  const func = new Function(...argNames, \`return \${formula};\`);

  const outcomes = new Float32Array(iterations);
  const samples = new Float32Array(variables.length * iterations);

  for (let i = 0; i < iterations; i++) {
    const args = [];
    for (let vi = 0; vi < variables.length; vi++) {
      const v = variables[vi];
      const val = samplers[v.type](v.params);
      samples[vi*iterations + i] = val;
      args.push(val);
    }
    try {
      outcomes[i] = func(...args);
    } catch (err) {
      outcomes[i] = NaN;
    }
  }

  self.postMessage({ outcomes: Array.from(outcomes), samples: Array.from(samples) });
};
`;

const blob = new Blob([workerScript], { type: 'application/javascript' });
const workerUrl = URL.createObjectURL(blob);

// ─── UI Interactions ──────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  renderVariables();
  setupListeners();
});

function setupListeners() {
  // Variable dist param UI
  document.getElementById('var-dist').addEventListener('change', (e) => {
    renderDistParams(e.target.value);
  });

  // Add variable form
  document.getElementById('add-variable-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('var-name').value.trim();
    const type = document.getElementById('var-dist').value;
    const params = collectDistParams(type);
    if (!name || !/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
      alert('Invalid variable name (letters, numbers, underscore, not starting with digit)');
      return;
    }
    if (variables.some(v => v.name === name)) {
      alert('Variable name already exists');
      return;
    }
    variables.push({ name, type, params });
    renderVariables();
    e.target.reset();
    renderDistParams('uniform'); // reset
  });

  // Simulate button
  document.getElementById('btn-simulate').addEventListener('click', runSimulation);

  // Export CSV
  document.getElementById('btn-export').addEventListener('click', () => {
    if (!simulationResults) { alert('Run a simulation first'); return; }
    const csv = 'outcome\n' + simulationResults.join('\n');
    downloadCSV('whatif-results.csv', csv);
  });

  // Print report
  document.getElementById('btn-print').addEventListener('click', () => {
    window.print();
  });

  // Iterations slider
  document.getElementById('iterations').addEventListener('input', (e) => {
    document.getElementById('iter-val').textContent = e.target.value;
  });

  // Formula input
  document.getElementById('formula-input').addEventListener('input', (e) => {
    formula = e.target.value;
  });
}

function renderDistParams(type) {
  const container = document.getElementById('dist-params');
  let html = '';
  switch (type) {
    case 'uniform':
      html = `
        <input type="number" step="any" placeholder="min" data-param="min" required>
        <input type="number" step="any" placeholder="max" data-param="max" required>
      `; break;
    case 'normal':
      html = `
        <input type="number" step="any" placeholder="mean" data-param="mean" required>
        <input type="number" step="any" placeholder="std dev" data-param="std" required>
      `; break;
    case 'triangular':
      html = `
        <input type="number" step="any" placeholder="min" data-param="min" required>
        <input type="number" step="any" placeholder="mode" data-param="mode" required>
        <input type="number" step="any" placeholder="max" data-param="max" required>
      `; break;
    case 'fixed':
      html = `
        <input type="number" step="any" placeholder="value" data-param="value" required>
      `; break;
  }
  container.innerHTML = html;
}

function collectDistParams(type) {
  const inputs = document.getElementById('dist-params').querySelectorAll('input');
  const params = {};
  inputs.forEach(inp => {
    const key = inp.dataset.param;
    params[key] = parseFloat(inp.value);
  });
  return params;
}

function renderVariables() {
  const list = document.getElementById('variables-list');
  list.innerHTML = variables.map(v => `
    <div class="variable-item" data-name="${v.name}">
      <div>
        <span class="name">${v.name}</span>
        <span class="dist">${v.type}(${JSON.stringify(v.params)})</span>
      </div>
      <button class="remove" data-name="${v.name}">&times;</button>
    </div>
  `).join('');

  list.querySelectorAll('.remove').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const name = e.target.dataset.name;
      variables = variables.filter(v => v.name !== name);
      renderVariables();
    });
  });
}

// ─── Simulation ────────────────────────────────────────────────────────────────

function runSimulation() {
  const formulaInput = document.getElementById('formula-input');
  formula = formulaInput.value.trim();
  if (!formula) { alert('Enter a formula'); return; }
  if (variables.length === 0) { alert('Add at least one variable'); return; }

  const iterations = parseInt(document.getElementById('iterations').value, 10);
  const status = document.getElementById('status');
  status.textContent = 'Running simulation...';

  // Create worker
  const worker = new Worker(workerUrl);
  worker.postMessage({ variables, formula, iterations });

  worker.onmessage = (e) => {
    const { outcomes, samples } = e.data;
    simulationResults = outcomes;
    status.textContent = `Done — ${iterations.toLocaleString()} iterations in ${(performance.now()/1000).toFixed(2)}s`;
    computeAndDraw(outcomes, samples, variables.length, iterations);
  };

  worker.onerror = (err) => {
    status.textContent = 'Error: ' + err.message;
  };
}

// ─── Statistics & Charts ──────────────────────────────────────────────────────

function computeStats(arr) {
  const sorted = [...arr].sort((a,b)=>a-b);
  const n = sorted.length;
  const sum = sorted.reduce((a,b)=>a+b, 0);
  const mean = sum / n;
  const variance = sorted.reduce((a,b)=>a + (b-mean)**2, 0) / n;
  const std = Math.sqrt(variance);
  const median = (sorted[Math.floor(n/2)] + sorted[Math.floor((n-1)/2)]) / 2;
  const p10 = sorted[Math.floor(n*0.10)];
  const p90 = sorted[Math.floor(n*0.90)];
  const positiveProb = sorted.filter(v => v > 0).length / n;

  return { sorted, mean, median, std, p10, p90, positiveProb };
}

function computeCorrelations(samples, nVars, nIter, outcomes) {
  // samples is flat array [var0_iter0, var0_iter1, ..., var1_iter0, ...]
  const corr = [];
  for (let vi = 0; vi < nVars; vi++) {
    const x = [];
    for (let i = 0; i < nIter; i++) x.push(samples[vi*nIter + i]);
    const r = pearson(x, outcomes);
    corr.push(r);
  }
  return corr;
}

function pearson(x, y) {
  const n = x.length;
  const sumX = x.reduce((a,b)=>a+b,0), sumY = y.reduce((a,b)=>a+b,0);
  const sumXY = x.reduce((s,xi,i)=>s+xi*y[i],0);
  const sumX2 = x.reduce((s,xi)=>s+xi*xi,0);
  const sumY2 = y.reduce((s,yi)=>s+yi*yi,0);
  const num = n*sumXY - sumX*sumY;
  const den = Math.sqrt((n*sumX2 - sumX*sumX)*(n*sumY2 - sumY*sumY));
  return den === 0 ? 0 : num/den;
}

function computeAndDraw(outcomes, samples, nVars, nIter) {
  const stats = computeStats(outcomes);
  const corrs = computeCorrelations(samples, nVars, nIter, outcomes);

  // Update stats table
  document.getElementById('stat-mean').textContent = stats.mean.toFixed(2);
  document.getElementById('stat-median').textContent = stats.median.toFixed(2);
  document.getElementById('stat-std').textContent = stats.std.toFixed(2);
  document.getElementById('stat-p10').textContent = stats.p10.toFixed(2);
  document.getElementById('stat-p90').textContent = stats.p90.toFixed(2);
  document.getElementById('stat-prob').textContent = (stats.positiveProb*100).toFixed(1) + '%';

  // Draw charts
  drawHistogram(stats);
  drawCumulative(stats);
  drawTornado(corrs);
}

// ─── Canvas Drawing ───────────────────────────────────────────────────────────

function drawHistogram(stats) {
  const canvas = document.getElementById('histogram');
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  canvas.width = canvas.clientWidth * dpr;
  canvas.height = canvas.clientHeight * dpr;
  ctx.scale(dpr, dpr);

  const w = canvas.clientWidth, h = canvas.clientHeight;
  ctx.clearRect(0,0,w,h);

  const data = stats.sorted;
  const bins = 20;
  const min = data[0], max = data[data.length-1];
  const binWidth = (max - min) / bins;
  const counts = new Array(bins).fill(0);
  data.forEach(v => {
    let idx = Math.floor((v - min) / binWidth);
    if (idx >= bins) idx = bins-1;
    counts[idx]++;
  });
  const maxCount = Math.max(...counts);
  const barWidth = (w-40) / bins;
  const bottom = h-30;

  // axes
  ctx.strokeStyle = '#334155'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(30,bottom); ctx.lineTo(w-10,bottom); ctx.stroke();

  // bars
  const gradient = ctx.createLinearGradient(0,0,0,bottom);
  gradient.addColorStop(0,'#38bdf8'); gradient.addColorStop(1,'#0ea5e9');
  counts.forEach((c,i) => {
    const barH = (c/maxCount)*(bottom-30);
    const x = 30 + i*barWidth;
    ctx.fillStyle = gradient;
    ctx.fillRect(x, bottom-barH, barWidth-1, barH);
  });

  // labels
  ctx.fillStyle = '#94a3b8'; ctx.font = '10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(min.toFixed(0), 30, bottom+12);
  ctx.fillText(max.toFixed(0), w-10, bottom+12);
}

function drawCumulative(stats) {
  const canvas = document.getElementById('cumulative');
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  canvas.width = canvas.clientWidth * dpr;
  canvas.height = canvas.clientHeight * dpr;
  ctx.scale(dpr, dpr);

  const w = canvas.clientWidth, h = canvas.clientHeight;
  ctx.clearRect(0,0,w,h);
  const data = stats.sorted;
  const n = data.length;
  const stepX = (w-40)/(n-1);
  const bottom = h-30;
  const maxY = data[n-1], minY = data[0];
  const rangeY = maxY - minY || 1;

  // axes
  ctx.strokeStyle = '#334155'; ctx.lineWidth=1;
  ctx.beginPath(); ctx.moveTo(30,bottom); ctx.lineTo(w-10,bottom); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(30, bottom); ctx.lineTo(30, 10); ctx.stroke();

  // line
  ctx.strokeStyle = '#fbbf24'; ctx.lineWidth=2;
  ctx.beginPath();
  data.forEach((v,i) => {
    const x = 30 + i*stepX;
    const y = bottom - ((v-minY)/rangeY)*(bottom-40);
    if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
  });
  ctx.stroke();

  // P50 marker
  const p50 = stats.median;
  const y50 = bottom - ((p50-minY)/rangeY)*(bottom-40);
  ctx.strokeStyle = '#94a3b8'; ctx.setLineDash([4,4]);
  ctx.beginPath(); ctx.moveTo(30,y50); ctx.lineTo(w-10,y50); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#fbbf24'; ctx.fillText(`P50: ${p50.toFixed(0)}`, w-80, y50-4);
}

function drawTornado(corrs) {
  const canvas = document.getElementById('tornado');
  const ctx = canvas.getContext('2d');
  const dpr = window.devicePixelRatio || 1;
  canvas.width = canvas.clientWidth * dpr;
  canvas.height = canvas.clientHeight * dpr;
  ctx.scale(dpr, dpr);

  const w = canvas.clientWidth, h = canvas.clientHeight;
  ctx.clearRect(0,0,w,h);

  // sort by absolute correlation descending
  const items = variables.map((v,i)=>({name:v.name, corr:corrs[i]}))
                        .sort((a,b)=>Math.abs(b.corr)-Math.abs(a.corr));

  const barHeight = 20, gap = 10;
  const maxBar = Math.max(...items.map(i=>Math.abs(i.corr)));
  const left = 100, right = w-20, top = 30;

  items.forEach((item, idx) => {
    const y = top + idx*(barHeight+gap);
    const isPos = item.corr >= 0;
    const barLen = (Math.abs(item.corr)/maxBar) * (right-left);
    // label
    ctx.fillStyle = '#e2e8f0'; ctx.font = '12px sans-serif';
    ctx.textAlign = 'right'; ctx.fillText(item.name, left-8, y+14);
    // bar
    ctx.fillStyle = isPos ? '#22c55e' : '#ef4444';
    const x = isPos ? left : left + barLen;
    const wbar = isPos ? barLen : barLen;
    ctx.fillRect(x, y, wbar, barHeight);
    // value
    ctx.textAlign = 'left'; ctx.fillStyle = '#94a3b8';
    ctx.fillText(item.corr.toFixed(2), left + (isPos?barLen+4: -4), y+14);
  });
}

// ─── Utilities ────────────────────────────────────────────────────────────────

function downloadCSV(filename, text) {
  const blob = new Blob([text], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click(); URL.revokeObjectURL(url);
}

// Detect license (simple storage check)
const licenseKey = localStorage.getItem('whatif_license');
if (licenseKey === 'valid') {
  document.getElementById('license-nag').style.display = 'none';
}