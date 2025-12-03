/*
  script.js
  Central JS for the Brain-Linked Knowledge Downloader simulation.
  - Contains module data and quiz questions
  - Handles connection simulation, download simulation, quiz, and dashboard
  - Persists installed modules and quiz scores to localStorage

  Author: Generated for project
*/

// -------------------------------
// Module data and quiz questions
// -------------------------------
const MODULES = [
  {
    id: 'physics',
    title: 'Physics Basics',
    desc: 'Fundamental concepts: motion, forces, energy.',
    questions: [
      {q: 'What is Newton\'s First Law about?', opts: ['Energy conservation','Inertia','Action-reaction','Gravity'], a:1},
      {q: 'Unit of force is?', opts: ['Joule','Pascal','Newton','Watt'], a:2},
      {q: 'Which quantity is a vector?', opts: ['Speed','Mass','Displacement','Energy'], a:2}
    ]
  },
  {
    id: 'javascript',
    title: 'JavaScript Fundamentals',
    desc: 'Core programming: variables, functions, DOM.',
    questions: [
      {q: 'Which keyword declares a block-scoped variable?', opts: ['var','let','const','function'], a:1},
      {q: 'What does DOM stand for?', opts: ['Document Object Model','Data Order Model','Display Object Manager','Document Of Methods'], a:0},
      {q: 'Which method selects an element by id?', opts: ['getElementById','queryById','selectId','element.id'], a:0}
    ]
  },
  {
    id: 'brain',
    title: 'Human Brain 101',
    desc: 'Anatomy basics: lobes, neurons, synapses.',
    questions: [
      {q: 'Neurons communicate via?', opts: ['Hormones','Synaptic transmission','Diffusion','Osmosis'], a:1},
      {q: 'Which part is responsible for higher cognition?', opts: ['Cerebellum','Brainstem','Cerebrum','Medulla'], a:2},
      {q: 'Basic functional unit of the brain?', opts: ['Neuron','Glia','Nucleus','Cortex'], a:0}
    ]
  },
  {
    id: 'math',
    title: 'Mathematics Mastery',
    desc: 'Core math concepts for problem solving.',
    questions: [
      {q: 'Derivative represents?', opts: ['Accumulation','Rate of change','Area under curve','Angle'], a:1},
      {q: '2+2*3 equals?', opts: ['12','10','8','6'], a:1},
      {q: 'Pi roughly equals?', opts: ['2.14','3.14','4.13','1.41'], a:1}
    ]
  },
  {
    id: 'space',
    title: 'Space Science',
    desc: 'Planets, stars, galaxies and exploration.',
    questions: [
      {q: 'Which planet is known for rings?', opts: ['Mars','Venus','Saturn','Mercury'], a:2},
      {q: 'Light-year measures?', opts: ['Time','Distance','Mass','Brightness'], a:1},
      {q: 'Our galaxy is called?', opts: ['Andromeda','Milky Way','Triangulum','Whirlpool'], a:1}
    ]
  },
  {
    id: 'ai',
    title: 'Artificial Intelligence Basics',
    desc: 'Core AI terms: learning, models, datasets.',
    questions: [
      {q: 'Supervised learning uses?', opts: ['Labeled data','Unlabeled data','No data','Random data'], a:0},
      {q: 'A model is tuned by?', opts: ['Weights','Colors','Sizes','Fonts'], a:0},
      {q: 'Common loss for classification?', opts: ['MSE','Cross-entropy','Euclidean','Hinge (never used)'], a:1},
      {q: 'AI that mimics human conversation is called?', opts: ['DBMS','Chatbot','Spreadsheet','Compiler'], a:1}
    ]
  }
];

// -------------------------------
// Local storage helpers
// -------------------------------
const LS_KEYS = {
  // migrate from old 'blki_' keys to new 'neurolearn_' keys
  INSTALLED: 'neurolearn_installed_modules',
  SCORES: 'neurolearn_quiz_scores'
};

