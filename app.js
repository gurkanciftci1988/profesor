import { renderMarkdown } from './markdown.js';
import { composeLocalAnswer, search, KB_STATS, KB_VERSION, isOutOfScope, SCOPE_WARNING, isDetailRequest, offersDetail, parseSpecMentions } from './kb.js';
import { matchCountryTags, countryName, countryStandardIds, countryFreqs, countryCerts } from './countries.js';
import {
  normalizeLang,
  setLanguage,
  setDepartments,
  t,
  applyI18n,
  deptLabel,
  localeFor,
  renderDeptOptions,
  fillLangSelect
} from './i18n.js';
import { renderCertificate, printCertificate } from './cert.js';
import { initOfflineQueue, postOrQueue } from './offline-queue.js';

/* ---------------- sabitler ---------------- */
const LS_CHATS = 'profesor.chats.v1';
const LS_SETTINGS = 'profesor.settings.v1';
const LS_ACTIVE = 'profesor.active.v1';
const LS_DEVICE = 'profesor.device.v1';
const DEVICE_HEADER = 'X-Profesor-Device';
const SESSION_POLL_MS = 10000;
const INTRO_KEY = 'profesor.intro.state';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const ICONS = {
  copy: '<svg viewBox="0 0 24 24" fill="none"><rect x="9" y="9" width="11" height="11" rx="2.5" stroke="currentColor" stroke-width="1.6"/><path d="M15 6.5V5.5A2.5 2.5 0 0 0 12.5 3h-7A2.5 2.5 0 0 0 3 5.5v7A2.5 2.5 0 0 0 5.5 15h1" stroke="currentColor" stroke-width="1.6"/></svg>',
  retry: '<svg viewBox="0 0 24 24" fill="none"><path d="M20 11a8 8 0 1 0-2.3 6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M20 5v6h-6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none"><path d="M4 7h16M9 7V5h6v2M6.5 7l.8 12.2A2 2 0 0 0 9.3 21h5.4a2 2 0 0 0 2-1.8L17.5 7" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none"><path d="M20 12.4c0 4-3.6 7.1-8 7.1-1 0-2-.2-2.9-.5L4 20.5l1.3-3.6A6.7 6.7 0 0 1 4 12.4c0-4 3.6-7.1 8-7.1s8 3.2 8 7.1Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="1.5"/><path d="M12 11v5.5M12 7.6v.9" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  warn: '<svg viewBox="0 0 24 24" fill="none"><path d="M12 4 3 20h18L12 4Z" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M12 10v4.5M12 17.4v.6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>',
  flash: '<svg viewBox="0 0 24 24" fill="none"><path d="M13 3 5 13.5h5L10 21l8-11h-5L13 3Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>'
};

const VOICE = {
  tr: {
    send: ['gönder', 'sor', 'ilet'],
    stop: ['durdur', 'sus', 'iptal'],
    fresh: ['yeni sohbet', 'temizle', 'temizle sohbeti'],
    settings: ['ayarlar', 'ayar', 'ayarları aç']
  },
  en: {
    send: ['send', 'ask', 'submit'],
    stop: ['stop', 'cancel'],
    fresh: ['new chat', 'clear chat', 'new conversation'],
    settings: ['settings', 'open settings']
  }
};

const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const SOP_LINK_STOP = new Set([
  'adim', 'icin', 'veya', 'ancak', 'fakat', 'gibi', 'kadar', 'sonra', 'once', 'daha',
  'cok', 'hangi', 'nedir', 'nasil', 'neden', 'yapilir', 'yapilmasi', 'gerekir', 'gerekli',
  'olmalidir', 'genel', 'prosedur', 'proseduru', 'this', 'that', 'with', 'from', 'have',
  'should', 'which', 'what', 'when', 'where', 'general', 'procedure', 'procedures'
]);


/* ---------------- durum ---------------- */
const els = {
  app: $('.app'),
  sidebar: $('#sidebar'),
  scrim: $('#scrim'),
  chatList: $('#chatList'),
  newChat: $('#newChat'),
  adminLink: $('#adminLink'),
  openSettings: $('#openSettings'),
  hero: $('#hero'),
  messages: $('#messages'),
  scroll: $('#scroll'),
  composerWrap: $('.composer-wrap'),
  viewTabs: $('#viewTabs'),
  station: $('#station'),
  stationKicker: $('#stationKicker'),
  stationGreeting: $('#stationGreeting'),
  stationHeadline: $('#stationHeadline'),
  stationSub: $('#stationSub'),
  stationKpis: $('#stationKpis'),
  stationActions: $('#stationActions'),
  stationWorkCard: $('#stationWorkCard'),
  stationWorkCount: $('#stationWorkCount'),
  stationWorkList: $('#stationWorkList'),
  stationWorkEmpty: $('#stationWorkEmpty'),
  stationStockCard: $('#stationStockCard'),
  stationStockCount: $('#stationStockCount'),
  stationStockStats: $('#stationStockStats'),
  stationStockSearch: $('#stationStockSearch'),
  stationStockFilter: $('#stationStockFilter'),
  stationStockFilterText: $('#stationStockFilterText'),
  stationStockClear: $('#stationStockClear'),
  stationStockRefresh: $('#stationStockRefresh'),
  stationStockList: $('#stationStockList'),
  stationStockEmpty: $('#stationStockEmpty'),
  stationReworkSheet: $('#stationReworkSheet'),
  stationReworkForm: $('#stationReworkForm'),
  stationReworkSub: $('#stationReworkSub'),
  stationReworkNote: $('#stationReworkNote'),
  stationReworkMsg: $('#stationReworkMsg'),
  stationReworkSubmit: $('#stationReworkSubmit'),
  stationReworkClose: $('#stationReworkClose'),
  stationReworkCancel: $('#stationReworkCancel'),
  stationTeamCard: $('#stationTeamCard'),
  stationTeamCount: $('#stationTeamCount'),
  stationTeamList: $('#stationTeamList'),
  stationTeamEmpty: $('#stationTeamEmpty'),
  stationTaskCard: $('#stationTaskCard'),
  stationTaskHeading: $('#stationTaskHeading'),
  stationTaskCount: $('#stationTaskCount'),
  stationTaskList: $('#stationTaskList'),
  stationTaskEmpty: $('#stationTaskEmpty'),
  stationTrainingCard: $('#stationTrainingCard'),
  stationTrainingCount: $('#stationTrainingCount'),
  stationTrainingList: $('#stationTrainingList'),
  stationTrainingEmpty: $('#stationTrainingEmpty'),
  stationCertCard: $('#stationCertCard'),
  stationCertCount: $('#stationCertCount'),
  stationCertList: $('#stationCertList'),
  stationCertEmpty: $('#stationCertEmpty'),
  stationIdeaCard: $('#stationIdeaCard'),
  stationIdeaCount: $('#stationIdeaCount'),
  stationIdeaList: $('#stationIdeaList'),
  stationIdeaEmpty: $('#stationIdeaEmpty'),
  stationNearCard: $('#stationNearCard'),
  stationNearCount: $('#stationNearCount'),
  stationNearList: $('#stationNearList'),
  stationNearEmpty: $('#stationNearEmpty'),
  composer: $('#composer'),
  input: $('#input'),
  sendBtn: $('#sendBtn'),
  scrollBottom: $('#scrollBottom'),
  keyStatus: $('#keyStatus'),
  keyStatusText: $('#keyStatusText'),
  settings: $('#settings'),
  settingsClose: $('#settingsClose'),
  langSelect: $('#langSelect'),
  showSources: $('#showSources'),
  toast: $('#toast'),
  intro: $('#intro'),
  introStart: $('#introStart'),
  introOpen: $('#introOpen'),
  introScene: $('#introScene'),
  introCards: $('#introCards'),
  profileBtn: $('#profileBtn'),
  profileName: $('#profileName'),
  profileDept: $('#profileDept'),
  profileInitial: $('#profileInitial'),
  who: $('#who'),
  whoForm: $('#whoForm'),
  whoTitle: $('#whoTitle'),
  whoSub: $('#whoSub'),
  whoSkip: $('#whoSkip'),
  whoClose: $('#whoClose'),
  whoSave: $('#whoSave'),
  whoLang: $('#whoLang'),
  staffFirst: $('#staffFirst'),
  staffLast: $('#staffLast'),
  staffDept: $('#staffDept'),
  whoDeptNote: $('#whoDeptNote'),
  gate: $('#gate'),
  gateTitle: $('#gateTitle'),
  gateText: $('#gateText'),
  gateFine: $('#gateFine'),
  gateRetry: $('#gateRetry'),
  gateEdit: $('#gateEdit'),
  gateLogin: $('#gateLogin'),
  gateRegister: $('#gateRegister'),
  gateLogout: $('#gateLogout'),
  logoutBtn: $('#logoutBtn'),
  login: $('#login'),
  loginForm: $('#loginForm'),
  loginUser: $('#loginUser'),
  loginPass: $('#loginPass'),
  loginSubmit: $('#loginSubmit'),
  loginClose: $('#loginClose'),
  loginCancel: $('#loginCancel'),
  loginToRegister: $('#loginToRegister'),
  pw: $('#pw'),
  pwForm: $('#pwForm'),
  pwCurrent: $('#pwCurrent'),
  pwNew: $('#pwNew'),
  pwConfirm: $('#pwConfirm'),
  pwSubmit: $('#pwSubmit'),
  pwClose: $('#pwClose'),
  pwCancel: $('#pwCancel'),
  whoPassword: $('#whoPassword'),
  whoLogout: $('#whoLogout'),
  whoCredUser: $('#whoCredUser'),
  whoCredPass: $('#whoCredPass'),
  whoPassNote: $('#whoPassNote'),
  staffUser: $('#staffUser'),
  staffPass: $('#staffPass'),
  staffPass2: $('#staffPass2'),
  quickReply: $('#quickReply'),
  detailYes: $('#detailYes'),
  detailNo: $('#detailNo'),
  workBtn: $('#workBtn'),
  bellBtn: $('#bellBtn'),
  bellDot: $('#bellDot'),
  duty: $('#duty'),
  dutyText: $('#dutyText'),
  dutyOpen: $('#dutyOpen'),
  bell: $('#bell'),
  bellClose: $('#bellClose'),
  bellList: $('#bellList'),
  bellEmpty: $('#bellEmpty'),
  bellRead: $('#bellRead'),
  work: $('#work'),
  workClose: $('#workClose'),
  workBlock: $('#workBlock'),
  workBlockClose: $('#workBlockClose'),
  workBlockRoute: $('#workBlockRoute'),
  workBlockBody: $('#workBlockBody'),
  workBlockStage: $('#workBlockStage'),
  workTabNc: $('[data-work-tab="nc"]'),
  ncCategory: $('#ncCategory'),
  ncTitle: $('#ncTitle'),
  ncRouteHint: $('#ncRouteHint'),
  ncDesign: $('#ncDesign'),
  ncSerial: $('#ncSerial'),
  ncSubassembly: $('#ncSubassembly'),
  ncTestType: $('#ncTestType'),
  ncMaterialBlock: $('#ncMaterialBlock'),
  ncSupplier: $('#ncSupplier'),
  ncLot: $('#ncLot'),
  ncComponentBlock: $('#ncComponentBlock'),
  ncComponent: $('#ncComponent'),
  ncComponentLot: $('#ncComponentLot'),
  ncProcessBlock: $('#ncProcessBlock'),
  ncTechnical: $('#ncTechnical'),
  ncRoot: $('#ncRoot'),
  ncSuggestion: $('#ncSuggestion'),
  ncPrecheck: $('#ncPrecheck'),
  ncPrecheckList: $('#ncPrecheckList'),
  ncPrecheckDone: $('#ncPrecheckDone'),
  ncPrecheckSkip: $('#ncPrecheckSkip'),
  ncPrecheckStatus: $('#ncPrecheckStatus'),
  ncPrecheckReopen: $('#ncPrecheckReopen'),
  ncDesc: $('#ncDesc'),
  ncMemory: $('#ncMemory'),
  ncMemoryTitle: $('#ncMemoryTitle'),
  ncMemorySub: $('#ncMemorySub'),
  ncMemoryClose: $('#ncMemoryClose'),
  ncMemoryAlert: $('#ncMemoryAlert'),
  ncMemoryWhy: $('#ncMemoryWhy'),
  ncMemoryWhyTitle: $('#ncMemoryWhyTitle'),
  ncMemoryWhyList: $('#ncMemoryWhyList'),
  ncMemoryHistory: $('#ncMemoryHistory'),
  ncMemoryHistoryMeta: $('#ncMemoryHistoryMeta'),
  ncMemoryEmpty: $('#ncMemoryEmpty'),
  ncMemoryAsk: $('#ncMemoryAsk'),
  ncMemoryList: $('#ncMemoryList'),
  ncPhoto: $('#ncPhoto'),
  ncPhotoBtn: $('#ncPhotoBtn'),
  ncPreview: $('#ncPreview'),
  ncThumb: $('#ncThumb'),
  ncPhotoRemove: $('#ncPhotoRemove'),
  ncMsg: $('#ncMsg'),
  ncSubmit: $('#ncSubmit'),
  nearTitle: $('#nearTitle'),
  nearLocation: $('#nearLocation'),
  nearHazard: $('#nearHazard'),
  nearAnonymous: $('#nearAnonymous'),
  nearDesc: $('#nearDesc'),
  nearPhoto: $('#nearPhoto'),
  nearPhotoBtn: $('#nearPhotoBtn'),
  nearPreview: $('#nearPreview'),
  nearThumb: $('#nearThumb'),
  nearPhotoRemove: $('#nearPhotoRemove'),
  nearPhotoOpen: $('#nearPhotoOpen'),
  nearPhotoState: $('#nearPhotoState'),
  nearEventType: $('#nearEventType'),
  nearEventAt: $('#nearEventAt'),
  nearArea: $('#nearArea'),
  nearActivity: $('#nearActivity'),
  nearEnergy: $('#nearEnergy'),
  nearEquipment: $('#nearEquipment'),
  nearPersons: $('#nearPersons'),
  nearConsequence: $('#nearConsequence'),
  nearPpe: $('#nearPpe'),
  nearSeverity: $('#nearSeverity'),
  nearLikelihood: $('#nearLikelihood'),
  nearRiskOut: $('#nearRiskOut'),
  nearImmediate: $('#nearImmediate'),
  nearWitnesses: $('#nearWitnesses'),
  nearSuggestion: $('#nearSuggestion'),
  nearMsg: $('#nearMsg'),
  nearSubmit: $('#nearSubmit'),
  ideaTitle: $('#ideaTitle'),
  ideaBody: $('#ideaBody'),
  ideaMsg: $('#ideaMsg'),
  ideaSubmit: $('#ideaSubmit'),
  ideaMine: $('#ideaMine'),
  ideaMineEmpty: $('#ideaMineEmpty'),
  taskListView: $('#taskListView'),
  taskDetail: $('#taskDetail'),
  taskList: $('#taskList'),
  taskEmpty: $('#taskEmpty'),
  taskTitle: $('#taskTitle'),
  taskTags: $('#taskTags'),
  taskMeta: $('#taskMeta'),
  taskDesc: $('#taskDesc'),
  taskPhotoWrap: $('#taskPhotoWrap'),
  taskPhoto: $('#taskPhoto'),
  taskPhotoOpen: $('#taskPhotoOpen'),
  taskBack: $('#taskBack'),
  taskNcOpen: $('#taskNcOpen'),
  taskNcForm: $('#taskNcForm'),
  taskNearForm: $('#taskNearForm'),
  taskSupplier: $('#taskSupplier'),
  taskLot: $('#taskLot'),
  taskRoot: $('#taskRoot'),
  taskActionType: $('#taskActionType'),
  taskActionNote: $('#taskActionNote'),
  taskRpnS: $('#taskRpnS'),
  taskRpnO: $('#taskRpnO'),
  taskRpnD: $('#taskRpnD'),
  taskRpnValue: $('#taskRpnValue'),
  taskRpnNote: $('#taskRpnNote'),
  taskRpnSuggest: $('#taskRpnSuggest'),
  taskPhotoTags: $('#taskPhotoTags'),
  taskMemory: $('#taskMemory'),
  taskMemoryYes: $('#taskMemoryYes'),
  taskMemoryNo: $('#taskMemoryNo'),
  taskMemoryList: $('#taskMemoryList'),
  taskTransfer: $('#taskTransfer'),
  taskTransferStaff: $('#taskTransferStaff'),
  taskTransferNote: $('#taskTransferNote'),
  taskTransferBtn: $('#taskTransferBtn'),
  taskTransferMsg: $('#taskTransferMsg'),
  taskCloseHint: $('#taskCloseHint'),
  taskNoteForm: $('#taskNoteForm'),
  taskReviewNote: $('#taskReviewNote'),
  taskNoteSave: $('#taskNoteSave'),
  taskNoteMsg: $('#taskNoteMsg'),
  taskRisk: $('#taskRisk'),
  taskActionDue: $('#taskActionDue'),
  taskRiskNote: $('#taskRiskNote'),
  taskCorrective: $('#taskCorrective'),
  taskCloseRow: $('#taskCloseRow'),
  taskClose: $('#taskClose'),
  taskMsg: $('#taskMsg'),
  taskSave: $('#taskSave'),
  taskHistory: $('#taskHistory'),
  photoView: $('#photoView'),
  photoViewImg: $('#photoViewImg'),
  photoViewClose: $('#photoViewClose'),
  photoViewFit: $('#photoViewFit'),
  photoViewSize: $('#photoViewSize'),
  training: $('#training'),
  trainingClose: $('#trainingClose'),
  trainingSub: $('#trainingSub'),
  trainingBody: $('#trainingBody'),
  trainingExam: $('#trainingExam'),
  trainingMsg: $('#trainingMsg'),
  trainingStart: $('#trainingStart'),
  trainingBack: $('#trainingBack'),
  whoCompSection: $('#whoCompSection'),
  whoCompList: $('#whoCompList'),
  whoCompEmpty: $('#whoCompEmpty'),
  whoProgSection: $('#whoProgSection'),
  whoProgFilter: $('#whoProgFilter'),
  whoProgList: $('#whoProgList'),
  whoProgEmpty: $('#whoProgEmpty'),
  whoProgCerts: $('#whoProgCerts'),
  whoProgCertList: $('#whoProgCertList'),
  certificate: $('#certificate'),
  certView: $('#certView'),
  certMeta: $('#certMeta'),
  certMsg: $('#certMsg'),
  certClose: $('#certClose'),
  certDone: $('#certDone'),
  certPrintBtn: $('#certPrintBtn'),
  openSops: $('#openSops'),
  sopSheet: $('#sopSheet'),
  sopSheetClose: $('#sopSheetClose'),
  sopSheetUnit: $('#sopSheetUnit'),
  sopSheetSearch: $('#sopSheetSearch'),
  sopSheetList: $('#sopSheetList'),
  sopSheetEmpty: $('#sopSheetEmpty'),
  sopReader: $('#sopReader'),
  sopReaderMeta: $('#sopReaderMeta'),
  sopReaderTitle: $('#sopReaderTitle'),
  sopReaderUnit: $('#sopReaderUnit'),
  sopReaderSummary: $('#sopReaderSummary'),
  sopReaderTags: $('#sopReaderTags'),
  sopReaderSteps: $('#sopReaderSteps'),
  sopReaderNotesWrap: $('#sopReaderNotesWrap'),
  sopReaderNotes: $('#sopReaderNotes'),
  sopReaderClose: $('#sopReaderClose'),
  sopReaderDone: $('#sopReaderDone'),
  sopReaderPrint: $('#sopReaderPrint'),
  sopPrint: $('#sopPrint')
};

let chats = [];
let activeId = null;
let settings = { showSources: true };
let uiLang = 'tr';
let live = null;
let isStreaming = false;
let staff = null;
let device = '';
let access = 'checking';
let sessionTimer = null;
let identityMode = 'register';
let sopLibrary = { items: [], department: '' };
const sopCache = new Map();
let sopQuery = '';
let currentSop = null;
let work = { trainings: [], pendingTrainings: [], notices: [], ideas: [], tasks: [], competencies: [], certificates: [], nextDue: 0 };
let mainView = 'chat';
let station = null;
let stationLoading = false;
let stationSeq = 0;
let stationStock = null;
let stationStockLoading = false;
let stationStockSeq = 0;
let stationStockState = '';
let stationStockQuery = '';
let stationReworkPart = null;
let certProgFilter = 'all';
let workTimer = null;
let ncImage = null;
let nearImage = null;
let nearPhotoRef = '';
let nearPhotoInfo = null;
let nearEventType = 'near_miss';
let currentTraining = null;
let currentCertificate = null;
let currentTrainingDone = false;
let trainingExam = null;
let trainingExamResult = null;
let trainingTimer = null;
let trainingBottomReached = false;
let trainingMode = 'content';
let trainingReadBase = 0;
let trainingReadAt = 0;

const PERSON_ICON =
  '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="8.4" r="3.4" stroke="currentColor" stroke-width="1.6"/><path d="M5.4 19.4c.7-3.2 3.4-5 6.6-5s5.9 1.8 6.6 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';

/* ---------------- depolama ---------------- */
function loadStorage() {
  try {
    chats = JSON.parse(localStorage.getItem(LS_CHATS) || '[]');
    if (!Array.isArray(chats)) chats = [];
  } catch {
    chats = [];
  }
  try {
    const s = JSON.parse(localStorage.getItem(LS_SETTINGS) || '{}');
    settings = { ...settings, ...s };
    let migrated = false;
    for (const key of ['apiKey', 'model', 'useGrounding']) {
      if (key in settings) {
        delete settings[key];
        migrated = true;
      }
    }
    if (migrated) saveSettings();
  } catch {}
  uiLang = settings.lang ? normalizeLang(settings.lang) : guessLang();
  activeId = localStorage.getItem(LS_ACTIVE) || null;
  if (activeId && !chats.some((c) => c.id === activeId)) activeId = null;
  device = localStorage.getItem(LS_DEVICE) || '';
  if (!device) {
    device = uid();
    try {
      localStorage.setItem(LS_DEVICE, device);
    } catch {}
  }
}

function saveChats() {
  const recent = chats.slice(0, 80);
  try {
    localStorage.setItem(LS_CHATS, JSON.stringify(recent));
  } catch {
    const slim = recent.map((chat) => ({
      ...chat,
      messages: chat.messages.map(({ imageThumb, ...rest }) => rest)
    }));
    try {
      localStorage.setItem(LS_CHATS, JSON.stringify(slim));
    } catch {}
  }
}

function saveSettings() {
  try {
    localStorage.setItem(LS_SETTINGS, JSON.stringify(settings));
  } catch {}
}

function saveActive() {
  try {
    if (activeId) localStorage.setItem(LS_ACTIVE, activeId);
    else localStorage.removeItem(LS_ACTIVE);
  } catch {}
}

/* ---------------- dil ---------------- */
function guessLang() {
  const list = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || 'tr'];
  for (const tag of list) {
    const code = String(tag).toLowerCase().slice(0, 2);
    if (['tr', 'en'].includes(code)) return code;
  }
  return 'tr';
}

function applyLanguage(lang, { persist = true } = {}) {
  uiLang = setLanguage(lang);
  if (persist) {
    settings.lang = uiLang;
    saveSettings();
  }
  applyI18n(uiLang, document);
  document.title = t('app.docTitle', uiLang);
  fillLangSelect(els.langSelect, uiLang);
  fillLangSelect(els.whoLang, uiLang);

  const dept = els.staffDept.value;
  renderDeptOptions(els.staffDept, { placeholder: t('app.who.pick', uiLang), lang: uiLang });
  if (dept) els.staffDept.value = dept;

  refreshSettingsUI();
  refreshProfile();
  renderChatList();
  renderDuty();
  renderBell();
  renderIdeas();
  if (els.work.open) {
    renderNcInsight();
    renderNcPrecheck();
  }
  if (els.training.open && currentTraining) paintTraining();
  if (!isStreaming) renderConversation({ scrollToBottom: false });
  if (!els.gate.hidden && ['checking', 'none', 'pending', 'blocked', 'offline'].includes(access)) {
    showGate(access);
  }
  if (els.who.open) syncIdentityCopy();
  if (els.who.open) renderWhoCompetencies();
  if (els.who.open) renderWhoCertProgram();
  if (els.certificate.open && currentCertificate) {
    renderCertificate(els.certView, currentCertificate, uiLang);
    els.certMeta.textContent = `${currentCertificate.serial} · ${fmtDay(currentCertificate.issuedAt)}`;
  }
  renderSopsList();
  if (els.sopReader.open && currentSop) paintSopReader(currentSop);
  if (mainView === 'station' && access === 'active') {
    if (station) renderStation();
    else loadStation();
  }
}

