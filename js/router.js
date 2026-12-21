/**
 * EcoMedia RADEC - Router & Screen Navigation Module
 * Mengatur pergantian view (Landing, Welcome, Home, Map, Learning Steps, Selesai).
 */

let currentStep = 0;
try {
  const stepKey = (typeof ECO_KEYS !== 'undefined' && ECO_KEYS.currentStep) ? ECO_KEYS.currentStep : 'ecoRadecCurrentStep';
  const savedStep = localStorage.getItem(stepKey);
  if (savedStep !== null) {
    const s = parseInt(savedStep, 10);
    if (Number.isInteger(s) && s >= 0 && s < 6) {
      currentStep = s;
    }
  }
} catch (e) {}

if (typeof window !== 'undefined') {
  window.currentStep = currentStep;
}

function getRouterCompletedSet() {
  if (typeof window !== 'undefined' && window.ecoCompleted && typeof window.ecoCompleted.has === 'function') {
    return window.ecoCompleted;
  }
  if (typeof ecoCompleted !== 'undefined' && ecoCompleted && typeof ecoCompleted.has === 'function') {
    return ecoCompleted;
  }
  return new Set();
}

function hasAllCompletedStages(requiredStages) {
  const completed = getRouterCompletedSet();
  return requiredStages.every(stageIdx => completed.has(stageIdx));
}

function notifyEvaluationStageBlocked() {
  const msg = 'Kamu perlu melalui semua tahapan sebelum masuk ke tahap ini';
  const title = 'Tahap Evaluasi Belum Terbuka';
  const desc = 'Selesaikan seluruh tahapan RADEC (READ sampai CREATE) terlebih dahulu.';
  const noticeFn = (typeof showStageNoticeError === 'function')
    ? showStageNoticeError
    : ((typeof window !== 'undefined' && typeof window.showStageNoticeError === 'function') ? window.showStageNoticeError : null);

  if (noticeFn) {
    noticeFn(msg, title, desc);
  } else if (typeof showLoadingError === 'function') {
    showLoadingError(msg, title);
  } else if (typeof alert === 'function') {
    alert(msg);
  }
}

function finalizePendingReadStage() {
  const finishReadFn = (typeof finishActiveReadSessions === 'function')
    ? finishActiveReadSessions
    : ((typeof window !== 'undefined' && typeof window.finishActiveReadSessions === 'function') ? window.finishActiveReadSessions : null);
  if (finishReadFn) finishReadFn();
}