// --- Migration helper: if old BLKI keys exist, migrate them to NEUROLEARN keys
;(function migrateOldKeys(){
  try{
    const oldInstalled = localStorage.getItem('blki_installed_modules');
    const oldScores = localStorage.getItem('blki_quiz_scores');
    if(oldInstalled && !localStorage.getItem(LS_KEYS.INSTALLED)){
      localStorage.setItem(LS_KEYS.INSTALLED, oldInstalled);
      // optional: remove old key to avoid confusion
      localStorage.removeItem('blki_installed_modules');
    }
    if(oldScores && !localStorage.getItem(LS_KEYS.SCORES)){
      localStorage.setItem(LS_KEYS.SCORES, oldScores);
      localStorage.removeItem('blki_quiz_scores');
    }
  }catch(e){ /* ignore migration errors */ }
})();

// Authentication storage key
LS_KEYS.USER = 'brainUser';

/**
 * Get saved brain user (signup data)
 * returns object {email, password} or null
 */
function getBrainUser(){
  try{ return JSON.parse(localStorage.getItem(LS_KEYS.USER) || 'null'); }catch(e){ return null }
}

/**
 * Save brain user to localStorage
 */
function saveBrainUser(obj){
  localStorage.setItem(LS_KEYS.USER, JSON.stringify({ email: obj.email, password: obj.password }));
}

/**
 * Logout helper (reusable)
 */
function logout(){
  localStorage.removeItem('isLoggedIn');
  // keep user credentials but remove session flag
  window.location.href = 'login.html';
}

// expose logout globally for inline handlers
window.logout = logout;

function getInstalled(){
  try{ return JSON.parse(localStorage.getItem(LS_KEYS.INSTALLED) || '[]'); }catch(e){return []}
}
function addInstalled(id){
  const arr = new Set(getInstalled()); arr.add(id); localStorage.setItem(LS_KEYS.INSTALLED, JSON.stringify([...arr]));
}

function getScores(){
  try{ return JSON.parse(localStorage.getItem(LS_KEYS.SCORES) || '{}'); }catch(e){return {}}
}
function saveScore(moduleId, score, total){
  const scores = getScores(); scores[moduleId] = {score, total, time: Date.now()};
  localStorage.setItem(LS_KEYS.SCORES, JSON.stringify(scores));
}

function findModule(id){ return MODULES.find(m => m.id === id) }

// -------------------------------
// Page initializers
// -------------------------------
document.addEventListener('DOMContentLoaded', ()=>{
  // Home page has .brain element - no JS required beyond nav

  // Connection page
  const startScan = document.getElementById('startScan');
  if(startScan){
    startScan.addEventListener('click', runConnectionSequence);
  }

  // Library page
  const moduleGrid = document.getElementById('moduleGrid');
  if(moduleGrid){ renderLibrary(moduleGrid) }

  // Download page
  if(document.getElementById('progressBar')){ initDownloadPage() }

  // Quiz page
  if(document.getElementById('quizCard')){ initQuizPage() }

  // Dashboard page
  if(document.getElementById('dashboardGrid')){ renderDashboard() }

  // Login page handler
  const loginForm = document.getElementById('loginForm');
  if(loginForm){
    loginForm.addEventListener('submit', (e)=>{
      e.preventDefault();
      const email = (document.getElementById('loginEmail')||{}).value?.trim();
      const password = (document.getElementById('loginPassword')||{}).value || '';
      const msg = document.getElementById('loginMsg');

      const saved = getBrainUser();
      if(!saved){
        // no account
        if(msg) msg.textContent = 'Please sign up first.';
        return;
      }

      if(email === saved.email && password === saved.password){
        // success
        localStorage.setItem('isLoggedIn','true');
        if(msg) msg.textContent = 'Login successful — redirecting...';
        setTimeout(()=>{ window.location.href = 'index.html'; }, 700);
      } else {
        alert('Incorrect credentials');
      }
    });
  }

  // Signup page handler
  const signupForm = document.getElementById('signupForm');
  if(signupForm){
    signupForm.addEventListener('submit', (e)=>{
      e.preventDefault();
      const email = (document.getElementById('signupEmail')||{}).value?.trim();
      const password = (document.getElementById('signupPassword')||{}).value || '';
      const msg = document.getElementById('signupMsg');

      if(!email || !password){ if(msg) msg.textContent = 'Please fill in both fields.'; return; }

      const existing = getBrainUser();
      if(existing){
        // don't overwrite by default — ask user to login
        if(msg) msg.textContent = 'Account already exists. Please login.'; return;
      }

      saveBrainUser({ email, password });
      if(msg) msg.textContent = 'Account created — redirecting to login...';
      setTimeout(()=>{ window.location.href = 'login.html'; }, 900);
    });
  }

});