/* ---------------- üyelik / oturum ---------------- */
function refreshProfile() {
  const empty = !staff;
  els.logoutBtn.hidden = empty;
  els.workBtn.hidden = empty || access !== 'active';
  els.bellBtn.hidden = empty || access !== 'active';
  els.adminLink.hidden = !(access === 'active' && ['unit_admin', 'admin'].includes(staff?.role));
  els.openSops.hidden = empty || access !== 'active';
  const canStation = !empty && access === 'active';
  if (els.viewTabs) els.viewTabs.hidden = !canStation;
  if (!canStation) mainView = 'chat';
  paintMainView();
  els.profileBtn.classList.toggle('is-empty', empty);
  els.profileName.textContent = empty ? t('app.profileRequired') : staff.name;
  els.profileDept.textContent = empty
    ? t('app.profilePrompt')
    : `${deptLabel(staff.department)}${access === 'pending' ? t('app.pendingSuffix') : ''}`;
  if (empty) {
    els.profileInitial.innerHTML = PERSON_ICON;
  } else {
    els.profileInitial.textContent = (staff.name.trim()[0] || '?').toLocaleUpperCase(localeFor(uiLang));
  }
}

function showGate(kind) {
  els.gate.hidden = false;
  els.gateRetry.hidden = false;
  els.gateEdit.hidden = true;
  els.gateLogin.hidden = true;
  els.gateRegister.hidden = true;
  els.gateLogout.hidden = true;
  els.gateRetry.textContent = t('app.gate.retry');

  if (kind === 'checking') {
    els.gateTitle.textContent = t('app.gate.checkingTitle');
    els.gateText.textContent = t('app.gate.checkingText');
    els.gateFine.textContent = t('app.gate.checkingFine');
    els.gateRetry.hidden = true;
  } else if (kind === 'none') {
    els.gateTitle.textContent = t('app.gate.noneTitle');
    els.gateText.textContent = t('app.gate.noneText');
    els.gateFine.textContent = t('app.gate.noneFine');
    els.gateRetry.hidden = true;
    els.gateLogin.hidden = false;
    els.gateRegister.hidden = false;
  } else if (kind === 'pending') {
    els.gateTitle.textContent = t('app.gate.pendingTitle');
    const who = staff ? `${staff.name} · ${deptLabel(staff.department)}` : t('app.gate.requestLabel');
    els.gateText.textContent = t('app.gate.pendingText', uiLang, { who });
    els.gateFine.textContent = t('app.gate.pendingFine');
    els.gateRetry.textContent = t('app.gate.refresh');
    els.gateEdit.hidden = false;
    els.gateLogout.hidden = false;
  } else if (kind === 'blocked') {
    els.gateTitle.textContent = t('app.gate.blockedTitle');
    els.gateText.textContent = t('app.gate.blockedText');
    els.gateFine.textContent = t('app.gate.blockedFine');
    els.gateRetry.hidden = true;
    els.gateLogout.hidden = false;
  } else {
    els.gateTitle.textContent = t('app.gate.offlineTitle');
    els.gateText.textContent = t('app.gate.offlineText');
    els.gateFine.textContent = t('app.gate.offlineFine');
  }
}

function hideGate() {
  els.gate.hidden = true;
}

function startSessionPoll() {
  stopSessionPoll();
  sessionTimer = setInterval(() => checkSession({ silent: true }), SESSION_POLL_MS);
}

function stopSessionPoll() {
  if (sessionTimer) clearInterval(sessionTimer);
  sessionTimer = null;
}

async function checkSession({ silent = false } = {}) {
  if (!silent) showGate('checking');
  try {
    const res = await fetch('/api/session', {
      headers: { [DEVICE_HEADER]: device },
      cache: 'no-store'
    });
    if (!res.ok) throw new Error('session');
    const data = await res.json();
    staff = data.staff || null;
    if (staff?.language && !settings.lang && data.status !== 'none' && normalizeLang(staff.language) !== uiLang) {
      applyLanguage(staff.language, { persist: false });
    }

    if (data.status === 'active') {
      access = 'active';
      hideGate();
      stopSessionPoll();
      refreshProfile();
      loadSops();
      startWorkPoll();
      if (introState() === 'pending') setTimeout(openIntro, 320);
    } else if (data.status === 'pending') {
      access = 'pending';
      refreshProfile();
      showGate('pending');
      startSessionPoll();
    } else if (data.status === 'blocked') {
      access = 'blocked';
      refreshProfile();
      showGate('blocked');
      stopSessionPoll();
    } else {
      access = 'none';
      staff = null;
      refreshProfile();
      showGate('none');
      stopSessionPoll();
    }
    refreshSettingsUI();
    if (access !== 'active') {
      stopWorkPoll();
      renderDuty();
    }
    return access;
  } catch {
    if (access !== 'active') {
      access = 'offline';
      showGate('offline');
      stopSessionPoll();
      stopWorkPoll();
      renderDuty();
    }
    return access;
  }
}

function syncIdentityCopy() {
  const editing = identityMode === 'edit';
  els.whoTitle.textContent = editing ? t('app.who.editTitle') : t('app.who.registerTitle');
  els.whoSub.textContent = editing ? t('app.who.editSub') : t('app.who.registerSub');
  els.whoSave.textContent = editing ? t('app.who.save') : t('app.who.submit');
}

function openIdentity(mode = 'register') {
  identityMode = mode;
  const editing = mode === 'edit';
  syncIdentityCopy();
  els.whoCredUser.hidden = editing;
  els.whoCredPass.hidden = editing;
  els.whoPassNote.hidden = editing;
  els.whoPassword.hidden = !staff;
  els.whoLogout.hidden = !staff;
  els.staffUser.value = '';
  els.staffPass.value = '';
  els.staffPass2.value = '';
  els.staffFirst.value = staff?.firstName || '';
  els.staffLast.value = staff?.lastName || '';
  if (!els.staffFirst.value && staff?.name) {
    const parts = staff.name.trim().split(/\s+/);
    els.staffFirst.value = parts.shift() || '';
    els.staffLast.value = parts.join(' ');
  }
  els.staffDept.value = staff?.department || '';
  const deptLocked = editing && access === 'active';
  els.staffDept.disabled = deptLocked;
  els.whoDeptNote.hidden = !deptLocked;
  if (deptLocked) els.staffDept.setAttribute('aria-describedby', 'whoDeptNote');
  else els.staffDept.removeAttribute('aria-describedby');
  els.whoLang.value = normalizeLang(staff?.language || uiLang);
  renderWhoCompetencies();
  renderWhoCertProgram();
  if (typeof els.who.showModal === 'function') els.who.showModal();
  else els.who.setAttribute('open', '');
  setTimeout(() => els.staffFirst.focus({ preventScroll: true }), 80);
}

function closeIdentity() {
  if (typeof els.who.close === 'function') els.who.close();
  else els.who.removeAttribute('open');
}

async function saveIdentity(event) {
  event.preventDefault();
  const firstName = els.staffFirst.value.replace(/\s+/g, ' ').trim();
  const lastName = els.staffLast.value.replace(/\s+/g, ' ').trim();
  const department =
    identityMode === 'edit' && access === 'active'
      ? staff?.department || els.staffDept.value
      : els.staffDept.value;
  const language = normalizeLang(els.whoLang.value);
  const registering = identityMode !== 'edit';
  const username = els.staffUser.value.trim().toLowerCase();
  const password = els.staffPass.value;
  if (firstName.length < 2) {
    toast(t('app.toast.nameRequired'));
    els.staffFirst.focus();
    return;
  }
  if (lastName.length < 2) {
    toast(t('app.toast.lastRequired'));
    els.staffLast.focus();
    return;
  }
  if (!department) {
    toast(t('app.toast.deptRequired'));
    els.staffDept.focus();
    return;
  }
  if (registering) {
    if (username.length < 3) {
      toast(t('app.who.usernameRequired'));
      els.staffUser.focus();
      return;
    }
    if (password.length < 8) {
      toast(t('app.who.passwordRequired'));
      els.staffPass.focus();
      return;
    }
    if (password !== els.staffPass2.value) {
      toast(t('app.who.passwordMismatch'));
      els.staffPass2.focus();
      return;
    }
  }

  const path = registering ? '/api/register' : '/api/profile';
  const body = registering
    ? { firstName, lastName, department, language, username, password }
    : { firstName, lastName, department, language };
  const previous = els.whoSave.textContent;
  els.whoSave.disabled = true;
  els.whoSave.textContent = t('app.who.sending');
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', [DEVICE_HEADER]: device },
      body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || t('app.toast.requestFailed', uiLang, { status: res.status }));
    }

    staff = data.staff || staff;
    access = data.status || access;
    closeIdentity();
    if (normalizeLang(language) !== uiLang) applyLanguage(language);
    refreshProfile();

    if (access === 'active') {
      hideGate();
      stopSessionPoll();
      toast(registering ? t('app.toast.welcome') : t('app.toast.updated'));
      els.input.focus({ preventScroll: true });
    } else {
      showGate(access === 'blocked' ? 'blocked' : 'pending');
      if (access === 'pending') startSessionPoll();
      toast(
        registering
          ? t('app.toast.sent')
          : t('app.toast.updatedPending')
      );
    }
  } catch (err) {
    toast(err.message || t('app.toast.saveFailed'));
  } finally {
    els.whoSave.disabled = false;
    els.whoSave.textContent = previous;
  }
}

function openDialog(dialog) {
  if (!dialog) return;
  if (typeof dialog.showModal === 'function') dialog.showModal();
  else dialog.setAttribute('open', '');
}

function closeDialog(dialog) {
  if (!dialog) return;
  if (typeof dialog.close === 'function') dialog.close();
  else dialog.removeAttribute('open');
}

function introState() {
  try {
    return sessionStorage.getItem(INTRO_KEY) || '';
  } catch {
    return '';
  }
}

function setIntroState(value) {
  try {
    sessionStorage.setItem(INTRO_KEY, value);
  } catch {}
}

function clearIntroState() {
  try {
    sessionStorage.removeItem(INTRO_KEY);
  } catch {}
}

let introReturnFocus = null;
let introTimers = [];
let introCloseTimer = 0;
let introClosing = false;

const INTRO_FIRST_CARD_MS = 7600;
const INTRO_CARD_MS = 1700;

function introCards() {
  return els.introCards ? Array.from(els.introCards.children) : [];
}

function introMotionOff() {
  return !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function stopIntroSequence() {
  introTimers.forEach((timer) => clearTimeout(timer));
  introTimers = [];
}

function resetIntroCards() {
  introCards().forEach((card) => {
    card.classList.remove('is-in', 'is-new');
    card.style.setProperty('--cd', '0s');
    card.style.removeProperty('--fx');
    card.style.removeProperty('--fy');
  });
}

function aimIntroCards() {
  const scene = els.introScene;
  if (!scene) return;
  const rect = scene.getBoundingClientRect();
  const tankX = rect.left + rect.width * 0.5;
  const tankY = rect.top + rect.height * 0.58;
  const cards = introCards();
  cards.forEach((card) => {
    card.style.setProperty('--fx', '0px');
    card.style.setProperty('--fy', '0px');
  });
  cards.forEach((card) => {
    const box = card.getBoundingClientRect();
    card.style.setProperty('--fx', `${Math.round(tankX - (box.left + box.width / 2))}px`);
    card.style.setProperty('--fy', `${Math.round(tankY - (box.top + box.height / 2))}px`);
  });
}

function revealIntroCard(cards, index) {
  const card = cards[index];
  if (!card || !card.isConnected) return;
  cards.forEach((item) => item.classList.remove('is-new'));
  card.style.setProperty('--cd', '0s');
  card.classList.add('is-in', 'is-new');
  introTimers.push(setTimeout(() => card.classList.remove('is-new'), 1500));
}

function startIntroSequence() {
  stopIntroSequence();
  resetIntroCards();
  aimIntroCards();
  const cards = introCards();
  if (!cards.length) return;
  if (introMotionOff()) {
    cards.forEach((card) => card.classList.add('is-in'));
    return;
  }
  cards.forEach((_, index) => {
    introTimers.push(
      setTimeout(() => revealIntroCard(cards, index), INTRO_FIRST_CARD_MS + index * INTRO_CARD_MS),
    );
  });
}

function finishIntro() {
  clearTimeout(introCloseTimer);
  introCloseTimer = 0;
  introClosing = false;
  if (!els.intro) return;
  els.intro.hidden = true;
  els.intro.classList.remove('is-open', 'is-closing', 'is-fading');
  if (els.introStart) els.introStart.disabled = false;
  resetIntroCards();
  document.documentElement.classList.remove('has-intro');
  setIntroState('done');
  const back = introReturnFocus;
  introReturnFocus = null;
  if (back && back !== document.body && document.contains(back) && back.focus) {
    back.focus({ preventScroll: true });
  } else if (access === 'active' && els.input) {
    els.input.focus({ preventScroll: true });
  }
}

function openIntro() {
  if (!els.intro || !els.intro.hidden || access !== 'active') return false;
  introReturnFocus = document.activeElement;
  introClosing = false;
  clearTimeout(introCloseTimer);
  introCloseTimer = 0;
  els.intro.classList.remove('is-open', 'is-closing', 'is-fading');
  els.intro.hidden = false;
  document.documentElement.classList.add('has-intro');
  if (els.introStart) els.introStart.disabled = false;
  startIntroSequence();
  void els.intro.offsetWidth;
  els.intro.classList.add('is-open');
  setTimeout(() => els.introStart?.focus({ preventScroll: true }), 60);
  return true;
}

function closeIntro() {
  if (!els.intro || els.intro.hidden || introClosing) return;
  introClosing = true;
  stopIntroSequence();
  if (els.introStart) els.introStart.disabled = true;
  const cards = introCards();
  const visible = cards.filter((card) => card.classList.contains('is-in'));
  els.intro.classList.add('is-closing');
  els.intro.classList.remove('is-open');
  const step = introMotionOff() ? 0 : 85;
  visible
    .slice()
    .reverse()
    .forEach((card, index) => {
      card.classList.remove('is-new');
      card.style.setProperty('--cd', `${index * step}ms`);
      card.classList.remove('is-in');
    });
  const motionOff = introMotionOff();
  introCloseTimer = setTimeout(
    () => {
      els.intro.classList.add('is-fading');
      introCloseTimer = setTimeout(finishIntro, motionOff ? 60 : 360);
    },
    motionOff ? 120 : 3600,
  );
}

function trapIntroFocus(event) {
  const items = Array.from(els.intro.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])'))
    .filter((node) => !node.disabled && node.offsetParent !== null);
  if (!items.length) return;
  const first = items[0];
  const last = items[items.length - 1];
  if (!items.includes(document.activeElement)) {
    event.preventDefault();
    first.focus();
    return;
  }
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function openLogin() {
  els.loginPass.value = '';
  els.loginUser.value = staff?.username || '';
  openDialog(els.login);
  setTimeout(() => {
    (els.loginUser.value ? els.loginPass : els.loginUser).focus({ preventScroll: true });
  }, 80);
}

async function submitLogin(event) {
  event.preventDefault();
  const username = els.loginUser.value.trim().toLowerCase();
  const password = els.loginPass.value;
  if (!username || !password) {
    toast(t('app.login.sub'));
    return;
  }
  const previous = els.loginSubmit.textContent;
  els.loginSubmit.disabled = true;
  els.loginSubmit.textContent = t('app.login.checking');
  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || t('app.toast.loginFailed'));

    staff = data.staff || null;
    access = data.status || 'none';
    els.loginPass.value = '';
    closeDialog(els.login);
    if (staff?.language && normalizeLang(staff.language) !== uiLang) {
      applyLanguage(staff.language);
    }
    refreshProfile();

    if (access === 'active') {
      hideGate();
      stopSessionPoll();
      startWorkPoll();
      toast(t('app.toast.welcome'));
      setIntroState('pending');
      setTimeout(openIntro, 380);
      els.input.focus({ preventScroll: true });
    } else {
      showGate(access === 'blocked' ? 'blocked' : 'pending');
      if (access === 'pending') startSessionPoll();
    }
  } catch (err) {
    toast(err.message || t('app.toast.loginFailed'));
  } finally {
    els.loginSubmit.disabled = false;
    els.loginSubmit.textContent = previous;
  }
}

function openPassword() {
  closeIdentity();
  els.pwCurrent.value = '';
  els.pwNew.value = '';
  els.pwConfirm.value = '';
  openDialog(els.pw);
  setTimeout(() => {
    (staff?.hasPassword ? els.pwCurrent : els.pwNew).focus({ preventScroll: true });
  }, 80);
}

async function submitPassword(event) {
  event.preventDefault();
  const current = els.pwCurrent.value;
  const password = els.pwNew.value;
  if (password.length < 8) {
    toast(t('app.who.passwordRequired'));
    els.pwNew.focus();
    return;
  }
  if (password !== els.pwConfirm.value) {
    toast(t('app.pw.mismatch'));
    els.pwConfirm.focus();
    return;
  }
  const previous = els.pwSubmit.textContent;
  els.pwSubmit.disabled = true;
  els.pwSubmit.textContent = t('app.who.sending');
  try {
    const res = await fetch('/api/profile/password', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ current, password })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || t('app.toast.saveFailed'));
    els.pwCurrent.value = '';
    els.pwNew.value = '';
    els.pwConfirm.value = '';
    closeDialog(els.pw);
    staff = { ...(staff || {}), hasPassword: true };
    toast(t('app.toast.passwordChanged'));
  } catch (err) {
    toast(err.message || t('app.toast.saveFailed'));
  } finally {
    els.pwSubmit.disabled = false;
    els.pwSubmit.textContent = previous;
  }
}

async function logout() {
  try {
    await fetch('/api/logout', { method: 'POST' });
  } catch {}
  stopSessionPoll();
  stopWorkPoll();
  staff = null;
  access = 'none';
  clearIntroState();
  stopIntroSequence();
  clearTimeout(introCloseTimer);
  introCloseTimer = 0;
  introClosing = false;
  resetIntroCards();
  introReturnFocus = null;
  if (els.intro) {
    els.intro.hidden = true;
    els.intro.classList.remove('is-open', 'is-closing', 'is-fading');
  }
  document.documentElement.classList.remove('has-intro');
  work = { trainings: [], pendingTrainings: [], notices: [], ideas: [], tasks: [] };
  station = null;
  stationSeq += 1;
  stationLoading = false;
  stationStock = null;
  stationStockSeq += 1;
  stationStockLoading = false;
  stationStockState = '';
  stationStockQuery = '';
  stationReworkPart = null;
  mainView = 'chat';
  renderDuty();
  renderBell();
  renderIdeas();
  closeIdentity();
  closeDialog(els.pw);
  closeDialog(els.login);
  refreshProfile();
  showGate('none');
  toast(t('app.toast.loggedOut'));
}

function ensureAccess() {
  if (access === 'active') return true;
  if (access === 'pending' || access === 'blocked' || access === 'offline') showGate(access);
  else checkSession({ silent: false });
  return false;
}

async function syncProfileLanguage(lang) {
  if (!staff || access === 'blocked') return;
  const firstName = staff.firstName || staff.name.trim().split(/\s+/).shift() || '';
  const lastName = staff.lastName || staff.name.trim().split(/\s+/).slice(1).join(' ') || '';
  if (firstName.length < 2 || lastName.length < 2) return;
  try {
    const res = await fetch('/api/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', [DEVICE_HEADER]: device },
      body: JSON.stringify({ firstName, lastName, department: staff.department, language: lang })
    });
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.staff) staff = data.staff;
  } catch {}
}

function logQuestion(question, results, mode, intent, origin) {
  if (access !== 'active') return;
  if (intent && ['greeting', 'thanks', 'identity', 'capability'].includes(intent)) return;
  if (question.trim().length < 3 && !mode.includes('vision')) return;

  const matched = results.slice(0, 3).map((r) => ({
    id: r.entry.id,
    title: r.entry.title,
    category: r.entry.category,
    score: Math.round(r.score * 10) / 10
  }));

  fetch('/api/log', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', [DEVICE_HEADER]: device },
    body: JSON.stringify({
      question: question.slice(0, 2000),
      mode,
      intent: intent || null,
      matched,
      noMatch: matched.length === 0,
      origin: origin || ''
    }),
    keepalive: true
  })
    .then((res) => {
      if (res.status === 403) checkSession({ silent: true });
    })
    .catch(() => {});
}