function goStep(n) {
  if (n >= 0 && n < 5) {
    const guardFn = (typeof guardStageAccess === 'function')
      ? guardStageAccess
      : ((typeof window !== 'undefined' && typeof window.guardStageAccess === 'function') ? window.guardStageAccess : null);
    if (guardFn && !guardFn(n)) {
      return false;
    }
  }
  if (currentStep === 0 && n !== 0) {
    finalizePendingReadStage();
  }
  if (n === 5) {
    showFinish();
    return;
  }
  /* Mode pengecekan produk: semua tahap dapat diakses tanpa syarat pengisian */
  if (n === 0 && typeof loadPertanyaanRead === 'function') {
    setTimeout(loadPertanyaanRead, 0);
  }
  if (n === 0 && typeof loadEcoLens === 'function') {
    setTimeout(loadEcoLens, 0);
  }
  if (n === 1) {
    if (typeof initAnswerStage === 'function') {
      setTimeout(() => initAnswerStage(true), 0);
    } else {
      if (typeof renderAnswerEssay === 'function') setTimeout(renderAnswerEssay, 0);
      if (typeof syncAnswerFromServer === 'function') setTimeout(syncAnswerFromServer, 0);
    }
    if (typeof loadKeterampilanRead === 'function') {
      setTimeout(loadKeterampilanRead, 0);
    }
  }
  if (n === 2 && typeof initRadecDiscuss === 'function') {
    setTimeout(initRadecDiscuss, 0);
  }
  if (n === 3 && typeof initRadecExplain === 'function') {
    setTimeout(initRadecExplain, 0);
  }
  if (n === 4 && typeof loadCreateCreativeIdea === 'function') {
    setTimeout(loadCreateCreativeIdea, 0);
  }

  // Jika siswa melangkah maju ke tahap selanjutnya, tandai tahap sebelumnya sebagai selesai
  if (typeof ecoCompleted !== 'undefined' && n > currentStep && currentStep >= 0 && currentStep < 5) {
    ecoCompleted.add(currentStep);
  }

  const totalSteps = (typeof STEPS !== 'undefined') ? STEPS : 6;
  currentStep = Math.max(0, Math.min(n, totalSteps - 1));
  if (typeof window !== 'undefined') {
    window.currentStep = currentStep;
  }
  try {
    const stepKey = (typeof ECO_KEYS !== 'undefined' && ECO_KEYS.currentStep) ? ECO_KEYS.currentStep : 'ecoRadecCurrentStep';
    localStorage.setItem(stepKey, String(currentStep));
  } catch (e) {}

  document.querySelectorAll('.section').forEach(s => s.classList.remove('show'));
  const sec = document.getElementById('sec-' + currentStep);
  if (sec) {
    sec.classList.add('show');
    sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  document.querySelectorAll('.radec-pill').forEach((p, i) => {
    p.classList.toggle('rp-active', i === currentStep);
  });

  if (typeof buildTracker === 'function') buildTracker();
  if (typeof ecoSaveProgress === 'function') ecoSaveProgress();
  if (typeof ecoOnStep === 'function') ecoOnStep(currentStep);
  if (typeof syncEcoMainNavChrome === 'function') syncEcoMainNavChrome();
}

function showFinish() {
  const completed = getRouterCompletedSet();
  const fromCreate = currentStep === 4 && hasAllCompletedStages([0, 1, 2, 3]);
  const allDone = hasAllCompletedStages([0, 1, 2, 3, 4]);

  if (!fromCreate && !allDone) {
    notifyEvaluationStageBlocked();
    return false;
  }

  if (fromCreate && typeof completed.add === 'function') {
    completed.add(4);
  }

  finalizePendingReadStage();
  currentStep = 5;
  if (typeof window !== 'undefined') {
    window.currentStep = currentStep;
  }
  try {
    const stepKey = (typeof ECO_KEYS !== 'undefined' && ECO_KEYS.currentStep) ? ECO_KEYS.currentStep : 'ecoRadecCurrentStep';
    localStorage.setItem(stepKey, String(currentStep));
  } catch (e) {}
  document.querySelectorAll('.section').forEach(s => s.classList.remove('show'));
  const sec5 = document.getElementById('sec-5');
  if (sec5) sec5.classList.add('show');

  if (typeof ecoSaveProgress === 'function') ecoSaveProgress();
  if (typeof buildTracker === 'function') buildTracker();
  if (typeof ecoOnStep === 'function') ecoOnStep(5);
  if (typeof syncEcoMainNavChrome === 'function') syncEcoMainNavChrome();
  if (typeof finishRenderMedals === 'function') finishRenderMedals();
  else if (typeof window !== 'undefined' && typeof window.finishRenderMedals === 'function') window.finishRenderMedals();
  if (typeof initLearningReportStage === 'function') setTimeout(initLearningReportStage, 0);
  else if (typeof window !== 'undefined' && typeof window.initLearningReportStage === 'function') setTimeout(window.initLearningReportStage, 0);

  if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  return true;
}

function ecoHideLearning() {
  const elements = [
    'ecoLegacyHero',
    'ecoTrackerShell',
    'ecoLearningMain',
    'ecoLegacyFooter',
    'ecoGlobalNav',
    'ecoPersonalGreet',
    'ecoBottomNav'
  ];
  elements.forEach(id => document.getElementById(id)?.classList.add('eco-hidden'));
  if (typeof document !== 'undefined' && document.body) {
    document.body.classList.remove('eco-in-learning');
  }
}

function ecoShowLearning() {
  const elements = [
    'ecoLegacyHero',
    'ecoTrackerShell',
    'ecoLearningMain',
    'ecoLegacyFooter',
    'ecoGlobalNav',
    'ecoPersonalGreet',
    'ecoBottomNav'
  ];
  elements.forEach(id => document.getElementById(id)?.classList.remove('eco-hidden'));
  if (typeof document !== 'undefined' && document.body) {
    document.body.classList.add('eco-in-learning');
  }
  if (typeof syncEcoMainNavChrome === 'function') syncEcoMainNavChrome();
}

const ECO_STAGE_PILL_LABELS = [
  '📖 READ',
  '✏️ ANSWER',
  '💬 DISCUSS',
  '🗣️ EXPLAIN',
  '🎨 CREATE',
  '🏆 EVALUASI'
];

function hasEcoModalOpen() {
  if (typeof document === 'undefined') return false;
  const modalIds = [
    'ecoEditProfileModal',
    'ecoConfirmClassModal',
    'ecoCloseReadModal',
    'ecoTantanganModal',
    'discussGroupModal',
    'explainGroupModal',
    'ecoLoadingOverlay',
    'createImageLightbox'
  ];
  return modalIds.some(id => {
    const el = document.getElementById(id);
    if (!el) return false;
    if (el.classList.contains('active') || el.classList.contains('show')) return true;
    if (id === 'createImageLightbox' && el.style && el.style.display && el.style.display !== 'none') return true;
    return false;
  });
}

function syncEcoMainNavChrome() {
  if (typeof document === 'undefined') return;
  const mainEl = document.getElementById('ecoLearningMain');
  const inLearning = Boolean(mainEl && !mainEl.classList.contains('eco-hidden'));
  const step = Number.isInteger(currentStep) ? currentStep : 0;

  if (document.body) {
    document.body.classList.toggle('eco-in-learning', inLearning);
    document.body.setAttribute('data-stage', String(step));
  }

  const topPill = document.getElementById('ecoTopStagePill');
  if (topPill) {
    topPill.textContent = ECO_STAGE_PILL_LABELS[step] || ECO_STAGE_PILL_LABELS[0];
  }

  const bottomNav = document.getElementById('ecoBottomNav');
  if (bottomNav) {
    bottomNav.classList.toggle('eco-hidden', !inLearning);
    bottomNav.classList.toggle('eco-modal-hide', hasEcoModalOpen());

    const completed = getRouterCompletedSet();
    const checkAllowed = (typeof isStageAllowed === 'function')
      ? isStageAllowed
      : ((typeof window !== 'undefined' && typeof window.isStageAllowed === 'function') ? window.isStageAllowed : null);

    bottomNav.querySelectorAll('.eco-bnav-btn').forEach(btn => {
      const idx = parseInt(btn.getAttribute('data-eco-bnav-step') || '0', 10);
      const isLocked = checkAllowed ? !checkAllowed(idx) : false;
      const isDone = Boolean(completed && completed.has(idx));
      btn.classList.toggle('active', idx === step);
      btn.classList.toggle('done', isDone && !isLocked);
      btn.classList.toggle('locked', isLocked);
      btn.setAttribute('aria-current', idx === step ? 'page' : 'false');
    });
  }
}

if (typeof document !== 'undefined' && typeof MutationObserver !== 'undefined') {
  const initEcoNavChromeObserver = () => {
    syncEcoMainNavChrome();
    const obs = new MutationObserver(() => syncEcoMainNavChrome());
    [
      'ecoLearningMain',
      'ecoEditProfileModal',
      'ecoConfirmClassModal',
      'ecoCloseReadModal',
      'ecoTantanganModal',
      'discussGroupModal',
      'explainGroupModal',
      'ecoLoadingOverlay',
      'createImageLightbox'
    ].forEach(id => {
      const el = document.getElementById(id);
      if (el) obs.observe(el, { attributes: true, attributeFilter: ['class', 'style', 'aria-hidden'] });
    });
  };
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initEcoNavChromeObserver);
  } else {
    initEcoNavChromeObserver();
  }
}