// -------------------------------
// Connection simulation
// -------------------------------
function runConnectionSequence(){
  const steps = [ 'step1','step2','step3','step4' ];
  let idx = 0;
  steps.forEach(s => document.getElementById(s).classList.remove('active'));

  const toLibrary = document.getElementById('toLibrary');
  if(toLibrary) toLibrary.classList.add('hidden');

  function next(){
    if(idx >= steps.length){
      if(toLibrary){ toLibrary.classList.remove('hidden') }
      return;
    }
    const el = document.getElementById(steps[idx]);
    if(el){ el.classList.add('active') }
    idx++;
    // variable delays to feel dynamic
    setTimeout(next, 900 + Math.random()*700);
  }
  next();
}

// -------------------------------
// Library rendering
// -------------------------------
function renderLibrary(container){
  container.innerHTML = '';
  MODULES.forEach(mod =>{
    const card = document.createElement('div'); card.className = 'card';
    const h3 = document.createElement('h3'); h3.textContent = mod.title;
    const p = document.createElement('p'); p.textContent = mod.desc;
    const actions = document.createElement('div'); actions.className='card-actions';
    const btn = document.createElement('a'); btn.className='btn btn-primary'; btn.textContent='Download to Brain';
    btn.href = `download.html?module=${encodeURIComponent(mod.id)}`;
    actions.appendChild(btn);
    card.appendChild(h3); card.appendChild(p); card.appendChild(actions);
    container.appendChild(card);
  })
}

// -------------------------------
// Download simulation
// -------------------------------
function initDownloadPage(){
  const params = new URLSearchParams(location.search);
  const moduleId = params.get('module');
  const mod = findModule(moduleId) || MODULES[0];

  document.getElementById('dlTitle').textContent = `Installing: ${mod.title}`;
  document.getElementById('dlDesc').textContent = mod.desc;

  const progressFill = document.getElementById('progressFill');
  const progressText = document.getElementById('progressText');
  const quizBtn = document.getElementById('quizBtn');
  quizBtn.href = `quiz.html?module=${encodeURIComponent(mod.id)}`;

  // progress milestones
  const milestones = [ {p:10,txt:'Preparing'}, {p:35,txt:'Mapping Neural Pathways'}, {p:60,txt:'Encoding Knowledge'}, {p:100,txt:'Installed Successfully'} ];

  let pct = 0;
  function setPct(v){ pct = v; progressFill.style.width = `${v}%`; }

  setPct(8);
  progressText.textContent = '10% — Preparing';

  const iv = setInterval(()=>{
    // accelerate when low, slow near finish
    const step = pct < 40 ? (2 + Math.random()*3) : pct < 80 ? (1 + Math.random()*2) : (0.5 + Math.random()*1.2);
    pct = Math.min(100, +(pct+step).toFixed(1));
    setPct(pct);

    // pick milestone text
    let txt = 'Working…';
    for(const m of milestones){ if(pct >= m.p) txt = `${m.p}% — ${m.txt}` }
    progressText.textContent = txt;

    if(pct >= 100){
      clearInterval(iv);
      // finalize
      progressText.textContent = '100% — Installed Successfully';
      addInstalled(mod.id);
      // reveal quiz button
      quizBtn.classList.remove('hidden');
      // small visual flash
      setTimeout(()=>{
        document.querySelector('.download-panel').classList.add('installed');
      },300);
    }
  }, 400);
}