/* ---------------- yardımcılar ---------------- */
function uid() {
  return (crypto.randomUUID && crypto.randomUUID()) || `id-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(t('app.err.readImage')));
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(t('app.err.openImage')));
    img.src = src;
  });
}

function resizeImage(img, maxSide, quality) {
  const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
  canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', quality);
}

async function prepareImage(file) {
  if (!file || !/^image\//.test(file.type)) throw new Error(t('app.err.onlyImages'));
  if (file.size > 12 * 1024 * 1024) throw new Error(t('app.err.imageTooLarge'));
  const raw = await readFileAsDataUrl(file);
  const img = await loadImage(raw);
  const dataUrl = resizeImage(img, 1400, 0.85);
  const thumb = resizeImage(img, 360, 0.62);
  const base64 = dataUrl.split(',')[1] || '';
  return {
    dataUrl,
    base64,
    mimeType: 'image/jpeg',
    thumb,
    name: file.name || 'fotoğraf.jpg',
    width: img.naturalWidth,
    height: img.naturalHeight
  };
}

function toast(message) {
  els.toast.textContent = message;
  els.toast.classList.add('is-on');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => els.toast.classList.remove('is-on'), 2400);
}

function activeChat() {
  return chats.find((c) => c.id === activeId) || null;
}

function titleFrom(text) {
  return text.replace(/\s+/g, ' ').trim().slice(0, 52) || t('app.newChat');
}

function timeGroup(ts) {
  const now = new Date();
  const d = new Date(ts);
  const startOf = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = (startOf(now) - startOf(d)) / 86400000;
  if (diff <= 0) return t('app.time.today');
  if (diff === 1) return t('app.time.yesterday');
  if (diff < 7) return t('app.time.last7');
  return t('app.time.older');
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast(t('app.toast.copied'));
  } catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    toast(t('app.toast.copied'));
  }
}

/* ---------------- ayarlar ---------------- */
function refreshSettingsUI() {
  els.keyStatus.classList.remove('is-live');
  els.keyStatusText.textContent = t('app.localKb');
  els.langSelect.value = uiLang;
  els.showSources.checked = settings.showSources;
}

/* ---------------- standart operasyon prosedürleri ---------------- */

function sopFold(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/i\u0307/g, 'i')
    .replace(/[ıî]/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c');
}

function sopTokens(value) {
  return sopFold(value)
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length > 1);
}

function sopEffective(sop) {
  return sop.effectiveAt ? fmtDay(sop.effectiveAt) : '';
}

function sopStepText(count) {
  let key = 'app.sops.stepCount';
  if (count === 1) key = 'app.sops.stepOne';
  return t(key, uiLang, { count });
}

function renderSopsList() {
  if (!els.sopSheetList) return;
  const unitText = sopLibrary.department
    ? `${t('app.sops.filterUnit', uiLang)} · ${sopLibrary.department}`
    : t('app.sops.sub', uiLang);
  els.sopSheetUnit.textContent = unitText;

  const needle = sopFold(sopQuery.trim());
  const items = sopLibrary.items.filter((sop) => {
    if (!needle) return true;
    return sopFold(
      [sop.code, sop.title, sop.summary, sop.unitLabel, (sop.tags || []).join(' ')].join(' ')
    ).includes(needle);
  });

  const markup = items
    .map((sop) => {
      const unit = sop.unitLabel || t('app.sops.general');
      const count = sop.stepCount ?? (sop.steps || []).length;
      const stepText = sopStepText(count);
      const effective = sopEffective(sop);
      return `<button class="sop-card" type="button" data-sop-open="${escapeHtml(sop.id)}">
        <span class="sop-card__top">
          <span class="sop-card__code">${escapeHtml(sop.code || 'SOP')} · ${escapeHtml(
            t('app.sops.rev', uiLang, { revision: sop.revision })
          )}</span>
          <span class="sop-card__chip">${escapeHtml(unit)}</span>
        </span>
        <span class="sop-card__title">${escapeHtml(sop.title)}</span>
        ${sop.summary ? `<span class="sop-card__sub">${escapeHtml(sop.summary)}</span>` : ''}
        <span class="sop-card__meta">${escapeHtml(stepText)}${
          effective ? ` · ${escapeHtml(t('app.sops.effective', uiLang, { date: effective }))}` : ''
        }</span>
      </button>`;
    })
    .join('');

  els.sopSheetList.innerHTML = markup;
  const emptyText = sopLibrary.items.length ? t('app.sops.emptySearch', uiLang) : t('app.sops.empty', uiLang);
  els.sopSheetEmpty.hidden = items.length > 0;
  els.sopSheetEmpty.textContent = emptyText;
}

async function loadSops() {
  if (access !== 'active') {
    sopLibrary = { items: [], department: '' };
    sopCache.clear();
    renderSopsList();
    return;
  }
  try {
    const res = await fetch('/api/sops', { headers: { [DEVICE_HEADER]: device }, cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    sopLibrary = {
      items: Array.isArray(data.items) ? data.items : [],
      department: data.department || ''
    };
    sopCache.clear();
    renderSopsList();
  } catch {}
}

function paintSopReader(sop) {
  els.sopReaderMeta.textContent = `${sop.code || 'SOP'} · ${t('app.sops.rev', uiLang, {
    revision: sop.revision
  })}`;
  els.sopReaderTitle.textContent = sop.title;
  const unit = sop.unitLabel || t('app.sops.general');
  const effective = sopEffective(sop);
  els.sopReaderUnit.textContent = effective
    ? `${unit} · ${t('app.sops.effective', uiLang, { date: effective })}`
    : unit;
  els.sopReaderSummary.textContent = sop.summary || '';
  els.sopReaderSummary.hidden = !sop.summary;
  els.sopReaderTags.innerHTML = (sop.tags || [])
    .map((tag) => `<span class="sop-tag">${escapeHtml(tag)}</span>`)
    .join('');
  els.sopReaderTags.hidden = !(sop.tags || []).length;
  els.sopReaderSteps.innerHTML = (sop.steps || [])
    .map(
      (step, index) => `<li class="sop-reader__step${step.warning ? ' is-warn' : ''}">
        <span class="sop-reader__num">${index + 1}</span>
        <div class="sop-reader__body">
          ${step.title ? `<strong>${escapeHtml(step.title)}</strong>` : ''}
          ${step.text ? `<p>${escapeHtml(step.text)}</p>` : ''}
          ${step.warning ? `<p class="sop-reader__warn">${escapeHtml(step.warning)}</p>` : ''}
        </div>
      </li>`
    )
    .join('');
  els.sopReaderNotes.textContent = sop.notes || '';
  els.sopReaderNotesWrap.hidden = !sop.notes;
}

async function openSop(id) {
  if (!id) return;
  let sop = sopCache.get(id);
  if (!sop) {
    try {
      const res = await fetch(`/api/sops/${encodeURIComponent(id)}`, {
        headers: { [DEVICE_HEADER]: device },
        cache: 'no-store'
      });
      if (!res.ok) throw new Error('read');
      const data = await res.json();
      sop = data.item;
      if (!sop) throw new Error('read');
      sopCache.set(id, sop);
    } catch {
      toast(t('app.sops.readError', uiLang));
      return;
    }
  }
  currentSop = sop;
  paintSopReader(sop);
  if (els.sopSheet.open) els.sopSheet.close();
  if (typeof els.sopReader.showModal === 'function') els.sopReader.showModal();
  else els.sopReader.setAttribute('open', '');
}

function sopPrintMarkup(sop) {
  const unit = sop.unitLabel || t('app.sops.general');
  const effective = sopEffective(sop);
  const steps = (sop.steps || [])
    .map(
      (step, index) => `<li>
        <strong>${index + 1}. ${escapeHtml(step.title || '')}</strong>
        ${step.text ? `<p>${escapeHtml(step.text)}</p>` : ''}
        ${step.warning ? `<p class="sop-print__warn">${escapeHtml(step.warning)}</p>` : ''}
      </li>`
    )
    .join('');
  return `<article class="sop-print__sheet">
    <header>
      <div>
        <span class="sop-print__brand">PROFESÖR</span>
        <h1>${escapeHtml(sop.title)}</h1>
      </div>
      <div class="sop-print__meta">
        <strong>${escapeHtml(sop.code || 'SOP')}</strong>
        <span>${escapeHtml(t('app.sops.rev', uiLang, { revision: sop.revision }))}</span>
      </div>
    </header>
    <p class="sop-print__line">${escapeHtml(unit)}${
      effective ? ` · ${escapeHtml(t('app.sops.effective', uiLang, { date: effective }))}` : ''
    }</p>
    ${sop.summary ? `<p class="sop-print__summary">${escapeHtml(sop.summary)}</p>` : ''}
    <ol class="sop-print__steps">${steps}</ol>
    ${
      sop.notes
        ? `<section class="sop-print__notes"><h2>${escapeHtml(
            t('app.sops.notes', uiLang)
          )}</h2><p>${escapeHtml(sop.notes)}</p></section>`
        : ''
    }
    <footer>Profesör Dijital Dönüşüm Platformu · ${escapeHtml(fmtDay(Math.floor(Date.now() / 1000)))}</footer>
  </article>`;
}

function printSop() {
  if (!currentSop || !els.sopPrint) return;
  els.sopPrint.innerHTML = sopPrintMarkup(currentSop);
  document.body.classList.add('is-printing-sop');
  const cleanup = () => {
    document.body.classList.remove('is-printing-sop');
    els.sopPrint.innerHTML = '';
    window.removeEventListener('afterprint', cleanup);
  };
  window.addEventListener('afterprint', cleanup);
  window.print();
  setTimeout(cleanup, 120000);
}

function relatedSops(text, limit = 2) {
  if (!sopLibrary.items.length || !text) return [];
  const words = new Set(
    sopTokens(text).filter((word) => word.length >= 4 && !SOP_LINK_STOP.has(word))
  );
  if (!words.size) return [];
  const scored = [];
  for (const sop of sopLibrary.items) {
    const haystack = new Set(
      sopTokens(
        [sop.title, sop.summary, (sop.tags || []).join(' '), sop.code].join(' ')
      ).filter((word) => word.length >= 4)
    );
    let hits = 0;
    for (const word of words) if (haystack.has(word)) hits += 1;
    if (hits >= 2) scored.push({ sop, hits });
  }
  return scored
    .sort((a, b) => b.hits - a.hits)
    .slice(0, limit)
    .map((entry) => entry.sop);
}

function sopLinksHtml(text, context = '') {
  const items = relatedSops(`${context} ${text || ''}`);
  if (!items.length) return '';
  return `<div class="msg__sops">
    <span class="msg__sops-label">${escapeHtml(t('app.sops.related', uiLang))}</span>
    ${items
      .map(
        (sop) =>
          `<button class="sop-link" type="button" data-sop-open="${escapeHtml(sop.id)}">${escapeHtml(
            sop.code || 'SOP'
          )} · ${escapeHtml(sop.title)}</button>`
      )
      .join('')}
  </div>`;
}

function setSopQuery(value) {
  sopQuery = value;
  if (els.sopSheetSearch) els.sopSheetSearch.value = value;
  renderSopsList();
}

function showSopSheet() {
  loadSops();
  if (typeof els.sopSheet.showModal === 'function') els.sopSheet.showModal();
  else els.sopSheet.setAttribute('open', '');
}

/* ---------------- sohbet listesi ---------------- */
function renderChatList() {
  if (!chats.length) {
    els.chatList.innerHTML = `<div class="chat-empty">${escapeHtml(t('app.chat.empty'))}</div>`;
    return;
  }
  let html = '';
  let group = '';
  for (const chat of chats) {
    const g = timeGroup(chat.updatedAt || chat.createdAt);
    if (g !== group) {
      group = g;
      html += `<div class="chat-group__label">${escapeHtml(g)}</div>`;
    }
    const active = chat.id === activeId ? ' is-active' : '';
    html += `
      <div class="chat-item${active}" role="listitem" data-id="${chat.id}" tabindex="0">
        <span class="chat-item__icon">${ICONS.chat}</span>
        <span class="chat-item__label">${escapeHtml(chat.title || t('app.newChat'))}</span>
        <button class="chat-item__del" data-del="${chat.id}" aria-label="${escapeHtml(t('app.chat.delete'))}" title="${escapeHtml(t('app.chat.deleteShort'))}">${ICONS.trash}</button>
      </div>`;
  }
  els.chatList.innerHTML = html;
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

/* ---------------- mesaj çizimi ---------------- */
function cleanNoteText(text) {
  return String(text || '')
    .replace(/:(\s*\.)+/g, ':')
    .replace(/\.(\s*\.)+/g, '.')
    .replace(/\s+([.,;:])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function noteHtml(note) {
  if (!note) return '';
  const cls = note.type === 'warn' ? ' kb-note--warn' : '';
  return `<div class="kb-note${cls}">${ICONS[note.type === 'warn' ? 'warn' : 'info']}<span>${escapeHtml(cleanNoteText(note.text))}</span></div>`;
}

function sourcesHtml(sources) {
  if (!settings.showSources || !sources || !sources.length) return '';
  return `<div class="sources">${sources
    .map((s) => `<span class="source-chip"><span class="source-chip__dot"></span>${escapeHtml(s)}</span>`)
    .join('')}</div>`;
}

const MEMORY_SOURCE_LABELS = { capa: '8D', near_miss: 'RMK', fmea: 'FMEA' };

function citationsHtml(citations) {
  if (!citations || !citations.length) return '';
  return `<div class="msg__cite">
    <span class="msg__cite-label">${escapeHtml(t('app.memory.citeTitle'))}</span>
    ${citations
      .map(
        (c) => `<div class="msg__cite-item">
      <span class="msg__cite-head">${escapeHtml(MEMORY_SOURCE_LABELS[c.refType] || '')}${
          c.refNo ? ` · ${escapeHtml(c.refNo)}` : ''
        }</span>
      <span class="msg__cite-title">${escapeHtml(c.title || '')}</span>
      <span class="msg__cite-solution">${escapeHtml(c.solution || '')}</span>
    </div>`
      )
      .join('')}
    <span class="msg__cite-hint">${escapeHtml(t('app.memory.citeHint'))}</span>
  </div>`;
}

async function fetchMemoryCitations(prompt) {
  const query = String(prompt || '').trim();
  if (query.length < 8) return [];
  try {
    const res = await fetch(`/api/memory/citations?q=${encodeURIComponent(query.slice(0, 300))}`, {
      credentials: 'same-origin'
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data.citations) ? data.citations : [];
  } catch {
    return [];
  }
}

function messageEl(msg, index, context = '') {
  if (msg.role === 'user') {
    const el = document.createElement('article');
    el.className = 'msg msg--user';
    const bubble = document.createElement('div');
    bubble.className = 'msg__bubble';
    const text = document.createElement('div');
    text.textContent = msg.text;
    bubble.appendChild(text);
    el.appendChild(bubble);
    return el;
  }

  const el = document.createElement('article');
  el.className = 'msg msg--assistant';
  el.dataset.index = String(index);

  const badge = msg.mode === 'profesor' ? 'Profesör' : t('app.msg.localBadge');
  el.innerHTML = `
    <div class="msg__avatar" aria-hidden="true">${ICONS.flash}</div>
    <div class="msg__body">
      <div class="msg__meta">Profesör <span class="badge">${escapeHtml(badge)}</span></div>
      ${noteHtml(msg.note)}
      <div class="md">${msg.text ? renderMarkdown(msg.text) : '<span class="typing"><i></i><i></i><i></i></span>'}</div>
      ${sourcesHtml(msg.sources)}
      ${msg.text ? citationsHtml(msg.citations) : ''}
      ${msg.text ? sopLinksHtml(msg.text, context) : ''}
      <div class="msg__actions">
        <button class="icon-btn" data-copy="${index}" aria-label="${escapeHtml(t('app.msg.copy'))}" title="${escapeHtml(t('app.msg.copyShort'))}">${ICONS.copy}</button>
        <button class="icon-btn" data-retry="${index}" aria-label="${escapeHtml(t('app.msg.retry'))}" title="${escapeHtml(t('app.msg.retry'))}">${ICONS.retry}</button>
      </div>
    </div>`;
  return el;
}

function renderConversation({ scrollToBottom = true } = {}) {
  const chat = activeChat();
  const has = chat && chat.messages.length;
  els.hero.hidden = Boolean(has);
  els.messages.innerHTML = '';
  if (!has) {
    if (scrollToBottom) els.scroll.scrollTop = 0;
    updateQuickReply();
    return;
  }
  const frag = document.createDocumentFragment();
  let lastUser = '';
  chat.messages.forEach((m, i) => {
    if (m.role === 'user') lastUser = m.text || '';
    frag.appendChild(messageEl(m, i, lastUser));
  });
  els.messages.appendChild(frag);
  updateQuickReply();
  if (scrollToBottom) scrollToEnd();
}

// Son yanıt "detay ister misiniz" teklifiyle bittiyse tek dokunuşla devam edilsin
function offersShortDetail(text) {
  if (!offersDetail(text)) return false;
  const plain = String(text || '').replace(/[#*>`_~|-]/g, ' ').replace(/\s+/g, ' ').trim();
  return plain.length <= 700;
}

function updateQuickReply() {
  const chat = activeChat();
  const last = chat?.messages[chat.messages.length - 1];
  const show = !isStreaming && last?.role === 'assistant' && offersShortDetail(last.text);
  els.quickReply.hidden = !show;
}

function hideQuickReply() {
  els.quickReply.hidden = true;
}