function ecoBackToOpening() {
  flowHideShellScreens();
  ecoHideLearning();
  document.getElementById('ecoHome')?.classList.add('eco-hidden');
  document.getElementById('ecoMap')?.classList.add('eco-hidden');
  document.getElementById('ecoWelcome')?.classList.remove('eco-hidden');
  document.body.classList.remove('eco-locked');
  if (typeof ecoRenderIdentity === 'function') ecoRenderIdentity();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function ecoResetOpening() {
  flowHideShellScreens();
  const welcome = document.getElementById('ecoWelcome');
  if (welcome) welcome.classList.remove('eco-hidden');
  const msg = document.getElementById('ecoFormMsg');
  if (msg) msg.textContent = '';
}

function ecoShowHome() {
  flowHideShellScreens();
  document.body.classList.remove('eco-locked');
  document.getElementById('ecoWelcome')?.classList.add('eco-hidden');
  document.getElementById('ecoMap')?.classList.add('eco-hidden');
  document.getElementById('ecoHome')?.classList.remove('eco-hidden');
  ecoHideLearning();
  if (typeof ecoRenderIdentity === 'function') ecoRenderIdentity();
  if (typeof ecoRenderProgress === 'function') ecoRenderProgress();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderAdventureMap() {
  const container = document.getElementById('ecoAdventurePathList');
  if (!container) return;
  const stages = window.RADEC_ADVENTURE_STAGES || [];
  container.innerHTML = stages.map(s => {
    if (s.isEval) {
      return `
        <div class="eco-path-row eco-path-eval-row" style="--mc:${s.color}">
          <article class="eco-path-card eco-path-eval-card" onclick="${s.action}">
            <span class="stage">${s.tag}</span>
            <h3>${s.title}</h3>
            <p>${s.desc}</p>
            <span class="status eco-eval-status">🌱 Refleksi akhir pembelajaran</span>
            <button>${s.btnText}</button>
          </article>
          <div class="eco-path-node eco-path-eval-node">${s.icon}</div>
        </div>
      `;
    }
    const isLocked = (typeof isStageAllowed === 'function' && !isStageAllowed(s.stage));
    return `
      <div class="eco-path-row" style="--mc:${s.color}">
        <article class="eco-path-card${isLocked ? ' locked' : ''}" data-eco-stage="${s.stage}" onclick="${s.action}">
          <span class="stage">${s.tag}</span>
          <h3>${s.title}</h3>
          <p>${s.desc}</p>
          <span class="status" data-eco-status="${s.stage}">${isLocked ? '🔒 Belum dibuka guru' : '⚪ Belum dimulai'}</span>
          <button>${isLocked ? '🔒 ' : ''}${s.btnText}</button>
        </article>
        <div class="eco-path-node">${s.icon}</div>
      </div>
    `;
  }).join('');

  if (typeof ecoRenderProgress === 'function') {
    ecoRenderProgress();
  }
}

function ecoShowMap() {
  flowHideShellScreens();
  document.body.classList.remove('eco-locked');
  document.getElementById('ecoWelcome')?.classList.add('eco-hidden');
  document.getElementById('ecoHome')?.classList.add('eco-hidden');
  document.getElementById('ecoMap')?.classList.remove('eco-hidden');
  ecoHideLearning();
  if (typeof renderAdventureMap === 'function') renderAdventureMap();
  if (typeof ecoRenderIdentity === 'function') ecoRenderIdentity();
  if (typeof ecoRenderProgress === 'function') ecoRenderProgress();
  const syncAccFn = (typeof syncClassAccessPermissions === 'function')
    ? syncClassAccessPermissions
    : ((typeof window !== 'undefined' && typeof window.syncClassAccessPermissions === 'function') ? window.syncClassAccessPermissions : null);
  if (syncAccFn) {
    syncAccFn().then(() => {
      if (typeof renderAdventureMap === 'function') renderAdventureMap();
      if (typeof ecoRenderProgress === 'function') ecoRenderProgress();
    }).catch(() => {});
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function ecoEnterLearning(step = 0) {
  if (step >= 0 && step < 5) {
    const guardFn = (typeof guardStageAccess === 'function')
      ? guardStageAccess
      : ((typeof window !== 'undefined' && typeof window.guardStageAccess === 'function') ? window.guardStageAccess : null);
    if (guardFn && !guardFn(step)) {
      return false;
    }
  }
  flowHideShellScreens();
  document.body.classList.remove('eco-locked');
  document.getElementById('ecoWelcome')?.classList.add('eco-hidden');
  document.getElementById('ecoHome')?.classList.add('eco-hidden');
  document.getElementById('ecoMap')?.classList.add('eco-hidden');
  ecoShowLearning();
  return goStep(step);
}

function flowHideShellScreens() {
  ['flowLanding', 'flowProfileHelp'].forEach(id => {
    document.getElementById(id)?.classList.add('eco-hidden');
  });
}

function flowHideLegacyPages() {
  document.getElementById('ecoWelcome')?.classList.add('eco-hidden');
  document.getElementById('ecoHome')?.classList.add('eco-hidden');
  document.getElementById('ecoMap')?.classList.add('eco-hidden');
  ecoHideLearning();
}

function flowShowLanding() {
  flowHideShellScreens();
  flowHideLegacyPages();
  const landing = document.getElementById('flowLanding');
  if (landing) landing.classList.remove('eco-hidden');
  document.body.classList.remove('eco-locked');
  window.scrollTo(0, 0);
}

function flowShowStudentMenu() {
  ecoShowHome();
}

function flowOpenEvaluation() {
  if (!hasAllCompletedStages([0, 1, 2, 3, 4])) {
    notifyEvaluationStageBlocked();
    return false;
  }
  flowHideShellScreens();
  document.getElementById('ecoWelcome')?.classList.add('eco-hidden');
  document.getElementById('ecoHome')?.classList.add('eco-hidden');
  document.getElementById('ecoMap')?.classList.add('eco-hidden');
  ecoShowLearning();
  return showFinish();
}

// Global window exposure
if (typeof window !== 'undefined') {
  window.currentStep = currentStep;
  window.goStep = goStep;
  window.showFinish = showFinish;
  window.hasAllCompletedStages = hasAllCompletedStages;
  window.notifyEvaluationStageBlocked = notifyEvaluationStageBlocked;
  window.ecoHideLearning = ecoHideLearning;
  window.ecoShowLearning = ecoShowLearning;
  window.ecoBackToOpening = ecoBackToOpening;
  window.ecoResetOpening = ecoResetOpening;
  window.ecoShowHome = ecoShowHome;
  window.ecoShowMap = ecoShowMap;
  window.ecoEnterLearning = ecoEnterLearning;
  window.flowHideShellScreens = flowHideShellScreens;
  window.flowHideLegacyPages = flowHideLegacyPages;
  window.flowShowLanding = flowShowLanding;
  window.flowShowStudentMenu = flowShowStudentMenu;
  window.flowOpenEvaluation = flowOpenEvaluation;
  window.renderAdventureMap = renderAdventureMap;
  window.syncEcoMainNavChrome = syncEcoMainNavChrome;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    goStep,
    showFinish,
    hasAllCompletedStages,
    notifyEvaluationStageBlocked,
    flowOpenEvaluation,
    ecoShowMap,
    ecoEnterLearning,
    renderAdventureMap
  };
}