// -------------------------------
// Quiz logic
// -------------------------------
function initQuizPage(){
  const params = new URLSearchParams(location.search);
  const moduleId = params.get('module');
  const mod = findModule(moduleId) || MODULES[0];
  const qTitle = document.getElementById('quizTitle'); qTitle.textContent = `AI Quiz — ${mod.title}`;

  const qText = document.getElementById('qText');
  const qOpts = document.getElementById('qOpts');
  const nextBtn = document.getElementById('nextBtn');
  const resultCard = document.getElementById('resultCard');
  const scoreDisplay = document.getElementById('scoreDisplay');

  const questions = mod.questions.slice();
  let idx = 0; let score = 0; let selected = null;

  function render(){
    const cur = questions[idx];
    qText.textContent = `${idx+1}. ${cur.q}`;
    qOpts.innerHTML = '';
    cur.opts.forEach((o,i)=>{
      const b = document.createElement('div'); b.className='q-opt'; b.textContent = o; b.dataset.index = i;
      if(selected===i) b.classList.add('selected');
      b.addEventListener('click', ()=>{
        selected = i; Array.from(qOpts.children).forEach(c=>c.classList.remove('selected')); b.classList.add('selected');
      });
      qOpts.appendChild(b);
    })
    nextBtn.textContent = (idx < questions.length-1) ? 'Next Question' : 'Finish Quiz';
  }

  nextBtn.addEventListener('click', ()=>{
    if(selected === null){
      // require selection
      nextBtn.classList.add('shake'); setTimeout(()=>nextBtn.classList.remove('shake'),300); return;
    }
    const cur = questions[idx]; if(selected == cur.a) score++;
    // reset selected
    selected = null; idx++;
    if(idx < questions.length){ render(); } else {
      // done
      document.getElementById('quizCard').classList.add('hidden');
      resultCard.classList.remove('hidden');
      scoreDisplay.textContent = `${score} / ${questions.length}`;
      // persist
      saveScore(mod.id, score, questions.length);
    }
  })
  render();
}

// -------------------------------
// Dashboard rendering
// -------------------------------
function renderDashboard(){
  const grid = document.getElementById('dashboardGrid');
  grid.innerHTML = '';
  const installed = getInstalled();
  const scores = getScores();

  // show installed modules (or message)
  if(installed.length === 0){
    const info = document.createElement('div'); info.className='panel'; info.textContent='No modules installed yet. Visit the Library to download knowledge.'; grid.appendChild(info); return;
  }

  installed.forEach(id =>{
    const mod = findModule(id) || {title:id,desc:''};
    const item = document.createElement('div'); item.className='dash-item';
    const ring = document.createElement('div'); ring.className='ring';
    // compute percentage from quiz if available, else 100 by default
    let pct = 100; let scoreText = 'Installed';
    if(scores[id]){ const s = scores[id]; pct = Math.round((s.score/s.total)*100); scoreText = `${s.score} / ${s.total}` }
    ring.style.background = `conic-gradient(var(--accent) ${pct}%, rgba(255,255,255,0.06) ${pct}% )`;
    ring.textContent = `${pct}%`;

    const body = document.createElement('div'); body.className='dash-body';
    const h4 = document.createElement('h4'); h4.textContent = mod.title;
    const small = document.createElement('div'); small.className='small-muted'; small.textContent = `${mod.desc} — ${scoreText}`;
    body.appendChild(h4); body.appendChild(small);

    item.appendChild(ring); item.appendChild(body);
    grid.appendChild(item);
  })
}

// Expose small helpers for debugging (optional)
// expose a namespaced global object for debugging/extension
window.NEUROLEARN = { MODULES, getInstalled, getScores, addInstalled, saveScore };