function scrollToEnd(smooth = false) {
  els.scroll.scrollTo({ top: els.scroll.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
}

function nearBottom() {
  return els.scroll.scrollHeight - els.scroll.scrollTop - els.scroll.clientHeight < 140;
}

function localNoteText() {
  return uiLang === 'tr'
    ? t('app.msg.localNote')
    : `${t('app.msg.localNote')} ${t('app.msg.localLangNote')}`;
}

/* ---------------- akış ---------------- */
function setStreaming(on) {
  isStreaming = on;
  els.sendBtn.hidden = on;
  els.input.setAttribute('aria-busy', String(on));
}

function startLive(msg, index, context = '') {
  renderConversation({ scrollToBottom: true });
  const el = els.messages.querySelector(`.msg--assistant[data-index="${index}"]`);
  live = { msg, el, context, pending: '', lastPaint: 0, raf: 0 };
  return live;
}

function paintLive(force = false) {
  if (!live) return;
  const { msg, el } = live;
  const md = el?.querySelector('.md');
  if (!md) return;
  const now = performance.now();
  if (!force && now - live.lastPaint < 55) {
    if (!live.raf) {
      live.raf = requestAnimationFrame(() => {
        live.raf = 0;
        paintLive(true);
      });
    }
    return;
  }
  live.lastPaint = now;
  let text = msg.text;
  const fences = (text.match(/```/g) || []).length;
  if (fences % 2 === 1) text += '\n```';
  md.innerHTML = renderMarkdown(text) + (isStreaming ? '<span class="caret" aria-hidden="true"></span>' : '');
  if (nearBottom()) scrollToEnd();
}

/* ---------------- gönderme akışı ---------------- */
async function sendMessage(text, opts = {}) {
  const origin = opts.origin || '';
  let content = String(text || '').trim();
  if (!content) return;
  if (!ensureAccess()) return;
  const mentions = parseSpecMentions(content);
  const countryMatch = matchCountryTags(mentions.tags);
  const countries = countryMatch.countries;
  const tags = countryMatch.rest;
  const prompt =
    mentions.cleanedMessage ||
    (tags.length || countries.length ? t('app.msg.tagOnly', uiLang) : content);

  let chat = activeChat();
  if (!chat) {
    chat = { id: uid(), title: titleFrom(prompt), createdAt: Date.now(), updatedAt: Date.now(), messages: [] };
    chats.unshift(chat);
    activeId = chat.id;
    saveActive();
  }

  if (!chat.messages.length) chat.title = titleFrom(prompt);

  const userMessage = { role: 'user', text: content, ts: Date.now() };
  chat.messages.push(userMessage);
  chat.updatedAt = Date.now();
  saveChats();
  renderChatList();
  renderConversation();

  els.input.value = '';
  autoGrow();
  els.hero.hidden = true;
  hideQuickReply();

  const assistant = {
    role: 'assistant',
    text: '',
    sources: [],
    mode: 'local',
    note: null,
    ts: Date.now()
  };
  chat.messages.push(assistant);
  const index = chat.messages.length - 1;

  setStreaming(true);
  startLive(assistant, index, prompt);

  const prior = chat.messages.slice(0, -2);
  const prevAssistant = [...prior].reverse().find((m) => m.role === 'assistant' && m.text);
  const prevUser = [...prior].reverse().find((m) => m.role === 'user' && m.text);
  const detailReply = isDetailRequest(prompt) && offersDetail(prevAssistant?.text || '');
  const localQuery =
    detailReply && prevUser
      ? parseSpecMentions(prevUser.text).cleanedMessage || prevUser.text
      : prompt;
  const results = search(prompt, 6);
  const countrySources = countryStandardIds(countries);
  let countryNote = null;
  if (countries.length) {
    const parts = [
      t('app.msg.countryContext', uiLang, {
        countries: countries.map((c) => countryName(c, uiLang)).join(' + '),
        standards: countrySources.join(' · '),
        freqs: countryFreqs(countries),
        certs: countryCerts(countries)
      })
    ];
    let warn = false;
    if (countryMatch.overflow?.length) {
      parts.push(
        t('app.msg.countryLimit', uiLang, {
          limit: countries.length,
          tags: countryMatch.overflow.map((c) => `@${countryName(c, uiLang)}`).join(', ')
        })
      );
      warn = true;
    }
    countryNote = { type: warn ? 'warn' : 'info', text: parts.join(' ') };
  }

  const citationsPromise = fetchMemoryCitations(prompt);
  let citeAllowed = true;

  try {
    if (isOutOfScope(prompt)) {
      citeAllowed = false;
      assistant.text = SCOPE_WARNING[uiLang] || SCOPE_WARNING.tr;
      assistant.sources = [];
      assistant.note = countryNote;
      paintLive(true);
      logQuestion(prompt, results, 'local', 'out-of-scope', origin);
    } else {
      const local = composeLocalAnswer(localQuery, uiLang, { detail: detailReply });
      assistant.text = local.text;
      assistant.sources = local.sources;
      const localParts = [];
      if (countryNote) localParts.push(countryNote.text);
      localParts.push(
        tags.length ? `${t('app.msg.tagLocal', uiLang)} ${localNoteText()}` : localNoteText()
      );
      assistant.note = {
        type: countryNote?.type === 'warn' ? 'warn' : 'info',
        text: localParts.join(' ')
      };
      paintLive(true);
      logQuestion(prompt, results, 'local', local.intent, origin);
    }
  } catch {
    assistant.text = t('app.msg.noAnswer');
    assistant.note = null;
    paintLive(true);
  } finally {
    finishLive();

    chat.updatedAt = Date.now();
    saveChats();
    renderChatList();
    setStreaming(false);
    els.input.focus({ preventScroll: true });

    if (citeAllowed) {
      citationsPromise.then((list) => {
        if (!list.length || !assistant.text || !assistant.text.trim()) return;
        assistant.citations = list;
        saveChats();
        if (!isStreaming) renderConversation({ scrollToBottom: false });
      });
    }
  }
}

function finishLive() {
  setStreaming(false);
  if (live) {
    const { el } = live;
    const md = el?.querySelector('.md');
    if (md) {
      md.innerHTML = renderMarkdown(live.msg.text || t('app.msg.noAnswer'));
    }
    const note = el?.querySelector('.kb-note');
    if (!note && live.msg.note) {
      const body = el?.querySelector('.msg__body');
      const meta = el?.querySelector('.msg__meta');
      if (body && meta) meta.insertAdjacentHTML('afterend', noteHtml(live.msg.note));
    }
    const sources = el?.querySelector('.sources');
    const html = sourcesHtml(live.msg.sources);
    if (html && !sources) {
      const actions = el?.querySelector('.msg__actions');
      if (actions) actions.insertAdjacentHTML('beforebegin', html);
    }
    const sops = el?.querySelector('.msg__sops');
    const sopsHtml = live.msg.text ? sopLinksHtml(live.msg.text, live.context) : '';
    if (sopsHtml && !sops) {
      const actions = el?.querySelector('.msg__actions');
      if (actions) actions.insertAdjacentHTML('beforebegin', sopsHtml);
    }
    live = null;
  }
  updateQuickReply();
  if (nearBottom()) scrollToEnd();
}

/* ---------------- yeni / sil / yeniden üret ---------------- */
function newChat() {
  activeId = null;
  saveActive();
  hideQuickReply();
  els.input.value = '';
  autoGrow();
  els.hero.hidden = false;
  els.messages.innerHTML = '';
  renderChatList();
  closeSidebar();
  els.input.focus({ preventScroll: true });
}

function openChat(id) {
  activeId = id;
  saveActive();
  renderChatList();
  renderConversation();
  closeSidebar();
}

function deleteChat(id) {
  const i = chats.findIndex((c) => c.id === id);
  if (i < 0) return;
  chats.splice(i, 1);
  if (activeId === id) {
    activeId = null;
    saveActive();
    els.messages.innerHTML = '';
    els.hero.hidden = false;
    hideQuickReply();
  }
  saveChats();
  renderChatList();
  toast(t('app.toast.chatDeleted'));
}

async function regenerate(index) {
  const chat = activeChat();
  if (!chat || isStreaming) return;
  const msg = chat.messages[index];
  if (!msg || msg.role !== 'assistant') return;

  let userIdx = index - 1;
  while (userIdx >= 0 && chat.messages[userIdx].role !== 'user') userIdx--;
  if (userIdx < 0) return;

  const userText = chat.messages[userIdx].text;
  chat.messages.splice(userIdx);
  saveChats();
  renderConversation();
  await sendMessage(userText);
}

/* ---------------- arayüz olayları ---------------- */
function autoGrow() {
  const ta = els.input;
  ta.style.height = 'auto';
  ta.style.height = `${Math.min(ta.scrollHeight, 190)}px`;
}

function openSidebar() {
  els.sidebar.classList.add('is-open');
  els.scrim.hidden = false;
  document.body.style.overflow = 'hidden';
}

function closeSidebar() {
  els.sidebar.classList.remove('is-open');
  els.scrim.hidden = true;
  document.body.style.overflow = '';
}

function openSettings() {
  refreshSettingsUI();
  if (typeof els.settings.showModal === 'function') els.settings.showModal();
  else els.settings.setAttribute('open', '');
}

/* ---------------- kurumsal bildirimler ---------------- */

function node(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  return el;
}

function fmtDay(stamp) {
  if (!stamp) return '—';
  return new Date(stamp * 1000).toLocaleDateString(localeFor(uiLang), {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

/* ---------------- yetkinlikler ve sertifika ---------------- */

function compStateChip(state) {
  return node(
    'span',
    `comp-chip comp-chip--${state}`,
    t(`comp.state.${state}`, uiLang)
  );
}

function renderWhoCompetencies() {
  if (!els.whoCompSection) return;
  els.whoCompSection.hidden = !staff || access !== 'active';
  if (els.whoCompSection.hidden) return;
  const items = work.competencies || [];
  els.whoCompList.textContent = '';
  els.whoCompEmpty.hidden = items.length > 0;
  for (const item of items) {
    const row = node('article', 'comp-item');
    const head = node('div', 'comp-item__head');
    head.appendChild(node('span', 'comp-item__title', item.title));
    head.appendChild(compStateChip(item.state));
    row.appendChild(head);

    const meta = node('div', 'comp-item__meta');
    meta.appendChild(node('span', '', t(`cert.cat.${item.category}`, uiLang)));
    meta.appendChild(node('span', '', t('cert.levelValue', uiLang, { level: item.level })));
    if (item.expiresAt) {
      meta.appendChild(
        node('span', '', t('app.comp.validUntil', uiLang, { date: fmtDay(item.expiresAt) }))
      );
    } else if (item.dueAt) {
      meta.appendChild(
        node('span', '', t('app.comp.dueOn', uiLang, { date: fmtDay(item.dueAt) }))
      );
    } else if (item.completedAt) {
      meta.appendChild(
        node('span', '', t('app.comp.doneOn', uiLang, { date: fmtDay(item.completedAt) }))
      );
    }
    row.appendChild(meta);

    const actions = node('div', 'comp-item__actions');
    if (item.trainingId && ['assigned', 'overdue', 'expiring', 'expired'].includes(item.state)) {
      const go = node('button', 'btn btn--ghost btn--sm', t('app.comp.training', uiLang));
      go.type = 'button';
      go.dataset.compTraining = String(item.trainingId);
      actions.appendChild(go);
    }
    if (item.certificateId) {
      const view = node('button', 'btn btn--ghost btn--sm', t('app.comp.viewCertificate', uiLang));
      view.type = 'button';
      view.dataset.compCert = String(item.certificateId);
      actions.appendChild(view);
    }
    if (actions.childElementCount) row.appendChild(actions);
    if (item.state === 'missing' && item.manualAllowed) {
      row.appendChild(node('span', 'comp-item__note', t('app.comp.manualNote', uiLang)));
    }
    els.whoCompList.appendChild(row);
  }
}

function certProgPayload() {
  return (
    work.certificateProgram || {
      tracks: [],
      passScore: 80,
      examSize: 10,
      categories: []
    }
  );
}

function certProgCategories(tracks) {
  const seen = new Set();
  const out = [];
  for (const track of tracks) {
    if (!track.category || seen.has(track.category)) continue;
    seen.add(track.category);
    out.push(track.category);
  }
  return out;
}

function renderWhoCertProgram() {
  if (!els.whoProgSection) return;
  els.whoProgSection.hidden = !staff || access !== 'active';
  if (els.whoProgSection.hidden) return;
  const program = certProgPayload();
  const tracks = program.tracks || [];
  const filters = ['all', ...certProgCategories(tracks)];
  if (!filters.includes(certProgFilter)) certProgFilter = 'all';

  els.whoProgFilter.textContent = '';
  els.whoProgFilter.hidden = tracks.length === 0;
  for (const key of filters) {
    const chip = node(
      'button',
      `filter-chip${key === certProgFilter ? ' is-active' : ''}`,
      key === 'all' ? t('app.certprog.all', uiLang) : t(`cert.cat.${key}`, uiLang)
    );
    chip.type = 'button';
    chip.dataset.cpFilter = key;
    els.whoProgFilter.appendChild(chip);
  }

  const shown = tracks.filter(
    (track) => certProgFilter === 'all' || track.category === certProgFilter
  );
  els.whoProgList.textContent = '';
  els.whoProgEmpty.hidden = shown.length > 0;
  for (const track of shown) els.whoProgList.appendChild(certProgCard(track, program));
  renderWhoProgCerts();
}

function certProgCard(track, program) {
  const enrollment = track.enrollment || null;
  const completed = enrollment?.status === 'completed';
  const active = enrollment?.status === 'active';
  const card = node('article', 'prog-item');

  const head = node('div', 'comp-item__head');
  head.appendChild(node('span', 'comp-item__title', track.title));
  const stateKey = completed
    ? 'app.certprog.state.completed'
    : active
      ? 'app.certprog.state.active'
      : track.ready
        ? 'app.certprog.state.open'
        : 'app.certprog.notReady';
  head.appendChild(
    node(
      'span',
      `comp-chip ${completed ? 'comp-chip--valid' : active ? 'comp-chip--assigned' : 'comp-chip--missing'}`,
      t(stateKey, uiLang)
    )
  );
  card.appendChild(head);
  if (track.description) card.appendChild(node('p', 'prog-item__desc', track.description));

  const meta = node('div', 'comp-item__meta');
  meta.appendChild(node('span', '', t(`cert.cat.${track.category}`, uiLang)));
  if (track.ready) {
    meta.appendChild(
      node(
        'span',
        '',
        t('app.certprog.examMeta', uiLang, {
          size: program.examSize || 10,
          pass: program.passScore || 80
        })
      )
    );
    meta.appendChild(node('span', '', t('cert.noExpiry', uiLang)));
  } else if (active) {
    meta.appendChild(node('span', '', t('app.certprog.notReady', uiLang)));
  }
  if (completed) {
    meta.appendChild(
      node(
        'span',
        '',
        t('app.certprog.completedOn', uiLang, {
          date: fmtDay(enrollment.completedAt),
          score: enrollment.score || 0
        })
      )
    );
  }
  card.appendChild(meta);

  const actions = node('div', 'comp-item__actions');
  const button = node('button', 'btn btn--ghost btn--sm');
  button.type = 'button';
  if (completed) {
    if (enrollment?.certificate) {
      button.textContent = t('app.certprog.viewCertificate', uiLang);
      button.dataset.cpCert = String(enrollment.certificate.id);
    } else {
      return card;
    }
  } else if (active && enrollment?.trainingId) {
    button.textContent = t('app.certprog.continueTraining', uiLang);
    button.dataset.cpTraining = String(enrollment.trainingId);
  } else {
    button.textContent = t('app.certprog.enroll', uiLang);
    button.dataset.cpEnroll = track.id;
    button.disabled = !track.ready;
  }
  actions.appendChild(button);
  card.appendChild(actions);
  return card;
}

function renderWhoProgCerts() {
  if (!els.whoProgCerts) return;
  const certs = (work.certificates || []).filter((cert) => cert.source === 'program');
  els.whoProgCerts.hidden = certs.length === 0;
  els.whoProgCertList.textContent = '';
  for (const cert of certs) {
    const row = node('article', 'comp-item');
    const head = node('div', 'comp-item__head');
    head.appendChild(node('span', 'comp-item__title', cert.title));
    head.appendChild(node('span', 'comp-chip comp-chip--valid', cert.serial));
    row.appendChild(head);
    const meta = node('div', 'comp-item__meta');
    meta.appendChild(node('span', '', fmtDay(cert.issuedAt)));
    meta.appendChild(node('span', '', t('cert.noExpiry', uiLang)));
    row.appendChild(meta);
    const view = node('button', 'btn btn--ghost btn--sm', t('app.comp.viewCertificate', uiLang));
    view.type = 'button';
    view.dataset.cpCert = String(cert.id);
    const actions = node('div', 'comp-item__actions');
    actions.appendChild(view);
    row.appendChild(actions);
    els.whoProgCertList.appendChild(row);
  }
}

async function enrollCertProgram(trackId, button) {
  if (!trackId || button?.disabled) return;
  if (button) button.disabled = true;
  try {
    const data = await postWork(
      `/api/my/certificate-program/${encodeURIComponent(trackId)}/enroll`,
      {}
    );
    closeIdentity();
    await loadWork();
    if (data.trainingId) await openTrainingSheet(data.trainingId);
    else toast(t('app.certprog.enrolled', uiLang));
  } catch (err) {
    toast(err.message);
    if (button) button.disabled = false;
  }
}

async function openCertificate(id) {
  if (!ensureAccess()) return;
  try {
    const res = await fetch(`/api/my/certificate/${id}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(t('app.cert.notFound', uiLang));
    const data = await res.json();
    if (!data.certificate) throw new Error(t('app.cert.notFound', uiLang));
    currentCertificate = data.certificate;
    renderCertificate(els.certView, currentCertificate, uiLang);
    els.certMeta.textContent = `${currentCertificate.serial} · ${fmtDay(currentCertificate.issuedAt)}`;
    els.certMsg.textContent = '';
    closeDialog(els.bell);
    openDialog(els.certificate);
  } catch (err) {
    toast(err.message || t('app.cert.loadFailed', uiLang));
  }
}

function startWorkPoll() {
  stopWorkPoll();
  loadWork();
  workTimer = setInterval(() => {
    if (!document.hidden) loadWork();
  }, 60000);
}

function stopWorkPoll() {
  if (workTimer) clearInterval(workTimer);
  workTimer = null;
}

async function loadWork() {
  if (!staff || access !== 'active') return;
  try {
    const res = await fetch('/api/my/work', { cache: 'no-store' });
    if (!res.ok) return;
    work = await res.json();
  } catch {
    return;
  }
  renderDuty();
  renderBell();
  renderIdeas();
  renderTasks();
  if (els.who.open) {
    renderWhoCompetencies();
    renderWhoCertProgram();
  }
  const unread = (work.notices || []).filter((n) => !n.read).length;
  const badge =
    (work.pendingTrainings || []).length + unread + (work.tasks || []).length;
  els.bellDot.hidden = badge === 0;
  els.bellDot.textContent = badge > 9 ? '9+' : String(badge);
  if (mainView === 'station') loadStation();
}

function renderDuty() {
  const pending = work.pendingTrainings || [];
  const show = access === 'active' && pending.length > 0;
  els.duty.hidden = !show;
  if (!show) return;
  const first = pending[0];
  const due = first.dueAt ? fmtDay(first.dueAt) : t('app.duty.noDue', uiLang);
  els.duty.classList.toggle('is-overdue', pending.some((t) => t.overdue));
  els.dutyText.textContent =
    pending.length === 1
      ? t('app.duty.one', uiLang, { title: first.title, date: due })
      : t('app.duty.many', uiLang, { count: pending.length, date: due });
}

function notifRow(item) {
  const wrap = node('div', 'notif');
  const body = node('div', 'notif__body');
  if (item.type === 'training') {
    const tr = item.data;
    wrap.classList.add('notif--locked');
    body.appendChild(node('strong', '', tr.title));
    body.appendChild(
      node(
        'span',
        'notif__meta',
        `${t(tr.overdue ? 'app.bell.overdue' : 'app.bell.due', uiLang, { date: fmtDay(tr.dueAt) })}`
      )
    );
    body.appendChild(node('small', 'notif__note', t('app.bell.locked', uiLang)));
    wrap.appendChild(body);
    const open = node('button', 'btn btn--ghost btn--sm', t('app.bell.openTraining', uiLang));
    open.type = 'button';
    open.dataset.openTraining = String(tr.id);
    wrap.appendChild(open);
    return wrap;
  }
  const notice = item.data;
  body.appendChild(node('strong', '', notice.title));
  if (notice.body) body.appendChild(node('span', '', notice.body));
  body.appendChild(node('small', 'notif__meta', fmtDay(notice.createdAt)));
  wrap.appendChild(body);
  if (notice.kind === 'certificate' && notice.refId) {
    const view = node('button', 'btn btn--ghost btn--sm', t('app.bell.viewCertificate', uiLang));
    view.type = 'button';
    view.dataset.openCert = String(notice.refId);
    wrap.appendChild(view);
    if (notice.dismissible) {
      const dismiss = node('button', 'btn btn--ghost btn--sm', t('app.bell.dismiss', uiLang));
      dismiss.type = 'button';
      dismiss.dataset.dismissNotice = String(notice.id);
      wrap.appendChild(dismiss);
    }
    return wrap;
  }
  if (notice.kind === 'certificate_print') {
    const link = node('a', 'btn btn--ghost btn--sm', t('app.bell.printCertificate', uiLang));
    link.href = '/admin.html';
    wrap.appendChild(link);
    if (notice.dismissible) {
      const dismiss = node('button', 'btn btn--ghost btn--sm', t('app.bell.dismiss', uiLang));
      dismiss.type = 'button';
      dismiss.dataset.dismissNotice = String(notice.id);
      wrap.appendChild(dismiss);
    }
    return wrap;
  }
  const taskKind = NOTICE_TASK_KIND[notice.refType];
  if (taskKind && notice.refId) {
    const open = node('button', 'btn btn--ghost btn--sm', t('app.tasks.open', uiLang));
    open.type = 'button';
    open.dataset.openTask = `${taskKind}:${notice.refId}`;
    wrap.appendChild(open);
    return wrap;
  }
  if (notice.dismissible) {
    const dismiss = node('button', 'btn btn--ghost btn--sm', t('app.bell.dismiss', uiLang));
    dismiss.type = 'button';
    dismiss.dataset.dismissNotice = String(notice.id);
    wrap.appendChild(dismiss);
  } else {
    body.appendChild(node('small', 'notif__note', t('app.bell.locked', uiLang)));
  }
  return wrap;
}

function renderBell() {
  if (!els.bellList) return;
  const trainings = (work.pendingTrainings || []).map((data) => ({
    type: 'training',
    data,
    sort: data.dueAt
  }));
  const notices = (work.notices || []).map((data) => ({
    type: 'notice',
    data,
    sort: data.createdAt
  }));
  const items = [...trainings, ...notices].sort((a, b) => b.sort - a.sort);
  els.bellList.textContent = '';
  for (const item of items) els.bellList.appendChild(notifRow(item));
  els.bellEmpty.hidden = items.length > 0;
  els.bellRead.hidden = !notices.some((n) => !n.read);
}

function renderIdeas() {
  if (!els.ideaMine) return;
  const items = work.ideas || [];
  els.ideaMine.textContent = '';
  for (const idea of items) {
    const li = node('li', 'idea-mine__item');
    const head = node('div', 'idea-mine__head');
    head.appendChild(node('strong', '', idea.title));
    head.appendChild(
      node('span', `tag tag--${idea.status}`, t(`app.idea.status.${idea.status}`, uiLang))
    );
    li.appendChild(head);
    li.appendChild(node('small', 'notif__meta', fmtDay(idea.createdAt)));
    if (idea.adminNote) li.appendChild(node('p', 'idea-mine__note', idea.adminNote));
    els.ideaMine.appendChild(li);
  }
  els.ideaMineEmpty.hidden = items.length > 0;
}

const NOTICE_TASK_KIND = { nonconformity: 'nonconformities', near_miss: 'nearmisses' };

/* ---------------- iş istasyonu ---------------- */
const STATION_ACTION_ICONS = {
  near: ICONS.warn,
  idea: ICONS.flash,
  training: ICONS.info,
  chat: ICONS.chat
};

function stationCardFor(target) {
  return {
    workUnits: els.stationWorkCard,
    team: els.stationTeamCard,
    tasks: els.stationTaskCard,
    trainings: els.stationTrainingCard,
    certs: els.stationCertCard,
    ideas: els.stationIdeaCard,
    near: els.stationNearCard
  }[target] || null;
}

function paintMainView() {
  const stationView = access === 'active' && mainView === 'station';
  els.scroll.hidden = stationView;
  els.composerWrap.hidden = stationView;
  els.station.hidden = !stationView;
  $$('[data-view-tab]').forEach((btn) => {
    const active = btn.dataset.viewTab === mainView;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', active ? 'true' : 'false');
    btn.tabIndex = active ? 0 : -1;
  });
}

function setMainView(view, { focus = false } = {}) {
  mainView = access === 'active' ? view : 'chat';
  paintMainView();
  if (mainView === 'station') loadStation();
  else if (focus) els.input.focus({ preventScroll: true });
}

async function loadStation(force = false) {
  if (!staff || access !== 'active') return;
  if (stationLoading && !force) return;
  const seq = ++stationSeq;
  stationLoading = true;
  loadStationStock(force);
  try {
    const res = await fetch('/api/my/station', { cache: 'no-store' });
    if (!res.ok) throw new Error('station');
    const data = await res.json();
    if (seq !== stationSeq) return;
    station = data;
    renderStation();
  } catch {
    if (!station) renderStation();
  } finally {
    if (seq === stationSeq) stationLoading = false;
  }
}

async function loadStationStock(force = false) {
  if (!staff || access !== 'active') return;
  if (stationStockLoading && !force) return;
  const seq = ++stationStockSeq;
  stationStockLoading = true;
  try {
    const res = await fetch('/api/my/part-stock', { cache: 'no-store' });
    if (!res.ok) throw new Error('stock');
    const data = await res.json();
    if (seq !== stationStockSeq) return;
    stationStock = data;
  } catch {
    if (!stationStock) stationStock = { summary: {}, items: [] };
  } finally {
    if (seq === stationStockSeq) stationStockLoading = false;
  }
  renderStationStock();
}

const STATION_STOCK_STATES = {
  stock: ['app.station.stock.state.stock', 'station-item__badge--ok'],
  reserved: ['app.station.stock.state.reserved', 'station-item__badge--task'],
  assigned: ['app.station.stock.state.assigned', 'station-item__badge--task'],
  rework: ['app.station.stock.state.rework', 'station-item__badge--task'],
  blocked: ['app.station.stock.state.blocked', ''],
  retired: ['app.station.stock.state.retired', '']
};

function stationStockMatches(item) {
  if (stationStockState === 'pendingMeasure') {
    if (item.stockState !== 'stock' && item.stockState !== 'reserved') return false;
    if ((item.measurement || {}).complete) return false;
  } else if (stationStockState && item.stockState !== stationStockState) {
    return false;
  }
  if (!stationStockQuery) return true;
  const reservation = item.reservation || {};
  return [item.serial, item.designNo, item.workCenter, item.sasNo, item.location, reservation.workOrder]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .includes(stationStockQuery);
}

function setStationStockState(kind) {
  stationStockState = kind === 'total' || stationStockState === kind ? '' : kind;
  renderStationStock();
}

function renderStationStock() {
  if (!els.stationStockList) return;
  const summary = stationStock?.summary || {};
  const items = stationStock?.items || [];
  const rows = items.filter(stationStockMatches);
  els.stationStockStats?.querySelectorAll('[data-stock-stat]').forEach((btn) => {
    const kind = btn.dataset.stockStat;
    const value = kind === 'total' ? summary.total || 0 : summary[kind] || 0;
    const strong = btn.querySelector('strong');
    if (strong) strong.textContent = String(value);
    const active = Boolean(stationStockState) && stationStockState === kind;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
  });
  els.stationStockCount.textContent = items.length
    ? `${rows.length} / ${summary.total || 0}`
    : '';
  const label = stationStockState
    ? t(`app.station.stock.stat.${stationStockState}`, uiLang)
    : '';
  els.stationStockFilter.hidden = !stationStockState;
  if (stationStockState) {
    els.stationStockFilterText.textContent = t('app.station.stock.filtered', uiLang, {
      count: rows.length,
      label
    });
  }
  els.stationStockList.textContent = '';
  rows.forEach((item) => {
    const [labelKey, badgeClass] =
      STATION_STOCK_STATES[item.stockState] || STATION_STOCK_STATES.stock;
    const measurement = item.measurement || {};
    const meta = [item.designNo];
    if (item.workCenter) meta.push(item.workCenter);
    meta.push(
      measurement.complete
        ? t('app.station.stock.measureDone', uiLang)
        : t('app.station.stock.measureMissing', uiLang)
    );
    if (item.location) meta.push(item.location);
    const reservation = item.reservation;
    if (reservation) {
      meta.push(
        reservation.source === 'unit'
          ? t('app.station.stock.reservationUnit', uiLang, {
              no: reservation.unitNo,
              order: reservation.workOrder || ''
            })
          : [reservation.workOrder, reservation.by].filter(Boolean).join(' · ')
      );
    }
    if ((item.stockState === 'rework' || item.stockState === 'blocked') && item.dispositionNcRef) {
      meta.push(item.dispositionNcRef);
    }
    let extra = null;
    if (item.stockState === 'rework') {
      extra = node('span', 'station-item__actions');
      const btn = node('button', 'btn btn--ghost btn--sm', t('app.station.rework.open', uiLang));
      btn.type = 'button';
      btn.dataset.stockRework = item.id;
      extra.appendChild(btn);
    }
    els.stationStockList.appendChild(
      stationItemEl({
        badge: t(labelKey, uiLang),
        badgeClass,
        title: item.serial,
        meta,
        side: item.sasNo || '',
        extra
      })
    );
  });
  els.stationStockEmpty.hidden = rows.length > 0;
}

function openStationRework(partId) {
  if (!els.stationReworkSheet) return;
  const item = (stationStock?.items || []).find((row) => row.id === partId);
  if (!item) return;
  stationReworkPart = partId;
  els.stationReworkSub.textContent = [
    item.serial,
    item.designNo,
    item.dispositionNcRef
  ]
    .filter(Boolean)
    .join(' · ');
  els.stationReworkNote.value = '';
  els.stationReworkMsg.className = 'msg';
  els.stationReworkMsg.textContent = '';
  if (els.stationReworkSubmit) els.stationReworkSubmit.disabled = false;
  openDialog(els.stationReworkSheet);
  els.stationReworkNote.focus();
}

async function applyStationRework(event) {
  event.preventDefault();
  if (!stationReworkPart) return;
  const note = els.stationReworkNote.value.trim();
  if (note.length < 10) {
    els.stationReworkMsg.className = 'msg is-bad';
    els.stationReworkMsg.textContent = t('app.station.rework.noteShort', uiLang);
    els.stationReworkNote.focus();
    return;
  }
  if (els.stationReworkSubmit) els.stationReworkSubmit.disabled = true;
  els.stationReworkMsg.className = 'msg';
  els.stationReworkMsg.textContent = t('app.station.rework.saving', uiLang);
  try {
    const data = await postWork(
      `/api/my/parts/${encodeURIComponent(stationReworkPart)}/rework`,
      { note }
    );
    closeDialog(els.stationReworkSheet);
    stationReworkPart = null;
    toast(
      t('app.station.rework.done', uiLang, {
        serial: (data.item || {}).serial || ''
      })
    );
    await loadStationStock(true);
  } catch (err) {
    els.stationReworkMsg.className = 'msg is-bad';
    els.stationReworkMsg.textContent = err.message;
    if (els.stationReworkSubmit) els.stationReworkSubmit.disabled = false;
  }
}

function stationFirstName() {
  const first = (staff?.firstName || '').trim();
  if (first) return first;
  const name = (staff?.name || '').trim();
  return name ? name.split(/\s+/)[0] : '';
}

function stationGreetingKey(hour) {
  if (hour < 11) return 'morning';
  if (hour < 18) return 'day';
  return 'evening';
}

function stationItemEl({ badge, badgeClass = '', title, meta = [], side = '', dataset = null, extra = null }) {
  const row = dataset ? node('button', 'station-item') : node('div', 'station-item');
  if (dataset) {
    row.type = 'button';
    Object.keys(dataset).forEach((key) => {
      row.dataset[key] = dataset[key];
    });
  }
  if (badge) {
    row.appendChild(node('span', `station-item__badge${badgeClass ? ' ' + badgeClass : ''}`, badge));
  }
  const body = node('span', 'station-item__body');
  body.appendChild(node('span', 'station-item__title', title));
  const cells = meta.filter(Boolean);
  if (cells.length) {
    const metaRow = node('span', 'station-item__meta');
    cells.forEach((cell) => {
      const [text, cls] = Array.isArray(cell) ? cell : [cell, ''];
      metaRow.appendChild(node('span', cls, text));
    });
    body.appendChild(metaRow);
  }
  if (extra) body.appendChild(extra);
  row.appendChild(body);
  if (side) row.appendChild(node('span', 'station-item__side', side));
  return row;
}

function stationRouteEl(route) {
  if (!Array.isArray(route) || !route.length) return null;
  const wrap = node('span', 'station-route');
  route.forEach((step, index) => {
    if (index) wrap.appendChild(node('span', 'station-route__link'));
    const item = node(
      'span',
      `station-route__step is-${step.state === 'done' || step.state === 'active' ? step.state : 'waiting'}`
    );
    item.title = step.unit || '';
    item.appendChild(node('span', 'station-route__dot'));
    item.appendChild(node('span', 'station-route__label', step.label || ''));
    wrap.appendChild(item);
  });
  return wrap;
}

function showWorkBlock(info = {}) {
  if (!els.workBlock) return;
  const unit = (info.currentUnit || '').trim();
  const stage = (info.stageLabel || '').trim();
  const label = unit || t('app.station.work.block.unknownUnit', uiLang);
  els.workBlockBody.textContent = t('app.station.work.block.body', uiLang, {
    unit: label
  });
  els.workBlockRoute.textContent = '';
  const chip = node('span', 'station-route__step is-active');
  chip.appendChild(node('span', 'station-route__dot'));
  chip.appendChild(node('span', 'station-route__label', label));
  els.workBlockRoute.appendChild(chip);
  els.workBlockStage.textContent = stage
    ? t('app.station.work.block.stage', uiLang, { stage })
    : '';
  els.workBlockStage.hidden = !stage;
  openDialog(els.workBlock);
}

function stationWorkBtn(action, id, label) {
  const btn = node('button', 'btn btn--ghost btn--sm', label);
  btn.type = 'button';
  btn.dataset.workAct = action;
  btn.dataset.workId = id;
  return btn;
}

function stationAssignEl({ members, value = '', label, dataset }) {
  const box = node('span', 'station-item__assign');
  const select = node('select', 'station-select');
  select.setAttribute('aria-label', t('app.station.work.pick', uiLang));
  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = t('app.station.work.pick', uiLang);
  select.appendChild(placeholder);
  for (const person of members) {
    const option = document.createElement('option');
    option.value = person.id;
    option.textContent = person.name;
    if (person.id === value) option.selected = true;
    select.appendChild(option);
  }
  const btn = node('button', 'btn btn--ghost btn--sm', label);
  btn.type = 'button';
  Object.keys(dataset || {}).forEach((key) => {
    btn.dataset[key] = dataset[key];
  });
  box.appendChild(select);
  box.appendChild(btn);
  return box;
}

function stationWorkStatus(wu) {
  if (wu.ready) return t('app.station.work.done', uiLang);
  if (wu.preStatus === 'confirmed') return t('app.station.work.preDone', uiLang);
  return t('app.station.work.pending', uiLang);
}

function renderStation() {
  const data = station || {
    scope: 'self',
    scopeLabel: staff?.department || '',
    memberCount: 1,
    serverTime: Math.floor(Date.now() / 1000),
    tasks: work.tasks || [],
    trainings: (work.trainings || []).filter((tr) => !tr.completedAt),
    ideas: work.ideas || [],
    nearMisses: [],
    certificates: work.certificates || [],
    workUnits: [],
    team: null,
    program: { tracks: 0, active: 0, completed: 0 }
  };
  const tasks = data.tasks || [];
  const trainings = data.trainings || [];
  const ideas = data.ideas || [];
  const nears = data.nearMisses || [];
  const certs = data.certificates || [];
  const workUnits = data.workUnits || [];
  const team = data.team || null;
  const members = team?.members || [];
  const isLead = Boolean(team);
  const programs = data.program || { tracks: 0, active: 0, completed: 0 };
  const counts = data.counts || {
    tasks: tasks.length,
    trainings: trainings.length,
    ideas: ideas.length,
    nearMisses: nears.length,
    certificates: certs.length,
    workUnits: workUnits.length,
    programActive: programs.active || 0
  };
  const unit = data.scope === 'unit';
  const scopeLabel = deptLabel(
    (isLead && team?.scope) || data.scopeLabel || staff?.department || '',
    uiLang
  );
  const stamp = new Date((data.serverTime || Math.floor(Date.now() / 1000)) * 1000);
  const dateText = stamp.toLocaleDateString(localeFor(uiLang), {
    weekday: 'long',
    day: '2-digit',
    month: 'long'
  });
  const scopeText = t(
    isLead ? 'app.station.scopeTeam' : unit ? 'app.station.scopeUnit' : 'app.station.scopeSelf',
    uiLang,
    { scope: scopeLabel }
  );
  els.stationKicker.textContent = t('app.station.kicker', uiLang, { date: dateText, scope: scopeText });
  els.stationGreeting.textContent = t(
    `app.station.greet.${stationGreetingKey(stamp.getHours())}`,
    uiLang,
    { name: stationFirstName() }
  );
  els.stationHeadline.textContent = t(
    isLead ? 'app.station.headline.team' : unit ? 'app.station.headline.unit' : 'app.station.headline.self',
    uiLang
  );
  const notices = ideas.length + nears.length;
  els.stationSub.textContent = t(
    isLead ? 'app.station.sub.team' : unit ? 'app.station.sub.unit' : 'app.station.sub.self',
    uiLang,
    {
      tasks: counts.tasks || 0,
      trainings: counts.trainings || 0,
      notices,
      members: isLead ? (team?.counts?.members || data.memberCount || 1) : (data.memberCount || 1)
    }
  );

  const overdueTasks = tasks.filter((task) => task.overdue).length;
  const nextTraining = trainings[0];
  els.stationKpis.textContent = '';
  [
    {
      label: t('app.station.kpi.tasks', uiLang),
      value: counts.tasks || 0,
      unit: t('app.station.kpi.tasksUnit', uiLang),
      meta: overdueTasks
        ? t('app.station.kpi.tasksMeta', uiLang, { overdue: overdueTasks, total: tasks.length })
        : t('app.station.kpi.tasksMetaOk', uiLang),
      tone: overdueTasks ? 'warn' : '',
      target: 'tasks'
    },
    {
      label: t('app.station.kpi.workUnits', uiLang),
      value: counts.workUnits || 0,
      unit: t('app.station.kpi.workUnitsUnit', uiLang),
      meta: isLead
        ? t('app.station.kpi.workUnitsMeta', uiLang, { unassigned: counts.teamUnassigned || 0 })
        : t('app.station.kpi.workUnitsMetaSelf', uiLang, {
            done: workUnits.filter((item) => item.ready).length,
            total: workUnits.length
          }),
      tone: isLead && counts.teamUnassigned ? 'warn' : '',
      target: 'workUnits'
    },
    {
      label: t('app.station.kpi.trainings', uiLang),
      value: counts.trainings || 0,
      unit: t('app.station.kpi.trainingsUnit', uiLang),
      meta: t('app.station.kpi.trainingMeta', uiLang, {
        date: nextTraining?.dueAt ? fmtDay(nextTraining.dueAt) : '—'
      }),
      tone: trainings.some((tr) => tr.overdue) ? 'warn' : '',
      target: 'trainings'
    },
    {
      label: t('app.station.kpi.program', uiLang),
      value: programs.active || 0,
      unit: t('app.station.kpi.programUnit', uiLang),
      meta: t('app.station.kpi.programMeta', uiLang, {
        tracks: programs.tracks || 0,
        completed: programs.completed || 0
      }),
      tone: '',
      target: 'certs'
    },
    {
      label: t('app.station.kpi.notices', uiLang),
      value: notices,
      unit: t('app.station.kpi.noticesUnit', uiLang),
      meta: unit
        ? t('app.station.kpi.noticesMetaUnit', uiLang, { near: nears.length })
        : t('app.station.kpi.noticesMeta', uiLang, { ideas: ideas.length, near: nears.length }),
      tone: '',
      target: 'near'
    }
  ].forEach((kpi) => {
    const card = node('button', 'station-kpi' + (kpi.tone ? ` station-kpi--${kpi.tone}` : ''));
    card.type = 'button';
    card.setAttribute('role', 'listitem');
    card.dataset.stationJump = kpi.target;
    card.appendChild(node('span', 'station-kpi__top', kpi.label));
    const value = node('span', 'station-kpi__value');
    value.appendChild(document.createTextNode(String(kpi.value)));
    if (kpi.unit) value.appendChild(node('small', '', kpi.unit));
    card.appendChild(value);
    card.appendChild(node('span', 'station-kpi__meta', kpi.meta));
    els.stationKpis.appendChild(card);
  });

  els.stationActions.textContent = '';
  [
    ['near', 'app.station.action.near', 'amber'],
    ['idea', 'app.station.action.idea', 'violet'],
    ['training', 'app.station.action.training', ''],
    ['chat', 'app.station.action.chat', '']
  ].forEach(([kind, labelKey, tone]) => {
    const btn = node('button', 'station-action' + (tone ? ` station-action--${tone}` : ''));
    btn.type = 'button';
    btn.dataset.stationAction = kind;
    const icon = node('span', 'station-action__icon');
    icon.innerHTML = STATION_ACTION_ICONS[kind] || ICONS.info;
    btn.appendChild(icon);
    btn.appendChild(node('span', '', t(labelKey, uiLang)));
    els.stationActions.appendChild(btn);
  });

  els.stationWorkCard.hidden = false;
  els.stationWorkList.textContent = '';
  workUnits.slice(0, 8).forEach((wu) => {
    const routeMeta =
      wu.routed && wu.stageLabel
        ? [
            t('app.station.work.route', uiLang, {
              seq: wu.stageSeq,
              total: wu.stageTotal,
              label: wu.stageLabel,
              unit: wu.stageUnit || wu.stageLabel
            }),
            'station-item__stage'
          ]
        : '';
    const row = stationItemEl({
      badge: wu.code || 'WO',
      badgeClass: wu.ready ? 'station-item__badge--ok' : 'station-item__badge--task',
      title: t('app.station.work.title', uiLang, { code: wu.code || '', unit: wu.unitNo }),
      meta: [
        routeMeta,
        wu.serialNo || '',
        wu.assignedName
          ? t('app.station.meta.staff', uiLang, { name: wu.assignedName })
          : t('app.station.work.unassigned', uiLang)
      ],
      side: stationWorkStatus(wu),
      extra: stationRouteEl(wu.route)
    });
    if (isLead && members.length) {
      row.appendChild(
        stationAssignEl({
          members,
          value: wu.assignedStaffId,
          label: t(
            wu.assignedStaffId ? 'app.station.work.transfer' : 'app.station.work.assign',
            uiLang
          ),
          dataset: { workAssign: wu.id }
        })
      );
    } else if (!unit) {
      const box = node('span', 'station-item__assign');
      if (wu.canPre) box.appendChild(stationWorkBtn('pre', wu.id, t('app.station.work.pre', uiLang)));
      if (wu.canFinal) box.appendChild(stationWorkBtn('final', wu.id, t('app.station.work.final', uiLang)));
      if (!wu.canFinal && !wu.ready && wu.preStatus === 'confirmed') {
        box.appendChild(node('span', 'station-item__hint', t('app.station.work.partGate', uiLang)));
      }
      if (box.childNodes.length) row.appendChild(box);
    }
    els.stationWorkList.appendChild(row);
  });
  els.stationWorkCount.textContent = counts.workUnits ? String(counts.workUnits) : '';
  els.stationWorkEmpty.textContent = t(
    isLead || unit ? 'app.station.empty.workUnits' : 'app.station.empty.workUnitsSelf',
    uiLang
  );
  els.stationWorkEmpty.hidden = workUnits.length > 0;

  els.stationTeamCard.hidden = !isLead;
  els.stationTeamList.textContent = '';
  if (isLead) {
    els.stationTeamList.appendChild(
      stationItemEl({
        badge: t('app.station.team.membersBadge', uiLang),
        badgeClass: 'station-item__badge--ok',
        title: t('app.station.team.members', uiLang, { count: members.length }),
        meta: [t('app.station.team.unassigned', uiLang, { count: counts.teamUnassigned || 0 })]
      })
    );
    (team.tasks || []).slice(0, 8).forEach((task) => {
      const isNc = task.kind === 'nonconformities';
      const row = stationItemEl({
        badge: isNc
          ? t('app.station.badge.nc', uiLang)
          : t('app.station.badge.near', uiLang),
        badgeClass: isNc ? 'station-item__badge--task' : '',
        title: task.title || `#${task.id}`,
        meta: [
          t(`app.nc.status.${task.status}`, uiLang),
          task.ownerName
            ? t('app.station.meta.staff', uiLang, { name: task.ownerName })
            : t('app.station.work.unassigned', uiLang)
        ],
        side: task.refNo || ''
      });
      if (members.length) {
        row.appendChild(
          stationAssignEl({
            members,
            value: task.ownerId || '',
            label: t(
              task.ownerId ? 'app.station.work.transfer' : 'app.station.work.assign',
              uiLang
            ),
            dataset: { teamAssign: `${task.kind}:${task.id}` }
          })
        );
      }
      els.stationTeamList.appendChild(row);
    });
    const teamOpen = (team.tasks || []).length;
    els.stationTeamCount.textContent = teamOpen
      ? t('app.station.team.count', uiLang, { count: teamOpen })
      : '';
    els.stationTeamEmpty.hidden = teamOpen > 0;
  }

  const ncBadge = t('app.station.badge.nc', uiLang);
  const nearBadge = t('app.station.badge.near', uiLang);
  els.stationTaskHeading.textContent = t(
    unit ? 'app.station.card.unitTasks' : 'app.station.card.tasks',
    uiLang
  );
  els.stationTaskEmpty.textContent = t(
    unit ? 'app.station.empty.tasksUnit' : 'app.station.empty.tasks',
    uiLang
  );
  const fill = (listEl, emptyEl, countEl, rows, total) => {
    listEl.textContent = '';
    rows.forEach((row) => listEl.appendChild(row));
    countEl.textContent = total ? String(total) : '';
    emptyEl.hidden = rows.length > 0;
  };
  fill(
    els.stationTaskList,
    els.stationTaskEmpty,
    els.stationTaskCount,
    tasks.slice(0, 6).map((task) => {
      const isNc = task.kind === 'nonconformities';
      const meta = [t(`app.nc.status.${task.status}`, uiLang)];
      if (task.dueAt) {
        meta.push([
          t(task.overdue ? 'app.station.meta.overdue' : 'app.station.meta.due', uiLang, {
            date: fmtDay(task.dueAt)
          }),
          task.overdue ? 'is-overdue' : ''
        ]);
      }
      if (unit && task.staffName) {
        meta.push(t('app.station.meta.staff', uiLang, { name: task.staffName }));
      }
      return stationItemEl({
        badge: isNc ? ncBadge : nearBadge,
        badgeClass: isNc ? 'station-item__badge--task' : '',
        title: task.title || `#${task.id}`,
        meta,
        side: task.refNo || '',
        dataset: { stationTask: `${task.kind}:${task.id}` }
      });
    }),
    counts.tasks || 0
  );
  fill(
    els.stationTrainingList,
    els.stationTrainingEmpty,
    els.stationTrainingCount,
    trainings.slice(0, 6).map((tr) =>
      stationItemEl({
        badge: t('app.station.badge.training', uiLang),
        badgeClass: 'station-item__badge--ok',
        title: tr.title,
        meta: [
          [
            tr.dueAt
              ? t(tr.overdue ? 'app.station.meta.overdue' : 'app.station.meta.due', uiLang, {
                  date: fmtDay(tr.dueAt)
                })
              : '',
            tr.overdue ? 'is-overdue' : ''
          ],
          unit && tr.staffName ? t('app.station.meta.staff', uiLang, { name: tr.staffName }) : ''
        ],
        dataset: { stationTraining: String(tr.id) }
      })
    ),
    counts.trainings || 0
  );
  fill(
    els.stationCertList,
    els.stationCertEmpty,
    els.stationCertCount,
    certs.slice(0, 6).map((cert) =>
      stationItemEl({
        badge: 'OK',
        badgeClass: 'station-item__badge--ok',
        title: cert.title,
        meta: [
          `${cert.serial} · ${fmtDay(cert.issuedAt)}`,
          unit && cert.staffName ? t('app.station.meta.staff', uiLang, { name: cert.staffName }) : ''
        ],
        dataset: { stationCert: String(cert.id) }
      })
    ),
    counts.certificates || 0
  );
  fill(
    els.stationIdeaList,
    els.stationIdeaEmpty,
    els.stationIdeaCount,
    ideas.slice(0, 5).map((idea) =>
      stationItemEl({
        badge: t('app.station.badge.idea', uiLang),
        badgeClass: 'station-item__badge--task',
        title: idea.title,
        meta: [
          t(`app.idea.status.${idea.status}`, uiLang),
          fmtDay(idea.createdAt),
          unit && idea.staffName ? t('app.station.meta.staff', uiLang, { name: idea.staffName }) : ''
        ],
        side: idea.refNo || ''
      })
    ),
    counts.ideas || 0
  );
  fill(
    els.stationNearList,
    els.stationNearEmpty,
    els.stationNearCount,
    nears.slice(0, 5).map((near) =>
      stationItemEl({
        badge: nearBadge,
        title: near.title,
        meta: [
          t(`app.nc.status.${near.status}`, uiLang),
          unit && near.staffName ? t('app.station.meta.staff', uiLang, { name: near.staffName }) : '',
          fmtDay(near.createdAt)
        ],
        side: near.refNo || ''
      })
    ),
    counts.nearMisses || 0
  );
  els.stationIdeaCard.hidden = unit;
  if (stationStock) renderStationStock();
}

function flashStationCard(target) {
  const card = stationCardFor(target);
  if (!card) return;
  card.scrollIntoView({ behavior: 'smooth', block: 'start' });
  card.classList.remove('is-flash');
  void card.offsetWidth;
  card.classList.add('is-flash');
  setTimeout(() => card.classList.remove('is-flash'), 1300);
}

function bindStation() {
  if (!els.viewTabs) return;
  els.viewTabs.addEventListener('click', (event) => {
    const tab = event.target.closest('[data-view-tab]');
    if (tab) setMainView(tab.dataset.viewTab);
  });
  els.stationStockSearch?.addEventListener('input', () => {
    stationStockQuery = els.stationStockSearch.value.trim().toLowerCase();
    renderStationStock();
  });
  els.station.addEventListener('click', async (event) => {
    const rework = event.target.closest('[data-stock-rework]');
    if (rework) {
      openStationRework(rework.dataset.stockRework);
      return;
    }
    const stockStat = event.target.closest('[data-stock-stat]');
    if (stockStat) {
      setStationStockState(stockStat.dataset.stockStat);
      return;
    }
    if (event.target.closest('#stationStockClear')) {
      setStationStockState('total');
      return;
    }
    if (event.target.closest('#stationStockRefresh')) {
      loadStationStock(true);
      return;
    }
    const kpi = event.target.closest('[data-station-jump]');
    if (kpi) {
      flashStationCard(kpi.dataset.stationJump);
      return;
    }
    const workAct = event.target.closest('[data-work-act]');
    if (workAct) {
      workAct.disabled = true;
      try {
        const res = await postWork('/api/my/work-unit', {
          id: workAct.dataset.workId,
          action: workAct.dataset.workAct
        });
        toast(t('app.station.work.advanceOk', uiLang));
        if (station && res.workUnit) {
          station.workUnits = station.workUnits || [];
          const idx = station.workUnits.findIndex((item) => item.id === res.workUnit.id);
          if (idx >= 0) station.workUnits[idx] = res.workUnit;
          else station.workUnits.unshift(res.workUnit);
          renderStation();
        }
        loadStation(true);
      } catch (err) {
        if (err.code === 'wrong_stage') {
          showWorkBlock(err.data || {});
          loadStation(true);
          return;
        }
        toast(
          err.code === 'part_match' ? t('app.station.work.partGate', uiLang) : err.message
        );
        workAct.disabled = false;
      }
      return;
    }
    const assignBtn =
      event.target.closest('[data-work-assign]') || event.target.closest('[data-team-assign]');
    if (assignBtn) {
      const row = assignBtn.closest('.station-item');
      const select = row ? row.querySelector('select') : null;
      if (!select || !select.value) {
        toast(t('app.station.work.pick', uiLang));
        return;
      }
      const isWork = Boolean(assignBtn.dataset.workAssign);
      const [taskKind, taskId] = (assignBtn.dataset.teamAssign || '').split(':');
      const payload = isWork
        ? { kind: 'work', id: assignBtn.dataset.workAssign, staffId: select.value }
        : { kind: taskKind, id: Number(taskId), staffId: select.value };
      assignBtn.disabled = true;
      try {
        await postWork('/api/my/assign', payload);
        toast(t('app.station.work.assignOk', uiLang));
        loadStation(true);
      } catch (err) {
        if (err.code === 'wrong_stage') {
          showWorkBlock(err.data || {});
          loadStation(true);
          return;
        }
        toast(err.message);
        assignBtn.disabled = false;
      }
      return;
    }
    const action = event.target.closest('[data-station-action]');
    if (action) {
      const kind = action.dataset.stationAction;
      if (kind === 'near') openWork('near');
      else if (kind === 'idea') openWork('idea');
      else if (kind === 'training') flashStationCard('trainings');
      else if (kind === 'chat') setMainView('chat', { focus: true });
      return;
    }
    const task = event.target.closest('[data-station-task]');
    if (task) {
      const [kind, id] = task.dataset.stationTask.split(':');
      openWork('tasks');
      openTaskById(kind, Number(id));
      return;
    }
    const training = event.target.closest('[data-station-training]');
    if (training) {
      openTrainingSheet(Number(training.dataset.stationTraining));
      return;
    }
    const cert = event.target.closest('[data-station-cert]');
    if (cert) openCertificate(Number(cert.dataset.stationCert));
  });
}
let currentTask = null;

function fmtStamp(stamp) {
  if (!stamp) return '—';
  return new Date(stamp * 1000).toLocaleString(localeFor(uiLang), {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function taskKindLabel(kind) {
  return t(kind === 'nonconformities' ? 'app.work.tab.nc' : 'app.work.tab.near', uiLang);
}

function renderTasks() {
  if (!els.taskList) return;
  const items = work.tasks || [];
  els.taskList.textContent = '';
  for (const task of items) {
    const li = node('li', 'task-list__row');
    const btn = node('button', 'task-item');
    btn.type = 'button';
    btn.dataset.taskOpen = `${task.kind}:${task.id}`;
    const head = node('div', 'task-item__head');
    head.appendChild(node('strong', '', task.title || `#${task.id}`));
    head.appendChild(
      node('span', `tag tag--${task.status}`, t(`app.nc.status.${task.status}`, uiLang))
    );
    btn.appendChild(head);
    const meta = node('div', 'task-item__meta');
    meta.appendChild(node('span', '', taskKindLabel(task.kind)));
    if (task.department) meta.appendChild(node('span', '', task.department));
    if (task.dueAt) {
      meta.appendChild(
        node(
          'span',
          task.overdue ? 'is-overdue' : '',
          t('app.tasks.due', uiLang, { date: fmtDay(task.dueAt) })
        )
      );
    }
    if (task.photo) meta.appendChild(node('span', '', t('app.tasks.hasPhoto', uiLang)));
    btn.appendChild(meta);
    if (task.description) {
      btn.appendChild(node('span', 'task-item__snippet', task.description));
    }
    li.appendChild(btn);
    els.taskList.appendChild(li);
  }
  els.taskEmpty.hidden = items.length > 0;
}

function showTaskList() {
  els.taskListView.hidden = false;
  els.taskDetail.hidden = true;
  currentTask = null;
}

async function openTaskById(kind, id) {
  if (!ensureAccess()) return;
  try {
    const res = await fetch(`/api/tasks/${kind}/${id}`, { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || t('app.tasks.failed', uiLang));
    currentTask = data.task;
  } catch (err) {
    toast(err.message);
    return;
  }
  const task = currentTask;
  els.taskListView.hidden = true;
  els.taskDetail.hidden = false;
  els.taskTitle.textContent = task.title || `#${task.id}`;
  els.taskTags.textContent = '';
  els.taskTags.appendChild(
    node('span', `tag tag--${task.status}`, t(`app.nc.status.${task.status}`, uiLang))
  );
  els.taskTags.appendChild(node('span', 'tag', taskKindLabel(task.kind)));
  if (task.refNo) els.taskTags.appendChild(node('span', 'tag tag--ref', task.refNo));
  const photoName = task.photo ? `/api/photo/${encodeURIComponent(task.photo)}` : '';
  if (photoName) {
    els.taskPhoto.src = photoName;
    els.taskPhotoWrap.hidden = false;
  } else {
    els.taskPhoto.removeAttribute('src');
    els.taskPhotoWrap.hidden = true;
  }
  els.taskMeta.textContent = '';
  const meta = [
    ['app.task.meta.reporter', task.anonymous ? t('app.near.anonymousShort', uiLang) : task.staffName || '—'],
    ['app.task.meta.department', task.department || '—'],
    ['app.task.meta.created', fmtStamp(task.createdAt)],
    [task.kind === 'nonconformities' ? 'app.task.meta.workRef' : 'app.task.meta.location',
      (task.kind === 'nonconformities' ? task.workRef : task.location) || '—'],
    ['app.task.meta.category',
      task.kind === 'nonconformities'
        ? t(`app.nc.cat.${task.category}`, uiLang)
        : t(`app.near.h.${task.hazard}`, uiLang)],
    ['app.task.meta.due', task.dueAt ? fmtDay(task.dueAt) : '—']
  ];
  if (task.kind === 'nonconformities') {
    meta.push(['app.task.meta.design', task.designNo || '—']);
    meta.push(['app.task.meta.serial', task.serialNo || '—']);
    meta.push(['app.task.meta.subassembly', task.subassemblyNo || '—']);
    meta.push([
      'app.task.meta.test',
      task.testType ? t(`app.nc.test.${task.testType}`, uiLang) : '—'
    ]);
    if (task.componentCode) {
      meta.push([
        'app.task.meta.component',
        t(`app.nc.comp.${task.componentCode}`, uiLang)
      ]);
    }
    if (task.componentLot) {
      meta.push(['app.task.meta.componentLot', task.componentLot]);
    }
    if (task.rpn) {
      meta.push([
        'app.task.meta.rpn',
        `${task.rpn} · S${task.rpnS}/O${task.rpnO}/D${task.rpnD} · ${t(
          `app.rpn.band.${task.rpnBand}`,
          uiLang
        )}`
      ]);
    }
  }
  for (const [key, value] of meta) {
    const wrap = node('div');
    wrap.appendChild(node('dt', '', t(key, uiLang)));
    wrap.appendChild(node('dd', '', value));
    els.taskMeta.appendChild(wrap);
  }
  els.taskDesc.textContent = task.description || '';
  if (task.kind === 'nonconformities' && task.technicalDetail) {
    const technical = node('p', 'task-desc task-desc--technical');
    technical.appendChild(node('strong', '', t('app.task.meta.technical', uiLang) + ': '));
    technical.appendChild(document.createTextNode(task.technicalDetail));
    els.taskDesc.appendChild(technical);
  }
  taskMemoryMatches = Array.isArray(task.similar) ? task.similar : [];
  showMemory(els.taskMemory, els.taskMemoryList, taskMemoryMatches);
  els.taskPhotoTags.textContent = '';
  const tags = Array.isArray(task.photoTags) ? task.photoTags : [];
  if (tags.length) {
    els.taskPhotoTags.hidden = false;
    for (const tag of tags) {
      els.taskPhotoTags.appendChild(
        node('span', 'tag tag--photo', t(`app.photo.tag.${tag}`, uiLang))
      );
    }
  } else {
    els.taskPhotoTags.hidden = true;
  }
  const canAct = Boolean(task.canAct);
  els.taskNoteForm.hidden = !task.canNote;
  els.taskNcForm.hidden = task.kind !== 'nonconformities';
  els.taskNearForm.hidden = task.kind !== 'nearmisses';
  els.taskCloseRow.hidden = !canAct;
  els.taskSave.hidden = !canAct;
  els.taskClose.checked = false;
  els.taskMsg.textContent = task.status === 'closed' ? t('app.task.closed', uiLang) : '';
  els.taskMsg.className = 'form-note' + (task.status === 'closed' ? ' is-good' : '');
  els.taskSupplier.value = task.supplier || '';
  els.taskLot.value = task.lot || '';
  els.taskRoot.value = task.rootCause || '';
  els.taskActionType.value = task.actionType || '';
  els.taskActionNote.value = task.actionNote || '';
  els.taskRpnS.value = task.rpnS || '';
  els.taskRpnO.value = task.rpnO || '';
  els.taskRpnD.value = task.rpnD || '';
  els.taskRpnNote.value = task.rpnNote || '';
  paintRpnValue();
  els.taskRisk.value = task.riskLevel || '';
  els.taskRiskNote.value = task.riskNote || '';
  els.taskCorrective.value = task.correctiveAction || '';
  els.taskActionDue.value = task.actionDue
    ? new Date(task.actionDue * 1000).toISOString().slice(0, 10)
    : '';
  const canTransfer = Boolean(task.canTransfer) && task.kind !== 'ideas';
  els.taskTransfer.hidden = !canTransfer;
  els.taskTransferMsg.textContent = '';
  els.taskTransferNote.value = '';
  els.taskTransferStaff.textContent = '';
  if (canTransfer) {
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = t('app.task.transfer.pick', uiLang);
    els.taskTransferStaff.appendChild(placeholder);
    for (const person of task.staff || []) {
      if (person.id === task.ownerId) continue;
      const option = document.createElement('option');
      option.value = person.id;
      option.textContent = person.department
        ? `${person.name} · ${person.department}`
        : person.name;
      els.taskTransferStaff.appendChild(option);
    }
  }
  els.taskCloseHint.hidden = !canAct;
  els.taskReviewNote.value = '';
  els.taskNoteMsg.textContent = '';
  els.taskNoteMsg.className = 'form-note';
  els.taskHistory.textContent = '';
  for (const entry of task.history || []) {
    const li = node('li', 'task-history__item');
    li.appendChild(node('strong', '', entry.actorName || t('app.task.system', uiLang)));
    const summary =
      entry.action === 'inspection_note'
        ? `${t('app.task.noteLabel', uiLang)}: ${entry.summary || ''}`
        : entry.summary || entry.action;
    li.appendChild(node('span', '', summary));
    li.appendChild(node('small', '', fmtStamp(entry.createdAt)));
    els.taskHistory.appendChild(li);
  }
}

async function submitTaskAction() {
  if (!currentTask) return;
  const kind = currentTask.kind;
  const payload = { close: els.taskClose.checked };
  if (kind === 'nonconformities') {
    payload.supplier = els.taskSupplier.value.trim();
    payload.lot = els.taskLot.value.trim();
    payload.rootCause = els.taskRoot.value;
    payload.actionType = els.taskActionType.value;
    payload.actionNote = els.taskActionNote.value.trim();
    payload.rpnS = Number(els.taskRpnS.value) || 0;
    payload.rpnO = Number(els.taskRpnO.value) || 0;
    payload.rpnD = Number(els.taskRpnD.value) || 0;
    payload.rpnNote = els.taskRpnNote.value.trim();
    if (payload.close && payload.actionNote.length < 15) {
      els.taskMsg.textContent = t('app.task.closeHint', uiLang);
      els.taskMsg.className = 'form-note is-bad';
      els.taskActionNote.focus();
      return;
    }
    if (!(payload.supplier || payload.lot || payload.rootCause || payload.actionType || payload.actionNote)) {
      els.taskMsg.textContent = t('app.task.fill', uiLang);
      els.taskMsg.className = 'form-note is-bad';
      return;
    }
  } else {
    payload.riskLevel = els.taskRisk.value;
    payload.riskNote = els.taskRiskNote.value.trim();
    payload.correctiveAction = els.taskCorrective.value.trim();
    payload.actionDue = els.taskActionDue.value;
    if (!(payload.riskLevel || payload.riskNote || payload.correctiveAction)) {
      els.taskMsg.textContent = t('app.task.fill', uiLang);
      els.taskMsg.className = 'form-note is-bad';
      return;
    }
  }
  els.taskSave.disabled = true;
  try {
    await postWork(`/api/tasks/${kind}/${currentTask.id}`, payload);
    toast(t('app.task.saved', uiLang));
    await loadWork();
    await openTaskById(kind, currentTask.id);
  } catch (err) {
    els.taskMsg.textContent = err.message;
    els.taskMsg.className = 'form-note is-bad';
  } finally {
    els.taskSave.disabled = false;
  }
}

async function submitTaskNote() {
  if (!currentTask || !currentTask.canNote) return;
  const note = els.taskReviewNote.value.trim();
  if (!note) {
    els.taskNoteMsg.textContent = t('app.task.noteRequired', uiLang);
    els.taskNoteMsg.className = 'form-note is-bad';
    els.taskReviewNote.focus();
    return;
  }
  const task = currentTask;
  els.taskNoteSave.disabled = true;
  els.taskNoteMsg.textContent = '';
  els.taskNoteMsg.className = 'form-note';
  try {
    await postWork(`/api/tasks/${task.kind}/${task.id}/notes`, { note });
    toast(t('app.task.noteSaved', uiLang));
    await openTaskById(task.kind, task.id);
  } catch (error) {
    els.taskNoteMsg.textContent = error.message;
    els.taskNoteMsg.className = 'form-note is-bad';
  } finally {
    els.taskNoteSave.disabled = false;
  }
}

function paintRpnValue() {
  const s = Number(els.taskRpnS.value) || 0;
  const o = Number(els.taskRpnO.value) || 0;
  const d = Number(els.taskRpnD.value) || 0;
  const value = s && o && d ? s * o * d : 0;
  if (!value) {
    els.taskRpnValue.textContent = '—';
    els.taskRpnValue.dataset.band = '';
    return;
  }
  els.taskRpnValue.textContent = String(value);
  const band = value >= 200 ? 'critical' : value >= 100 ? 'high' : value >= 40 ? 'medium' : 'low';
  els.taskRpnValue.dataset.band = band;
  els.taskRpnValue.title = t(`app.rpn.band.${band}`, uiLang);
}

async function suggestRpn() {
  if (!currentTask) return;
  els.taskRpnSuggest.disabled = true;
  try {
    const out = await postWork(
      `/api/tasks/nonconformities/${currentTask.id}/fmea`,
      { note: els.taskActionNote.value.trim() }
    );
    els.taskRpnS.value = out.severity;
    els.taskRpnO.value = out.occurrence;
    els.taskRpnD.value = out.detection;
    els.taskRpnNote.value = out.note || '';
    paintRpnValue();
    toast(t(out.source === 'profesor' ? 'app.task.fmea.byProfesor' : 'app.task.fmea.byRule', uiLang));
  } catch (err) {
    els.taskMsg.textContent = err.message;
    els.taskMsg.className = 'form-note is-bad';
  } finally {
    els.taskRpnSuggest.disabled = false;
  }
}

async function transferCurrentTask() {
  if (!currentTask) return;
  const targetId = els.taskTransferStaff.value;
  if (!targetId) {
    els.taskTransferMsg.textContent = t('app.task.transfer.pick', uiLang);
    els.taskTransferMsg.className = 'form-note is-bad';
    return;
  }
  els.taskTransferBtn.disabled = true;
  try {
    await postWork(`/api/tasks/${currentTask.kind}/${currentTask.id}/transfer`, {
      targetId,
      note: els.taskTransferNote.value.trim()
    });
    toast(t('app.task.transfer.ok', uiLang));
    await loadWork();
    await openTaskById(currentTask.kind, currentTask.id);
  } catch (err) {
    els.taskTransferMsg.textContent = err.message;
    els.taskTransferMsg.className = 'form-note is-bad';
  } finally {
    els.taskTransferBtn.disabled = false;
  }
}

function openPhotoView(src) {
  if (!src) return;
  const fresh = src.startsWith('/api/photo/')
    ? `${src.split('?')[0]}?v=${Date.now()}`
    : src;
  els.photoViewImg.classList.remove('is-actual');
  if (els.photoViewFit) {
    els.photoViewFit.textContent = t('app.photo.actual', uiLang);
    els.photoViewFit.setAttribute('aria-pressed', 'false');
  }
  if (els.photoViewSize) els.photoViewSize.textContent = '';
  els.photoViewImg.onload = () => {
    if (els.photoViewSize) {
      els.photoViewSize.textContent =
        `${els.photoViewImg.naturalWidth} × ${els.photoViewImg.naturalHeight}`;
    }
  };
  els.photoViewImg.src = fresh;
  openDialog(els.photoView);
}

function switchWorkTab(tab) {
  $$('[data-work-tab]').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.workTab === tab);
  });
  if (tab !== 'nc' && els.workTabNc) els.workTabNc.hidden = true;
  ['nc', 'near', 'idea', 'tasks'].forEach((name) => {
    $(`#pane-${name}`).hidden = name !== tab;
  });
  if (tab === 'near') {
    if (!els.nearEventAt.value) els.nearEventAt.value = nearLocalStamp();
    paintNearRisk();
    paintNearPhoto();
  }
  if (tab === 'idea') renderIdeas();
  if (tab === 'tasks') {
    showTaskList();
    renderTasks();
  }
}

const NC_HINTS = { material: 'purchase', labor: 'quality', process: 'quality', subassembly: 'quality' };
const NC_SUPPLIER_CATEGORIES = new Set(['material', 'assembly', 'test']);
const NC_COMPONENT_CATEGORIES = new Set(['material', 'assembly', 'test']);
const NC_PROCESS_CATEGORIES = new Set(['labor', 'subassembly', 'process']);
let ncInsight = null;
let ncInsightSeq = 0;
let ncInsightDismissed = false;
let taskMemoryMatches = [];
let ncMemoryTimer = 0;

function syncNcCategory() {
  const category = els.ncCategory.value;
  const hint = NC_HINTS[category] || 'quality';
  els.ncRouteHint.dataset.route = hint;
  els.ncRouteHint.textContent = t('app.nc.route.' + hint, uiLang);
  els.ncMaterialBlock.hidden = !NC_SUPPLIER_CATEGORIES.has(category);
  els.ncComponentBlock.hidden = !NC_COMPONENT_CATEGORIES.has(category);
  if (els.ncComponentBlock.hidden) {
    els.ncComponent.value = '';
    els.ncComponentLot.value = '';
  }
  els.ncProcessBlock.hidden = !NC_PROCESS_CATEGORIES.has(category);
}

function memoryDate(stamp) {
  return stamp ? fmtDay(stamp) : '';
}

const MEMORY_REASON_KEYS = {
  design: 'app.memory.reason.design',
  serial: 'app.memory.reason.serial',
  test: 'app.memory.reason.test',
  category: 'app.memory.reason.category',
  text: 'app.memory.reason.text'
};

function renderMemoryList(list, matches) {
  list.textContent = '';
  for (const match of matches || []) {
    const li = node('li', 'memory__item');
    const head = node('div', 'memory__head');
    head.appendChild(node('strong', '', match.refNo || `#${match.id}`));
    if (match.title) head.appendChild(node('span', '', match.title));
    li.appendChild(head);
    const meta = node('div', 'memory__meta');
    if (match.designNo) meta.appendChild(node('span', '', t('app.memory.design', uiLang, { value: match.designNo })));
    if (match.serialNo) meta.appendChild(node('span', '', t('app.memory.serial', uiLang, { value: match.serialNo })));
    if (match.closedAt) meta.appendChild(node('span', '', t('app.memory.closed', uiLang, { date: memoryDate(match.closedAt) })));
    for (const reason of match.reasons || []) {
      const key = MEMORY_REASON_KEYS[reason];
      if (key) meta.appendChild(node('span', 'memory__reason', t(key, uiLang)));
    }
    if (match.verified) {
      meta.appendChild(
        node('span', '', t(match.source === 'lesson' ? 'app.insight.verifiedLesson' : 'app.memory.verified', uiLang))
      );
    }
    li.appendChild(meta);
    if (match.solution) {
      const solution = node('p', 'memory__solution');
      solution.appendChild(node('span', '', t('app.memory.solution', uiLang)));
      solution.appendChild(node('em', '', match.solution));
      li.appendChild(solution);
    }
    list.appendChild(li);
  }
}

function showMemory(box, list, matches) {
  if (!box || !list) return;
  if (!matches || !matches.length) {
    box.hidden = true;
    list.hidden = true;
    list.textContent = '';
    return;
  }
  box.hidden = false;
  list.hidden = true;
  renderMemoryList(list, matches);
}

async function fetchInsights(params) {
  const query = new URLSearchParams(params);
  const res = await fetch(`/api/reports/insights?${query.toString()}`, { cache: 'no-store' });
  if (!res.ok) return null;
  return res.json();
}

function insightCauses(testType) {
  const out = [];
  for (let index = 1; index <= 6; index += 1) {
    const key = `app.insight.cause.${testType}.${index}`;
    const text = t(key, uiLang);
    if (text === key) break;
    out.push(text);
  }
  return out;
}

function testTypeLabel(testType) {
  if (!testType) return '';
  const key = `app.nc.test.${testType}`;
  const label = t(key, uiLang);
  return label === key ? testType : label;
}

function insightStatusLabel(status) {
  if (status === 'closed') return t('app.insight.status.closed', uiLang);
  if (status === 'review') return t('app.insight.status.review', uiLang);
  return t('app.insight.status.open', uiLang);
}

function renderInsightRecords(list, records) {
  list.textContent = '';
  for (const record of records || []) {
    const li = node('li', 'memory__item');
    const head = node('div', 'memory__head');
    head.appendChild(node('strong', '', record.refNo || `#${record.id}`));
    if (record.title) head.appendChild(node('span', '', record.title));
    li.appendChild(head);
    const meta = node('div', 'memory__meta');
    meta.appendChild(node('span', '', insightStatusLabel(record.status)));
    if (record.closedAt) {
      meta.appendChild(node('span', '', t('app.memory.closed', uiLang, { date: memoryDate(record.closedAt) })));
    }
    if (record.rootCause) {
      const key = `app.task.root.${record.rootCause}`;
      const label = t(key, uiLang);
      meta.appendChild(node('span', 'memory__reason', label === key ? record.rootCause : label));
    }
    if (record.designMatch) meta.appendChild(node('span', '', t('app.memory.reason.design', uiLang)));
    if (record.serialMatch) meta.appendChild(node('span', '', t('app.memory.reason.serial', uiLang)));
    if (record.verified) {
      meta.appendChild(
        node(
          'span',
          '',
          t(record.source === 'lesson' ? 'app.insight.verifiedLesson' : 'app.memory.verified', uiLang)
        )
      );
    }
    li.appendChild(meta);
    if (record.conclusion) {
      const conclusion = node('p', 'memory__solution');
      conclusion.appendChild(node('span', '', t('app.insight.conclusion', uiLang)));
      conclusion.appendChild(node('em', '', record.conclusion));
      li.appendChild(conclusion);
    }
    if (record.solution) {
      const solution = node('p', 'memory__solution');
      solution.appendChild(node('span', '', t('app.insight.lesson', uiLang)));
      solution.appendChild(node('em', '', record.solution));
      li.appendChild(solution);
    }
    list.appendChild(li);
  }
}

function renderNcInsight() {
  const insight = ncInsight;
  const testType = els.ncTestType.value;
  if (!insight || !testType || ncInsightDismissed) {
    els.ncMemory.hidden = true;
    return;
  }
  const history = insight.history || { total: 0, open: 0, closed: 0, records: [] };
  const hasHistory = history.total > 0;
  const causes = insightCauses(testType);
  if (!causes.length && !hasHistory && !(insight.matches || []).length) {
    els.ncMemory.hidden = true;
    return;
  }
  els.ncMemory.hidden = false;
  const label = testTypeLabel(testType);
  els.ncMemorySub.textContent = t('app.insight.subFor', uiLang, { test: label });
  if (insight.pattern?.warning) {
    els.ncMemoryAlert.hidden = false;
    els.ncMemoryAlert.textContent = t('app.insight.alert', uiLang, {
      count: insight.pattern.repeats,
      threshold: insight.pattern.threshold
    });
  } else {
    els.ncMemoryAlert.hidden = true;
    els.ncMemoryAlert.textContent = '';
  }
  if (causes.length) {
    els.ncMemoryWhy.hidden = false;
    els.ncMemoryWhyTitle.textContent = t('app.insight.whyTitle', uiLang, { test: label });
    els.ncMemoryWhyList.textContent = '';
    for (const cause of causes) {
      els.ncMemoryWhyList.appendChild(node('li', '', cause));
    }
  } else {
    els.ncMemoryWhy.hidden = true;
    els.ncMemoryWhyList.textContent = '';
  }
  if (hasHistory) {
    els.ncMemoryHistory.hidden = false;
    els.ncMemoryHistoryMeta.textContent = t('app.insight.historyMeta', uiLang, {
      total: history.total,
      open: history.open,
      closed: history.closed
    });
    renderInsightRecords(els.ncMemoryList, history.records);
  } else if ((insight.matches || []).length) {
    els.ncMemoryHistory.hidden = false;
    els.ncMemoryHistoryMeta.textContent = t('app.insight.historyMeta', uiLang, {
      total: insight.matches.length,
      open: 0,
      closed: insight.matches.length
    });
    renderMemoryList(els.ncMemoryList, insight.matches);
  } else {
    els.ncMemoryHistory.hidden = true;
    els.ncMemoryList.textContent = '';
  }
  els.ncMemoryEmpty.hidden = hasHistory || (insight.matches || []).length > 0;
  els.ncMemoryAsk.hidden = !causes.length && !hasHistory;
}

function resetNcInsight() {
  ncInsight = null;
  ncInsightSeq += 1;
  ncInsightDismissed = false;
  els.ncMemory.hidden = true;
  els.ncMemoryAlert.hidden = true;
  els.ncMemoryWhy.hidden = true;
  els.ncMemoryHistory.hidden = true;
  els.ncMemoryEmpty.hidden = true;
  els.ncMemoryWhyList.textContent = '';
  els.ncMemoryList.textContent = '';
}

function scheduleNcMemory(resetDismiss = false) {
  if (resetDismiss) ncInsightDismissed = false;
  const signal =
    els.ncTitle.value.trim() ||
    els.ncDesc.value.trim() ||
    els.ncDesign.value.trim() ||
    els.ncSerial.value.trim() ||
    els.ncTestType.value;
  if (!signal && !els.ncTestType.value) {
    resetNcInsight();
    return;
  }
  clearTimeout(ncMemoryTimer);
  const seq = ++ncInsightSeq;
  ncMemoryTimer = setTimeout(async () => {
    try {
      const data = await fetchInsights({
        kind: 'nonconformities',
        category: els.ncCategory.value,
        title: els.ncTitle.value.trim(),
        description: els.ncDesc.value.trim(),
        designNo: els.ncDesign.value.trim(),
        serialNo: els.ncSerial.value.trim(),
        testType: els.ncTestType.value
      });
      if (seq !== ncInsightSeq) return;
      ncInsight = data;
      renderNcInsight();
    } catch {
      /* hafıza motoru sessizce atlanır */
    }
  }, 450);
}

function askProfesorAboutTest() {
  const testType = els.ncTestType.value;
  const key = `app.insight.question.${testType}`;
  let question = t(key, uiLang);
  if (question === key) question = t('app.insight.question.default', uiLang);
  if (!question || question.startsWith('app.insight.question.')) return;
  closeDialog(els.work);
  els.input.value = question;
  els.input.dispatchEvent(new Event('input', { bubbles: true }));
  els.input.focus({ preventScroll: false });
}

const NC_PRECHECK_ITEMS = {
  contact_resistance: [
    'app.precheck.contact_resistance.1',
    'app.precheck.contact_resistance.2',
    'app.precheck.contact_resistance.3'
  ],
  continuity: [
    'app.precheck.continuity.1',
    'app.precheck.continuity.2',
    'app.precheck.continuity.3',
    'app.precheck.continuity.4',
    'app.precheck.continuity.5',
    'app.precheck.continuity.6'
  ],
  dimensional: ['app.precheck.dimensional.1', 'app.precheck.dimensional.2', 'app.precheck.dimensional.3'],
  insulation: ['app.precheck.insulation.1', 'app.precheck.insulation.2', 'app.precheck.insulation.3'],
  leakage_current: [
    'app.precheck.leakage_current.1',
    'app.precheck.leakage_current.2',
    'app.precheck.leakage_current.3'
  ],
  temperature_rise: [
    'app.precheck.temperature_rise.1',
    'app.precheck.temperature_rise.2',
    'app.precheck.temperature_rise.3'
  ],
  load_test: [
    'app.precheck.load_test.1',
    'app.precheck.load_test.2',
    'app.precheck.load_test.3'
  ],
  visual: ['app.precheck.visual.1', 'app.precheck.visual.2', 'app.precheck.visual.3'],
  other: ['app.precheck.other.1', 'app.precheck.other.2', 'app.precheck.other.3']
};
const ncPrecheckSkipped = new Set();

function ncPrecheckBoxes() {
  return $$('#ncPrecheckList input[type="checkbox"]');
}

function ncPrecheckChecked() {
  return ncPrecheckBoxes()
    .filter((box) => box.checked)
    .map((box) => box.value);
}

function updateNcPrecheckStatus() {
  if (els.ncPrecheck.dataset.status !== 'reviewed') {
    els.ncPrecheckStatus.textContent = '';
    return;
  }
  els.ncPrecheckStatus.textContent = t('app.precheck.reviewed', uiLang, {
    checked: ncPrecheckChecked().length,
    total: ncPrecheckBoxes().length
  });
}

function renderNcPrecheck() {
  const testType = els.ncTestType.value;
  const items = NC_PRECHECK_ITEMS[testType] || [];
  const keepChecked =
    els.ncPrecheck.dataset.testType === testType ? new Set(ncPrecheckChecked()) : new Set();
  if (els.ncPrecheck.dataset.testType !== testType) {
    els.ncPrecheck.dataset.testType = testType;
    els.ncPrecheck.dataset.status = '';
  }
  els.ncPrecheckList.textContent = '';
  els.ncPrecheckStatus.textContent = '';
  const skipped = ncPrecheckSkipped.has(testType);
  els.ncPrecheck.hidden = !items.length || skipped;
  els.ncPrecheckReopen.hidden = !items.length || !skipped;
  if (!items.length) {
    els.ncPrecheck.dataset.status = '';
    return;
  }
  items.forEach((key, index) => {
    const li = node('li', 'precheck__item');
    const label = node('label', 'precheck__label');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.value = `${testType}.${index + 1}`;
    box.checked = keepChecked.has(box.value);
    label.appendChild(box);
    label.appendChild(node('span', '', t(key, uiLang)));
    li.appendChild(label);
    els.ncPrecheckList.appendChild(li);
  });
  updateNcPrecheckStatus();
}

function precheckPayload() {
  const testType = els.ncTestType.value;
  const status = els.ncPrecheck.dataset.status || '';
  if (!testType || (status !== 'reviewed' && status !== 'skipped')) return null;
  return {
    status,
    testType,
    checked: ncPrecheckChecked(),
    total: ncPrecheckBoxes().length
  };
}

function openWork(tab = 'tasks') {
  if (!ensureAccess()) return;
  closeDialog(els.bell);
  syncNcCategory();
  renderNcPrecheck();
  scheduleNcMemory(true);
  switchWorkTab(tab);
  openDialog(els.work);
}

function openNcFromTask() {
  if (!currentTask) return;
  const task = currentTask;
  if (els.workTabNc) els.workTabNc.hidden = false;
  if (task.category && [...els.ncCategory.options].some((opt) => opt.value === task.category)) {
    els.ncCategory.value = task.category;
  }
  if (task.designNo) els.ncDesign.value = task.designNo;
  if (task.serialNo) els.ncSerial.value = task.serialNo;
  if (task.subassemblyNo) els.ncSubassembly.value = task.subassemblyNo;
  if (task.testType) els.ncTestType.value = task.testType;
  if (task.componentCode) els.ncComponent.value = task.componentCode;
  if (task.componentLot) els.ncComponentLot.value = task.componentLot;
  switchWorkTab('nc');
  syncNcCategory();
  renderNcPrecheck();
  scheduleNcMemory(true);
  els.ncTitle.focus({ preventScroll: true });
}

function paintWorkPhoto(which) {
  if (which === 'near') {
    paintNearPhoto();
    return;
  }
  const preview = els.ncPreview;
  const thumb = els.ncThumb;
  const input = els.ncPhoto;
  if (ncImage) {
    thumb.src = ncImage.thumb;
    preview.hidden = false;
  } else {
    preview.hidden = true;
    thumb.removeAttribute('src');
    input.value = '';
  }
}

function nearLocalStamp(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function nearRiskBand(score) {
  if (!score) return '';
  if (score >= 20) return 'extreme';
  if (score >= 12) return 'high';
  if (score >= 5) return 'medium';
  return 'low';
}

const NEAR_AUTO_SEVERITY = {
  fatality: 5,
  lost_time: 4,
  medical: 3,
  environment: 3,
  first_aid: 2,
  property: 2
};
const NEAR_HAZARD_SEVERITY = {
  electric: 4,
  fire: 4,
  fall: 4,
  chemical: 3,
  machine: 3,
  traffic: 3,
  ergonomic: 2,
  slip: 2,
  other: 2
};
const NEAR_HAZARD_LIKELIHOOD = {
  slip: 4,
  fall: 4,
  electric: 4,
  fire: 4,
  chemical: 3,
  machine: 3,
  ergonomic: 4,
  traffic: 3,
  other: 3
};
const NEAR_PPE_LIKELIHOOD = { full: -1, partial: 0, none: 1, unknown: 0 };

function nearAutoScores() {
  const hazard = els.nearHazard.value || 'other';
  const consequence = els.nearConsequence.value || '';
  const ppe = els.nearPpe.value || '';
  const severity = NEAR_AUTO_SEVERITY[consequence] || NEAR_HAZARD_SEVERITY[hazard] || 2;
  let likelihood = (NEAR_HAZARD_LIKELIHOOD[hazard] || 3) + (NEAR_PPE_LIKELIHOOD[ppe] || 0);
  likelihood = Math.max(1, Math.min(5, likelihood));
  if (consequence === 'fatality' || consequence === 'lost_time') likelihood = Math.max(likelihood, 3);
  return { severity, likelihood };
}

function formatFileSize(bytes) {
  if (!bytes) return '0 KB';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function paintNearRisk() {
  if (!els.nearRiskOut) return;
  const { severity, likelihood } = nearAutoScores();
  if (els.nearSeverity) els.nearSeverity.textContent = String(severity);
  if (els.nearLikelihood) els.nearLikelihood.textContent = String(likelihood);
  const score = severity * likelihood;
  const band = nearRiskBand(score);
  els.nearRiskOut.dataset.band = band || 'none';
  const scoreEl = els.nearRiskOut.querySelector('.rmk-risk__score');
  const labelEl = els.nearRiskOut.querySelector('.rmk-risk__label');
  if (scoreEl) scoreEl.textContent = String(score || 0);
  if (labelEl) {
    labelEl.textContent = band
      ? t(`app.near.band.${band}`, uiLang)
      : t('app.near.band.none', uiLang);
  }
}

function nearPhotoSrc() {
  if (nearPhotoRef) return `/api/photo/${encodeURIComponent(nearPhotoRef)}`;
  if (nearImage) return nearImage.dataUrl;
  return '';
}

function paintNearPhoto() {
  const src = nearPhotoSrc();
  if (src) {
    els.nearThumb.src = src;
    els.nearPreview.hidden = false;
  } else {
    els.nearPreview.hidden = true;
    els.nearThumb.removeAttribute('src');
    els.nearPhoto.value = '';
  }
  if (nearPhotoRef && nearPhotoInfo) {
    els.nearPhotoState.textContent = t('app.near.photoSaved', uiLang, {
      size: formatFileSize(nearPhotoInfo.bytes),
      dimensions: `${nearPhotoInfo.width}×${nearPhotoInfo.height}`
    });
    els.nearPhotoState.className = 'photo-pick__meta is-good';
  } else if (nearImage) {
    els.nearPhotoState.textContent = t('app.near.photoQueued', uiLang);
    els.nearPhotoState.className = 'photo-pick__meta is-warn';
  } else {
    els.nearPhotoState.textContent = t('app.near.photoHint', uiLang);
    els.nearPhotoState.className = 'photo-pick__meta';
  }
}

async function uploadNearPhoto(file) {
  let blob = file;
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size > 12 * 1024 * 1024) {
    const image = await prepareImage(file);
    blob = await (await fetch(image.dataUrl)).blob();
  }
  const res = await fetch('/api/near-miss/photo', {
    method: 'POST',
    headers: { 'Content-Type': blob.type || 'image/jpeg' },
    body: blob
  });
  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  if (!res.ok || !data.photo) {
    throw new Error(data.error || t('app.near.photoFail', uiLang));
  }
  return data;
}

async function pickNearPhoto(file) {
  if (!file) {
    paintNearPhoto();
    return;
  }
  nearPhotoRef = '';
  nearPhotoInfo = null;
  nearImage = null;
  els.nearPhotoState.textContent = t('app.near.photoUploading', uiLang);
  els.nearPhotoState.className = 'photo-pick__meta';
  try {
    const saved = await uploadNearPhoto(file);
    nearPhotoRef = saved.photo;
    nearPhotoInfo = {
      bytes: saved.bytes,
      width: saved.width,
      height: saved.height
    };
  } catch (err) {
    try {
      nearImage = await prepareImage(file);
      toast(t('app.near.photoQueued', uiLang));
    } catch (inner) {
      toast(inner.message || t('app.toast.photoFailed', uiLang));
    }
  }
  paintNearPhoto();
}

function resetNearForm() {
  for (const field of [
    els.nearTitle, els.nearArea, els.nearLocation, els.nearActivity,
    els.nearEquipment, els.nearWitnesses, els.nearImmediate,
    els.nearSuggestion, els.nearDesc
  ]) {
    if (field) field.value = '';
  }
  els.nearHazard.value = 'slip';
  els.nearEnergy.value = '';
  els.nearConsequence.value = '';
  els.nearPpe.value = 'unknown';
  els.nearPersons.value = '1';
  els.nearAnonymous.checked = false;
  els.nearEventAt.value = nearLocalStamp();
  nearEventType = 'near_miss';
  $$('#nearEventType button').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.value === 'near_miss');
  });
  nearPhotoRef = '';
  nearPhotoInfo = null;
  nearImage = null;
  paintNearRisk();
  paintNearPhoto();
}

async function pickWorkPhoto(file, which) {
  if (which === 'near') {
    await pickNearPhoto(file);
    return;
  }
  if (!file) {
    paintWorkPhoto(which);
    return;
  }
  try {
    const image = await prepareImage(file);
    ncImage = image;
    paintWorkPhoto(which);
  } catch (err) {
    toast(err.message || t('app.toast.photoFailed'));
    paintWorkPhoto(which);
  }
}

async function postWork(url, payload) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  let data = {};
  try {
    data = await res.json();
  } catch {
    data = {};
  }
  if (!res.ok) {
    const err = new Error(data.error || t('app.work.failed'));
    err.code = data.code || '';
    err.data = data;
    throw err;
  }
  return data;
}

async function submitIncident() {
  if (!ensureAccess()) return;
  const description = els.ncDesc.value.trim();
  if (description.length < 5) {
    els.ncMsg.textContent = t('app.work.fill', uiLang);
    els.ncMsg.className = 'form-note is-bad';
    return;
  }
  els.ncSubmit.disabled = true;
  try {
    const out = await postOrQueue('/api/incident', {
      category: els.ncCategory.value,
      title: els.ncTitle.value.trim(),
      description,
      designNo: els.ncDesign.value.trim(),
      serialNo: els.ncSerial.value.trim(),
      subassemblyNo: els.ncSubassembly.value.trim(),
      testType: els.ncTestType.value,
      supplier: els.ncSupplier.value.trim(),
      lot: els.ncLot.value.trim(),
      componentCode: els.ncComponent.value,
      componentLot: els.ncComponentLot.value.trim(),
      technicalDetail: els.ncTechnical.value.trim(),
      rootCause: els.ncRoot.value,
      suggestedAction: els.ncSuggestion.value,
      precheck: precheckPayload(),
      photo: ncImage ? ncImage.dataUrl : ''
    }, { label: 'UGN' });
    if (out.queued) {
      els.ncMsg.textContent = t('app.queue.offline', uiLang);
    } else {
      const refNote = out.refNo ? ` · ${out.refNo}` : '';
      els.ncMsg.textContent = (out.notified
        ? t('app.nc.okNotified', uiLang, { count: out.notified })
        : t('app.nc.ok', uiLang)) + refNote;
      if (out.earlyWarning) {
        els.ncMsg.textContent += ` · ${out.earlyWarning}`;
      }
    }
    els.ncMsg.className = 'form-note is-good';
    els.ncTitle.value = '';
    els.ncDesc.value = '';
    els.ncDesign.value = '';
    els.ncSerial.value = '';
    els.ncSubassembly.value = '';
    els.ncTestType.value = '';
    els.ncSupplier.value = '';
    els.ncLot.value = '';
    els.ncComponent.value = '';
    els.ncComponentLot.value = '';
    els.ncTechnical.value = '';
    els.ncRoot.value = '';
    els.ncSuggestion.value = '';
    resetNcInsight();
    els.ncPrecheck.dataset.status = '';
    renderNcPrecheck();
    ncImage = null;
    paintWorkPhoto('nc');
    await loadWork();
  } catch (err) {
    els.ncMsg.textContent = err.message;
    els.ncMsg.className = 'form-note is-bad';
  } finally {
    els.ncSubmit.disabled = false;
  }
}

async function submitNearMiss() {
  if (!ensureAccess()) return;
  const description = els.nearDesc.value.trim();
  if (description.length < 5) {
    els.nearMsg.textContent = t('app.work.fill', uiLang);
    els.nearMsg.className = 'form-note is-bad';
    return;
  }
  els.nearSubmit.disabled = true;
  try {
    const out = await postOrQueue('/api/near-miss', {
      eventType: nearEventType,
      eventAt: els.nearEventAt.value || '',
      title: els.nearTitle.value.trim(),
      area: els.nearArea.value.trim(),
      location: els.nearLocation.value.trim(),
      activity: els.nearActivity.value.trim(),
      hazard: els.nearHazard.value,
      energy: els.nearEnergy.value,
      equipment: els.nearEquipment.value.trim(),
      personsAtRisk: Number(els.nearPersons.value) || 0,
      consequence: els.nearConsequence.value,
      ppe: els.nearPpe.value,
      immediateAction: els.nearImmediate.value.trim(),
      witnesses: els.nearWitnesses.value.trim(),
      suggestion: els.nearSuggestion.value.trim(),
      anonymous: els.nearAnonymous.checked,
      description,
      photo: nearPhotoRef || (nearImage ? nearImage.dataUrl : '')
    }, { label: 'RMK' });
    let message = out.queued
      ? t('app.queue.offline', uiLang)
      : out.routed
        ? t('app.near.okIsg', uiLang)
        : t('app.near.ok', uiLang);
    if (out.refNo) message += ` · ${out.refNo}`;
    if (!out.queued && out.riskBand) {
      message += ` · ${t(`app.near.band.${out.riskBand}`, uiLang)}`;
    }
    els.nearMsg.textContent = message;
    els.nearMsg.className = 'form-note is-good';
    resetNearForm();
    await loadWork();
  } catch (err) {
    els.nearMsg.textContent = err.message;
    els.nearMsg.className = 'form-note is-bad';
  } finally {
    els.nearSubmit.disabled = false;
  }
}

async function submitIdea() {
  if (!ensureAccess()) return;
  const title = els.ideaTitle.value.trim();
  const body = els.ideaBody.value.trim();
  if (title.length < 3 || body.length < 5) {
    els.ideaMsg.textContent = t('app.work.fill', uiLang);
    els.ideaMsg.className = 'form-note is-bad';
    return;
  }
  els.ideaSubmit.disabled = true;
  try {
    const out = await postOrQueue('/api/idea', { title, body }, { label: 'FKR' });
    els.ideaMsg.textContent = out.queued
      ? t('app.queue.offline', uiLang)
      : t('app.idea.ok', uiLang);
    els.ideaMsg.className = 'form-note is-good';
    els.ideaTitle.value = '';
    els.ideaBody.value = '';
    await loadWork();
  } catch (err) {
    els.ideaMsg.textContent = err.message;
    els.ideaMsg.className = 'form-note is-bad';
  } finally {
    els.ideaSubmit.disabled = false;
  }
}

async function dismissNotice(id) {
  try {
    await postWork(`/api/notices/${id}/dismiss`, {});
    await loadWork();
  } catch (err) {
    toast(err.message);
  }
}

async function markNoticesRead() {
  try {
    await postWork('/api/notices/read', {});
    await loadWork();
  } catch {
    /* sessiz */
  }
}

async function openTrainingSheet(id) {
  if (!ensureAccess()) return;
  try {
    const res = await fetch(`/api/training/${id}`, { cache: 'no-store' });
    if (!res.ok) throw new Error(t('app.training.failed', uiLang));
    const data = await res.json();
    currentTraining = data.training;
    trainingMode = 'content';
    trainingExam = null;
    trainingExamResult = null;
    trainingBottomReached = false;
    trainingReadBase = currentTraining.assignment?.readSeconds || 0;
    trainingReadAt = Date.now();
    closeDialog(els.bell);
    paintTraining();
    openDialog(els.training);
    requestAnimationFrame(checkTrainingBottom);
  } catch (err) {
    toast(err.message);
  }
}

function trainingScrollBox() {
  return els.training.querySelector('.sheet__inner');
}

function checkTrainingBottom() {
  if (trainingMode !== 'content' || !els.training.open) return;
  const box = trainingScrollBox();
  if (!box) return;
  const atEnd = box.scrollHeight - box.scrollTop - box.clientHeight <= 32;
  if (atEnd) trainingBottomReached = true;
  updateTrainingGate();
}

function stopTrainingTimer() {
  if (trainingTimer) clearInterval(trainingTimer);
  trainingTimer = null;
}

function startTrainingTimer() {
  stopTrainingTimer();
  trainingTimer = setInterval(() => {
    if (!els.training.open || trainingMode !== 'content') return;
    updateTrainingGate();
  }, 1000);
}

function trainingRemaining() {
  const gate = currentTraining?.assignment?.minSeconds || 0;
  if (!gate) return 0;
  const elapsed = (Date.now() - trainingReadAt) / 1000;
  return Math.max(0, Math.ceil(gate - trainingReadBase - elapsed));
}

function renderTrainingContent() {
  const tr = currentTraining;
  els.trainingBody.textContent = '';
  if (tr.description) {
    els.trainingBody.appendChild(node('p', 'training__desc', tr.description));
  }
  const blocks = tr.module?.blocks || [];
  if (blocks.length) {
    blocks.forEach((block, index) => {
      if (block.heading) {
        const heading = node('h3', 'work-subtitle', `${index + 1}. ${block.heading}`);
        els.trainingBody.appendChild(heading);
      }
      if (block.type === 'text') {
        const md = node('div', 'md');
        md.innerHTML = renderMarkdown(block.body);
        els.trainingBody.appendChild(md);
      } else if (block.type === 'image') {
        const img = document.createElement('img');
        img.className = 'training__media';
        img.src = block.body;
        img.alt = block.heading || '';
        els.trainingBody.appendChild(img);
      } else if (block.type === 'video') {
        const video = document.createElement('video');
        video.className = 'training__media';
        video.controls = true;
        video.src = block.body;
        els.trainingBody.appendChild(video);
      }
    });
  } else if (tr.legacy) {
    const legacy = tr.legacy;
    if (legacy.objectives?.length) {
      els.trainingBody.appendChild(
        node('h3', 'work-subtitle', t('app.training.objectives', uiLang))
      );
      const ul = node('ul', 'training__list');
      for (const item of legacy.objectives) ul.appendChild(node('li', '', item));
      els.trainingBody.appendChild(ul);
    }
    if (legacy.content) {
      els.trainingBody.appendChild(
        node('h3', 'work-subtitle', t('app.training.content', uiLang))
      );
      const md = node('div', 'md');
      md.innerHTML = renderMarkdown(legacy.content);
      els.trainingBody.appendChild(md);
    }
  } else {
    els.trainingBody.appendChild(
      node('p', 'field__note', t('app.training.moduleMissing', uiLang))
    );
  }
  if (currentTrainingDone) {
    els.trainingBody.appendChild(
      node('p', 'form-note is-good', t('app.training.done', uiLang))
    );
  }
}

function updateTrainingGate() {
  if (!currentTraining || trainingMode !== 'content' || currentTrainingDone) {
    els.trainingStart.hidden = true;
    return;
  }
  const ready = Boolean(currentTraining.exam?.ready);
  els.trainingStart.hidden = !ready;
  if (!ready) {
    els.trainingMsg.className = 'msg';
    els.trainingMsg.textContent = currentTraining.module
      ? t('app.training.examPending', uiLang)
      : t('app.training.moduleMissing', uiLang);
    return;
  }
  const remaining = trainingRemaining();
  els.trainingStart.textContent = t('app.training.startExam', uiLang);
  if (remaining > 0) {
    els.trainingStart.disabled = true;
    els.trainingMsg.className = 'msg';
    els.trainingMsg.textContent = t('app.training.readWait', uiLang, {
      seconds: remaining
    });
    return;
  }
  if (!trainingBottomReached) {
    els.trainingStart.disabled = true;
    els.trainingMsg.className = 'msg';
    els.trainingMsg.textContent = t('app.training.readBottom', uiLang);
    return;
  }
  els.trainingStart.disabled = false;
  if (!trainingExamResult) {
    els.trainingMsg.className = 'msg';
    els.trainingMsg.textContent = '';
  }
}

function paintTraining() {
  const tr = currentTraining;
  if (!tr) {
    els.trainingSub.textContent = t('app.training.none', uiLang);
    els.trainingBody.textContent = '';
    els.trainingExam.hidden = true;
    els.trainingStart.hidden = true;
    els.trainingBack.hidden = true;
    stopTrainingTimer();
    return;
  }
  currentTrainingDone = Boolean(
    tr.completedAt || tr.assignment?.status === 'completed'
  );
  const due = tr.dueAt ? fmtDay(tr.dueAt) : t('app.training.noDue', uiLang);
  const version = tr.module?.version ? ` · v${tr.module.version}` : '';
  els.trainingSub.textContent = `${t('app.training.due', uiLang)}: ${due}${version}`;
  els.trainingBody.hidden = trainingMode !== 'content';
  els.trainingExam.hidden = trainingMode === 'content';
  els.trainingBody.textContent = '';
  els.trainingExam.textContent = '';
  els.trainingBack.hidden = true;
  els.trainingBack.disabled = false;
  if (trainingMode === 'content') {
    renderTrainingContent();
    updateTrainingGate();
    if (!currentTrainingDone) startTrainingTimer();
    else stopTrainingTimer();
  } else if (trainingMode === 'exam') {
    stopTrainingTimer();
    renderTrainingExam();
  } else {
    stopTrainingTimer();
    els.trainingMsg.className = 'msg';
    els.trainingMsg.textContent = '';
    renderTrainingResult();
  }
}

function renderTrainingExam() {
  const exam = trainingExam;
  if (!exam) return;
  els.trainingMsg.className = 'msg';
  els.trainingMsg.textContent = '';
  els.trainingExam.appendChild(
    node('p', 'training__desc', t('app.training.examIntro', uiLang, {
      count: exam.questions.length,
      pass: exam.passScore || 70
    }))
  );
  exam.questions.forEach((question, index) => {
    const card = node('div', 'exam-card');
    card.appendChild(
      node('h3', 'work-subtitle', `${index + 1}. ${question.question}`)
    );
    question.options.forEach((option, optIndex) => {
      const label = node('label', 'exam-option');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = `training-q-${index}`;
      input.value = String(optIndex);
      label.appendChild(input);
      label.appendChild(node('span', '', option));
      card.appendChild(label);
    });
    els.trainingExam.appendChild(card);
  });
  const submit = node('button', 'btn btn--primary', t('app.training.submitExam', uiLang));
  submit.type = 'button';
  submit.id = 'trainingExamSubmit';
  submit.addEventListener('click', submitTrainingExam);
  els.trainingExam.appendChild(submit);
}

function renderTrainingResult() {
  const result = trainingExamResult;
  if (!result) return;
  const passed = Boolean(result.passed);
  const summary = node(
    'p',
    `form-note ${passed ? 'is-good' : 'is-bad'}`,
    passed
      ? t('app.training.passMessage', uiLang, { score: result.score })
      : t('app.training.failMessage', uiLang, { score: result.score })
  );
  els.trainingExam.appendChild(summary);
  if (passed) {
    els.trainingExam.appendChild(
      node('p', 'training__desc', t('app.training.passNote', uiLang))
    );
    if (result.certificate) {
      const certButton = node(
        'button',
        'btn btn--ghost',
        t('app.comp.viewCertificate', uiLang)
      );
      certButton.type = 'button';
      certButton.addEventListener('click', () => {
        closeDialog(els.training);
        openCertificate(result.certificate.id);
      });
      els.trainingExam.appendChild(certButton);
    }
  } else {
    els.trainingBack.hidden = false;
    els.trainingBack.textContent = t('app.training.backToContent', uiLang);
  }
  const review = node('div', 'exam-review');
  review.appendChild(node('h3', 'work-subtitle', t('app.training.review', uiLang)));
  const byId = new Map((trainingExam?.questions || []).map((q) => [q.id, q]));
  result.results.forEach((item, index) => {
    const question = byId.get(item.id);
    if (!question) return;
    const card = node('div', 'exam-review__item');
    card.appendChild(
      node('p', 'exam-review__q', `${index + 1}. ${question.question}`)
    );
    const correctText =
      item.correctIndex >= 0 ? question.options[item.correctIndex] : '—';
    const pickedText =
      item.answerIndex >= 0 ? question.options[item.answerIndex] : '—';
    card.appendChild(
      node(
        'p',
        'exam-review__a',
        t('app.training.yourAnswer', uiLang, { answer: pickedText })
      )
    );
    card.appendChild(
      node(
        'p',
        'exam-review__a',
        t('app.training.correctAnswer', uiLang, { answer: correctText })
      )
    );
    if (item.explanation) {
      card.appendChild(node('p', 'exam-review__why', item.explanation));
    }
    review.appendChild(card);
  });
  els.trainingExam.appendChild(review);
}

async function refreshTraining() {
  if (!currentTraining) return;
  try {
    const res = await fetch(`/api/training/${currentTraining.id}`, {
      cache: 'no-store'
    });
    if (!res.ok) return;
    const data = await res.json();
    currentTraining = data.training;
    trainingReadBase = currentTraining.assignment?.readSeconds || 0;
    trainingReadAt = Date.now();
  } catch {
    /* sessiz */
  }
}

async function startTrainingExam() {
  if (!currentTraining || els.trainingStart.disabled) return;
  els.trainingStart.disabled = true;
  try {
    const data = await postWork(`/api/training/${currentTraining.id}/exam/start`, {});
    trainingExam = data;
    trainingExamResult = null;
    trainingMode = 'exam';
    paintTraining();
    trainingScrollBox()?.scrollTo({ top: 0 });
  } catch (err) {
    if (err.code === 'read_required') {
      await refreshTraining();
      trainingBottomReached = false;
      paintTraining();
      trainingScrollBox()?.scrollTo({ top: 0 });
    }
    els.trainingMsg.className = 'msg';
    els.trainingMsg.textContent = err.message;
  } finally {
    updateTrainingGate();
  }
}

function collectTrainingAnswers() {
  return (trainingExam?.questions || []).map((_, index) => {
    const picked = document.querySelector(
      `input[name="training-q-${index}"]:checked`
    );
    return picked ? Number(picked.value) : -1;
  });
}

async function submitTrainingExam() {
  if (!currentTraining || !trainingExam) return;
  const answers = collectTrainingAnswers();
  if (answers.some((value) => value < 0)) {
    els.trainingMsg.className = 'msg is-bad';
    els.trainingMsg.textContent = t('app.training.answerAll', uiLang);
    return;
  }
  const button = $('#trainingExamSubmit');
  if (button) button.disabled = true;
  try {
    const result = await postWork(
      `/api/training/${currentTraining.id}/exam/submit`,
      { attemptId: trainingExam.attemptId, answers }
    );
    trainingExamResult = result;
    trainingMode = 'result';
    if (result.passed) {
      await refreshTraining();
      currentTrainingDone = true;
      toast(t('app.bell.completedToast', uiLang));
      await loadWork();
    }
    paintTraining();
  } catch (err) {
    if (err.code === 'attempt_submitted') {
      await refreshTraining();
      trainingMode = 'content';
      trainingExam = null;
      paintTraining();
    }
    els.trainingMsg.className = 'msg is-bad';
    els.trainingMsg.textContent = err.message;
    if (button) button.disabled = false;
  }
}

async function backToTrainingContent() {
  trainingMode = 'content';
  trainingBottomReached = false;
  await refreshTraining();
  paintTraining();
  trainingScrollBox()?.scrollTo({ top: 0 });
  els.trainingMsg.className = 'msg';
  els.trainingMsg.textContent = trainingExamResult
    ? t('app.training.failMessage', uiLang, { score: trainingExamResult.score })
    : '';
}

function bindWork() {
  els.workBtn.addEventListener('click', () => openWork('tasks'));
  els.bellBtn.addEventListener('click', () => {
    if (!ensureAccess()) return;
    renderBell();
    openDialog(els.bell);
  });
  els.bellClose.addEventListener('click', () => closeDialog(els.bell));
  if (els.workBlockClose) {
    els.workBlockClose.addEventListener('click', () => closeDialog(els.workBlock));
  }
  els.workClose.addEventListener('click', () => {
    if (els.workTabNc) els.workTabNc.hidden = true;
    closeDialog(els.work);
  });
  els.work.addEventListener('close', () => {
    if (els.workTabNc) els.workTabNc.hidden = true;
  });
  els.trainingClose.addEventListener('click', () => closeDialog(els.training));
  els.settingsClose.addEventListener('click', () => closeDialog(els.settings));
  els.training.addEventListener('close', stopTrainingTimer);
  els.trainingStart.addEventListener('click', startTrainingExam);
  els.trainingBack.addEventListener('click', backToTrainingContent);
  const trainingScroller = trainingScrollBox();
  if (trainingScroller) trainingScroller.addEventListener('scroll', checkTrainingBottom, { passive: true });
  els.dutyOpen.addEventListener('click', () => {
    const first = (work.pendingTrainings || [])[0];
    if (first) openTrainingSheet(first.id);
  });
  els.bellList.addEventListener('click', (event) => {
    const dismiss = event.target.closest('[data-dismiss-notice]');
    if (dismiss) {
      dismissNotice(Number(dismiss.dataset.dismissNotice));
      return;
    }
    const openTask = event.target.closest('[data-open-task]');
    if (openTask) {
      const [kind, id] = openTask.dataset.openTask.split(':');
      closeDialog(els.bell);
      openWork('tasks');
      openTaskById(kind, Number(id));
      return;
    }
    const open = event.target.closest('[data-open-training]');
    if (open) openTrainingSheet(Number(open.dataset.openTraining));
    const cert = event.target.closest('[data-open-cert]');
    if (cert) openCertificate(Number(cert.dataset.openCert));
  });
  els.whoCompList.addEventListener('click', (event) => {
    const training = event.target.closest('[data-comp-training]');
    if (training) {
      closeIdentity();
      openTrainingSheet(Number(training.dataset.compTraining));
      return;
    }
    const cert = event.target.closest('[data-comp-cert]');
    if (cert) openCertificate(Number(cert.dataset.compCert));
  });
  els.whoProgFilter.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-cp-filter]');
    if (!chip) return;
    certProgFilter = chip.dataset.cpFilter;
    renderWhoCertProgram();
  });
  els.whoProgList.addEventListener('click', (event) => {
    const enroll = event.target.closest('[data-cp-enroll]');
    if (enroll) {
      enrollCertProgram(enroll.dataset.cpEnroll, enroll);
      return;
    }
    const training = event.target.closest('[data-cp-training]');
    if (training) {
      closeIdentity();
      openTrainingSheet(Number(training.dataset.cpTraining));
      return;
    }
    const cert = event.target.closest('[data-cp-cert]');
    if (cert) openCertificate(Number(cert.dataset.cpCert));
  });
  els.whoProgCertList.addEventListener('click', (event) => {
    const cert = event.target.closest('[data-cp-cert]');
    if (cert) openCertificate(Number(cert.dataset.cpCert));
  });
  els.certClose.addEventListener('click', () => closeDialog(els.certificate));
  els.certDone.addEventListener('click', () => closeDialog(els.certificate));
  els.certPrintBtn.addEventListener('click', () => {
    if (!currentCertificate) return;
    printCertificate(currentCertificate, uiLang);
  });
  els.certificate.addEventListener('close', () => {
    currentCertificate = null;
  });
  els.bellRead.addEventListener('click', markNoticesRead);
  els.work.addEventListener('click', (event) => {
    const tab = event.target.closest('[data-work-tab]');
    if (tab) switchWorkTab(tab.dataset.workTab);
    const task = event.target.closest('[data-task-open]');
    if (task) {
      const [kind, id] = task.dataset.taskOpen.split(':');
      openTaskById(kind, Number(id));
      return;
    }
    if (event.target.closest('#taskBack')) {
      showTaskList();
      renderTasks();
    }
  });
  els.taskSave.addEventListener('click', submitTaskAction);
  els.taskNcOpen.addEventListener('click', openNcFromTask);
  els.taskNoteSave.addEventListener('click', submitTaskNote);
  els.taskPhotoOpen.addEventListener('click', () =>
    openPhotoView(els.taskPhoto.getAttribute('src'))
  );
  els.photoViewClose.addEventListener('click', () => closeDialog(els.photoView));
  els.photoView.addEventListener('click', (event) => {
    if (event.target === els.photoView) closeDialog(els.photoView);
  });
  els.photoView.addEventListener('close', () => {
    els.photoViewImg.removeAttribute('src');
  });
  els.work.addEventListener('submit', (event) => event.preventDefault());
  els.work.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.target.tagName === 'TEXTAREA') return;
    event.preventDefault();
    if (!$('#pane-nc').hidden) submitIncident();
    else if (!$('#pane-near').hidden) submitNearMiss();
    else if (!$('#pane-idea').hidden) submitIdea();
  });
  els.ncSubmit.addEventListener('click', submitIncident);
  els.nearSubmit.addEventListener('click', submitNearMiss);
  els.ideaSubmit.addEventListener('click', submitIdea);
  els.ncCategory.addEventListener('change', () => {
    syncNcCategory();
    scheduleNcMemory(true);
  });
  for (const field of [els.ncTitle, els.ncDesign, els.ncSerial]) {
    field.addEventListener('change', () => scheduleNcMemory(true));
  }
  els.ncDesc.addEventListener('blur', () => scheduleNcMemory(true));
  els.ncTestType.addEventListener('change', () => {
    scheduleNcMemory(true);
    renderNcPrecheck();
  });
  els.ncPrecheck.addEventListener('change', updateNcPrecheckStatus);
  els.ncPrecheckDone.addEventListener('click', () => {
    els.ncPrecheck.dataset.status = 'reviewed';
    updateNcPrecheckStatus();
  });
  els.ncPrecheckSkip.addEventListener('click', () => {
    const testType = els.ncTestType.value;
    if (!testType) return;
    ncPrecheckSkipped.add(testType);
    els.ncPrecheck.dataset.status = 'skipped';
    els.ncPrecheck.hidden = true;
    els.ncPrecheckReopen.hidden = false;
    els.ncPrecheckStatus.textContent = '';
  });
  els.ncPrecheckReopen.addEventListener('click', () => {
    ncPrecheckSkipped.delete(els.ncTestType.value);
    els.ncPrecheck.dataset.status = '';
    renderNcPrecheck();
  });
  els.ncMemoryClose.addEventListener('click', () => {
    ncInsightDismissed = true;
    els.ncMemory.hidden = true;
  });
  els.ncMemoryAsk.addEventListener('click', askProfesorAboutTest);
  els.taskMemoryYes.addEventListener('click', () => {
    els.taskMemoryList.hidden = false;
  });
  els.taskMemoryNo.addEventListener('click', () => {
    els.taskMemory.hidden = true;
  });
  els.taskRpnSuggest.addEventListener('click', suggestRpn);
  for (const field of [els.taskRpnS, els.taskRpnO, els.taskRpnD]) {
    field.addEventListener('input', paintRpnValue);
  }
  els.taskClose.addEventListener('change', () => {
    els.taskCloseHint.hidden = !els.taskClose.checked || !currentTask?.canAct;
  });
  els.taskTransferBtn.addEventListener('click', transferCurrentTask);
  els.ncPhotoBtn.addEventListener('click', () => els.ncPhoto.click());
  els.nearPhotoBtn.addEventListener('click', () => els.nearPhoto.click());
  els.ncPhoto.addEventListener('change', () =>
    pickWorkPhoto(els.ncPhoto.files && els.ncPhoto.files[0], 'nc')
  );
  els.nearPhoto.addEventListener('change', () =>
    pickWorkPhoto(els.nearPhoto.files && els.nearPhoto.files[0], 'near')
  );
  els.ncPhotoRemove.addEventListener('click', () => {
    ncImage = null;
    paintWorkPhoto('nc');
  });
  els.nearPhotoRemove.addEventListener('click', () => {
    nearPhotoRef = '';
    nearPhotoInfo = null;
    nearImage = null;
    paintNearPhoto();
  });
  els.nearPhotoOpen.addEventListener('click', () => openPhotoView(nearPhotoSrc()));
  els.nearEventType.addEventListener('click', (event) => {
    const btn = event.target.closest('button[data-value]');
    if (!btn) return;
    nearEventType = btn.dataset.value;
    $$('#nearEventType button').forEach((item) => {
      item.classList.toggle('is-active', item === btn);
    });
  });
  els.nearHazard.addEventListener('change', paintNearRisk);
  els.nearConsequence.addEventListener('change', paintNearRisk);
  els.nearPpe.addEventListener('change', paintNearRisk);
  els.photoViewFit?.addEventListener('click', () => {
    const actual = els.photoViewImg.classList.toggle('is-actual');
    els.photoViewFit.setAttribute('aria-pressed', String(actual));
    els.photoViewFit.textContent = actual
      ? t('app.photo.fit', uiLang)
      : t('app.photo.actual', uiLang);
  });
}

function bind() {
  bindWork();
  bindStation();

  els.composer.addEventListener('submit', (e) => {
    e.preventDefault();
    sendMessage(els.input.value);
  });

  els.detailYes.addEventListener('click', () => {
    hideQuickReply();
    sendMessage(t('app.detail.yesPrompt'));
  });
  els.detailNo.addEventListener('click', hideQuickReply);

  els.input.addEventListener('input', autoGrow);
  els.input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      sendMessage(els.input.value);
    }
  });

  els.newChat.addEventListener('click', newChat);
  els.openSettings.addEventListener('click', openSettings);
  els.whoLang.addEventListener('change', () => applyLanguage(els.whoLang.value, { persist: false }));
  els.profileBtn.addEventListener('click', () => openIdentity(staff ? 'edit' : 'register'));
  els.whoForm.addEventListener('submit', saveIdentity);
  els.whoSkip.addEventListener('click', closeIdentity);
  els.whoClose.addEventListener('click', closeIdentity);

  els.gateRetry.addEventListener('click', () => {
    if (access === 'none') openLogin();
    else checkSession({ silent: false });
  });
  els.gateEdit.addEventListener('click', () => openIdentity(staff ? 'edit' : 'register'));
  els.gateLogin.addEventListener('click', openLogin);
  els.gateRegister.addEventListener('click', () => openIdentity('register'));
  els.gateLogout.addEventListener('click', logout);
  els.logoutBtn.addEventListener('click', logout);

  els.loginForm.addEventListener('submit', submitLogin);
  els.loginClose.addEventListener('click', () => closeDialog(els.login));
  els.loginCancel.addEventListener('click', () => closeDialog(els.login));
  els.loginToRegister.addEventListener('click', () => {
    closeDialog(els.login);
    openIdentity('register');
  });

  els.pwForm.addEventListener('submit', submitPassword);
  els.pwClose.addEventListener('click', () => closeDialog(els.pw));
  els.pwCancel.addEventListener('click', () => closeDialog(els.pw));
  els.stationReworkForm?.addEventListener('submit', applyStationRework);
  els.stationReworkClose?.addEventListener('click', () => closeDialog(els.stationReworkSheet));
  els.stationReworkCancel?.addEventListener('click', () => closeDialog(els.stationReworkSheet));
  els.whoPassword.addEventListener('click', openPassword);
  els.whoLogout.addEventListener('click', logout);

  $('#openSettings2').addEventListener('click', openSettings);

  $('#menuBtn').addEventListener('click', openSidebar);
  $('#closeSidebar').addEventListener('click', closeSidebar);
  els.scrim.addEventListener('click', closeSidebar);

  document.addEventListener('keydown', (e) => {
    if (els.intro && !els.intro.hidden) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeIntro();
        return;
      }
      if (e.key === 'Tab') {
        trapIntroFocus(e);
        return;
      }
    }
    if (e.key === 'Escape' && els.sidebar.classList.contains('is-open')) closeSidebar();
  });

  els.chatList.addEventListener('click', (e) => {
    const del = e.target.closest('[data-del]');
    if (del) {
      e.stopPropagation();
      deleteChat(del.dataset.del);
      return;
    }
    const item = e.target.closest('.chat-item');
    if (item) openChat(item.dataset.id);
  });
  els.chatList.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      const item = e.target.closest('.chat-item');
      if (item) {
        e.preventDefault();
        openChat(item.dataset.id);
      }
    }
  });

  els.messages.addEventListener('click', (e) => {
    const copy = e.target.closest('[data-copy]');
    if (copy) {
      const chat = activeChat();
      const msg = chat?.messages[Number(copy.dataset.copy)];
      if (msg) copyText(msg.text);
      return;
    }
    const retry = e.target.closest('[data-retry]');
    if (retry) {
      regenerate(Number(retry.dataset.retry));
      return;
    }
    const sopLink = e.target.closest('[data-sop-open]');
    if (sopLink) openSop(sopLink.dataset.sopOpen);
  });

  if (els.introStart) els.introStart.addEventListener('click', closeIntro);
  if (els.introOpen) {
    els.introOpen.addEventListener('click', () => {
      if (access === 'active') openIntro();
      else if (ensureAccess()) openIntro();
    });
  }
  if (els.intro) {
    els.intro.querySelector('.intro__scrim')?.addEventListener('click', closeIntro);
  }

  els.scroll.addEventListener('scroll', () => {
    const show = !nearBottom() && !els.hero.hidden;
    els.scrollBottom.classList.toggle('is-visible', show);
  });
  els.scrollBottom.addEventListener('click', () => scrollToEnd(true));

  // ayarlar
  $('#saveSettings').addEventListener('click', () => {
    const nextLang = normalizeLang(els.langSelect.value);
    const langChanged = nextLang !== uiLang;
    settings.showSources = els.showSources.checked;
    if (langChanged) applyLanguage(nextLang);
    else saveSettings();
    refreshSettingsUI();
    toast(t('app.settings.savedLocal'));
    if (!isStreaming) renderConversation({ scrollToBottom: false });
    els.settings.close();
    if (langChanged && staff) syncProfileLanguage(nextLang);
  });

  // prosedürler
  els.openSops.addEventListener('click', showSopSheet);
  els.sopSheetSearch.addEventListener('input', () => setSopQuery(els.sopSheetSearch.value));
  els.sopSheetClose.addEventListener('click', () => els.sopSheet.close());
  els.sopReaderClose.addEventListener('click', () => els.sopReader.close());
  els.sopReaderDone.addEventListener('click', () => els.sopReader.close());
  els.sopReaderPrint.addEventListener('click', printSop);
  els.sopSheetList.addEventListener('click', (event) => {
    const card = event.target.closest('[data-sop-open]');
    if (card) openSop(card.dataset.sopOpen);
  });

  $('#clearAll').addEventListener('click', () => {
    if (!chats.length) {
      toast(t('app.settings.nothingToClear'));
      return;
    }
    if (!confirm(t('app.settings.clearConfirm'))) return;
    chats = [];
    activeId = null;
    saveChats();
    saveActive();
    renderChatList();
    renderConversation();
    els.settings.close();
    toast(t('app.settings.cleared'));
  });

  // ses
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const micBtn = $('#micBtn');
  if (!SR) {
    micBtn.hidden = true;
  } else {
    const rec = new SR();
    rec.interimResults = true;
    rec.continuous = true;
    let recognizing = false;
    let finalText = '';
    let startText = '';

    const restore = () => {
      els.input.value = startText;
      autoGrow();
    };

    const normalizeVoice = (text) =>
      text
        .toLocaleLowerCase(localeFor(uiLang))
        .replace(/[.,!?;:]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();

    const runVoiceCommand = (text) => {
      const words = VOICE[uiLang] || VOICE.tr;
      const full = normalizeVoice(text);
      const bare = full.replace(/^profesor\s+/, '');
      const sendWords = words.send.map(escapeRe).join('|');

      const sendMatch = bare.match(new RegExp(`^(.*?)\\s*(${sendWords})$`));
      if (sendMatch) {
        const question = finalText
          .replace(new RegExp(`\\s*(profesor\\s+)?(${sendWords})\\s*$`, 'i'), '')
          .trim();
        if (question && normalizeVoice(question) !== 'profesor') {
          els.input.value = question;
          autoGrow();
          rec.stop();
          sendMessage(question);
          return true;
        }
      }
      if (words.stop.includes(bare)) {
        restore();
        rec.stop();
        return true;
      }
      if (words.fresh.includes(bare)) {
        newChat();
        rec.stop();
        return true;
      }
      if (words.settings.includes(bare)) {
        restore();
        openSettings();
        rec.stop();
        return true;
      }
      return false;
    };

    const stopUi = () => {
      recognizing = false;
      micBtn.classList.remove('is-listening');
      micBtn.setAttribute('aria-pressed', 'false');
    };

    micBtn.addEventListener('click', () => {
      if (!ensureAccess()) return;
      if (recognizing) {
        rec.stop();
        return;
      }
      try {
        rec.lang = localeFor(uiLang);
        startText = els.input.value.trim();
        finalText = startText;
        rec.start();
        recognizing = true;
        micBtn.classList.add('is-listening');
        micBtn.setAttribute('aria-pressed', 'true');
        toast(t('app.toast.listening'));
      } catch {
        toast(t('app.toast.micFailed'));
      }
    });

    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const part = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalText = (finalText + ' ' + part).trim();
          if (runVoiceCommand(part)) return;
        } else {
          interim += part;
        }
      }
      els.input.value = (finalText + ' ' + interim).trim();
      autoGrow();
    };

    rec.onend = () => {
      stopUi();
      els.input.focus({ preventScroll: true });
    };
    rec.onerror = (e) => {
      stopUi();
      if (e.error === 'not-allowed') toast(t('app.toast.micDenied'));
      else if (e.error === 'no-speech') toast(t('app.toast.noSpeech'));
      else if (e.error !== 'aborted') toast(t('app.toast.speechError'));
    };
  }
}

/* ---------------- başlat ---------------- */
async function loadUnitsCatalog() {
  try {
    const res = await fetch('/api/units', { cache: 'no-store' });
    if (!res.ok) return;
    const data = await res.json();
    const labels = (data.units || []).map((unit) => unit.label).filter(Boolean);
    if (!labels.length) return;
    setDepartments(labels);
    const dept = els.staffDept.value;
    renderDeptOptions(els.staffDept, { placeholder: t('app.who.pick', uiLang), lang: uiLang });
    if (dept) els.staffDept.value = dept;
  } catch {
    // Varsayılan birim listesi korunur.
  }
}

function init() {
  loadStorage();
  applyLanguage(uiLang, { persist: false });
  bind();
  autoGrow();
  loadUnitsCatalog();

  if (window.matchMedia('(max-width: 920px)').matches) closeSidebar();
  checkSession({ silent: true });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      checkSession({ silent: true });
      if (access === 'active') {
        loadWork();
        loadSops();
        if (mainView === 'station') loadStation();
      }
    }
  });

  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  initOfflineQueue({
    notify: (message) => toast(message),
    onFlush: () => {
      if (access === 'active') loadWork();
    }
  });

  console.info(`Profesör ${KB_VERSION} · ${KB_STATS.total} kayıt · ${KB_STATS.standards} standart`);
}

init();
