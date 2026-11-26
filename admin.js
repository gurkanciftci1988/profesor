import { KB } from './kb.js';
import { COUNTRIES, countryName } from './countries.js';
import { renderMarkdown } from './markdown.js';
import { renderCertificate, printCertificate } from './cert.js';
import { labelMarkup, printLabel } from './part-label.js';
import { initOfflineQueue, postOrQueue } from './offline-queue.js';
import {
  DEPARTMENTS,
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

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const DEVICE_KEY = 'profesor.device.v1';
const DEVICE_HEADER = 'X-Profesor-Device';
const LANG_KEY = 'profesor.admin.lang';

const state = {
  currentTab: 'home',
  overview: null,
  modules: [],
  modulesLoaded: false,
  topic: null,
  viewing: null,
  mode: 'none',
  owner: false,
  staff: null,
  staffFilter: '',
  auditRequested: false,
  trainings: [],
  trainStaff: [],
  trainingsLoaded: false,
  trainModules: [],
  trainModulesLoaded: false,
  trainEditing: null,
  tmCurrent: null,
  tmEditingQuestion: '',
  reports: null,
  reportsLoaded: false,
  reportsFilter: '',
  durationsFilter: '',
  analytics: null,
  analyticsLoaded: false,
  qualityOverview: null,
  health: null,
  future: null,
  sops: [],
  sopUnits: [],
  sopsLoaded: false,
  units: [],
  deptStat: '',
  news: [],
  newsFeeds: [],
  newsLoaded: false,
  newsEditorId: '',
  newsFeedEditorId: '',
  sales: [],
  salesStaff: [],
  salesLoaded: false,
  quotes: [],
  quoteCatalog: [],
  quoteLoaded: false,
  quoteStat: '',
  quoteDraft: null,
  tenders: [],
  tenderSources: [],
  tenderStats: null,
  tenderKeywords: [],
  tenderScanLog: [],
  tenderDeadline: '',
  tenderPaste: [],
  tenderPastePicked: null,
  tenderAssign: null,
  tendersLoaded: false,
  audit: null,
  specs: [],
  specsLoaded: false,
  products: [],
  productsLoaded: false,
  product: null,
  trQuery: '',
  karne: [],
  karneCounts: {},
  karneLoaded: false,
  karneDetail: null,
  karneQuery: '',
  karneStatus: '',
  karneScope: 'all',
  trParams: [],
  trMeasureParams: [],
  trMeasureEditing: 0,
  workorders: [],
  workordersLoaded: false,
  workOrder: null,
  woQuery: '',
  woStat: '',
  woUnitState: null,
  woPartsUnit: '',
  woPartsOffers: [],
  woPlan: null,
  woReplace: null,
  woUnitOffers: [],
  ncDraft: null,
  partReject: null,
  parts: [],
  partDesign: '',
  part: null,
  partLabel: null,
  partStock: null,
  stockState: '',
  stockQuery: '',
  stockDesign: '',
  stockAction: null,
  designSubassemblies: [],
  designSubassembliesDesign: '',
  designDraft: [],
  suppliers: [],
  supplier: null,
  supQuery: '',
  supDays: 180,
  supMinRecords: 3,
  supTotals: null,
  capas: [],
  capa: null,
  capaSteps: [],
  capaNcOptions: [],
  capaStaff: null,
  capaQuery: '',
  capaFilter: '',
  capaQuick: '',
  isg: null,
  isgLoaded: false,
  isgFilter: '',
  isgQuery: '',
  isgSelected: null,
  isgCaseType: 'near_miss',
  isgCasePhoto: null,
  calibrations: [],
  calibration: null,
  calRecords: [],
  calQuery: '',
  calFilter: '',
  fmeas: [],
  fmea: null,
  fmeaRows: [],
  fmeaLibrary: null,
  fmeaStaff: null,
  fmeaQuery: '',
  fmeaFilter: '',
  fmeaEditingRow: 0,
  memory: null,
  memoryLoaded: false,
  memoryYear: 0,
  memorySource: '',
  memoryQuery: '',
  memoryStat: '',
  memoryDetailKey: '',
  sopStat: '',
  newsStat: '',
  salesStat: '',
  trStat: '',
  supStat: '',
  tenderCountry: '',
  tenderDays: '',
  tenderSortKey: '',
  tenderSortDir: 'asc',
  unitNcStat: '',
  trDevices: [],
  trMeasureDevice: 0,
  unit: null,
  unitLoaded: false,
  unitTab: 'staff',
  unitNc: null,
  unitNear: null,
  unitDays: 30,
  unitPerson: '',
  unitDetail: null,
  unitAnalyticsView: null,
  unitComp: null,
  unitCompLoaded: false,
  unitCompError: false,
  unitCal: null,
  unitCalLoaded: false,
  unitCalState: '',
  competency: null,
  competencyLoaded: false,
  compUnit: '',
  compReqUnit: '',
  compCell: null,
  adminCert: null,
  certProg: null,
  certProgLoaded: false,
  cpCurrent: null,
  cpTrack: null,
  cpModule: null,
  closureTarget: null,
  permissions: null
};

let adminLang = 'tr';

const els = {
  login: $('#login'),
  loginForm: $('#loginForm'),
  username: $('#username'),
  password: $('#password'),
  loginMsg: $('#loginMsg'),
  app: $('#app'),
  adminLang: $('#adminLang'),
  range: $('#range'),
  exportCsv: $('#exportCsv'),
  logout: $('#logout'),
  roleChip: $('#roleChip'),
  userChip: $('#userChip'),
  userChipName: $('#userChipName'),
  userChipUser: $('#userChipUser'),
  topics: $('#topics'),
  topicsEmpty: $('#topicsEmpty'),
  unmatched: $('#unmatched'),
  unmatchedEmpty: $('#unmatchedEmpty'),
  modules: $('#modules'),
  modulesEmpty: $('#modulesEmpty'),
  trainingSubnav: $('#trainingSubnav'),
  requests: $('#requests'),
  requestsEmpty: $('#requestsEmpty'),
  pendingCount: $('#pendingCount'),
  staffBody: $('#staffBody'),
  staffEmpty: $('#staffEmpty'),
  staffEmptyFilter: $('#staffEmptyFilter'),
  staffFilter: $('#staffFilter'),
  staffCsv: $('#staffCsv'),
  stTotal: $('#stTotal'),
  stStaff: $('#stStaff'),
  stPending: $('#stPending'),
  stTopics: $('#stTopics'),
  stNoMatch: $('#stNoMatch'),
  homeActiveStaff: $('#homeActiveStaff'),
  homePending: $('#homePending'),
  homeOpenNc: $('#homeOpenNc'),
  homeOpenCapa: $('#homeOpenCapa'),
  homeCalibrationDue: $('#homeCalibrationDue'),
  home: $('#tab-home'),
  adminNav: $('#adminNav'),
  adminNavToggle: $('#adminNavToggle'),
  adminTabs: $('#adminTabs'),
  activeTabLabel: $('#activeTabLabel'),
  navNcCount: $('#navNcCount'),
  navNearCount: $('#navNearCount'),
  navIdeaCount: $('#navIdeaCount'),
  countryCount: $('#countryCount'),
  staffCount: $('#staffCount'),
  healthPanel: $('#healthPanel'),
  healthStatus: $('#healthStatus'),
  healthGrid: $('#healthGrid'),
  healthWarnings: $('#healthWarnings'),
  healthOk: $('#healthOk'),
  healthMeta: $('#healthMeta'),
  healthRefresh: $('#healthRefresh'),
  healthMsg: $('#healthMsg'),
  editor: $('#editor'),
  editorTopic: $('#editorTopic'),
  mTitle: $('#mTitle'),
  mDept: $('#mDept'),
  mDuration: $('#mDuration'),
  mObjectives: $('#mObjectives'),
  mContent: $('#mContent'),
  mQuiz: $('#mQuiz'),
  viewer: $('#viewer'),
  viewerTitle: $('#viewerTitle'),
  viewerMeta: $('#viewerMeta'),
  viewerBody: $('#viewerBody'),
  cred: $('#cred'),
  credForm: $('#credForm'),
  credWho: $('#credWho'),
  credUser: $('#credUser'),
  credPass: $('#credPass'),
  credMsg: $('#credMsg'),
  credClose: $('#credClose'),
  credCancel: $('#credCancel'),
  temp: $('#temp'),
  tempUser: $('#tempUser'),
  tempPass: $('#tempPass'),
  tempCopy: $('#tempCopy'),
  tempClose: $('#tempClose'),
  tempDone: $('#tempDone'),
  toast: $('#toast'),
  specsCount: $('#specsCount'),
  specsBody: $('#specsBody'),
  specsEmpty: $('#specsEmpty'),
  specNew: $('#specNew'),
  specEditor: $('#specEditor'),
  specForm: $('#specForm'),
  specEditorTitle: $('#specEditorTitle'),
  specCountry: $('#specCountry'),
  specCompany: $('#specCompany'),
  specTitle: $('#specTitle'),
  specVersion: $('#specVersion'),
  specEffective: $('#specEffective'),
  specSlug: $('#specSlug'),
  specAliases: $('#specAliases'),
  specAccess: $('#specAccess'),
  specContent: $('#specContent'),
  specMsg: $('#specMsg'),
  specClose: $('#specClose'),
  specCancel: $('#specCancel'),
  specImport: $('#specImport'),
  specFile: $('#specFile'),
  trainingForm: $('#trainingForm'),
  tTitle: $('#tTitle'),
  tDue: $('#tDue'),
  tDesc: $('#tDesc'),
  tDept: $('#tDept'),
  tStaff: $('#tStaff'),
  tModule: $('#tModule'),
  tMsg: $('#tMsg'),
  tSubmit: $('#tSubmit'),
  tCancel: $('#tCancel'),
  trainingBody: $('#trainingBody'),
  trainingEmpty: $('#trainingEmpty'),
  tmBody: $('#tmBody'),
  tmEmpty: $('#tmEmpty'),
  tmNew: $('#tmNew'),
  tmEditor: $('#tmEditor'),
  tmEditorTitle: $('#tmEditorTitle'),
  tmClose: $('#tmClose'),
  tmTitle: $('#tmTitle'),
  tmMinSeconds: $('#tmMinSeconds'),
  tmBlocks: $('#tmBlocks'),
  tmAddBlock: $('#tmAddBlock'),
  tmQCount: $('#tmQCount'),
  tmQForm: $('#tmQForm'),
  tmQText: $('#tmQText'),
  tmQOpt0: $('#tmQOpt0'),
  tmQOpt1: $('#tmQOpt1'),
  tmQOpt2: $('#tmQOpt2'),
  tmQOpt3: $('#tmQOpt3'),
  tmQWhy: $('#tmQWhy'),
  tmQSave: $('#tmQSave'),
  tmQCancel: $('#tmQCancel'),
  tmQuestions: $('#tmQuestions'),
  tmMsg: $('#tmMsg'),
  tmSave: $('#tmSave'),
  tmPublish: $('#tmPublish'),
  reportCount: $('#reportCount'),
  stNc: $('#stNc'),
  stNcOpen: $('#stNcOpen'),
  stNcNew: $('#stNcNew'),
  stNear: $('#stNear'),
  stNearNew: $('#stNearNew'),
  stIdeas: $('#stIdeas'),
  stIdeasNew: $('#stIdeasNew'),
  ncBody: $('#ncBody'),
  ncEmpty: $('#ncEmpty'),
  nearBody: $('#nearBody'),
  nearEmpty: $('#nearEmpty'),
  ideaBody: $('#ideaBody'),
  ideaEmpty: $('#ideaEmpty'),
  reportStats: $('#reportStats'),
  reportFilter: $('#reportFilter'),
  reportFilterText: $('#reportFilterText'),
  reportFilterClear: $('#reportFilterClear'),
  reportPanelNc: $('#reportPanelNc'),
  reportPanelNear: $('#reportPanelNear'),
  reportPanelIdeas: $('#reportPanelIdeas'),
  anFrom: $('#anFrom'),
  anTo: $('#anTo'),
  anCategory: $('#anCategory'),
  anTest: $('#anTest'),
  anSupplier: $('#anSupplier'),
  anApply: $('#anApply'),
  anPresetYear: $('#anPresetYear'),
  anPresetNov: $('#anPresetNov'),
  anMsg: $('#anMsg'),
  anRangeLabel: $('#anRangeLabel'),
  anNc: $('#anNc'),
  anOpen: $('#anOpen'),
  anClosed: $('#anClosed'),
  anOverdue: $('#anOverdue'),
  anNear: $('#anNear'),
  anIdeas: $('#anIdeas'),
  anClosure: $('#anClosure'),
  anCloseDays: $('#anCloseDays'),
  anRpn: $('#anRpn'),
  anMonthBody: $('#anMonthBody'),
  anMonthEmpty: $('#anMonthEmpty'),
  anCategoryBars: $('#anCategoryBars'),
  anCategoryEmpty: $('#anCategoryEmpty'),
  anTotals: $('#anTotals'),
  anTestBars: $('#anTestBars'),
  anTestEmpty: $('#anTestEmpty'),
  anSupplierBody: $('#anSupplierBody'),
  anSupplierEmpty: $('#anSupplierEmpty'),
  anDesignBody: $('#anDesignBody'),
  anDesignEmpty: $('#anDesignEmpty'),
  anRpnBars: $('#anRpnBars'),
  anRpnEmpty: $('#anRpnEmpty'),
  qualityRefresh: $('#qualityRefresh'),
  qualityOverviewMsg: $('#qualityOverviewMsg'),
  qualityStats: $('#qualityStats'),
  qualityOpenNc: $('#qualityOpenNc'),
  qualityOverdueNc: $('#qualityOverdueNc'),
  qualityOpenCapa: $('#qualityOpenCapa'),
  qualityOverdueCapa: $('#qualityOverdueCapa'),
  qualityRepeatEvents: $('#qualityRepeatEvents'),
  qualityCalibrationDue: $('#qualityCalibrationDue'),
  qualityCalibrationOverdue: $('#qualityCalibrationOverdue'),
  qualityRepeatBody: $('#qualityRepeatBody'),
  qualityRepeatEmpty: $('#qualityRepeatEmpty'),
  impactSheet: $('#impactSheet'),
  impactTitle: $('#impactTitle'),
  impactMeta: $('#impactMeta'),
  impactSummary: $('#impactSummary'),
  impactStamp: $('#impactStamp'),
  impactBody: $('#impactBody'),
  impactEmpty: $('#impactEmpty'),
  impactMsg: $('#impactMsg'),
  impactRefresh: $('#impactRefresh'),
  impactClose: $('#impactClose'),
  impactCloseBtn: $('#impactCloseBtn'),
  reportSheet: $('#reportSheet'),
  rsTitle: $('#rsTitle'),
  rsMeta: $('#rsMeta'),
  rsClose: $('#rsClose'),
  rsPhotoWrap: $('#rsPhotoWrap'),
  rsPhoto: $('#rsPhoto'),
  rsPhotoOpen: $('#rsPhotoOpen'),
  rsDesc: $('#rsDesc'),
  rsMemory: $('#rsMemory'),
  rsMemoryAsk: $('#rsMemoryAsk'),
  rsMemoryYes: $('#rsMemoryYes'),
  rsMemoryNo: $('#rsMemoryNo'),
  rsMemoryList: $('#rsMemoryList'),
  rsFacts: $('#rsFacts'),
  rsReview: $('#rsReview'),
  rsReviewBody: $('#rsReviewBody'),
  rsHistory: $('#rsHistory'),
  rsHistoryEmpty: $('#rsHistoryEmpty'),
  rsOwner: $('#rsOwner'),
  rsDue: $('#rsDue'),
  rsNote: $('#rsNote'),
  rsStatus: $('#rsStatus'),
  rsUnassign: $('#rsUnassign'),
  rsSave: $('#rsSave'),
  rsMsg: $('#rsMsg'),
  rsMfilesSection: $('#rsMfilesSection'),
  rsMfilesRef: $('#rsMfilesRef'),
  rsMfilesUrl: $('#rsMfilesUrl'),
  rsMfilesCurrent: $('#rsMfilesCurrent'),
  rsMfilesSave: $('#rsMfilesSave'),
  rsMfilesMsg: $('#rsMfilesMsg'),
  adminPhotoView: $('#adminPhotoView'),
  adminPhotoImg: $('#adminPhotoImg'),
  adminPhotoClose: $('#adminPhotoClose'),
  futureList: $('#futureList'),
  countryList: $('#countryList'),
  sopCount: $('#sopCount'),
  sopNew: $('#sopNew'),
  sopStatTotal: $('#sopStatTotal'),
  sopStatPublished: $('#sopStatPublished'),
  sopStatDraft: $('#sopStatDraft'),
  sopStatUnits: $('#sopStatUnits'),
  sopStats: $('#sopStats'),
  sopUnitFilter: $('#sopUnitFilter'),
  sopSearch: $('#sopSearch'),
  sopMsg: $('#sopMsg'),
  sopBody: $('#sopBody'),
  sopEmpty: $('#sopEmpty'),
  sopEditor: $('#sopEditor'),
  sopEditorTitle: $('#sopEditorTitle'),
  sopForm: $('#sopForm'),
  sopId: $('#sopId'),
  sopTitle: $('#sopTitle'),
  sopUnit: $('#sopUnit'),
  sopCode: $('#sopCode'),
  sopRevision: $('#sopRevision'),
  sopEffective: $('#sopEffective'),
  sopTags: $('#sopTags'),
  sopSummary: $('#sopSummary'),
  sopSteps: $('#sopSteps'),
  sopAddStep: $('#sopAddStep'),
  sopNotes: $('#sopNotes'),
  sopStatus: $('#sopStatus'),
  sopFormMsg: $('#sopFormMsg'),
  sopCancel: $('#sopCancel'),
  deptCount: $('#deptCount'),
  deptForm: $('#deptForm'),
  deptLabel: $('#deptLabel'),
  deptMsg: $('#deptMsg'),
  deptStats: $('#deptStats'),
  deptStatTotal: $('#deptStatTotal'),
  deptStatStaffed: $('#deptStatStaffed'),
  deptStatEmpty: $('#deptStatEmpty'),
  deptSearch: $('#deptSearch'),
  deptBody: $('#deptBody'),
  deptEmpty: $('#deptEmpty'),
  newsCount: $('#newsCount'),
  newsNew: $('#newsNew'),
  newsFetch: $('#newsFetch'),
  newsStatTotal: $('#newsStatTotal'),
  newsStatPublished: $('#newsStatPublished'),
  newsStatDraft: $('#newsStatDraft'),
  newsStatFeeds: $('#newsStatFeeds'),
  newsStats: $('#newsStats'),
  newsCategoryFilter: $('#newsCategoryFilter'),
  newsSearch: $('#newsSearch'),
  newsMsg: $('#newsMsg'),
  newsBody: $('#newsBody'),
  newsEmpty: $('#newsEmpty'),
  newsEditor: $('#newsEditor'),
  newsEditorTitle: $('#newsEditorTitle'),
  newsForm: $('#newsForm'),
  newsId: $('#newsId'),
  newsTitle: $('#newsTitle'),
  newsSource: $('#newsSource'),
  newsUrl: $('#newsUrl'),
  newsCategory: $('#newsCategory'),
  newsPublished: $('#newsPublished'),
  newsStatus: $('#newsStatus'),
  newsTags: $('#newsTags'),
  newsSummary: $('#newsSummary'),
  newsFormMsg: $('#newsFormMsg'),
  newsCancel: $('#newsCancel'),
  newsFeedBody: $('#newsFeedBody'),
  newsFeedEmpty: $('#newsFeedEmpty'),
  newsFeedNew: $('#newsFeedNew'),
  newsFeedEditor: $('#newsFeedEditor'),
  newsFeedForm: $('#newsFeedForm'),
  newsFeedId: $('#newsFeedId'),
  newsFeedLabel: $('#newsFeedLabel'),
  newsFeedUrl: $('#newsFeedUrl'),
  newsFeedCategory: $('#newsFeedCategory'),
  newsFeedEnabled: $('#newsFeedEnabled'),
  newsFeedMsg: $('#newsFeedMsg'),
  newsFeedCancel: $('#newsFeedCancel'),
  salesCount: $('#salesCount'),
  salesNew: $('#salesNew'),
  salesCsv: $('#salesCsv'),
  salesStatTotal: $('#salesStatTotal'),
  salesStatActive: $('#salesStatActive'),
  salesStatWon: $('#salesStatWon'),
  salesStatLost: $('#salesStatLost'),
  salesStats: $('#salesStats'),
  salesStageFilter: $('#salesStageFilter'),
  salesChannelFilter: $('#salesChannelFilter'),
  salesOwnerFilter: $('#salesOwnerFilter'),
  salesSearch: $('#salesSearch'),
  salesMsg: $('#salesMsg'),
  salesBody: $('#salesBody'),
  salesEmpty: $('#salesEmpty'),
  salesEditor: $('#salesEditor'),
  salesEditorTitle: $('#salesEditorTitle'),
  salesForm: $('#salesForm'),
  salesId: $('#salesId'),
  salesCompany: $('#salesCompany'),
  salesContact: $('#salesContact'),
  salesRole: $('#salesRole'),
  salesEmail: $('#salesEmail'),
  salesPhone: $('#salesPhone'),
  salesUrl: $('#salesUrl'),
  salesChannel: $('#salesChannel'),
  salesStage: $('#salesStage'),
  salesOwner: $('#salesOwner'),
  salesProductType: $('#salesProductType'),
  salesPower: $('#salesPower'),
  salesQuantity: $('#salesQuantity'),
  salesLocation: $('#salesLocation'),
  salesDeadline: $('#salesDeadline'),
  salesNotes: $('#salesNotes'),
  salesFormMsg: $('#salesFormMsg'),
  salesCancel: $('#salesCancel'),
  quoteCount: $('#quoteCount'),
  quoteNew: $('#quoteNew'),
  quoteStats: $('#quoteStats'),
  quoteStatTotal: $('#quoteStatTotal'),
  quoteStatDraft: $('#quoteStatDraft'),
  quoteStatPending: $('#quoteStatPending'),
  quoteStatWon: $('#quoteStatWon'),
  quoteStatusFilter: $('#quoteStatusFilter'),
  quoteSearch: $('#quoteSearch'),
  quoteMsg: $('#quoteMsg'),
  quoteBody: $('#quoteBody'),
  quoteEmpty: $('#quoteEmpty'),
  quoteEditor: $('#quoteEditor'),
  quoteEditorTitle: $('#quoteEditorTitle'),
  quoteEditorMeta: $('#quoteEditorMeta'),
  quoteEditorStatus: $('#quoteEditorStatus'),
  quoteForm: $('#quoteForm'),
  quoteId: $('#quoteId'),
  quoteCustomerName: $('#quoteCustomerName'),
  quoteContact: $('#quoteContact'),
  quoteEmail: $('#quoteEmail'),
  quotePhone: $('#quotePhone'),
  quoteLocation: $('#quoteLocation'),
  quoteQuantity: $('#quoteQuantity'),
  quotePowerW: $('#quotePowerW'),
  quoteCurrency: $('#quoteCurrency'),
  quoteDesignNo: $('#quoteDesignNo'),
  quoteSerial: $('#quoteSerial'),
  quoteItemPick: $('#quoteItemPick'),
  quoteItemAdd: $('#quoteItemAdd'),
  quoteItemCustom: $('#quoteItemCustom'),
  quoteItemBody: $('#quoteItemBody'),
  quoteItemEmpty: $('#quoteItemEmpty'),
  quoteOverheadPct: $('#quoteOverheadPct'),
  quoteProfitPct: $('#quoteProfitPct'),
  quoteDiscountPct: $('#quoteDiscountPct'),
  quoteVatPct: $('#quoteVatPct'),
  quoteSumMaterial: $('#quoteSumMaterial'),
  quoteSumLabor: $('#quoteSumLabor'),
  quoteSumExternal: $('#quoteSumExternal'),
  quoteSumOther: $('#quoteSumOther'),
  quoteSumSubtotal: $('#quoteSumSubtotal'),
  quoteSumOverhead: $('#quoteSumOverhead'),
  quoteSumCost: $('#quoteSumCost'),
  quoteSumProfit: $('#quoteSumProfit'),
  quoteSumGross: $('#quoteSumGross'),
  quoteSumDiscount: $('#quoteSumDiscount'),
  quoteSumNet: $('#quoteSumNet'),
  quoteSumVat: $('#quoteSumVat'),
  quoteSumGrand: $('#quoteSumGrand'),
  quoteSumUnit: $('#quoteSumUnit'),
  quoteFormMsg: $('#quoteFormMsg'),
  quoteSubmitBtn: $('#quoteSubmitBtn'),
  quoteSaveBtn: $('#quoteSaveBtn'),
  quoteApproveBtn: $('#quoteApproveBtn'),
  quoteRejectBtn: $('#quoteRejectBtn'),
  quoteSentBtn: $('#quoteSentBtn'),
  quoteWonBtn: $('#quoteWonBtn'),
  quoteLostBtn: $('#quoteLostBtn'),
  quoteReviseBtn: $('#quoteReviseBtn'),
  quotePrintBtn: $('#quotePrintBtn'),
  quoteClose: $('#quoteClose'),
  quoteCatalogToggle: $('#quoteCatalogToggle'),
  quoteCatalogPanel: $('#quoteCatalogPanel'),
  quoteCatalogBody: $('#quoteCatalogBody'),
  quoteCatalogMsg: $('#quoteCatalogMsg'),
  quoteCatalogClose: $('#quoteCatalogClose'),
  tenderCount: $('#tenderCount'),
  tenderNew: $('#tenderNew'),
  tenderScan: $('#tenderScan'),
  tenderImportBtn: $('#tenderImportBtn'),
  tenderImportFile: $('#tenderImportFile'),
  tenderStatTotal: $('#tenderStatTotal'),
  tenderStatNew: $('#tenderStatNew'),
  tenderStatSoon: $('#tenderStatSoon'),
  tenderStatConverted: $('#tenderStatConverted'),
  tenderStatIgnored: $('#tenderStatIgnored'),
  tenderStats: $('#tenderStats'),
  tenderCountryFilter: $('#tenderCountryFilter'),
  tenderDateFilter: $('#tenderDateFilter'),
  tenderDeadlineFilter: $('#tenderDeadlineFilter'),
  tenderKeywordsBar: $('#tenderKeywordsBar'),
  tenderKeywordList: $('#tenderKeywordList'),
  tenderKeywordEdit: $('#tenderKeywordEdit'),
  tenderKeywordForm: $('#tenderKeywordForm'),
  tenderKeywordText: $('#tenderKeywordText'),
  tenderKeywordMsg: $('#tenderKeywordMsg'),
  tenderKeywordCancel: $('#tenderKeywordCancel'),
  tenderLogBody: $('#tenderLogBody'),
  tenderLogEmpty: $('#tenderLogEmpty'),
  tenderTable: $('#tenderTable'),
  tenderSourceFilter: $('#tenderSourceFilter'),
  tenderStatusFilter: $('#tenderStatusFilter'),
  tenderSearch: $('#tenderSearch'),
  tenderMsg: $('#tenderMsg'),
  tenderBody: $('#tenderBody'),
  tenderEmpty: $('#tenderEmpty'),
  tenderAssign: $('#tenderAssign'),
  tenderAssignForm: $('#tenderAssignForm'),
  tenderAssignTitle: $('#tenderAssignTitle'),
  tenderAssignSub: $('#tenderAssignSub'),
  tenderAssignOwner: $('#tenderAssignOwner'),
  tenderAssignMsg: $('#tenderAssignMsg'),
  tenderAssignSubmit: $('#tenderAssignSubmit'),
  tenderAssignClose: $('#tenderAssignClose'),
  tenderAssignCancel: $('#tenderAssignCancel'),
  tenderEditor: $('#tenderEditor'),
  tenderEditorTitle: $('#tenderEditorTitle'),
  tenderForm: $('#tenderForm'),
  tenderId: $('#tenderId'),
  tenderTitle: $('#tenderTitle'),
  tenderBuyer: $('#tenderBuyer'),
  tenderCountry: $('#tenderCountry'),
  tenderRef: $('#tenderRef'),
  tenderDeadline: $('#tenderDeadline'),
  tenderUrl: $('#tenderUrl'),
  tenderAmount: $('#tenderAmount'),
  tenderCurrency: $('#tenderCurrency'),
  tenderSummary: $('#tenderSummary'),
  tenderFormMsg: $('#tenderFormMsg'),
  tenderEkapOkas: $('#tenderEkapOkas'),
  tenderPasteText: $('#tenderPasteText'),
  tenderPasteParse: $('#tenderPasteParse'),
  tenderPasteSaveAll: $('#tenderPasteSaveAll'),
  tenderPasteMsg: $('#tenderPasteMsg'),
  tenderPasteResults: $('#tenderPasteResults'),
  tenderCancel: $('#tenderCancel'),
  tenderSourceBody: $('#tenderSourceBody'),
  tenderSourceEmpty: $('#tenderSourceEmpty'),
  tenderSourceNew: $('#tenderSourceNew'),
  tenderSourceEditor: $('#tenderSourceEditor'),
  tenderSourceForm: $('#tenderSourceForm'),
  tenderSourceId: $('#tenderSourceId'),
  tenderSourceLabel: $('#tenderSourceLabel'),
  tenderSourceKind: $('#tenderSourceKind'),
  tenderSourceLookback: $('#tenderSourceLookback'),
  tenderSourceQueryRow: $('#tenderSourceQueryRow'),
  tenderSourceQuery: $('#tenderSourceQuery'),
  tenderSourceUrlRow: $('#tenderSourceUrlRow'),
  tenderSourceUrl: $('#tenderSourceUrl'),
  tenderSourceEkapbHint: $('#tenderSourceEkapbHint'),
  tenderSourceEnabled: $('#tenderSourceEnabled'),
  tenderSourceMsg: $('#tenderSourceMsg'),
  tenderSourceCancel: $('#tenderSourceCancel'),
  auditBody: $('#auditBody'),
  auditEmpty: $('#auditEmpty'),
  opsReadonly: $('#opsReadonly'),
  opsWeek: $('#opsWeek'),
  opsWeekMsg: $('#opsWeekMsg'),
  opsWeekSave: $('#opsWeekSave'),
  opsHolidayDay: $('#opsHolidayDay'),
  opsHolidayLabel: $('#opsHolidayLabel'),
  opsHolidayAdd: $('#opsHolidayAdd'),
  opsHolidayMsg: $('#opsHolidayMsg'),
  opsHolidayList: $('#opsHolidayList'),
  opsHolidayEmpty: $('#opsHolidayEmpty'),
  opsDefaultThreshold: $('#opsDefaultThreshold'),
  opsThresholdCategory: $('#opsThresholdCategory'),
  opsThresholdTest: $('#opsThresholdTest'),
  opsThresholdValue: $('#opsThresholdValue'),
  opsThresholdSave: $('#opsThresholdSave'),
  opsThresholdMsg: $('#opsThresholdMsg'),
  opsThresholdList: $('#opsThresholdList'),
  opsThresholdEmpty: $('#opsThresholdEmpty'),
  opsPartDefault: $('#opsPartDefault'),
  opsPartTolerance: $('#opsPartTolerance'),
  opsPartSave: $('#opsPartSave'),
  opsPartMsg: $('#opsPartMsg'),
  opsDurationUnit: $('#opsDurationUnit'),
  opsDurationOperation: $('#opsDurationOperation'),
  opsDurationVoltage: $('#opsDurationVoltage'),
  opsDurationExpected: $('#opsDurationExpected'),
  opsDurationTolerance: $('#opsDurationTolerance'),
  opsDurationSave: $('#opsDurationSave'),
  opsDurationMsg: $('#opsDurationMsg'),
  opsDurationStart: $('#opsDurationStart'),
  opsDurationEnd: $('#opsDurationEnd'),
  opsDurationHoursSave: $('#opsDurationHoursSave'),
  opsDurationBody: $('#opsDurationBody'),
  opsDurationEmpty: $('#opsDurationEmpty'),
  homeDurationPanel: $('#homeDurationPanel'),
  homeDurationBody: $('#homeDurationBody'),
  homeDurationEmpty: $('#homeDurationEmpty'),
  homeDurationRefresh: $('#homeDurationRefresh'),
  homeDurationKpis: $('#homeDurationKpis'),
  homeDurationMeasured: $('#homeDurationMeasured'),
  homeDurationOnTime: $('#homeDurationOnTime'),
  homeDurationOver: $('#homeDurationOver'),
  homeDurationOnTimePct: $('#homeDurationOnTimePct'),
  homeDurationDeviation: $('#homeDurationDeviation'),
  homeDurationDeviationCard: $('#homeDurationDeviationCard'),
  homeDurationFilter: $('#homeDurationFilter'),
  homeDurationFilterText: $('#homeDurationFilterText'),
  homeDurationFilterClear: $('#homeDurationFilterClear'),
  homeDurationSamples: $('#homeDurationSamples'),
  homeDurationSamplesEmpty: $('#homeDurationSamplesEmpty'),
  productCount: $('#productCount'),
  trNew: $('#trNew'),
  trCsv: $('#trCsv'),
  trSearch: $('#trSearch'),
  trSearchBtn: $('#trSearchBtn'),
  trMsg: $('#trMsg'),
  trStats: $('#trStats'),
  trTotal: $('#trTotal'),
  trReady: $('#trReady'),
  trOpen: $('#trOpen'),
  trBlocked: $('#trBlocked'),
  trBody: $('#trBody'),
  trEmpty: $('#trEmpty'),
  karneSearch: $('#karneSearch'),
  karneSearchBtn: $('#karneSearchBtn'),
  karneStatus: $('#karneStatus'),
  karneScope: $('#karneScope'),
  karneRefresh: $('#karneRefresh'),
  karneSeed: $('#karneSeed'),
  karneClear: $('#karneClear'),
  karneMsg: $('#karneMsg'),
  karneStats: $('#karneStats'),
  karneStatTotal: $('#karneStatTotal'),
  karneStatShipped: $('#karneStatShipped'),
  karneStatProgress: $('#karneStatProgress'),
  karneStatQuarantine: $('#karneStatQuarantine'),
  karneStatDemo: $('#karneStatDemo'),
  karneBody: $('#karneBody'),
  karneEmpty: $('#karneEmpty'),
  karneDetail: $('#karneDetail'),
  karneReport: $('#karneReport'),
  karneReportFrame: $('#karneReportFrame'),
  karneReportClose: $('#karneReportClose'),
  karneReportPdf: $('#karneReportPdf'),
  trSheet: $('#trSheet'),
  trTitle: $('#trTitle'),
  trMeta: $('#trMeta'),
  trEdit: $('#trEdit'),
  trPrint: $('#trPrint'),
  trClose: $('#trClose'),
  trFacts: $('#trFacts'),
  trReadyBadge: $('#trReadyBadge'),
  trGates: $('#trGates'),
  trGatesEmpty: $('#trGatesEmpty'),
  trEvents: $('#trEvents'),
  trEventsEmpty: $('#trEventsEmpty'),
  trGateSheet: $('#trGateSheet'),
  trGateTitle: $('#trGateTitle'),
  trGateSub: $('#trGateSub'),
  trGateStage: $('#trGateStage'),
  trGateAction: $('#trGateAction'),
  trGateBlockers: $('#trGateBlockers'),
  trGateNote: $('#trGateNote'),
  trGateHint: $('#trGateHint'),
  trGateMsg: $('#trGateMsg'),
  trGateClose: $('#trGateClose'),
  trGateCancel: $('#trGateCancel'),
  trGateSave: $('#trGateSave'),
  trConcessionFields: $('#trConcessionFields'),
  trConcessionCustomer: $('#trConcessionCustomer'),
  trConcessionUntil: $('#trConcessionUntil'),
  trReportsBody: $('#trReportsBody'),
  trReportsEmpty: $('#trReportsEmpty'),
  trSheetMsg: $('#trSheetMsg'),
  trForm: $('#trForm'),
  trFormId: $('#trFormId'),
  trFormTitle: $('#trFormTitle'),
  trFormSerial: $('#trFormSerial'),
  trFormDesign: $('#trFormDesign'),
  trFormPartA: $('#trFormPartA'),
  trFormPartB: $('#trFormPartB'),
  trFormPartC: $('#trFormPartC'),
  trFormStation: $('#trFormStation'),
  trFormCustomer: $('#trFormCustomer'),
  trFormRating: $('#trFormRating'),
  trFormVoltage: $('#trFormVoltage'),
  trFormNotes: $('#trFormNotes'),
  trFormMsg: $('#trFormMsg'),
  trFormClose: $('#trFormClose'),
  trFormCancel: $('#trFormCancel'),
  trFormSave: $('#trFormSave'),
  trMeasureAdd: $('#trMeasureAdd'),
  trMeasureSpc: $('#trMeasureSpc'),
  trMeasureCsv: $('#trMeasureCsv'),
  trMeasureBody: $('#trMeasureBody'),
  trMeasureEmpty: $('#trMeasureEmpty'),
  trMeasureSheet: $('#trMeasureSheet'),
  trMeasureTitle: $('#trMeasureTitle'),
  trMeasureSub: $('#trMeasureSub'),
  trMeasureId: $('#trMeasureId'),
  trMeasureType: $('#trMeasureType'),
  trMeasureParam: $('#trMeasureParam'),
  trMeasureValue: $('#trMeasureValue'),
  trMeasureUnit: $('#trMeasureUnit'),
  trMeasureMin: $('#trMeasureMin'),
  trMeasureMax: $('#trMeasureMax'),
  trMeasureDate: $('#trMeasureDate'),
  trMeasureBy: $('#trMeasureBy'),
  trMeasureNote: $('#trMeasureNote'),
  trMeasureMsg: $('#trMeasureMsg'),
  trMeasureClose: $('#trMeasureClose'),
  trMeasureCancel: $('#trMeasureCancel'),
  trMeasureSave: $('#trMeasureSave'),
  trSpcSheet: $('#trSpcSheet'),
  trSpcTitle: $('#trSpcTitle'),
  trSpcSub: $('#trSpcSub'),
  trSpcFacts: $('#trSpcFacts'),
  trSpcChart: $('#trSpcChart'),
  trSpcEmpty: $('#trSpcEmpty'),
  trSpcMsg: $('#trSpcMsg'),
  trSpcClose: $('#trSpcClose'),
  trSpcDone: $('#trSpcDone'),
  workOrderCount: $('#workOrderCount'),
  woNew: $('#woNew'),
  woRefresh: $('#woRefresh'),
  woSearch: $('#woSearch'),
  woSearchBtn: $('#woSearchBtn'),
  woMsg: $('#woMsg'),
  woStats: $('#woStats'),
  woStatTotal: $('#woStatTotal'),
  woStatActive: $('#woStatActive'),
  woStatPre: $('#woStatPre'),
  woStatFinal: $('#woStatFinal'),
  woStatQuarantine: $('#woStatQuarantine'),
  woBody: $('#woBody'),
  woEmpty: $('#woEmpty'),
  woSheet: $('#woSheet'),
  woTitle: $('#woTitle'),
  woMeta: $('#woMeta'),
  woQuoteBtn: $('#woQuoteBtn'),
  woClose: $('#woClose'),
  woFacts: $('#woFacts'),
  woUnitBody: $('#woUnitBody'),
  woSheetMsg: $('#woSheetMsg'),
  woCreateSheet: $('#woCreateSheet'),
  woCreateForm: $('#woCreateForm'),
  woCreateQuote: $('#woCreateQuote'),
  woCreateQuoteHint: $('#woCreateQuoteHint'),
  woCreateDesign: $('#woCreateDesign'),
  woCreateQuantity: $('#woCreateQuantity'),
  woCreateRating: $('#woCreateRating'),
  woCreateVoltage: $('#woCreateVoltage'),
  woCreateNotes: $('#woCreateNotes'),
  woCreateMsg: $('#woCreateMsg'),
  woCreateClose: $('#woCreateClose'),
  woCreateCancel: $('#woCreateCancel'),
  woCreateSubmit: $('#woCreateSubmit'),
  woUnitSheet: $('#woUnitSheet'),
  woUnitTitle: $('#woUnitTitle'),
  woUnitMeta: $('#woUnitMeta'),
  woUnitClose: $('#woUnitClose'),
  woUnitId: $('#woUnitId'),
  woUnitAction: $('#woUnitAction'),
  woUnitOrder: $('#woUnitOrder'),
  woUnitSummary: $('#woUnitSummary'),
  woUnitBlockers: $('#woUnitBlockers'),
  woUnitSerialField: $('#woUnitSerialField'),
  woUnitSerial: $('#woUnitSerial'),
  woUnitLocationField: $('#woUnitLocationField'),
  woUnitLocation: $('#woUnitLocation'),
  woUnitNoteField: $('#woUnitNoteField'),
  woUnitNoteLabel: $('#woUnitNoteLabel'),
  woUnitNote: $('#woUnitNote'),
  woUnitNoteHint: $('#woUnitNoteHint'),
  woUnitMsg: $('#woUnitMsg'),
  woUnitCancel: $('#woUnitCancel'),
  woUnitSave: $('#woUnitSave'),
  woPartsSheet: $('#woPartsSheet'),
  woPartsMeta: $('#woPartsMeta'),
  woPartsSlots: $('#woPartsSlots'),
  woPartsTolerance: $('#woPartsTolerance'),
  woPartsResult: $('#woPartsResult'),
  woPartsMsg: $('#woPartsMsg'),
  woPartsClear: $('#woPartsClear'),
  woPartsClose: $('#woPartsClose'),
  woPartsCancel: $('#woPartsCancel'),
  woPartsSave: $('#woPartsSave'),
  woPlanSheet: $('#woPlanSheet'),
  woPlanMeta: $('#woPlanMeta'),
  woPlanFacts: $('#woPlanFacts'),
  woPlanBody: $('#woPlanBody'),
  woPlanEmpty: $('#woPlanEmpty'),
  woPlanNotes: $('#woPlanNotes'),
  woPlanMsg: $('#woPlanMsg'),
  woPlanClose: $('#woPlanClose'),
  woPlanCloseBtn: $('#woPlanCloseBtn'),
  woPlanReload: $('#woPlanReload'),
  woPlanApply: $('#woPlanApply'),
  woReplaceSheet: $('#woReplaceSheet'),
  woReplaceMeta: $('#woReplaceMeta'),
  woReplaceSlot: $('#woReplaceSlot'),
  woReplaceInfo: $('#woReplaceInfo'),
  woReplaceCandidates: $('#woReplaceCandidates'),
  woReplaceEmpty: $('#woReplaceEmpty'),
  woReplaceReason: $('#woReplaceReason'),
  woReplaceMsg: $('#woReplaceMsg'),
  woReplaceClose: $('#woReplaceClose'),
  woReplaceCancel: $('#woReplaceCancel'),
  woReplaceApply: $('#woReplaceApply'),
  partCount: $('#partCount'),
  partProject: $('#partProject'),
  partPlan: $('#partPlan'),
  partRefresh: $('#partRefresh'),
  partNew: $('#partNew'),
  partBody: $('#partBody'),
  partEmpty: $('#partEmpty'),
  partMsg: $('#partMsg'),
  partSheet: $('#partSheet'),
  partSheetTitle: $('#partSheetTitle'),
  partSheetSub: $('#partSheetSub'),
  partId: $('#partId'),
  partDesign: $('#partDesign'),
  partSerial: $('#partSerial'),
  partWorkCenter: $('#partWorkCenter'),
  partWorkCenter: $('#partWorkCenter'),  partPower: $('#partPower'),
  partIn: $('#partIn'),
  partOut: $('#partOut'),
  partMaterial: $('#partMaterial'),
  partTemp: $('#partTemp'),
  partSubassemblies: $('#partSubassemblies'),
  partSubassemblyHint: $('#partSubassemblyHint'),
  partR20Note: $('#partR20Note'),
  partConnection: $('#partConnection'),
  partNotes: $('#partNotes'),
  partForm: $('#partForm'),
  partFormMsg: $('#partFormMsg'),
  partClose: $('#partClose'),
  partCancel: $('#partCancel'),
  partSave: $('#partSave'),
  designSubassembliesSheet: $('#designSubassembliesSheet'),
  designSubassembliesSub: $('#designSubassembliesSub'),
  designSubassemblyBody: $('#designSubassemblyBody'),
  designSubassemblyAdd: $('#designSubassemblyAdd'),
  designSubassembliesNote: $('#designSubassembliesNote'),
  designSubassembliesMsg: $('#designSubassembliesMsg'),
  designSubassembliesClose: $('#designSubassembliesClose'),
  designSubassembliesCancel: $('#designSubassembliesCancel'),
  designSubassembliesSave: $('#designSubassembliesSave'),
  partLabelSheet: $('#partLabelSheet'),
  partLabelSub: $('#partLabelSub'),
  partLabelPreview: $('#partLabelPreview'),
  partLabelMsg: $('#partLabelMsg'),
  partLabelClose: $('#partLabelClose'),
  partLabelDone: $('#partLabelDone'),
  partLabelPrint: $('#partLabelPrint'),
  partStockCount: $('#partStockCount'),
  stockRefresh: $('#stockRefresh'),
  stockSearch: $('#stockSearch'),
  stockDesignInput: $('#stockDesign'),
  stockApply: $('#stockApply'),
  stockMsg: $('#stockMsg'),
  stockStats: $('#stockStats'),
  stockStatTotal: $('#stockStatTotal'),
  stockStatStock: $('#stockStatStock'),
  stockStatReserved: $('#stockStatReserved'),
  stockStatAssigned: $('#stockStatAssigned'),
  stockStatRework: $('#stockStatRework'),
  stockStatBlocked: $('#stockStatBlocked'),
  stockStatRetired: $('#stockStatRetired'),
  stockStatPending: $('#stockStatPending'),
  stockBody: $('#stockBody'),
  stockEmpty: $('#stockEmpty'),
  stockReserveSheet: $('#stockReserveSheet'),
  stockReserveSub: $('#stockReserveSub'),
  stockReservePart: $('#stockReservePart'),
  stockReserveOrder: $('#stockReserveOrder'),
  stockReserveMsg: $('#stockReserveMsg'),
  stockReserveClose: $('#stockReserveClose'),
  stockReserveCancel: $('#stockReserveCancel'),
  stockReserveApply: $('#stockReserveApply'),
  stockLocationSheet: $('#stockLocationSheet'),
  stockLocationSub: $('#stockLocationSub'),
  stockLocationPart: $('#stockLocationPart'),
  stockLocationInput: $('#stockLocationInput'),
  stockLocationMsg: $('#stockLocationMsg'),
  stockLocationClose: $('#stockLocationClose'),
  stockLocationCancel: $('#stockLocationCancel'),
  stockLocationApply: $('#stockLocationApply'),
  stockDispositionSheet: $('#stockDispositionSheet'),
  stockDispositionSub: $('#stockDispositionSub'),
  stockDispositionPart: $('#stockDispositionPart'),
  stockDispositionAction: $('#stockDispositionAction'),
  stockDispositionReason: $('#stockDispositionReason'),
  stockDispositionMsg: $('#stockDispositionMsg'),
  stockDispositionClose: $('#stockDispositionClose'),
  stockDispositionCancel: $('#stockDispositionCancel'),
  stockDispositionApply: $('#stockDispositionApply'),
  ncSheet: $('#ncSheet'),
  ncSub: $('#ncSub'),
  ncDesign: $('#ncDesign'),
  ncSerial: $('#ncSerial'),
  ncSubassembly: $('#ncSubassembly'),
  ncTechnical: $('#ncTechnical'),
  ncDescription: $('#ncDescription'),
  ncMsg: $('#ncMsg'),
  ncClose: $('#ncClose'),
  ncCancel: $('#ncCancel'),
  ncSave: $('#ncSave'),
  partRejectSheet: $('#partRejectSheet'),
  partRejectSub: $('#partRejectSub'),
  partRejectSummary: $('#partRejectSummary'),
  partRejectDisposition: $('#partRejectDisposition'),
  partRejectReason: $('#partRejectReason'),
  partRejectMsg: $('#partRejectMsg'),
  partRejectClose: $('#partRejectClose'),
  partRejectCancel: $('#partRejectCancel'),
  partRejectApply: $('#partRejectApply'),
  quoteWorkOrderBtn: $('#quoteWorkOrderBtn'),
  quoteWorkOrderOpenBtn: $('#quoteWorkOrderOpenBtn'),
  supplierCount: $('#supplierCount'),
  supCsv: $('#supCsv'),
  supSearch: $('#supSearch'),
  supPeriod: $('#supPeriod'),
  supApply: $('#supApply'),
  supMsg: $('#supMsg'),
  supStats: $('#supStats'),
  supMeasured: $('#supMeasured'),
  supAvg: $('#supAvg'),
  supRisk: $('#supRisk'),
  supMin: $('#supMin'),
  supBody: $('#supBody'),
  supEmpty: $('#supEmpty'),
  supSheet: $('#supSheet'),
  supTitle: $('#supTitle'),
  supSub: $('#supSub'),
  supFacts: $('#supFacts'),
  supComponents: $('#supComponents'),
  supBars: $('#supBars'),
  supRecords: $('#supRecords'),
  supRecordsEmpty: $('#supRecordsEmpty'),
  supDetailMsg: $('#supDetailMsg'),
  supToggle: $('#supToggle'),
  supRenameBtn: $('#supRenameBtn'),
  supClose: $('#supClose'),
  supDone: $('#supDone'),
  supForm: $('#supForm'),
  supFormName: $('#supFormName'),
  supFormMsg: $('#supFormMsg'),
  supFormSave: $('#supFormSave'),
  supFormCancel: $('#supFormCancel'),
  supFormClose: $('#supFormClose'),
  capaCount: $('#capaCount'),
  capaCsv: $('#capaCsv'),
  capaNew: $('#capaNew'),
  capaSearch: $('#capaSearch'),
  capaFilter: $('#capaFilter'),
  capaApply: $('#capaApply'),
  capaMsg: $('#capaMsg'),
  capaStats: $('#capaStats'),
  capaBody: $('#capaBody'),
  capaEmpty: $('#capaEmpty'),
  statCapaOpen: $('#statCapaOpen'),
  statCapaVerify: $('#statCapaVerify'),
  statCapaClosed: $('#statCapaClosed'),
  statCapaOverdue: $('#statCapaOverdue'),
  statCapaRepeat: $('#statCapaRepeat'),
  capaSheet: $('#capaSheet'),
  capaTitle: $('#capaTitle'),
  capaSub: $('#capaSub'),
  capaFacts: $('#capaFacts'),
  capaNc: $('#capaNc'),
  capaChampion: $('#capaChampion'),
  capaLeader: $('#capaLeader'),
  capaTarget: $('#capaTarget'),
  capaTeam: $('#capaTeam'),
  capaTeamDepts: $('#capaTeamDepts'),
  capaTeamChips: $('#capaTeamChips'),
  capaTeamHint: $('#capaTeamHint'),
  capaHeaderSave: $('#capaHeaderSave'),
  capaSteps: $('#capaSteps'),
  capaMethod: $('#capaMethod'),
  capaVerifyDue: $('#capaVerifyDue'),
  capaVerifySave: $('#capaVerifySave'),
  capaVerifyNote: $('#capaVerifyNote'),
  capaRepeats: $('#capaRepeats'),
  capaRepeatCheck: $('#capaRepeatCheck'),
  capaPass: $('#capaPass'),
  capaFail: $('#capaFail'),
  capaHistory: $('#capaHistory'),
  capaDetailMsg: $('#capaDetailMsg'),
  capaNcOpen: $('#capaNcOpen'),
  capaCancel: $('#capaCancel'),
  capaClose: $('#capaClose'),
  capaDone: $('#capaDone'),
  capaForm: $('#capaForm'),
  capaFormNc: $('#capaFormNc'),
  capaFormChampion: $('#capaFormChampion'),
  capaFormLeader: $('#capaFormLeader'),
  capaFormTeam: $('#capaFormTeam'),
  capaFormTeamDepts: $('#capaFormTeamDepts'),
  capaFormTeamChips: $('#capaFormTeamChips'),
  capaFormTeamHint: $('#capaFormTeamHint'),
  capaFormTarget: $('#capaFormTarget'),
  capaFormMsg: $('#capaFormMsg'),
  capaFormClose: $('#capaFormClose'),
  capaFormCancel: $('#capaFormCancel'),
  capaFormSave: $('#capaFormSave'),
  capaCancelForm: $('#capaCancelForm'),
  capaCancelReason: $('#capaCancelReason'),
  capaCancelMsg: $('#capaCancelMsg'),
  capaCancelClose: $('#capaCancelClose'),
  capaCancelAbort: $('#capaCancelAbort'),
  capaCancelSave: $('#capaCancelSave'),
  isgCount: $('#isgCount'),
  isgDays: $('#isgDays'),
  isgNew: $('#isgNew'),
  isgMsg: $('#isgMsg'),
  isgStats: $('#isgStats'),
  isgSearch: $('#isgSearch'),
  isgFilter: $('#isgFilter'),
  isgFilterClear: $('#isgFilterClear'),
  isgBody: $('#isgBody'),
  isgEmpty: $('#isgEmpty'),
  isgMatrix: $('#isgMatrix'),
  isgHazards: $('#isgHazards'),
  isgTypes: $('#isgTypes'),
  isgConsequences: $('#isgConsequences'),
  isgTrend: $('#isgTrend'),
  isgTrendNote: $('#isgTrendNote'),
  statIsgOpen: $('#statIsgOpen'),
  statIsgOverdue: $('#statIsgOverdue'),
  statIsgHigh: $('#statIsgHigh'),
  statIsgClosed: $('#statIsgClosed'),
  statIsgMonth: $('#statIsgMonth'),
  statIsgAvg: $('#statIsgAvg'),
  isgSheet: $('#isgSheet'),
  isgSheetTitle: $('#isgSheetTitle'),
  isgSheetMeta: $('#isgSheetMeta'),
  isgSheetClose: $('#isgSheetClose'),
  isgSheetPhotoWrap: $('#isgSheetPhotoWrap'),
  isgSheetPhoto: $('#isgSheetPhoto'),
  isgSheetPhotoOpen: $('#isgSheetPhotoOpen'),
  isgSheetPhotoMeta: $('#isgSheetPhotoMeta'),
  isgSheetDesc: $('#isgSheetDesc'),
  isgSheetFacts: $('#isgSheetFacts'),
  isgSheetNarrative: $('#isgSheetNarrative'),
  isgSheetReview: $('#isgSheetReview'),
  isgSheetReviewEmpty: $('#isgSheetReviewEmpty'),
  isgSheetHistory: $('#isgSheetHistory'),
  isgSeverity: $('#isgSeverity'),
  isgLikelihood: $('#isgLikelihood'),
  isgRiskHint: $('#isgRiskHint'),
  isgRiskReset: $('#isgRiskReset'),
  isgRisk: $('#isgRisk'),
  isgRiskNote: $('#isgRiskNote'),
  isgCorrective: $('#isgCorrective'),
  isgActionDue: $('#isgActionDue'),
  isgEvidence: $('#isgEvidence'),
  isgClose: $('#isgClose'),
  isgSave: $('#isgSave'),
  isgSheetMsg: $('#isgSheetMsg'),
  isgCaseSheet: $('#isgCaseSheet'),
  isgCaseClose: $('#isgCaseClose'),
  isgCaseStaff: $('#isgCaseStaff'),
  isgCaseType: $('#isgCaseType'),
  isgCaseAt: $('#isgCaseAt'),
  isgCaseTitle: $('#isgCaseTitle'),
  isgCaseArea: $('#isgCaseArea'),
  isgCaseLocation: $('#isgCaseLocation'),
  isgCaseActivity: $('#isgCaseActivity'),
  isgCaseHazard: $('#isgCaseHazard'),
  isgCaseEnergy: $('#isgCaseEnergy'),
  isgCaseEquipment: $('#isgCaseEquipment'),
  isgCasePersons: $('#isgCasePersons'),
  isgCasePpe: $('#isgCasePpe'),
  isgCaseConsequence: $('#isgCaseConsequence'),
  isgCaseSeverity: $('#isgCaseSeverity'),
  isgCaseLikelihood: $('#isgCaseLikelihood'),
  isgCaseRisk: $('#isgCaseRisk'),
  isgCaseRiskHint: $('#isgCaseRiskHint'),
  isgCaseRiskReset: $('#isgCaseRiskReset'),
  isgCaseImmediate: $('#isgCaseImmediate'),
  isgCaseDesc: $('#isgCaseDesc'),
  isgCaseSuggestion: $('#isgCaseSuggestion'),
  isgCaseWitnesses: $('#isgCaseWitnesses'),
  isgCasePhoto: $('#isgCasePhoto'),
  isgCasePhotoState: $('#isgCasePhotoState'),
  isgCaseSave: $('#isgCaseSave'),
  isgCaseMsg: $('#isgCaseMsg'),
  adminPhotoSize: $('#adminPhotoSize'),
  adminPhotoFit: $('#adminPhotoFit'),
  calCount: $('#calCount'),
  calCsv: $('#calCsv'),
  calNew: $('#calNew'),
  calSearch: $('#calSearch'),
  calFilter: $('#calFilter'),
  calApply: $('#calApply'),
  calMsg: $('#calMsg'),
  calStats: $('#calStats'),
  calBody: $('#calBody'),
  calEmpty: $('#calEmpty'),
  statCalValid: $('#statCalValid'),
  statCalDue: $('#statCalDue'),
  statCalOverdue: $('#statCalOverdue'),
  statCalFailed: $('#statCalFailed'),
  statCalUntested: $('#statCalUntested'),
  calSheet: $('#calSheet'),
  calTitle: $('#calTitle'),
  calSub: $('#calSub'),
  calFacts: $('#calFacts'),
  calCode: $('#calCode'),
  calName: $('#calName'),
  calCategory: $('#calCategory'),
  calInterval: $('#calInterval'),
  calDepartment: $('#calDepartment'),
  calSerial: $('#calSerial'),
  calManufacturer: $('#calManufacturer'),
  calLocation: $('#calLocation'),
  calNote: $('#calNote'),
  calHeaderSave: $('#calHeaderSave'),
  calRecords: $('#calRecords'),
  calRecordForm: $('#calRecordForm'),
  calRecordDate: $('#calRecordDate'),
  calRecordResult: $('#calRecordResult'),
  calRecordCert: $('#calRecordCert'),
  calRecordLab: $('#calRecordLab'),
  calRecordNote: $('#calRecordNote'),
  calRecordSave: $('#calRecordSave'),
  calDetailMsg: $('#calDetailMsg'),
  calRetire: $('#calRetire'),
  calReactivate: $('#calReactivate'),
  calClose: $('#calClose'),
  calDone: $('#calDone'),
  calForm: $('#calForm'),
  calFormCode: $('#calFormCode'),
  calFormName: $('#calFormName'),
  calFormCategory: $('#calFormCategory'),
  calFormInterval: $('#calFormInterval'),
  calFormDepartment: $('#calFormDepartment'),
  calFormSerial: $('#calFormSerial'),
  calFormManufacturer: $('#calFormManufacturer'),
  calFormLocation: $('#calFormLocation'),
  calFormNote: $('#calFormNote'),
  calFormMsg: $('#calFormMsg'),
  calFormClose: $('#calFormClose'),
  calFormCancel: $('#calFormCancel'),
  calFormSave: $('#calFormSave'),
  fmeaCount: $('#fmeaCount'),
  fmeaCsv: $('#fmeaCsv'),
  fmeaNew: $('#fmeaNew'),
  fmeaSearch: $('#fmeaSearch'),
  fmeaFilter: $('#fmeaFilter'),
  fmeaApply: $('#fmeaApply'),
  fmeaMsg: $('#fmeaMsg'),
  fmeaStats: $('#fmeaStats'),
  statFmeaDraft: $('#statFmeaDraft'),
  statFmeaActive: $('#statFmeaActive'),
  statFmeaCritical: $('#statFmeaCritical'),
  statFmeaActions: $('#statFmeaActions'),
  statFmeaOverdue: $('#statFmeaOverdue'),
  fmeaBody: $('#fmeaBody'),
  fmeaEmpty: $('#fmeaEmpty'),
  fmeaSheet: $('#fmeaSheet'),
  fmeaHeading: $('#fmeaHeading'),
  fmeaSub: $('#fmeaSub'),
  fmeaFacts: $('#fmeaFacts'),
  fmeaHeader: $('#fmeaHeader'),
  fmeaStudyTitle: $('#fmeaStudyTitle'),
  fmeaProcess: $('#fmeaProcess'),
  fmeaDepartment: $('#fmeaDepartment'),
  fmeaOwner: $('#fmeaOwner'),
  fmeaNote: $('#fmeaNote'),
  fmeaHeaderSave: $('#fmeaHeaderSave'),
  fmeaRows: $('#fmeaRows'),
  fmeaRowsEmpty: $('#fmeaRowsEmpty'),
  fmeaRowForm: $('#fmeaRowForm'),
  fmeaRowFormTitle: $('#fmeaRowFormTitle'),
  fmeaRowStep: $('#fmeaRowStep'),
  fmeaRowProcess: $('#fmeaRowProcess'),
  fmeaRowMode: $('#fmeaRowMode'),
  fmeaRowEffect: $('#fmeaRowEffect'),
  fmeaRowCause: $('#fmeaRowCause'),
  fmeaRowS: $('#fmeaRowS'),
  fmeaRowO: $('#fmeaRowO'),
  fmeaRowD: $('#fmeaRowD'),
  fmeaRowRpn: $('#fmeaRowRpn'),
  fmeaRowControl: $('#fmeaRowControl'),
  fmeaRowAction: $('#fmeaRowAction'),
  fmeaRowOwner: $('#fmeaRowOwner'),
  fmeaRowDue: $('#fmeaRowDue'),
  fmeaRowStatus: $('#fmeaRowStatus'),
  fmeaRowMsg: $('#fmeaRowMsg'),
  fmeaRowSave: $('#fmeaRowSave'),
  fmeaRowCancel: $('#fmeaRowCancel'),
  fmeaProcessList: $('#fmeaProcessList'),
  fmeaModeList: $('#fmeaModeList'),
  fmeaEffectList: $('#fmeaEffectList'),
  fmeaCauseList: $('#fmeaCauseList'),
  fmeaDetailMsg: $('#fmeaDetailMsg'),
  fmeaApprove: $('#fmeaApprove'),
  fmeaArchive: $('#fmeaArchive'),
  fmeaRestore: $('#fmeaRestore'),
  fmeaRevision: $('#fmeaRevision'),
  fmeaDelete: $('#fmeaDelete'),
  fmeaClose: $('#fmeaClose'),
  fmeaDone: $('#fmeaDone'),
  fmeaForm: $('#fmeaForm'),
  fmeaFormTitle: $('#fmeaFormTitle'),
  fmeaFormProcess: $('#fmeaFormProcess'),
  fmeaFormDepartment: $('#fmeaFormDepartment'),
  fmeaFormOwner: $('#fmeaFormOwner'),
  fmeaFormNote: $('#fmeaFormNote'),
  fmeaFormMsg: $('#fmeaFormMsg'),
  fmeaFormClose: $('#fmeaFormClose'),
  fmeaFormCancel: $('#fmeaFormCancel'),
  fmeaFormSave: $('#fmeaFormSave'),
  memoryCount: $('#memoryCount'),
  memoryYear: $('#memoryYear'),
  memorySource: $('#memorySource'),
  memorySearch: $('#memorySearch'),
  memoryApply: $('#memoryApply'),
  memoryFilterClear: $('#memoryFilterClear'),
  memoryMsg: $('#memoryMsg'),
  memoryStats: $('#memoryStats'),
  statMemPatterns: $('#statMemPatterns'),
  statMemRepeats: $('#statMemRepeats'),
  statMemOpen: $('#statMemOpen'),
  statMemVerified: $('#statMemVerified'),
  statMemNc: $('#statMemNc'),
  statMemRmk: $('#statMemRmk'),
  memoryBody: $('#memoryBody'),
  memoryEmpty: $('#memoryEmpty'),
  memoryDetail: $('#memoryDetail'),
  memoryDetailTitle: $('#memoryDetailTitle'),
  memoryDetailSub: $('#memoryDetailSub'),
  memoryDetailSolution: $('#memoryDetailSolution'),
  memoryDetailRefs: $('#memoryDetailRefs'),
  memoryDetailClose: $('#memoryDetailClose'),
  memoryVerifiedBody: $('#memoryVerifiedBody'),
  memoryVerifiedEmpty: $('#memoryVerifiedEmpty'),
  memoryReport: $('#memoryReport'),
  memoryJson: $('#memoryJson'),
  memoryCsv: $('#memoryCsv'),
  memoryReportView: $('#memoryReportView'),
  memoryReportTitle: $('#memoryReportTitle'),
  memoryReportSub: $('#memoryReportSub'),
  memoryReportBody: $('#memoryReportBody'),
  memoryPrint: $('#memoryPrint'),
  memoryReportClose: $('#memoryReportClose'),
  trMeasureDevice: $('#trMeasureDevice'),
  trMeasureDeviceHint: $('#trMeasureDeviceHint'),
  unitCount: $('#unitCount'),
  unitScopeChip: $('#unitScopeChip'),
  unitRange: $('#unitRange'),
  unitCsv: $('#unitCsv'),
  unitMsg: $('#unitMsg'),
  unitStats: $('#unitStats'),
  unitStatStaff: $('#unitStatStaff'),
  unitStatNcOpen: $('#unitStatNcOpen'),
  unitStatNcOverdue: $('#unitStatNcOverdue'),
  unitStatPending: $('#unitStatPending'),
  unitStatAvgDays: $('#unitStatAvgDays'),
  unitStatNear: $('#unitStatNear'),
  unitStatCal: $('#unitStatCal'),
  unitStatDuration: $('#unitStatDuration'),
  unitDurRefresh: $('#unitDurRefresh'),
  unitDurStats: $('#unitDurStats'),
  unitDurMeasured: $('#unitDurMeasured'),
  unitDurOpen: $('#unitDurOpen'),
  unitDurOver: $('#unitDurOver'),
  unitDurAlerts: $('#unitDurAlerts'),
  unitDurAlertsEmpty: $('#unitDurAlertsEmpty'),
  unitDurSamples: $('#unitDurSamples'),
  unitDurSamplesEmpty: $('#unitDurSamplesEmpty'),
  unitCalStats: $('#unitCalStats'),
  unitCalRefresh: $('#unitCalRefresh'),
  unitCalAll: $('#unitCalAll'),
  unitCalBody: $('#unitCalBody'),
  unitCalEmpty: $('#unitCalEmpty'),
  unitCalValid: $('#unitCalValid'),
  unitCalDue: $('#unitCalDue'),
  unitCalOverdue: $('#unitCalOverdue'),
  unitCalFailed: $('#unitCalFailed'),
  unitCalUntested: $('#unitCalUntested'),
  unitStaffBody: $('#unitStaffBody'),
  unitStaffEmpty: $('#unitStaffEmpty'),
  unitStaffDetail: $('#unitStaffDetail'),
  unitNcBody: $('#unitNcBody'),
  unitNcEmpty: $('#unitNcEmpty'),
  unitNearBody: $('#unitNearBody'),
  unitNearEmpty: $('#unitNearEmpty'),
  unitAnalytics: $('#unitAnalytics'),
  unitReportSheet: $('#unitReportSheet'),
  ursTitle: $('#ursTitle'),
  ursMeta: $('#ursMeta'),
  ursBody: $('#ursBody'),
  ursClose: $('#ursClose'),
  ursDone: $('#ursDone'),
  ursCloseRecord: $('#ursCloseRecord'),
  closureSheet: $('#closureSheet'),
  closureForm: $('#closureForm'),
  closureMeta: $('#closureMeta'),
  closureClose: $('#closureClose'),
  closureCancel: $('#closureCancel'),
  closureSubmit: $('#closureSubmit'),
  closureError: $('#closureError'),
  closureApprovalHint: $('#closureApprovalHint'),
  clAffected: $('#clAffected'),
  clDisposition: $('#clDisposition'),
  clDispositionNote: $('#clDispositionNote'),
  clContainment: $('#clContainment'),
  clContainmentBy: $('#clContainmentBy'),
  clContainmentAt: $('#clContainmentAt'),
  clScanDone: $('#clScanDone'),
  clScanResult: $('#clScanResult'),
  clSupplierRow: $('#clSupplierRow'),
  clSupplier: $('#clSupplier'),
  clRootCause: $('#clRootCause'),
  clAnalysis: $('#clAnalysis'),
  clChain: $('#clChain'),
  clChainAdd: $('#clChainAdd'),
  clActionType: $('#clActionType'),
  clActionNote: $('#clActionNote'),
  clCorrectiveOwner: $('#clCorrectiveOwner'),
  clCorrectiveDue: $('#clCorrectiveDue'),
  clVerificationMethod: $('#clVerificationMethod'),
  clVerificationAt: $('#clVerificationAt'),
  clVerificationResult: $('#clVerificationResult'),
  clMonFmea: $('#clMonFmea'),
  clMonTraining: $('#clMonTraining'),
  clMonProcedure: $('#clMonProcedure'),
  clMonitoringNote: $('#clMonitoringNote'),
  clCost: $('#clCost'),
  clRpnS: $('#clRpnS'),
  clRpnO: $('#clRpnO'),
  clRpnD: $('#clRpnD'),
  compGapCount: $('#compGapCount'),
  compUnitFilter: $('#compUnitFilter'),
  compNew: $('#compNew'),
  compStatStaff: $('#compStatStaff'),
  compStatValid: $('#compStatValid'),
  compStatMissing: $('#compStatMissing'),
  compStatOverdue: $('#compStatOverdue'),
  compMsg: $('#compMsg'),
  compMatrixWrap: $('#compMatrixWrap'),
  compMatrixEmpty: $('#compMatrixEmpty'),
  compGapList: $('#compGapList'),
  compGapEmpty: $('#compGapEmpty'),
  compDefsBody: $('#compDefsBody'),
  compDefsEmpty: $('#compDefsEmpty'),
  compFormPanel: $('#compFormPanel'),
  compForm: $('#compForm'),
  compFormTitle: $('#compFormTitle'),
  compFormMsg: $('#compFormMsg'),
  compId: $('#compId'),
  compCode: $('#compCode'),
  compTitle: $('#compTitle'),
  compCategory: $('#compCategory'),
  compLevel: $('#compLevel'),
  compValidity: $('#compValidity'),
  compModule: $('#compModule'),
  compCertificate: $('#compCertificate'),
  compDesc: $('#compDesc'),
  compArchive: $('#compArchive'),
  compReqUnit: $('#compReqUnit'),
  compReqList: $('#compReqList'),
  compReqEmpty: $('#compReqEmpty'),
  compReqSave: $('#compReqSave'),
  compCertsBody: $('#compCertsBody'),
  compCertsEmpty: $('#compCertsEmpty'),
  unitCompMatrix: $('#unitCompMatrix'),
  unitCompEmpty: $('#unitCompEmpty'),
  unitCompGaps: $('#unitCompGaps'),
  unitCompGapEmpty: $('#unitCompGapEmpty'),
  unitCompCerts: $('#unitCompCerts'),
  unitCompCertsEmpty: $('#unitCompCertsEmpty'),
  compCell: $('#compCell'),
  compCellTitle: $('#compCellTitle'),
  compCellSub: $('#compCellSub'),
  compCellMeta: $('#compCellMeta'),
  compCellDate: $('#compCellDate'),
  compCellMsg: $('#compCellMsg'),
  compCellClose: $('#compCellClose'),
  compCellCancel: $('#compCellCancel'),
  compCellCert: $('#compCellCert'),
  compCellSave: $('#compCellSave'),
  adminCert: $('#adminCert'),
  adminCertMeta: $('#adminCertMeta'),
  adminCertView: $('#adminCertView'),
  adminCertMsg: $('#adminCertMsg'),
  adminCertClose: $('#adminCertClose'),
  adminCertDone: $('#adminCertDone'),
  adminCertPrint: $('#adminCertPrint'),
  cpNew: $('#cpNew'),
  cpMsg: $('#cpMsg'),
  cpStatActive: $('#cpStatActive'),
  cpStatReady: $('#cpStatReady'),
  cpStatEnrolled: $('#cpStatEnrolled'),
  cpStatCompleted: $('#cpStatCompleted'),
  cpTrackBody: $('#cpTrackBody'),
  cpTrackEmpty: $('#cpTrackEmpty'),
  cpFormPanel: $('#cpFormPanel'),
  cpForm: $('#cpForm'),
  cpFormTitle: $('#cpFormTitle'),
  cpFormMsg: $('#cpFormMsg'),
  cpId: $('#cpId'),
  cpTitle: $('#cpTitle'),
  cpCategory: $('#cpCategory'),
  cpModule: $('#cpModule'),
  cpDesc: $('#cpDesc'),
  cpFormClose: $('#cpFormClose'),
  cpQuestionsPanel: $('#cpQuestionsPanel'),
  cpQuestionsTitle: $('#cpQuestionsTitle'),
  cpQuestionsMeta: $('#cpQuestionsMeta'),
  cpQPublish: $('#cpQPublish'),
  cpQClose: $('#cpQClose'),
  cpQMsg: $('#cpQMsg'),
  cpQuestionList: $('#cpQuestionList'),
  cpQuestionEmpty: $('#cpQuestionEmpty'),
  cpParticipantBody: $('#cpParticipantBody'),
  cpParticipantEmpty: $('#cpParticipantEmpty'),
  cpCertBody: $('#cpCertBody'),
  cpCertEmpty: $('#cpCertEmpty')
};

/* ---------------- yardımcılar ---------------- */

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const DESIGN_NO_RE = /^P\d{4}$/;
const FINAL_SERIAL_RE = /^P\d{4} \d{6}$/;

function designNoClean(value) {
  return String(value || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

function designNoValid(value) {
  return DESIGN_NO_RE.test(designNoClean(value));
}

function finalSerialClean(value) {
  return String(value || '')
    .trim()
    .toUpperCase()
    .split(/\s+/)
    .join(' ');
}

function finalSerialValid(value, designNo) {
  const text = finalSerialClean(value);
  if (!FINAL_SERIAL_RE.test(text)) return false;
  const design = designNoClean(designNo);
  return !design || text.startsWith(design + ' ');
}

function toast(message) {
  els.toast.textContent = message;
  els.toast.classList.add('is-on');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => els.toast.classList.remove('is-on'), 2600);
}

function fmtDate(ts) {
  if (!ts) return '—';
  const d = new Date(ts * 1000);
  return d.toLocaleDateString(localeFor(adminLang), { day: '2-digit', month: 'short' });
}

function fmtDateTime(ts) {
  if (!ts) return '—';
  const d = new Date(ts * 1000);
  return d.toLocaleString(localeFor(adminLang), {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
}

const STAT_BARS = new Map();

function statLabel(btn) {
  return btn?.querySelector('span')?.textContent.trim() || '';
}

function setStatBar(host, btn, count, clearFn) {
  if (!host) return;
  let entry = STAT_BARS.get(host);
  if (!entry) {
    const bar = document.createElement('div');
    bar.className = 'report-filter stat-filter';
    bar.hidden = true;
    const text = document.createElement('span');
    const clear = document.createElement('button');
    clear.type = 'button';
    clear.className = 'btn btn--ghost btn--sm';
    bar.append(text, clear);
    host.after(bar);
    entry = { bar, text, clear };
    STAT_BARS.set(host, entry);
  }
  if (!btn) {
    entry.bar.hidden = true;
    entry.clear.onclick = null;
    return;
  }
  entry.text.textContent = t('admin.filter.active', adminLang, {
    label: statLabel(btn),
    count
  });
  entry.clear.textContent = t('admin.filter.clear', adminLang);
  entry.clear.onclick = clearFn || null;
  entry.bar.hidden = false;
}

function markStatButtons(host, selector, dataKey, activeKey) {
  if (!host) return null;
  let active = null;
  $$(selector, host).forEach((btn) => {
    const on = Boolean(activeKey) && btn.dataset[dataKey] === activeKey;
    btn.setAttribute('aria-pressed', String(on));
    if (on) active = btn;
  });
  return active;
}

function statusLabel(status) {
  const key = `admin.status.${status}`;
  const label = t(key, adminLang);
  return label === key ? '—' : label;
}

function roleLabel(role) {
  const map = {
    admin: 'admin.role.admin',
    unit_admin: 'admin.role.unit',
    team_lead: 'admin.role.team',
    staff: 'admin.role.staff'
  };
  return t(map[role] || 'admin.role.staff', adminLang);
}

function guessLang() {
  const candidates = navigator.languages || [navigator.language || 'tr'];
  for (const code of candidates) {
    const short = String(code || '').toLowerCase().slice(0, 2);
    if (['tr', 'en'].includes(short)) return short;
  }
  return 'tr';
}

function deviceHeader() {
  const device = localStorage.getItem(DEVICE_KEY) || '';
  return device ? { [DEVICE_HEADER]: device } : {};
}

function errorMessage(path, status, serverMessage, code) {
  if (path === '/api/admin/login' && status === 401) return t('admin.login.wrong', adminLang);
  if (status === 401) return t('admin.err.session', adminLang);
  if (status === 403) return t('admin.err.forbidden', adminLang);
  if (status === 404) return t('admin.err.notFound', adminLang);
  if (status === 429) return t('admin.err.rate', adminLang);
  if (status >= 500) return t('admin.err.server', adminLang);
  return serverMessage || t('admin.err.generic', adminLang, { status });
}

async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}), ...deviceHeader() };
  let res;
  try {
    res = await fetch(path, { credentials: 'same-origin', ...options, headers });
  } catch {
    throw new Error(t('admin.err.server', adminLang));
  }
  let data = null;
  try {
    data = await res.json();
  } catch {}
  if (!res.ok) {
    if (res.status === 401) showLogin();
    const error = new Error(
      errorMessage(path, res.status, data?.error, data?.status)
    );
    error.status = res.status;
    error.code = data?.code || '';
    throw error;
  }
  return data;
}

/* ---------------- dil ve rol ---------------- */

function hasSpecial(name) {
  return Boolean(state.owner || state.permissions?.specials?.[name] === true);
}

function applyRole() {
  const owner = Boolean(state.owner);
  const unit = state.mode === 'unit';
  const canAudit = hasSpecial('audit');
  els.adminLang.hidden = !owner;
  if (els.healthPanel) els.healthPanel.hidden = !owner;
  els.logout.hidden = state.mode === 'none';
  els.roleChip.hidden = state.mode === 'none';
  if (els.userChip) {
    const staff = state.staff;
    const name = (staff?.name || '').trim();
    const username = (staff?.username || '').trim();
    const visible = state.mode !== 'none' && Boolean(name || username);
    els.userChip.hidden = !visible;
    if (visible) {
      els.userChipName.textContent = name || `@${username}`;
      els.userChipUser.textContent = name ? `@${username}` : '';
      els.userChipUser.hidden = !(name && username);
      els.userChip.title = username || name;
    }
  }
  if (state.mode !== 'none') {
    const role = owner ? 'owner' : unit ? 'unit' : 'admin';
    const key =
      role === 'owner'
        ? 'admin.role.owner'
        : role === 'unit'
          ? 'admin.role.unit'
          : 'admin.role.admin';
    els.roleChip.textContent = t(key, adminLang);
    els.roleChip.className = `role-pill role-pill--${role}`;
  }
  $$('#adminTabs [data-tab]').forEach((btn) => {
    if (btn.dataset.tab === 'unit') btn.hidden = !unit;
    else if (btn.dataset.tab === 'audit') btn.hidden = unit || !canAudit || !state.auditRequested;
    else btn.hidden = unit;
  });
  $$('[data-home-tab="audit"]').forEach((btn) => {
    btn.hidden = !canAudit;
  });
  els.range.hidden = unit;
  els.exportCsv.hidden = unit;
  syncNavGroups();
}

function applyLanguage(lang, { persist = false } = {}) {
  adminLang = setLanguage(lang);
  applyI18n(adminLang, document);
  syncAdminNavLabel();
  document.title = t('admin.docTitle', adminLang);
  if (persist && state.owner) localStorage.setItem(LANG_KEY, adminLang);

  fillLangSelect(els.adminLang, adminLang);

  const dept = els.mDept.value;
  renderDeptOptions(els.mDept, { lang: adminLang });
  if (dept) els.mDept.value = dept;
  renderCalibrationDepartmentOptions(els.calDepartment, els.calDepartment.value);
  renderCalibrationDepartmentOptions(
    els.calFormDepartment,
    els.calFormDepartment.value
  );

  if (state.trainingsLoaded) {
    renderTrainings();
    fillTrainingTargets();
  }
  if (state.trainModulesLoaded) renderTrainingModules();
  if (state.reportsLoaded) renderReports();
  if (state.analyticsLoaded) {
    fillAnalyticsFilters();
    renderAnalytics();
  }
  if (state.productsLoaded) renderProducts();
  if (state.product) renderProduct();
  if (state.mode !== 'none' && state.capas.length) loadCapas();
  fillCapaLeaderSelect(els.capaFormLeader, els.capaFormLeader.value);
  capaTeamForm.refresh();
  if (els.capaForm.open && !(state.capaNcOptions || []).length) {
    els.capaFormMsg.textContent = t('admin.capa.noOptions', adminLang);
  }
  if (state.mode !== 'none' && els.capaSheet.open && state.capa) openCapa(state.capa.id);
  if (state.mode !== 'none' && state.calibrations.length) loadCalibrations();
  if (state.mode !== 'none' && els.calSheet.open && state.calibration) {
    openCalibration(state.calibration.id);
  }
  if (state.mode !== 'none' && state.fmeas.length) loadFmea();
  if (state.mode !== 'none' && els.fmeaSheet.open && state.fmea) {
    openFmea(state.fmea.id);
  }
  if (state.mode !== 'none' && els.trMeasureSheet.open) fillMeasureDevices();

  if (els.editor.open) {
    if (state.topic) {
      els.editorTopic.textContent = t('admin.editor.topicLine', adminLang, {
        title: state.topic.title || state.topic.id,
        count: state.topic.count
      });
    }
  }
  if (els.viewer.open && state.viewing) updateViewerMeta(state.viewing);

  if (state.mode !== 'none' && els.closureForm) fillClosureOptions();
  if (state.unitLoaded) {
    renderUnitOverview();
    renderUnitNc();
    renderUnitNear();
    renderUnitAnalytics();
    if (state.unitCompLoaded) renderUnitCompetency();
    if (state.unitCalLoaded) renderUnitCalibration();
  }
  if (els.unitReportSheet?.open) renderUnitReport();
  if (els.closureSheet?.open) updateClosureHint();
  if (state.competencyLoaded) {
    fillCompUnitFilters();
    renderCompetency();
  }
  if (state.unitCompLoaded) renderUnitCompetency();
  if (state.certProgLoaded) renderCertProg();
  if (state.certProgLoaded && !els.cpFormPanel.hidden) {
    openCertProgEditor(state.cpCurrent?.id || null, { scroll: false, focus: false });
  }
  if (els.adminCert?.open && state.adminCert) {
    renderCertificate(els.adminCertView, state.adminCert, adminLang);
    els.adminCertMeta.textContent = `${state.adminCert.serial} · ${fmtDate(state.adminCert.issuedAt)}`;
  }

  applyRole();
  if (state.health) renderHealth();
  if (state.overview) renderOverview();
  if (state.durations) renderHomeDurations();
  if (state.modulesLoaded) renderModules();
  if (state.future) renderFuture();
  renderCountries();
  if (state.sopsLoaded) {
    fillSopUnitOptions();
    renderSops();
    if (!els.sopEditor.hidden) {
      renderSopSteps(collectSopSteps());
      els.sopEditorTitle.textContent = t(
        els.sopId.value ? 'admin.sops.form.editTitle' : 'admin.sops.form.newTitle',
        adminLang
      );
    }
  }
  if (state.newsLoaded) {
    fillNewsCategoryOptions();
    renderNewsAdmin();
    renderNewsFeeds();
    if (!els.newsEditor.hidden) {
      els.newsEditorTitle.textContent = t(
        els.newsId.value ? 'admin.news.form.editTitle' : 'admin.news.form.newTitle',
        adminLang
      );
    }
  }
  els.salesCsv.href = `/api/admin/sales-leads.csv?lang=${adminLang}`;
  els.staffCsv.href = `/api/admin/staff.csv?lang=${adminLang}`;
  if (state.quoteLoaded) {
    fillQuoteStatusOptions();
    fillQuoteCatalogOptions();
    renderQuotes();
    if (!els.quoteCatalogPanel.hidden) renderQuoteCatalog();
    if (!els.quoteEditor.hidden && state.quoteDraft) {
      collectQuoteDraft();
      fillQuoteForm();
    }
  }
  if (state.salesLoaded) {
    fillSalesOptions();
    renderSalesAdmin();
    if (!els.salesEditor.hidden) {
      els.salesEditorTitle.textContent = t(
        els.salesId.value ? 'admin.sales.form.editTitle' : 'admin.sales.form.newTitle',
        adminLang
      );
    }
  }
  if (state.tendersLoaded) {
    fillTenderOptions();
    renderTenders();
    renderTenderSources();
    renderTenderKeywords();
    renderTenderLog();
    if (!els.tenderEditor.hidden) {
      els.tenderEditorTitle.textContent = t(
        els.tenderId.value ? 'admin.tenders.form.editTitle' : 'admin.tenders.form.newTitle',
        adminLang
      );
    }
  }
}

function renderCalibrationDepartmentOptions(select, selected = '') {
  renderDeptOptions(select, {
    placeholder: t('admin.calibration.selectDepartment', adminLang),
    lang: adminLang
  });
  if (selected && !DEPARTMENTS.includes(selected)) {
    const option = document.createElement('option');
    option.value = selected;
    option.textContent = selected;
    select.append(option);
  }
  select.value = selected;
}

/* ---------------- oturum ---------------- */

function showLogin() {
  state.mode = 'none';
  state.owner = false;
  state.staff = null;
  state.permissions = null;
  state.auditRequested = false;
  state.capaStaff = null;
  els.app.hidden = true;
  els.login.hidden = false;
  els.username.value = '';
  els.password.value = '';
  applyRole();
  setTimeout(() => els.username.focus(), 60);
}

function showApp() {
  els.login.hidden = true;
  els.app.hidden = false;
  if (state.mode === 'unit') {
    switchTab('unit');
    return;
  }
  switchTab('home');
  loadAll();
}

function startSession(session) {
  state.mode = session.mode;
  state.owner = Boolean(session.owner);
  state.staff = session.staff || null;
  state.permissions = session.permissions || null;
  const lang = state.owner
    ? normalizeLang(localStorage.getItem(LANG_KEY) || guessLang())
    : normalizeLang(session.lang || 'tr');
  applyLanguage(lang, { persist: state.owner });
  showApp();
  loadDepartmentCatalog();
}

async function boot() {
  applyLanguage(normalizeLang(localStorage.getItem(LANG_KEY) || guessLang()));
  try {
    const session = await api('/api/admin/session');
    if (!session || session.mode === 'none') {
      showLogin();
      return;
    }
    startSession(session);
  } catch {
    showLogin();
  }
}

async function login(event) {
  event.preventDefault();
  els.loginMsg.textContent = '';
  els.loginMsg.className = 'msg';
  const password = els.password.value;
  if (!password) return;
  const username = els.username.value.trim().toLowerCase();
  try {
    await api('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ username, password })
    });
    const session = await api('/api/admin/session');
    if (!session || session.mode === 'none') {
      showLogin();
      return;
    }
    startSession(session);
  } catch (err) {
    els.loginMsg.textContent = err.message;
  }
}

async function logout() {
  try {
    await api('/api/admin/logout', { method: 'POST', body: '{}' });
  } catch {}
  showLogin();
}

/* ---------------- veri ---------------- */

async function loadAll() {
  await Promise.all([
    loadOverview(),
    loadModules(),
    loadTrainings(),
    loadReports(),
    loadSpecsAdmin(),
    loadProducts(),
    loadSuppliers(),
    loadCapas(),
    loadCalibrations()
  ]);
}

async function loadOverview() {
  const days = els.range.value;
  try {
    state.overview = await api(`/api/admin/overview?days=${days}`);
    renderOverview();
  } catch (err) {
    toast(err.message);
  }
}

async function loadModules() {
  try {
    const data = await api('/api/admin/modules');
    state.modules = data.modules || [];
    state.modulesLoaded = true;
    renderModules();
    if (state.trainingsLoaded) fillTrainingTargets();
  } catch (err) {
    toast(err.message);
  }
}

/* ---------------- eğitim atamaları ---------------- */

async function loadTrainings() {
  try {
    const data = await api('/api/admin/trainings');
    state.trainings = data.trainings || [];
    state.trainStaff = data.staff || [];
    state.trainingsLoaded = true;
    renderTrainings();
    fillTrainingTargets();
  } catch (err) {
    toast(err.message);
  }
}

function fillTrainingTargets() {
  if (!els.tDept) return;
  const dept = els.tDept.value;
  els.tDept.innerHTML = `<option value="">${esc(t('admin.train.deptAll', adminLang))}</option>`;
  DEPARTMENTS.forEach((name) => {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = deptLabel(name, adminLang);
    els.tDept.appendChild(opt);
  });
  els.tDept.value = dept;

  const staffId = els.tStaff.value;
  els.tStaff.innerHTML = `<option value="">${esc(t('admin.train.staffAll', adminLang))}</option>`;
  state.trainStaff.forEach((person) => {
    const opt = document.createElement('option');
    opt.value = person.id;
    opt.textContent = `${person.name} · ${deptLabel(person.department, adminLang)}`;
    els.tStaff.appendChild(opt);
  });
  els.tStaff.value = staffId;

  const moduleId = els.tModule.value;
  els.tModule.innerHTML = `<option value="">${esc(t('admin.train.noModule', adminLang))}</option>`;
  state.trainModules
    .filter((module) => module.publishedId || module.id)
    .forEach((module) => {
      const opt = document.createElement('option');
      const version = module.publishedId ? module.publishedVersion : module.version;
      opt.value = module.publishedId || module.id;
      const created = module.createdAt ? new Date(module.createdAt) : null;
      const stamp =
        !module.publishedId && String(module.seriesId || '').startsWith('legacy-') &&
        created && !Number.isNaN(created.getTime())
          ? ` · ${created.toLocaleString(localeFor(adminLang), {
              day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
            })}`
          : '';
      opt.textContent = module.publishedId
        ? `${module.title} · v${version}`
        : `${module.title} · v${version} · ${t('admin.content.statusUnpublished', adminLang)}${stamp}`;
      els.tModule.appendChild(opt);
    });
  els.tModule.value = moduleId;
}

function trainingStatus(training) {
  if (training.assigned && training.completed >= training.assigned) {
    return { label: t('admin.train.done', adminLang), cls: 'status-pill--active' };
  }
  if (training.overdue) {
    return { label: t('admin.train.overdue', adminLang), cls: 'status-pill--blocked' };
  }
  return { label: t('admin.train.open', adminLang), cls: 'status-pill--pending' };
}

function renderTrainings() {
  const rows = state.trainings;
  els.trainingBody.innerHTML = '';
  els.trainingEmpty.hidden = rows.length > 0;
  rows.forEach((training) => {
    const status = trainingStatus(training);
    const target = training.staffId
      ? esc(training.staffName || '—')
      : esc(deptLabel(training.department, adminLang) || '—');
    const moduleNote = training.moduleTitle
      ? `<small>${esc(t('admin.train.moduleNote', adminLang, {
          title: training.moduleTitle,
          version: training.moduleVersion
        }))}</small><br />`
      : `<small class="is-warn">${esc(t('admin.train.moduleNone', adminLang))}</small><br />`;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${esc(training.title)}</strong><br />${moduleNote}<small>${esc(training.description || '')}</small></td>
      <td>${target}</td>
      <td>${esc(fmtDate(training.dueAt))}</td>
      <td><span class="progress">${training.completed} / ${training.assigned}</span></td>
      <td><span class="status-pill ${status.cls}">${esc(status.label)}</span></td>
      <td class="train-actions">
        <button class="btn btn--ghost" type="button" data-train-edit="${training.id}">${esc(t('admin.train.edit', adminLang))}</button>
        <button class="btn btn--danger" type="button" data-train-del="${training.id}">${esc(t('common.delete', adminLang))}</button>
      </td>`;
    els.trainingBody.appendChild(tr);
  });
}

function prepareTrainingFromModule(module) {
  switchTab('content');
  newTrainingModule();
  els.tmTitle.value = module.title || '';
  const objectives = Array.isArray(module.objectives) ? module.objectives : [];
  const parts = [];
  if (objectives.length) parts.push(objectives.map((item) => `- ${item}`).join('\n'));
  if (module.content) parts.push(module.content);
  els.tmBlocks.innerHTML = '';
  addBlockRow({ heading: module.title || '', body: parts.join('\n\n') });
  els.tmMsg.className = 'msg is-ok';
  els.tmMsg.textContent = t('admin.content.prefill', adminLang);
}

function resetTrainingForm() {
  els.tTitle.value = '';
  els.tDesc.value = '';
  els.tDept.value = '';
  els.tStaff.value = '';
  els.tModule.value = '';
  els.tSubmit.textContent = t('admin.train.assign', adminLang);
  els.tCancel.hidden = true;
}

function editTraining(id) {
  const training = state.trainings.find((row) => row.id === id);
  if (!training) return;
  state.trainEditing = id;
  els.tTitle.value = training.title || '';
  els.tDesc.value = training.description || '';
  els.tDue.value = training.dueAt
    ? new Date(training.dueAt * 1000).toISOString().slice(0, 10)
    : '';
  els.tStaff.value = training.staffId || '';
  els.tDept.value = training.staffId ? '' : training.department || '';
  const linked = training.moduleUid
    ? state.trainModules.find(
        (module) =>
          module.id === training.moduleUid ||
          module.publishedId === training.moduleUid ||
          module.seriesId === training.moduleUid
      )
    : null;
  els.tModule.value = linked ? linked.publishedId || linked.id : '';
  els.tSubmit.textContent = t('admin.train.update', adminLang);
  els.tCancel.hidden = false;
  els.tMsg.className = 'msg is-ok';
  els.tMsg.textContent = t('admin.train.editing', adminLang);
  document.getElementById('trainingForm').scrollIntoView({ block: 'start' });
}

function cancelTrainingEdit() {
  state.trainEditing = null;
  resetTrainingForm();
  els.tMsg.className = 'msg';
  els.tMsg.textContent = '';
}

async function saveTraining(event) {
  event.preventDefault();
  els.tMsg.textContent = '';
  els.tMsg.className = 'msg';
  const editing = state.trainEditing;
  const title = els.tTitle.value.trim();
  const dueDate = els.tDue.value;
  const department = els.tDept.value;
  const staffId = els.tStaff.value;
  if (!title) {
    els.tMsg.textContent = t('admin.train.needTitle', adminLang);
    return;
  }
  if (!department && !staffId) {
    els.tMsg.textContent = t('admin.train.needTarget', adminLang);
    return;
  }
  if (!dueDate) {
    els.tMsg.textContent = t('admin.train.needDue', adminLang);
    return;
  }
  els.tSubmit.disabled = true;
  try {
    await api(editing ? `/api/admin/trainings/${editing}` : '/api/admin/trainings', {
      method: 'POST',
      body: JSON.stringify({
        title,
        description: els.tDesc.value.trim(),
        dueDate,
        department: staffId ? '' : department,
        staffId,
        moduleUid: els.tModule.value || ''
      })
    });
    toast(t(editing ? 'admin.train.updated' : 'admin.train.created', adminLang));
    state.trainEditing = null;
    resetTrainingForm();
    els.tMsg.className = 'msg is-ok';
    els.tMsg.textContent = t('admin.train.saved', adminLang);
    await loadTrainings();
  } catch (err) {
    els.tMsg.textContent = err.message;
  } finally {
    els.tSubmit.disabled = false;
  }
}

async function deleteTraining(id) {
  if (!confirm(t('admin.train.deleteConfirm', adminLang))) return;
  try {
    await api(`/api/admin/trainings/${id}`, { method: 'DELETE' });
    toast(t('admin.train.deleted', adminLang));
    await loadTrainings();
  } catch (err) {
    toast(err.message);
  }
}

/* ---------------- eğitim içeriği ve soru bankası ---------------- */

async function loadTrainingModules() {
  try {
    const data = await api('/api/admin/training-modules');
    state.trainModules = data.modules || [];
    state.trainModulesLoaded = true;
    renderTrainingModules();
    fillTrainingTargets();
  } catch (err) {
    toast(err.message);
  }
}

function renderTrainingModules() {
  const rows = state.trainModules;
  els.tmBody.innerHTML = '';
  els.tmEmpty.hidden = rows.length > 0;
  rows.forEach((module) => {
    const status = module.published
      ? t('admin.content.statusPublished', adminLang)
      : module.draft
        ? t('admin.content.statusDraft', adminLang, { version: module.publishedVersion })
        : t('admin.content.statusUnpublished', adminLang);
    const cls = module.published
      ? 'status-pill--active'
      : module.draft
        ? 'status-pill--pending'
        : 'status-pill--blocked';
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${esc(module.title)}</strong></td>
      <td>v${module.version}</td>
      <td><span class="status-pill ${cls}">${esc(status)}</span></td>
      <td>${module.blocks}</td>
      <td>${module.questionCount} / 20</td>
      <td><button class="btn btn--ghost" type="button" data-tm-open="${esc(module.id)}">${esc(t('admin.content.edit', adminLang))}</button></td>`;
    els.tmBody.appendChild(tr);
  });
}

function newTrainingModule() {
  state.tmCurrent = {
    id: '',
    title: '',
    version: 0,
    minSeconds: 60,
    published: false,
    blocks: [],
    questions: [],
    questionCount: 0
  };
  state.tmEditingQuestion = '';
  resetQuestionForm();
  els.tmEditor.hidden = false;
  renderModuleEditor();
  if (!els.tmBlocks.children.length) addBlockRow();
  els.tmTitle.focus({ preventScroll: true });
  els.tmEditor.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function openTrainingModule(id) {
  try {
    const data = await api(`/api/admin/training-modules/${encodeURIComponent(id)}`);
    state.tmCurrent = data.module;
    state.tmEditingQuestion = '';
    resetQuestionForm();
    els.tmEditor.hidden = false;
    renderModuleEditor();
    els.tmEditor.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    toast(err.message);
  }
}

function renderModuleEditor() {
  const module = state.tmCurrent;
  if (!module) return;
  els.tmEditorTitle.textContent = module.id
    ? t('admin.content.editorVersions', adminLang, {
        title: module.title,
        version: module.version
      })
    : t('admin.content.editorNew', adminLang);
  els.tmTitle.value = module.title || '';
  els.tmMinSeconds.value = String(module.minSeconds ?? 60);
  els.tmBlocks.innerHTML = '';
  (module.blocks || []).forEach((block) => addBlockRow(block));
  if (!els.tmBlocks.children.length) addBlockRow();
  renderQuestionBank();
  els.tmMsg.className = 'msg';
  els.tmMsg.textContent = '';
  const published = Boolean(module.published);
  els.tmSave.disabled = false;
  els.tmPublish.disabled = published || (!module.id && !state.tmCurrent.id);
  els.tmPublish.textContent = published
    ? t('admin.content.published', adminLang)
    : t('admin.content.publish', adminLang);
}

function addBlockRow(block = { type: 'text', heading: '', body: '' }) {
  const row = document.createElement('div');
  row.className = 'tm-block';
  row.innerHTML = `
    <div class="tm-block__head">
      <input class="tm-block__heading" maxlength="200" placeholder="${esc(t('admin.content.blockHeading', adminLang))}" value="${esc(block.heading || '')}" />
      <button class="btn btn--ghost" type="button" data-tm-del-block>${esc(t('common.delete', adminLang))}</button>
    </div>
    <textarea class="tm-block__body" rows="6" maxlength="20000" placeholder="${esc(t('admin.content.blockBody', adminLang))}">${esc(block.body || '')}</textarea>
    <div class="md tm-block__preview"></div>`;
  const preview = row.querySelector('.tm-block__preview');
  const body = row.querySelector('.tm-block__body');
  const paint = () => {
    preview.innerHTML = renderMarkdown(body.value || '');
  };
  body.addEventListener('input', paint);
  paint();
  els.tmBlocks.appendChild(row);
}

function collectBlocks() {
  return [...els.tmBlocks.querySelectorAll('.tm-block')]
    .map((row) => ({
      type: 'text',
      heading: row.querySelector('.tm-block__heading').value.trim(),
      body: row.querySelector('.tm-block__body').value.trim()
    }))
    .filter((block) => block.body);
}

async function saveTrainingModule() {
  const module = state.tmCurrent;
  if (!module) return;
  const title = els.tmTitle.value.trim();
  if (!title) {
    els.tmMsg.className = 'msg is-bad';
    els.tmMsg.textContent = t('admin.content.needTitle', adminLang);
    return;
  }
  const blocks = collectBlocks();
  if (!blocks.length) {
    els.tmMsg.className = 'msg is-bad';
    els.tmMsg.textContent = t('admin.content.needBlock', adminLang);
    return;
  }
  els.tmSave.disabled = true;
  try {
    const payload = {
      title,
      minSeconds: Number(els.tmMinSeconds.value) || 0,
      blocks
    };
    if (module.id) payload.id = module.id;
    const res = await api('/api/admin/training-modules', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    toast(
      res.forked
        ? t('admin.content.forked', adminLang, { version: res.version })
        : t('admin.content.saved', adminLang)
    );
    await loadTrainingModules();
    await openTrainingModule(res.id);
  } catch (err) {
    els.tmMsg.className = 'msg is-bad';
    els.tmMsg.textContent = err.message;
  } finally {
    els.tmSave.disabled = false;
  }
}

function renderQuestionBank() {
  const module = state.tmCurrent;
  const questions = module?.questions || [];
  els.tmQCount.textContent = String(questions.length);
  els.tmQuestions.innerHTML = '';
  questions.forEach((question, index) => {
    const card = document.createElement('div');
    card.className = 'tm-question';
    const options = (question.options || [])
      .map(
        (option, optIndex) =>
          `<li class="${optIndex === question.correctIndex ? 'is-correct' : ''}">${esc(option)}</li>`
      )
      .join('');
    card.innerHTML = `
      <p class="tm-question__text">${index + 1}. ${esc(question.question)}</p>
      <ol class="tm-question__options">${options}</ol>
      ${question.explanation ? `<p class="tm-question__why">${esc(question.explanation)}</p>` : ''}
      <div class="tm-question__actions">
        <button class="btn btn--ghost" type="button" data-tm-edit-q="${esc(question.id)}">${esc(t('admin.content.qEdit', adminLang))}</button>
        <button class="btn btn--danger" type="button" data-tm-del-q="${esc(question.id)}">${esc(t('common.delete', adminLang))}</button>
      </div>`;
    els.tmQuestions.appendChild(card);
  });
}

function resetQuestionForm() {
  els.tmQText.value = '';
  [els.tmQOpt0, els.tmQOpt1, els.tmQOpt2, els.tmQOpt3].forEach((input) => {
    input.value = '';
  });
  els.tmQWhy.value = '';
  const radios = $$('input[name="tmQCorrect"]');
  radios.forEach((radio) => {
    radio.checked = false;
  });
  state.tmEditingQuestion = '';
  els.tmQSave.textContent = t('admin.content.qSave', adminLang);
  els.tmQCancel.hidden = true;
}

function editQuestion(id) {
  const question = (state.tmCurrent?.questions || []).find((item) => item.id === id);
  if (!question) return;
  state.tmEditingQuestion = id;
  els.tmQText.value = question.question || '';
  [els.tmQOpt0, els.tmQOpt1, els.tmQOpt2, els.tmQOpt3].forEach((input, index) => {
    input.value = (question.options || [])[index] || '';
  });
  els.tmQWhy.value = question.explanation || '';
  const radios = $$('input[name="tmQCorrect"]');
  radios.forEach((radio) => {
    radio.checked = Number(radio.value) === Number(question.correctIndex);
  });
  els.tmQSave.textContent = t('admin.content.qUpdate', adminLang);
  els.tmQCancel.hidden = false;
  els.tmQText.focus({ preventScroll: true });
}

async function saveQuestion(event) {
  event.preventDefault();
  const module = state.tmCurrent;
  if (!module) return;
  if (!module.id) {
    els.tmMsg.className = 'msg is-bad';
    els.tmMsg.textContent = t('admin.content.saveFirst', adminLang);
    return;
  }
  const question = els.tmQText.value.trim();
  const options = [els.tmQOpt0, els.tmQOpt1, els.tmQOpt2, els.tmQOpt3].map((input) =>
    input.value.trim()
  );
  const correct = document.querySelector('input[name="tmQCorrect"]:checked');
  if (!question) {
    els.tmMsg.className = 'msg is-bad';
    els.tmMsg.textContent = t('admin.content.needQuestion', adminLang);
    return;
  }
  if (options.some((option) => !option)) {
    els.tmMsg.className = 'msg is-bad';
    els.tmMsg.textContent = t('admin.content.needOptions', adminLang);
    return;
  }
  if (!correct) {
    els.tmMsg.className = 'msg is-bad';
    els.tmMsg.textContent = t('admin.content.needCorrect', adminLang);
    return;
  }
  els.tmQSave.disabled = true;
  try {
    const payload = {
      question,
      options,
      correctIndex: Number(correct.value),
      explanation: els.tmQWhy.value.trim()
    };
    if (state.tmEditingQuestion) payload.questionId = state.tmEditingQuestion;
    const res = await api(
      `/api/admin/training-modules/${encodeURIComponent(module.id)}/questions`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
    resetQuestionForm();
    await loadTrainingModules();
    await openTrainingModule(res.moduleId);
    toast(t('admin.content.qSaved', adminLang));
  } catch (err) {
    els.tmMsg.className = 'msg is-bad';
    els.tmMsg.textContent = err.message;
  } finally {
    els.tmQSave.disabled = false;
  }
}

async function deleteQuestion(id) {
  const module = state.tmCurrent;
  if (!module?.id) return;
  if (!confirm(t('admin.content.qDeleteConfirm', adminLang))) return;
  try {
    const res = await api(
      `/api/admin/training-modules/${encodeURIComponent(module.id)}/questions`,
      { method: 'POST', body: JSON.stringify({ delete: true, questionId: id }) }
    );
    await loadTrainingModules();
    await openTrainingModule(res.moduleId);
  } catch (err) {
    toast(err.message);
  }
}

async function publishTrainingModule() {
  const module = state.tmCurrent;
  if (!module?.id) return;
  els.tmPublish.disabled = true;
  try {
    const res = await api(
      `/api/admin/training-modules/${encodeURIComponent(module.id)}/publish`,
      { method: 'POST', body: JSON.stringify({}) }
    );
    toast(
      t('admin.content.publishedToast', adminLang, {
        version: module.version,
        count: res.reassigned
      })
    );
    await loadTrainingModules();
    await openTrainingModule(module.id);
  } catch (err) {
    els.tmMsg.className = 'msg is-bad';
    els.tmMsg.textContent = err.message;
    els.tmPublish.disabled = false;
  }
}

/* ---------------- kurumsal raporlar ---------------- */

async function loadReports() {
  const days = els.range.value;
  try {
    state.reports = await api(`/api/admin/reports?days=${days}`);
    state.reportsLoaded = true;
    renderReports();
    if (state.reportsFilter) revealReportPanel();
  } catch (err) {
    toast(err.message);
  }
}

function statusOptions(kind, current) {
  const list =
    kind === 'ideas'
      ? ['new', 'review', 'planned', 'done', 'rejected']
      : ['new', 'open', 'review', 'closed'];
  return list
    .map(
      (value) =>
        `<option value="${value}"${value === current ? ' selected' : ''}>${esc(
          t(`admin.reports.${value}`, adminLang)
        )}</option>`
    )
    .join('');
}

function categoryLabel(category) {
  return t(`app.nc.cat.${category}`, adminLang);
}

function routeLabel(route) {
  return t(`admin.reports.route.${route}`, adminLang);
}

function hazardLabel(hazard) {
  return hazard ? t(`app.near.h.${hazard}`, adminLang) : '';
}

function detailLine(row) {
  const parts = [];
  if (row.supplier) parts.push(`${t('admin.reports.supplier', adminLang)}: ${row.supplier}`);
  if (row.lot) parts.push(`${t('admin.reports.lot', adminLang)}: ${row.lot}`);
  if (row.workRef) parts.push(`${t('admin.reports.workRef', adminLang)}: ${row.workRef}`);
  if (row.processRef) parts.push(`${t('admin.reports.processRef', adminLang)}: ${row.processRef}`);
  return parts.length ? `<div class="meta-note">${esc(parts.join(' · '))}</div>` : '';
}

function photoCell(photo) {
  if (!photo) return '—';
  const src = `/api/photo/${encodeURIComponent(photo)}`;
  return `<button class="photo-thumb" type="button" data-photo-src="${esc(src)}" title="${esc(
    t('admin.reports.photoOpen', adminLang)
  )}"><img src="${esc(src)}" alt="${esc(t('admin.reports.photo', adminLang))}" loading="lazy" /></button>`;
}

function titleCell(kind, row) {
  const pending =
    !row.ownerId && row.status !== 'closed'
      ? `<span class="unassigned-chip">${esc(t('admin.reports.unassigned', adminLang))}</span>`
      : '';
  return `<button class="link-btn" type="button" data-report-open="${kind}:${row.id}">${esc(
    row.title
  )}</button>${pending}`;
}

function openAdminPhoto(src) {
  if (!src || !els.adminPhotoView) return;
  const bust = src.startsWith('/api/photo/')
    ? `${src.split('?')[0]}?v=${Date.now()}`
    : src;
  els.adminPhotoView.classList.remove('is-actual');
  if (els.adminPhotoFit) els.adminPhotoFit.textContent = t('app.photo.actual', adminLang);
  if (els.adminPhotoSize) els.adminPhotoSize.textContent = '';
  els.adminPhotoImg.src = bust;
  if (!els.adminPhotoView.open) els.adminPhotoView.showModal();
}

function dateValue(ts) {
  if (!ts) return '';
  const d = new Date(ts * 1000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function ownerCell(kind, row) {
  const staff = state.reports?.staff || [];
  let found = false;
  let options = `<option value="">${esc(t('admin.reports.unassigned', adminLang))}</option>`;
  options += staff
    .map((s) => {
      const selected = s.id === row.ownerId;
      if (selected) found = true;
      return `<option value="${esc(s.id)}"${selected ? ' selected' : ''}>${esc(s.name)} · ${esc(
        deptLabel(s.department, adminLang)
      )}</option>`;
    })
    .join('');
  if (row.ownerId && !found) {
    options += `<option value="${esc(row.ownerId)}" selected>${esc(
      row.ownerName || row.ownerId
    )}</option>`;
  }
  return `<select class="owner-select" data-report-owner="${kind}" data-id="${row.id}">${options}</select>`;
}

function dueCell(kind, row) {
  const overdue = row.overdue
    ? `<br /><small class="overdue-chip">${esc(t('admin.reports.overdue', adminLang))}</small>`
    : '';
  return `<input type="date" class="due-input" data-report-due="${kind}" data-id="${row.id}" value="${dateValue(
    row.dueAt
  )}" />${overdue}`;
}

const REPORT_FILTERS = {
  ncAll: { panel: 'nc', label: 'admin.reports.filter.ncAll', match: () => true },
  ncOpen: {
    panel: 'nc',
    label: 'admin.reports.filter.ncOpen',
    match: (row) => row.status !== 'closed'
  },
  ncNew: {
    panel: 'nc',
    label: 'admin.reports.filter.ncNew',
    match: (row) => row.status === 'new' && !row.ownerId
  },
  ncOverdue: {
    panel: 'nc',
    label: 'admin.reports.filter.ncOverdue',
    match: (row) => row.status !== 'closed' && Boolean(row.overdue)
  },
  ncClosed: {
    panel: 'nc',
    label: 'admin.reports.filter.ncClosed',
    match: (row) => row.status === 'closed'
  },
  nearAll: { panel: 'near', label: 'admin.reports.filter.nearAll', match: () => true },
  nearNew: {
    panel: 'near',
    label: 'admin.reports.filter.nearNew',
    match: (row) => row.status === 'new' && !row.ownerId
  },
  ideaAll: { panel: 'ideas', label: 'admin.reports.filter.ideaAll', match: () => true },
  ideaNew: {
    panel: 'ideas',
    label: 'admin.reports.filter.ideaNew',
    match: (row) => row.status === 'new'
  }
};

function reportFilters() {
  return REPORT_FILTERS[state.reportsFilter] || null;
}

function reportRows(kind, rows) {
  const filters = reportFilters();
  if (!filters || filters.panel !== kind) return rows;
  return rows.filter(filters.match);
}

function reportPanel(filters) {
  if (!filters) return null;
  if (filters.panel === 'nc') return els.reportPanelNc;
  if (filters.panel === 'near') return els.reportPanelNear;
  return els.reportPanelIdeas;
}

function renderReports() {
  const r = state.reports;
  if (!r) return;
  const summary = r.summary || {};
  els.stNc.textContent = summary.ncTotal || 0;
  els.stNcOpen.textContent = summary.ncOpen || 0;
  els.stNcNew.textContent = summary.ncNew || 0;
  els.stNear.textContent = summary.nearTotal || 0;
  els.stNearNew.textContent = summary.nearNew || 0;
  els.stIdeas.textContent = summary.ideaTotal || 0;
  els.stIdeasNew.textContent = summary.ideaNew || 0;
  els.reportCount.textContent = String(
    (summary.ncOpen || 0) + (summary.nearOpen || 0) + (summary.ideaNew || 0)
  );
  els.reportCount.classList.toggle(
    'is-hot',
    (summary.ncOpen || 0) + (summary.nearOpen || 0) + (summary.ideaNew || 0) > 0
  );
  if (els.navNcCount) els.navNcCount.textContent = String(summary.ncOpen || 0);
  if (els.navNearCount) els.navNearCount.textContent = String(summary.nearNew || 0);
  if (els.navIdeaCount) els.navIdeaCount.textContent = String(summary.ideaNew || 0);

  const filters = reportFilters();
  const ncRows = reportRows('nc', r.nonconformities || []);
  const nearRows = reportRows('near', r.nearMisses || []);
  const ideaRows = reportRows('ideas', r.ideas || []);

  $$('[data-report-filter]', els.reportStats).forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.reportFilter === state.reportsFilter));
  });
  els.reportPanelNc.hidden = Boolean(filters && filters.panel !== 'nc');
  els.reportPanelNear.hidden = Boolean(filters && filters.panel !== 'near');
  els.reportPanelIdeas.hidden = Boolean(filters && filters.panel !== 'ideas');
  els.reportFilter.hidden = !filters;
  if (filters) {
    const count =
      filters.panel === 'nc'
        ? ncRows.length
        : filters.panel === 'near'
          ? nearRows.length
          : ideaRows.length;
    els.reportFilterText.textContent = t('admin.reports.filter.active', adminLang, {
      label: t(filters.label, adminLang),
      count
    });
  }
  const emptyKey = filters ? 'admin.reports.filter.empty' : 'admin.reports.empty';
  [els.ncEmpty, els.nearEmpty, els.ideaEmpty].forEach((el) => {
    el.dataset.i18n = emptyKey;
    el.textContent = t(emptyKey, adminLang);
  });

  els.ncBody.innerHTML = '';
  ncRows.forEach((row) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${esc(fmtDateTime(row.createdAt))}</td>
      <td>${esc(row.staffName)}<br /><small>${esc(deptLabel(row.department, adminLang))}</small></td>
      <td>${esc(categoryLabel(row.category))}<br /><small class="route-chip">→ ${esc(
        routeLabel(row.route)
      )}</small></td>
      <td>${titleCell('nonconformities', row)}</td>
      <td>${esc(row.description)}${detailLine(row)}</td>
      <td>${ownerCell('nonconformities', row)}</td>
      <td>${dueCell('nonconformities', row)}</td>
      <td>${photoCell(row.photo)}</td>
      <td>
        <select class="status-select" data-report-status="nonconformities" data-id="${row.id}">${statusOptions(
        'nonconformities',
        row.status
      )}</select>
        ${ncActions(row)}
      </td>`;
    els.ncBody.appendChild(tr);
  });
  els.ncEmpty.hidden = ncRows.length > 0;

  els.nearBody.innerHTML = '';
  nearRows.forEach((row) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${esc(fmtDateTime(row.createdAt))}</td>
      <td>${
        row.anonymous
          ? `<span class="anon-chip">${esc(t('admin.reports.anonymous', adminLang))}</span>`
          : `${esc(row.staffName)}<br /><small>${esc(deptLabel(row.department, adminLang))}</small>`
      }</td>
      <td>${titleCell('nearmisses', row)}<br /><small>${esc(hazardLabel(row.hazard))}${
        row.location ? ' · ' + esc(row.location) : ''
      }</small></td>
      <td>${esc(row.description)}</td>
      <td>${ownerCell('nearmisses', row)}</td>
      <td>${dueCell('nearmisses', row)}</td>
      <td>${photoCell(row.photo)}</td>
      <td><select class="status-select" data-report-status="nearmisses" data-id="${row.id}">${statusOptions(
        'nearmisses',
        row.status
      )}</select></td>`;
    els.nearBody.appendChild(tr);
  });
  els.nearEmpty.hidden = nearRows.length > 0;

  els.ideaBody.innerHTML = '';
  ideaRows.forEach((row) => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${esc(fmtDateTime(row.createdAt))}</td>
      <td>${esc(row.staffName)}<br /><small>${esc(deptLabel(row.department, adminLang))}</small></td>
      <td><strong>${esc(row.title)}</strong></td>
      <td>${esc(row.body)}</td>
      <td><select class="status-select" data-report-status="ideas" data-id="${row.id}">${statusOptions(
        'ideas',
        row.status
      )}</select></td>
      <td>
        <div class="note-cell">
          <input class="note-input" data-report-note="${row.id}" maxlength="1200" value="${esc(
            row.adminNote || ''
          )}" placeholder="${esc(t('admin.reports.notePh', adminLang))}" />
          <button class="btn btn--ghost" type="button" data-note-save="${row.id}">${esc(
            t('admin.reports.save', adminLang)
          )}</button>
        </div>
      </td>`;
    els.ideaBody.appendChild(tr);
  });
  els.ideaEmpty.hidden = ideaRows.length > 0;
  const reportsTab = $('#tab-reports');
  if (reportsTab && !reportsTab.hidden) markActiveNav('reports');
}

function revealReportPanel() {
  const panel = reportPanel(reportFilters());
  if (!panel) return;
  panel.classList.remove('is-flash');
  void panel.offsetWidth;
  panel.classList.add('is-flash');
  if (typeof panel.scrollIntoView === 'function') {
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function jumpToReportFilter(key) {
  state.reportsFilter = key;
  switchTab('reports');
}

function jumpToCapaStat(kind) {
  state.capaQuick = ['overdue', 'repeat'].includes(kind) ? kind : '';
  state.capaFilter = ['open', 'verification', 'closed'].includes(kind) ? kind : '';
  els.capaFilter.value = state.capaFilter;
  switchTab('capa');
}

function jumpToCalStat(kind) {
  state.calFilter = kind;
  els.calFilter.value = kind;
  switchTab('calibration');
}

function jumpToStaffStat(kind) {
  state.staffFilter = ['active', 'pending', 'blocked'].includes(kind) ? kind : '';
  if (els.staffFilter) els.staffFilter.value = state.staffFilter;
  switchTab('staff');
}

function flashQualityRepeat() {
  const table = els.qualityRepeatBody?.closest('.table-wrap');
  const panel = table?.closest('.panel');
  if (!table || !panel) return;
  panel.classList.remove('is-flash');
  void panel.offsetWidth;
  panel.classList.add('is-flash');
  (table.previousElementSibling || table).scrollIntoView({
    behavior: 'smooth',
    block: 'start'
  });
}

/* ---------------- birim paneli ---------------- */

const UNIT_DISPOSITIONS = ['rework', 'repair', 'scrap', 'use_as_is', 'supplier_return'];
const UNIT_ROOT_CAUSES = ['labor', 'process', 'material', 'supplier', 'other'];
const UNIT_ANALYSIS = ['five_why', 'ishikawa', 'data'];
const UNIT_ACTIONS = ['training', 'fmea', 'supplier_return', 'other'];
const UNIT_TABS = ['staff', 'nc', 'near', 'comp', 'cal', 'dur', 'analytics'];

function unitPending(row) {
  return row.closureState === 'pending_owner';
}

function unitClosureCell(row) {
  if (unitPending(row)) {
    return `<span class="chip chip--warn">${esc(t('admin.unit.pendingOwner', adminLang))}</span>`;
  }
  if (row.status === 'closed') {
    const closed = row.closureByName
      ? `<br /><small>${esc(row.closureByName)} · ${esc(fmtDate(row.closureAt))}</small>`
      : '';
    const approved = row.approvalByName
      ? `<br /><small>${esc(
          t('admin.unit.approvedByShort', adminLang, { name: row.approvalByName })
        )}</small>`
      : '';
    return `<span class="chip chip--ok">${esc(t('admin.unit.closedChip', adminLang))}</span>${closed}${approved}`;
  }
  return `<button class="btn btn--primary btn--sm" type="button" data-unit-close="${row.id}">${esc(
    t('admin.unit.closeRecord', adminLang)
  )}</button>`;
}

function findNc(id) {
  const num = Number(id);
  return (
    (state.unitNc?.items || []).find((row) => row.id === num) ||
    (state.reports?.nonconformities || []).find((row) => row.id === num) ||
    null
  );
}

function ncActions(row) {
  if (unitPending(row)) {
    const approve = hasSpecial('approve_nc')
      ? `<button class="btn btn--primary btn--sm" type="button" data-nc-approve="${row.id}">${esc(
          t('admin.unit.approve', adminLang)
        )}</button>`
      : '';
    return `<div class="status-stack"><span class="chip chip--warn">${esc(
      t('admin.unit.pendingOwner', adminLang)
    )}</span>${approve}</div>`;
  }
  if (row.status === 'closed') {
    const line = row.approvalByName
      ? `<small>${esc(
          t('admin.unit.approvedByShort', adminLang, { name: row.approvalByName })
        )}</small>`
      : row.closureByName
        ? `<small>${esc(row.closureByName)}</small>`
        : '';
    return `<div class="status-stack"><span class="chip chip--ok">${esc(
      t('admin.unit.closedChip', adminLang)
    )}</span>${line}</div>`;
  }
  return `<div class="status-stack"><button class="btn btn--ghost btn--sm" type="button" data-nc-close="${row.id}">${esc(
    t('admin.unit.closeRecord', adminLang)
  )}</button></div>`;
}

async function loadUnitAll() {
  if (state.mode !== 'unit') return;
  els.unitMsg.className = 'msg';
  els.unitMsg.textContent = '';
  setUnitTab(state.unitTab, { refresh: false });
  await Promise.all([
    loadUnitOverview(),
    loadUnitLists(),
    loadUnitAnalytics(),
    loadUnitCompetency(),
    loadUnitCalibration(),
    loadUnitDurations()
  ]);
}

async function loadUnitOverview() {
  try {
    const data = await api('/api/unit/overview');
    state.unit = data;
    state.unitLoaded = true;
    els.unitMsg.className = 'msg';
    els.unitMsg.textContent = '';
    renderUnitOverview();
  } catch (err) {
    els.unitMsg.className = 'msg is-bad';
    els.unitMsg.textContent = err.message;
  }
}

async function loadUnitLists() {
  const days = state.unitDays;
  try {
    const [nc, near] = await Promise.all([
      api(`/api/unit/reports?kind=nonconformities&days=${days}`),
      api(`/api/unit/reports?kind=nearmisses&days=${days}`)
    ]);
    state.unitNc = nc;
    state.unitNear = near;
    renderUnitNc();
    renderUnitNear();
  } catch (err) {
    els.unitMsg.className = 'msg is-bad';
    els.unitMsg.textContent = err.message;
  }
}

async function loadUnitAnalytics() {
  try {
    state.unitAnalyticsView = await api('/api/unit/analytics');
    renderUnitAnalytics();
  } catch {}
}

function setUnitTab(tab, options = {}) {
  const next = UNIT_TABS.includes(tab) ? tab : 'staff';
  state.unitTab = next;
  $$('#tab-unit [data-unit-tab]').forEach((btn) => {
    const active = btn.dataset.unitTab === next;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  UNIT_TABS.forEach((name) => {
    const panel = $(`#unit-panel-${name}`);
    if (panel) panel.hidden = name !== next;
  });
  if (next === 'comp' && !state.unitCompLoaded) loadUnitCompetency();
  if (next === 'cal' && options.refresh !== false) loadUnitCalibration();
  if (next === 'dur' && options.refresh !== false) loadUnitDurations();
}

function renderUnitOverview() {
  const data = state.unit;
  if (!data) return;
  const k = data.kpis || {};
  els.unitScopeChip.textContent = data.unit?.scope || '—';
  els.unitStatStaff.textContent = String(k.staffActive || 0);
  els.unitStatNcOpen.textContent = String(k.ncOpen || 0);
  els.unitStatNcOverdue.textContent = String(k.ncOverdue || 0);
  els.unitStatPending.textContent = String(k.ncPendingApproval || 0);
  els.unitStatAvgDays.textContent = String(k.ncAvgCloseDays || 0);
  els.unitStatNear.textContent = String(k.nearOpen || 0);
  els.unitStatCal.textContent = String(k.calibrationAlerts || 0);
  const open = (k.ncOpen || 0) + (k.nearOpen || 0);
  els.unitCount.textContent = String(open);
  els.unitCount.classList.toggle('is-hot', open > 0);
  updateUnitStatBar();
  renderUnitStaff();
  renderUnitStaffDetail();
}

function unitNcActiveKey() {
  if (state.unitNcStat === 'open') return 'ncOpen';
  if (state.unitNcStat === 'overdue') return 'ncOverdue';
  if (state.unitNcStat === 'pending') return 'pending';
  return '';
}

function unitNcRows() {
  return (state.unitNc?.items || []).filter((row) => {
    if (state.unitNcStat === 'open') return row.status !== 'closed';
    if (state.unitNcStat === 'overdue') return Boolean(row.overdue);
    if (state.unitNcStat === 'pending') return row.closureState === 'pending_owner';
    return true;
  });
}

function unitStatActiveKey() {
  return state.unitCalState === 'attention' ? 'calibration' : unitNcActiveKey();
}

function updateUnitStatBar() {
  const durationKey = state.unitTab === 'dur' ? 'duration' : '';
  const active = markStatButtons(
    els.unitStats,
    '[data-unit-stat]',
    'unitStat',
    durationKey || unitStatActiveKey()
  );
  if (active?.dataset.unitStat === 'duration') {
    setStatBar(els.unitStats, active, (state.unitDur?.alerts || []).length, () =>
      setUnitStat('duration')
    );
    return;
  }
  if (active?.dataset.unitStat === 'calibration') {
    setStatBar(els.unitStats, active, unitCalRows().length, () =>
      setUnitCalStat('attention')
    );
    return;
  }
  setStatBar(els.unitStats, active, unitNcRows().length, () =>
    setUnitStat(active?.dataset.unitStat || '')
  );
}

function setUnitStat(key) {
  if (key === 'staff') {
    setUnitTab('staff');
    return;
  }
  if (key === 'near') {
    setUnitTab('near');
    return;
  }
  if (key === 'calibration') {
    state.unitNcStat = '';
    state.unitCalState = state.unitCalState === 'attention' ? '' : 'attention';
    setUnitTab('cal');
    renderUnitCalibration();
    updateUnitStatBar();
    return;
  }
  if (key === 'duration') {
    state.unitNcStat = '';
    state.unitCalState = '';
    setUnitTab('dur');
    updateUnitStatBar();
    return;
  }
  state.unitCalState = '';
  const filter = key === 'ncOpen' ? 'open' : key === 'ncOverdue' ? 'overdue' : 'pending';
  state.unitNcStat = state.unitNcStat === filter ? '' : filter;
  setUnitTab('nc');
  renderUnitNc();
  updateUnitStatBar();
}

function renderUnitStaff() {
  const rows = state.unit?.staff || [];
  els.unitStaffBody.innerHTML = rows
    .map((row) => {
      const lead =
        row.role === 'unit_admin'
          ? ` <span class="chip chip--unit">${esc(t('admin.role.unit', adminLang))}</span>`
          : row.role === 'team_lead'
            ? ` <span class="chip">${esc(t('admin.role.team', adminLang))}</span>`
            : '';
      const overdue = row.overdue
        ? `<span class="overdue-chip">${row.overdue}</span>`
        : '0';
      const training = row.overdueTrainings
        ? `<span class="overdue-chip">${row.pendingTrainings} · ${row.overdueTrainings}</span>`
        : String(row.pendingTrainings);
      return `<tr data-unit-person="${esc(row.id)}"${
        row.id === state.unitPerson ? ' class="is-selected"' : ''
      }>
        <td><button class="link-btn" type="button" data-unit-person="${esc(row.id)}">${esc(
          row.name
        )}</button>${lead}</td>
        <td>${esc(roleLabel(row.role))}</td>
        <td>${esc(row.lastSeen ? fmtDateTime(row.lastSeen) : '—')}</td>
        <td>${row.openNc + row.openNear}</td>
        <td>${overdue}</td>
        <td>${training}</td>
        <td>${row.reports30}</td>
      </tr>`;
    })
    .join('');
  els.unitStaffEmpty.hidden = rows.length > 0;
}

function unitCompDateText(cell) {
  if (cell.expiresAt) return t('app.comp.validUntil', adminLang, { date: fmtDate(cell.expiresAt) });
  if (cell.dueAt) return t('app.comp.dueOn', adminLang, { date: fmtDate(cell.dueAt) });
  if (cell.completedAt) return t('app.comp.doneOn', adminLang, { date: fmtDate(cell.completedAt) });
  return '';
}

function unitPersonCompetency(personId) {
  if (!state.unitCompLoaded) {
    return `<p class="empty">${esc(
      t(state.unitCompError ? 'admin.unit.compUnavailable' : 'admin.unit.compLoading', adminLang)
    )}</p>`;
  }
  const matrix = state.unitComp?.matrix;
  const row = (matrix?.staff || []).find((item) => item.id === personId);
  const items = row
    ? (matrix?.competencies || [])
        .filter((comp) => row.items?.[comp.id])
        .map((comp) => ({ comp, cell: row.items[comp.id] }))
    : [];
  if (!items.length) {
    return `<p class="empty">${esc(t('admin.unit.compEmpty', adminLang))}</p>`;
  }
  const list = items
    .map(({ comp, cell }) => {
      const meta = [
        esc(compCategoryLabel(comp.category)),
        esc(t('cert.levelValue', adminLang, { level: comp.level })),
        esc(unitCompDateText(cell))
      ]
        .filter(Boolean)
        .join(' · ');
      return `<li><button class="link-btn" type="button" data-comp-cell="${esc(
        personId
      )}:${esc(comp.id)}">${esc(comp.title)}</button> ${compStateChip(cell.state)}${
        meta ? `<br /><small>${meta}</small>` : ''
      }</li>`;
    })
    .join('');
  return `<ul class="unit-person__list">${list}</ul>`;
}

function renderUnitStaffDetail() {
  const box = els.unitStaffDetail;
  if (!box) return;
  const person = (state.unit?.staff || []).find((row) => row.id === state.unitPerson);
  if (!person) {
    box.hidden = true;
    box.innerHTML = '';
    return;
  }
  const facts = [
    [t('admin.unit.col.name', adminLang), esc(person.name)],
    [t('admin.unit.col.role', adminLang), esc(roleLabel(person.role))],
    [t('admin.unit.col.seen', adminLang), esc(person.lastSeen ? fmtDateTime(person.lastSeen) : '—')],
    [t('admin.unit.col.open', adminLang), `${person.openNc + person.openNear}`],
    [t('admin.unit.col.overdue', adminLang), String(person.overdue)],
    [t('admin.unit.col.training', adminLang), `${person.pendingTrainings} / ${person.overdueTrainings}`]
  ];
  box.hidden = false;
  box.innerHTML = `
    <div class="unit-person__head">
      <h3>${esc(person.name)}</h3>
      <button class="btn btn--ghost btn--sm" type="button" data-unit-person-close>${esc(
        t('common.close', adminLang)
      )}</button>
    </div>
    <dl class="fact-list">${factList(facts)}</dl>
    <h4>${esc(t('admin.unit.compTitle', adminLang))}</h4>
    ${unitPersonCompetency(person.id)}`;
}

function renderUnitNc() {
  if (!els.unitNcBody) return;
  const rows = unitNcRows();
  els.unitNcBody.innerHTML = rows
    .map(
      (row) => `<tr>
        <td>${esc(fmtDate(row.createdAt))}</td>
        <td>${esc(row.staffName)}</td>
        <td>${esc(categoryLabel(row.category))}</td>
        <td><button class="link-btn" type="button" data-unit-open="nonconformities:${
          row.id
        }">${esc(row.title)}</button></td>
        <td>${esc(row.ownerName || t('admin.reports.unassigned', adminLang))}</td>
        <td>${esc(row.dueAt ? dateValue(row.dueAt) : '—')}${
          row.overdue
            ? `<br /><small class="overdue-chip">${esc(t('admin.reports.overdue', adminLang))}</small>`
            : ''
        }</td>
        <td>${esc(t(`admin.reports.${row.status}`, adminLang))}</td>
        <td>${unitClosureCell(row)}</td>
      </tr>`
    )
    .join('');
  els.unitNcEmpty.hidden = rows.length > 0;
  updateUnitStatBar();
}

function renderUnitNear() {
  if (!els.unitNearBody) return;
  const rows = state.unitNear?.items || [];
  els.unitNearBody.innerHTML = rows
    .map(
      (row) => `<tr>
        <td>${esc(fmtDate(row.createdAt))}</td>
        <td>${esc(row.staffName)}</td>
        <td><button class="link-btn" type="button" data-unit-open="nearmisses:${
          row.id
        }">${esc(row.title)}</button></td>
        <td>${esc(hazardLabel(row.hazard))}</td>
        <td>${esc(row.correctiveAction || '—')}${
          row.actionDue ? `<br /><small>${esc(dateValue(row.actionDue))}</small>` : ''
        }</td>
        <td>${esc(t(`admin.reports.${row.status}`, adminLang))}</td>
      </tr>`
    )
    .join('');
  els.unitNearEmpty.hidden = rows.length > 0;
}

function unitCalRows() {
  const rows = state.unitCal?.devices || [];
  if (!state.unitCalState) return rows;
  if (state.unitCalState === 'attention') {
    return rows.filter((row) => ['due', 'overdue', 'failed'].includes(row.state));
  }
  return rows.filter((row) => row.state === state.unitCalState);
}

async function loadUnitCalibration() {
  try {
    state.unitCal = await api('/api/unit/calibration');
    state.unitCalLoaded = true;
    renderUnitCalibration();
    updateUnitStatBar();
  } catch (err) {
    els.unitMsg.className = 'msg is-bad';
    els.unitMsg.textContent = err.message;
  }
}

async function loadUnitDurations() {
  try {
    state.unitDur = await api('/api/unit/durations');
    renderUnitDurations();
    updateUnitStatBar();
  } catch (err) {
    els.unitMsg.className = 'msg is-bad';
    els.unitMsg.textContent = err.message;
  }
}

function durationStateChip(item) {
  if (item.state === 'active') {
    return `<span class="chip chip--hot">${esc(t('admin.unit.dur.active', adminLang))}</span>`;
  }
  return `<span class="chip chip--warn">${esc(t('admin.unit.dur.completed', adminLang))}</span>`;
}

function durationWorkCell(item) {
  const code = item.workOrderCode ? `<span class="mono">${esc(item.workOrderCode)}</span>` : '—';
  const no = item.unitNo ? ` · #${esc(item.unitNo)}` : '';
  return `${code}${no}`;
}

function renderUnitDurations() {
  const data = state.unitDur;
  if (!data || !els.unitDurMeasured) return;
  const stats = data.stats || {};
  els.unitDurMeasured.textContent = String(stats.measured || 0);
  els.unitDurOpen.textContent = String(stats.openOverruns || 0);
  els.unitDurOver.textContent = String(stats.over || 0);
  const alerts = data.alerts || [];
  if (els.unitStatDuration) els.unitStatDuration.textContent = String(alerts.length);
  els.unitDurAlertsEmpty.hidden = alerts.length > 0;
  els.unitDurAlerts.innerHTML = alerts
    .map(
      (item) => `<tr>
        <td>${durationWorkCell(item)}</td>
        <td>${esc(item.operation || '—')}</td>
        <td>${durationStateChip(item)}</td>
        <td>${esc(item.startedAt ? fmtDateTime(item.startedAt) : '—')}</td>
        <td>${esc(item.endedAt ? fmtDateTime(item.endedAt) : '—')}</td>
        <td><strong>${esc(item.elapsedMinutes)}</strong></td>
        <td>${esc(item.limitMinutes)}</td>
        <td>${
          item.state === 'completed'
            ? `<button class="btn btn--ghost btn--sm" type="button" data-unit-dur-ack="${esc(
                item.id
              )}">${esc(t('admin.unit.dur.ack', adminLang))}</button>`
            : '—'
        }</td>
      </tr>`
    )
    .join('');
  const recent = data.recent || [];
  els.unitDurSamplesEmpty.hidden = recent.length > 0;
  els.unitDurSamples.innerHTML = recent
    .map(
      (item) => `<tr>
        <td>${durationWorkCell(item)}</td>
        <td>${esc(item.operation || '—')}</td>
        <td>${esc(item.endedAt ? fmtDateTime(item.endedAt) : '—')}</td>
        <td>${esc(item.elapsedMinutes)}</td>
        <td>${esc(item.expectedMinutes)}</td>
        <td>${esc(item.limitMinutes)}</td>
        <td>${
          item.status === 'over'
            ? `<span class="chip chip--hot">${esc(t('admin.unit.dur.over', adminLang))}</span>`
            : `<span class="chip chip--ok">${esc(t('admin.unit.dur.ok', adminLang))}</span>`
        }</td>
      </tr>`
    )
    .join('');
}

async function ackUnitDuration(id, button) {
  if (button) button.disabled = true;
  try {
    const data = await api('/api/unit/duration-alert/ack', {
      method: 'POST',
      body: JSON.stringify({ id })
    });
    state.unitDur = data.durations;
    renderUnitDurations();
    updateUnitStatBar();
    toast(t('admin.unit.dur.acked', adminLang));
  } catch (err) {
    if (button) button.disabled = false;
    toast(err.message);
  }
}

function setUnitCalStat(name) {
  state.unitNcStat = '';
  if (name === 'all') {
    state.unitCalState = '';
  } else {
    state.unitCalState = state.unitCalState === name ? '' : name;
  }
  renderUnitCalibration();
  updateUnitStatBar();
}

function unitCalDays(row) {
  if (row.daysLeft === null || row.daysLeft === undefined) return '—';
  const count = Math.abs(row.daysLeft);
  return row.daysLeft < 0
    ? t('admin.unit.cal.daysLate', adminLang, { count })
    : t('admin.unit.cal.daysLeft', adminLang, { count });
}

function renderUnitCalibration() {
  if (!els.unitCalBody) return;
  const totals = state.unitCal?.totals || {};
  const count = (key) =>
    totals[key] !== undefined && totals[key] !== null
      ? String(totals[key])
      : String((state.unitCal?.devices || []).filter((row) => row.state === key).length);
  if (els.unitCalAll) {
    els.unitCalAll.textContent =
      totals.all !== undefined && totals.all !== null
        ? String(totals.all)
        : String((state.unitCal?.devices || []).length);
  }
  if (els.unitCalValid) els.unitCalValid.textContent = count('valid');
  if (els.unitCalDue) els.unitCalDue.textContent = count('due');
  if (els.unitCalOverdue) els.unitCalOverdue.textContent = count('overdue');
  if (els.unitCalFailed) els.unitCalFailed.textContent = count('failed');
  if (els.unitCalUntested) els.unitCalUntested.textContent = count('untested');
  markStatButtons(
    els.unitCalStats,
    '[data-unit-cal-stat]',
    'unitCalStat',
    state.unitCalState === 'attention' ? '' : state.unitCalState || 'all'
  );
  const rows = unitCalRows();
  els.unitCalEmpty.hidden = rows.length > 0;
  els.unitCalBody.innerHTML = rows
    .map((row) => {
      const code = row.code
        ? `<span class="mono">${esc(row.code)}</span> · `
        : '';
      const last = row.lastCalibratedAt ? esc(fmtDate(row.lastCalibratedAt)) : '—';
      const due = row.dueAt ? esc(fmtDate(row.dueAt)) : '—';
      return `<tr>
        <td>${code}${esc(row.name)}</td>
        <td>${esc(calCategoryLabel(row.category))}</td>
        <td>${esc(row.location || '—')}</td>
        <td class="mono">${last}${
          row.lastResult === 'fail'
            ? ` <span class="gate-chip is-fail">${esc(
                t('admin.calibration.result.fail', adminLang)
              )}</span>`
            : ''
        }</td>
        <td class="mono">${due}</td>
        <td class="mono">${esc(unitCalDays(row))}</td>
        <td>${calStateChip(row.state)}</td>
      </tr>`;
    })
    .join('');
}

function unitBars(rows, labelFn) {
  const max = Math.max(1, ...rows.map((row) => row.count));
  const body = rows
    .map(
      (row) =>
        `<div class="an-bar"><div class="an-bar__head"><span>${esc(
          labelFn(row)
        )}</span><span class="mono">${row.count}</span></div><div class="an-bar__track"><span style="width:${Math.round(
          (row.count / max) * 100
        )}%"></span></div></div>`
    )
    .join('');
  return `<div class="unit-bars">${body}<p class="empty"${
    rows.length ? ' hidden' : ''
  }>${esc(t('admin.unit.analyticsEmpty', adminLang))}</p></div>`;
}

function renderUnitAnalytics() {
  const data = state.unitAnalyticsView;
  if (!data || !els.unitAnalytics) return;
  const series = (data.series || []).map((row) => ({
    ...row,
    count: (row.nc || 0) + (row.near || 0)
  }));
  const monthLabel = (row) => {
    const [year, month] = String(row.month || '').split('-');
    return `${month || '—'}.${year || ''} · ${row.nc || 0}/${row.near || 0}`;
  };
  const cards = [
    `<div class="unit-analytics__card">
      <h3>${esc(t('admin.unit.analyticsSeries', adminLang))}</h3>
      <p class="panel__sub">${esc(t('admin.unit.analyticsSeriesSub', adminLang))}</p>
      ${unitBars(series, monthLabel)}
    </div>`,
    `<div class="unit-analytics__card">
      <h3>${esc(t('admin.unit.analyticsClose', adminLang))}</h3>
      <p class="unit-analytics__big">${esc(String(data.avgCloseDays || 0))} ${esc(
        t('admin.unit.days', adminLang)
      )}</p>
      <p class="panel__sub">${esc(
        t('admin.unit.analyticsClosed', adminLang, { count: data.closedCount || 0 })
      )}</p>
    </div>`,
    `<div class="unit-analytics__card">
      <h3>${esc(t('admin.unit.analyticsCategories', adminLang))}</h3>
      ${unitBars(data.categories || [], (row) => categoryLabel(row.id))}
    </div>`,
    `<div class="unit-analytics__card">
      <h3>${esc(t('admin.unit.analyticsDispositions', adminLang))}</h3>
      ${unitBars(data.dispositions || [], (row) =>
        tOr(`admin.unit.closure.disp.${row.id}`, row.id)
      )}
    </div>`
  ];
  els.unitAnalytics.innerHTML = cards.join('');
}

async function openUnitReport(kind, id) {
  try {
    const data = await api(`/api/unit/reports/${kind}/${id}`);
    state.unitDetail = data.report;
    renderUnitReport();
    els.unitReportSheet.showModal();
  } catch (err) {
    toast(err.message);
  }
}

function unitReportFacts(r) {
  const facts = [[t('admin.reports.who', adminLang), esc(r.staffName || '—')]];
  if (r.refNo) facts.push([t('admin.reports.ref', adminLang), esc(r.refNo)]);
  facts.push([t('admin.reports.date', adminLang), esc(fmtDateTime(r.createdAt))]);
  if (r.kind === 'nearmisses') {
    if (r.hazard) facts.push([t('admin.reports.hazard', adminLang), esc(hazardLabel(r.hazard))]);
    if (r.location) facts.push([t('app.task.meta.location', adminLang), esc(r.location)]);
  } else {
    facts.push([t('admin.reports.category', adminLang), esc(categoryLabel(r.category))]);
    if (r.supplier) facts.push([t('admin.reports.supplier', adminLang), esc(r.supplier)]);
    if (r.ownerName) facts.push([t('admin.unit.col.owner', adminLang), esc(r.ownerName)]);
    if (r.dueAt) facts.push([t('admin.reports.due', adminLang), esc(dateValue(r.dueAt))]);
    if (r.rpn) {
      facts.push([
        t('admin.reports.rpn', adminLang),
        `${r.rpn} (S${r.rpnS} × O${r.rpnO} × D${r.rpnD})`
      ]);
    }
  }
  facts.push([t('admin.reports.status', adminLang), esc(t(`admin.reports.${r.status}`, adminLang))]);
  return facts;
}

function unitClosureFacts(r) {
  const c = r.closure || {};
  const out = [];
  if (!r.closureAt && !r.closureState) return out;
  out.push([
    t('admin.unit.closure.state', adminLang),
    esc(t(unitPending(r) ? 'admin.unit.pendingOwner' : 'admin.unit.closedChip', adminLang))
  ]);
  if (c.affectedQty) {
    out.push([t('admin.unit.closure.affected', adminLang), esc(String(c.affectedQty))]);
  }
  if (c.disposition) {
    out.push([
      t('admin.unit.closure.disposition', adminLang),
      esc(tOr(`admin.unit.closure.disp.${c.disposition}`, c.disposition))
    ]);
  }
  if (c.dispositionNote) {
    out.push([t('admin.unit.closure.dispositionNote', adminLang), esc(c.dispositionNote)]);
  }
  if (c.containment) {
    out.push([t('admin.unit.closure.containment', adminLang), esc(c.containment)]);
  }
  if (c.containmentBy) {
    out.push([t('admin.unit.closure.containmentBy', adminLang), esc(c.containmentBy)]);
  }
  if (c.containmentAt) {
    out.push([t('admin.unit.closure.containmentAt', adminLang), esc(dateValue(c.containmentAt))]);
  }
  if (c.scanDone) {
    out.push([t('admin.unit.closure.scan', adminLang), esc(c.scanResult || '—')]);
  }
  if (c.rootCause) {
    out.push([
      t('admin.unit.closure.rootCause', adminLang),
      esc(tOr(`app.task.root.${c.rootCause}`, c.rootCause))
    ]);
  }
  if (c.analysisMethod) {
    out.push([
      t('admin.unit.closure.analysis', adminLang),
      esc(tOr(`admin.unit.closure.analysis.${c.analysisMethod}`, c.analysisMethod))
    ]);
  }
  if (Array.isArray(c.rootCauseChain) && c.rootCauseChain.length) {
    out.push([
      t('admin.unit.closure.chain', adminLang),
      c.rootCauseChain.map((step) => esc(step)).join(' → ')
    ]);
  }
  if (c.actionType) {
    out.push([
      t('admin.unit.closure.actionType', adminLang),
      esc(tOr(`app.task.act.${c.actionType}`, c.actionType))
    ]);
  }
  if (c.actionNote) out.push([t('admin.unit.closure.actionNote', adminLang), esc(c.actionNote)]);
  if (c.correctiveOwner) {
    out.push([t('admin.unit.closure.correctiveOwner', adminLang), esc(c.correctiveOwner)]);
  }
  if (c.correctiveDue) {
    out.push([t('admin.unit.closure.correctiveDue', adminLang), esc(dateValue(c.correctiveDue))]);
  }
  if (c.verificationMethod) {
    out.push([t('admin.unit.closure.verification', adminLang), esc(c.verificationMethod)]);
  }
  if (c.verificationAt) {
    out.push([t('admin.unit.closure.verificationAt', adminLang), esc(dateValue(c.verificationAt))]);
  }
  if (c.qualityCost !== undefined) {
    out.push([t('admin.unit.closure.qualityCost', adminLang), esc(String(c.qualityCost))]);
  }
  if (r.closureByName) out.push([t('admin.unit.closedBy', adminLang), esc(r.closureByName)]);
  if (r.closureAt) {
    out.push([t('admin.reports.closedAt', adminLang), esc(fmtDateTime(r.closureAt))]);
  }
  if (r.approvalByName) {
    out.push([
      t('admin.unit.approvedByShort', adminLang, { name: r.approvalByName }),
      esc(fmtDateTime(r.approvalAt))
    ]);
  }
  return out;
}

function renderUnitReport() {
  const r = state.unitDetail;
  if (!r || !els.ursBody) return;
  els.ursTitle.textContent = r.title || `#${r.id}`;
  els.ursMeta.textContent = [r.refNo, r.staffName, t(`admin.reports.${r.status}`, adminLang)]
    .filter(Boolean)
    .join(' · ');
  const photo = r.photo
    ? `<button class="photo-thumb" type="button" data-photo-src="/api/photo/${encodeURIComponent(
        r.photo
      )}"><img src="/api/photo/${encodeURIComponent(r.photo)}" alt="" loading="lazy" /></button>`
    : '';
  const closure = r.kind === 'nearmisses' ? [] : unitClosureFacts(r);
  const history = r.history || [];
  const similar = r.similar || [];
  els.ursBody.innerHTML = `
    ${photo}
    <p class="unit-detail__desc">${esc(r.description || '')}</p>
    <dl class="fact-list">${factList(unitReportFacts(r))}</dl>
    ${
      closure.length
        ? `<h3>${esc(t('admin.unit.closure.summary', adminLang))}</h3><dl class="fact-list">${factList(
            closure
          )}</dl>`
        : ''
    }
    ${
      similar.length
        ? `<h3>${esc(t('admin.unit.similar', adminLang))}</h3><ul class="unit-person__list">${similar
            .map(
              (row) =>
                `<li><strong>${esc(row.refNo || '#' + row.id)}</strong> ${esc(
                  row.title || ''
                )}</li>`
            )
            .join('')}</ul>`
        : ''
    }
    <h3>${esc(t('admin.reports.history', adminLang))}</h3>
    <ul class="unit-person__list">${
      history
        .map(
          (entry) =>
            `<li><strong>${esc(
              tOr(`admin.reports.hist.${entry.action}`, entry.action)
            )}</strong> ${esc(entry.summary)}<br /><small>${esc(
              entry.actorName || '—'
            )} · ${esc(fmtDateTime(entry.createdAt))}</small></li>`
        )
        .join('') ||
      `<li>${esc(t('admin.reports.historyEmpty', adminLang))}</li>`
    }</ul>`;
  els.ursCloseRecord.hidden = !(
    r.kind === 'nonconformities' &&
    r.status !== 'closed' &&
    !unitPending(r)
  );
}

function openClosureWizard(row) {
  if (!row || !els.closureSheet) return;
  if (row.status === 'closed') {
    toast(t('admin.unit.alreadyClosed', adminLang));
    return;
  }
  if (unitPending(row)) {
    toast(t('admin.unit.pendingOwner', adminLang));
    return;
  }
  state.closureTarget = row;
  els.closureForm.reset();
  fillClosureOptions();
  for (const key of ['clDisposition', 'clRootCause', 'clAnalysis', 'clActionType', 'clVerificationResult']) {
    if (els[key]) els[key].value = '';
  }
  els.closureMeta.textContent = [row.refNo || `#${row.id}`, row.title]
    .filter(Boolean)
    .join(' · ');
  const now = new Date();
  const due = new Date(Date.now() + 14 * 86400000);
  els.clContainmentAt.value = isoDay(Math.floor(now.getTime() / 1000));
  els.clCorrectiveDue.value = isoDay(Math.floor(due.getTime() / 1000));
  els.clVerificationAt.value = isoDay(Math.floor(now.getTime() / 1000));
  els.clSupplier.value = row.supplier || '';
  els.clSupplierRow.hidden = row.category !== 'material';
  els.clRpnS.value = row.rpnS || '';
  els.clRpnO.value = row.rpnO || '';
  els.clRpnD.value = row.rpnD || '';
  els.clChain.innerHTML = '';
  addChainRow();
  addChainRow();
  addChainRow();
  els.closureError.className = 'msg';
  els.closureError.textContent = '';
  updateClosureHint();
  els.closureSheet.showModal();
}

function fillClosureOptions() {
  const fill = (select, keys, labelFn, current) => {
    if (!select) return;
    const keep = current ?? select.value;
    const placeholder = `<option value="">${esc(
      t('admin.unit.closure.choose', adminLang)
    )}</option>`;
    select.innerHTML =
      placeholder +
      keys
        .map(
          (key) =>
            `<option value="${key}"${key === keep ? ' selected' : ''}>${esc(labelFn(key))}</option>`
        )
        .join('');
    select.value = keys.includes(keep) ? keep : '';
  };
  fill(els.clDisposition, UNIT_DISPOSITIONS, (key) =>
    tOr(`admin.unit.closure.disp.${key}`, key)
  );
  fill(els.clRootCause, UNIT_ROOT_CAUSES, (key) => tOr(`app.task.root.${key}`, key));
  fill(els.clAnalysis, UNIT_ANALYSIS, (key) =>
    tOr(`admin.unit.closure.analysis.${key}`, key)
  );
  fill(els.clActionType, UNIT_ACTIONS, (key) => tOr(`app.task.act.${key}`, key));
  if (els.clVerificationResult) {
    const value = els.clVerificationResult.value;
    els.clVerificationResult.innerHTML = `<option value="">${esc(
      t('admin.unit.closure.choose', adminLang)
    )}</option><option value="effective">${esc(
      t('admin.unit.closure.effective', adminLang)
    )}</option><option value="inconclusive">${esc(
      t('admin.unit.closure.inconclusive', adminLang)
    )}</option>`;
    els.clVerificationResult.value =
      value === 'effective' || value === 'inconclusive' ? value : '';
  }
}

function renumberChain() {
  $$('.cl-chain__row', els.clChain).forEach((row, index) => {
    const no = row.querySelector('.cl-chain__no');
    if (no) no.textContent = String(index + 1);
  });
}

function addChainRow(value = '') {
  if (!els.clChain || els.clChain.children.length >= 6) return;
  const row = document.createElement('label');
  row.className = 'cl-chain__row';
  row.innerHTML = `<span class="cl-chain__no"></span><input maxlength="500" value="${esc(
    value
  )}" placeholder="${esc(t('admin.unit.closure.chainPh', adminLang))}" /><button class="icon-btn" type="button" data-chain-del aria-label="${esc(
    t('common.delete', adminLang)
  )}">×</button>`;
  els.clChain.append(row);
  renumberChain();
}

function updateClosureHint() {
  if (!els.closureApprovalHint) return;
  const s = Number(els.clRpnS.value) || 0;
  const o = Number(els.clRpnO.value) || 0;
  const d = Number(els.clRpnD.value) || 0;
  const scored = s && o && d ? s * o * d : 0;
  const value = scored || state.closureTarget?.rpn || 0;
  els.closureApprovalHint.textContent = t(
    value >= 100 ? 'admin.unit.closure.approvalHigh' : 'admin.unit.closure.approvalLow',
    adminLang,
    { rpn: value }
  );
}

async function submitClosure(event) {
  event.preventDefault();
  const target = state.closureTarget;
  if (!target) return;
  const chain = $$('#clChain input')
    .map((input) => input.value.trim())
    .filter(Boolean);
  const payload = {
    affectedQty: els.clAffected.value.trim(),
    disposition: els.clDisposition.value,
    dispositionNote: els.clDispositionNote.value.trim(),
    containment: els.clContainment.value.trim(),
    containmentBy: els.clContainmentBy.value.trim(),
    containmentAt: els.clContainmentAt.value,
    scanDone: els.clScanDone.checked,
    scanResult: els.clScanResult.value.trim(),
    supplier: els.clSupplier.value.trim(),
    rootCause: els.clRootCause.value,
    analysisMethod: els.clAnalysis.value,
    rootCauseChain: chain,
    actionType: els.clActionType.value,
    actionNote: els.clActionNote.value.trim(),
    correctiveOwner: els.clCorrectiveOwner.value.trim(),
    correctiveDue: els.clCorrectiveDue.value,
    verificationMethod: els.clVerificationMethod.value.trim(),
    verificationAt: els.clVerificationAt.value,
    verificationResult: els.clVerificationResult.value,
    monitoring: {
      fmea: els.clMonFmea.checked,
      training: els.clMonTraining.checked,
      procedure: els.clMonProcedure.checked
    },
    monitoringNote: els.clMonitoringNote.value.trim(),
    qualityCost: els.clCost.value.trim(),
    rpnS: els.clRpnS.value.trim(),
    rpnO: els.clRpnO.value.trim(),
    rpnD: els.clRpnD.value.trim()
  };
  els.closureSubmit.disabled = true;
  els.closureError.className = 'msg';
  els.closureError.textContent = '';
  try {
    const data = await api(`/api/admin/reports/nonconformities/${target.id}/close`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    els.closureSheet.close();
    toast(
      t(
        data.approvalRequired
          ? 'admin.unit.closure.pendingToast'
          : 'admin.unit.closure.closedToast',
        adminLang
      )
    );
    if (state.mode === 'unit') {
      await loadUnitOverview();
      await loadUnitLists();
    } else if (state.reportsLoaded) {
      await loadReports();
    }
  } catch (err) {
    els.closureError.className = 'msg is-bad';
    els.closureError.textContent = err.message;
  } finally {
    els.closureSubmit.disabled = false;
  }
}

async function openUnitClose(id) {
  const row = findNc(id);
  if (row) {
    openClosureWizard(row);
    return;
  }
  try {
    const data = await api(`/api/unit/reports/nonconformities/${id}`);
    openClosureWizard(data.report);
  } catch (err) {
    toast(err.message);
  }
}

async function approveNc(id) {
  if (!confirm(t('admin.unit.approveConfirm', adminLang))) return;
  try {
    await api(`/api/admin/reports/nonconformities/${id}/approve`, {
      method: 'POST',
      body: '{}'
    });
    toast(t('admin.unit.approvedToast', adminLang));
    await loadReports();
    if (state.mode === 'unit') {
      await loadUnitOverview();
      await loadUnitLists();
    }
  } catch (err) {
    toast(err.message);
  }
}

async function downloadUnitCsv() {
  const kind = state.unitTab === 'near' ? 'nearmisses' : 'nonconformities';
  try {
    const res = await fetch(
      `/api/unit/report.csv?type=${kind}&days=${state.unitDays}&lang=${encodeURIComponent(
        adminLang
      )}`,
      { credentials: 'same-origin', headers: deviceHeader() }
    );
    if (!res.ok) {
      throw new Error(
        t(res.status === 401 ? 'admin.err.session' : 'admin.err.server', adminLang)
      );
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `profesor-birim-${kind}-${isoDay(Math.floor(Date.now() / 1000))}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  } catch (err) {
    toast(err.message);
  }
}

/* ---------------- analitik ---------------- */

const ANALYTICS_CATEGORIES = [
  'material',
  'subassembly',
  'assembly',
  'test',
  'paint',
  'labor',
  'process',
  'other'
];
const ANALYTICS_TESTS = [
  'contact_resistance',
  'continuity',
  'dimensional',
  'insulation',
  'leakage_current',
  'temperature_rise',
  'load_test',
  'visual',
  'other'
];

function fillAnalyticsFilters() {
  if (!els.anCategory) return;
  const category = els.anCategory.value;
  const test = els.anTest.value;
  const all = `<option value="">${esc(t('admin.analytics.all', adminLang))}</option>`;
  els.anCategory.innerHTML =
    all +
    ANALYTICS_CATEGORIES.map(
      (key) => `<option value="${key}">${esc(t(`app.nc.cat.${key}`, adminLang))}</option>`
    ).join('');
  els.anCategory.value = category;
  els.anTest.innerHTML =
    all +
    ANALYTICS_TESTS.map(
      (key) => `<option value="${key}">${esc(t(`app.nc.test.${key}`, adminLang))}</option>`
    ).join('');
  els.anTest.value = test;
}

function analyticsLabel(key, fallback) {
  const value = t(key, adminLang);
  return value === key ? fallback : value;
}

function analyticsQuery() {
  const params = new URLSearchParams();
  if (els.anFrom.value) params.set('from', els.anFrom.value);
  if (els.anTo.value) params.set('to', els.anTo.value);
  if (els.anCategory.value) params.set('category', els.anCategory.value);
  if (els.anTest.value) params.set('test', els.anTest.value);
  const supplier = els.anSupplier.value.trim();
  if (supplier) params.set('supplier', supplier);
  return params.toString();
}

async function loadAnalytics() {
  if (!els.anFrom) return;
  fillAnalyticsFilters();
  els.anMsg.className = 'msg';
  els.anMsg.textContent = '';
  try {
    const query = analyticsQuery();
    state.analytics = await api(`/api/admin/analytics${query ? '?' + query : ''}`);
    state.analyticsLoaded = true;
    renderAnalytics();
  } catch (err) {
    els.anMsg.className = 'msg is-bad';
    els.anMsg.textContent = err.message;
  }
}

async function loadQualityOverview() {
  if (!els.qualityOverviewMsg) return;
  els.qualityOverviewMsg.className = 'msg';
  els.qualityOverviewMsg.textContent = '';
  try {
    state.qualityOverview = await api('/api/admin/quality-overview');
    renderQualityOverview();
  } catch (error) {
    els.qualityOverviewMsg.className = 'msg is-bad';
    els.qualityOverviewMsg.textContent = error.message;
  }
}

function renderQualityOverview() {
  const data = state.qualityOverview;
  if (!data) return;
  const totals = data.totals || {};
  const fields = [
    ['qualityOpenNc', 'openNc'],
    ['qualityOverdueNc', 'overdueNc'],
    ['qualityOpenCapa', 'openCapa'],
    ['qualityOverdueCapa', 'overdueCapa'],
    ['qualityRepeatEvents', 'repeatEvents'],
    ['qualityCalibrationDue', 'calibrationDue'],
    ['qualityCalibrationOverdue', 'calibrationOverdue']
  ];
  for (const [element, key] of fields) {
    if (els[element]) els[element].textContent = String(totals[key] || 0);
  }
  renderAdminHome();
  const patterns = data.repeatPatterns || [];
  els.qualityRepeatBody.innerHTML = patterns
    .map(
      (row) => `<tr>
        <td class="mono">${esc(row.refNo || '—')}</td>
        <td class="mono">${esc(row.designNo || '—')}</td>
        <td class="mono">${esc(row.serialNo || '—')}</td>
        <td>${esc(row.supplier || '—')}</td>
        <td>${esc(String(row.repeatCount || 0))}</td>
      </tr>`
    )
    .join('');
  els.qualityRepeatEmpty.hidden = patterns.length > 0;
}

function renderBarList(container, emptyEl, rows, labelFn) {
  const maxCount = Math.max(1, ...rows.map((row) => row.count));
  container.innerHTML = rows
    .map((row) => {
      return `<div class="an-bar"><div class="an-bar__head"><span>${esc(
        labelFn(row)
      )}</span><span class="mono">${row.count}</span></div><div class="an-bar__track"><span style="width:${Math.round(
        (row.count / maxCount) * 100
      )}%"></span></div></div>`;
    })
    .join('');
  emptyEl.hidden = rows.length > 0;
}

function renderAnalytics() {
  const data = state.analytics;
  if (!data) return;
  const totals = data.totals || {};
  const range = data.range || {};
  els.anRangeLabel.textContent = `${range.from || '—'} — ${range.to || '—'}`;
  els.anNc.textContent = totals.nc || 0;
  els.anOpen.textContent = totals.open || 0;
  els.anClosed.textContent = totals.closed || 0;
  els.anOverdue.textContent = totals.overdue || 0;
  els.anNear.textContent = totals.nearMisses || 0;
  els.anIdeas.textContent = totals.ideas || 0;
  els.anClosure.textContent = `${totals.closureRate || 0}%`;
  els.anCloseDays.textContent = totals.avgCloseDays || 0;
  els.anRpn.textContent = totals.avgRpn || 0;

  const months = data.byMonth || [];
  els.anMonthBody.innerHTML = months
    .map(
      (row) => `<tr>
        <td class="mono">${esc(row.month)}</td>
        <td>${row.nc}</td>
        <td>${row.closed}</td>
        <td>${row.nc - row.closed}</td>
      </tr>`
    )
    .join('');
  els.anMonthEmpty.hidden = months.length > 0;

  renderBarList(
    els.anCategoryBars,
    els.anCategoryEmpty,
    data.byCategory || [],
    (row) => analyticsLabel(`app.nc.cat.${row.key}`, row.key)
  );

  renderBarList(
    els.anTestBars,
    els.anTestEmpty,
    data.byTest || [],
    (row) => analyticsLabel(`app.nc.test.${row.key}`, row.key)
  );

  const suppliers = data.bySupplier || [];
  els.anSupplierBody.innerHTML = suppliers
    .map(
      (row) => `<tr>
        <td>${esc(row.key)}</td>
        <td>${row.count}</td>
        <td>${row.closed}</td>
        <td class="mono">${row.rpnAvg}</td>
      </tr>`
    )
    .join('');
  els.anSupplierEmpty.hidden = suppliers.length > 0;

  const designs = data.topDesigns || [];
  els.anDesignBody.innerHTML = designs
    .map(
      (row) => `<tr>
        <td class="mono">${esc(row.designNo)}</td>
        <td>${row.count}</td>
        <td>${row.open}</td>
        <td>${row.serialCount}</td>
      </tr>`
    )
    .join('');
  els.anDesignEmpty.hidden = designs.length > 0;

  const rpnBands = data.rpnBuckets || [];
  const rpnMax = Math.max(1, ...rpnBands.map((row) => row.count));
  els.anRpnBars.innerHTML = rpnBands
    .map(
      (row) =>
        `<div class="an-bar an-bar--${esc(row.band)}"><div class="an-bar__head"><span>${esc(
          analyticsLabel(`app.rpn.band.${row.band}`, row.band)
        )}</span><span class="mono">${row.count}</span></div><div class="an-bar__track"><span style="width:${Math.round(
          (row.count / rpnMax) * 100
        )}%"></span></div></div>`
    )
    .join('');
  els.anRpnEmpty.hidden = rpnBands.some((row) => row.count > 0);
}

/* ---------------- standart etki analizi ---------------- */

let impactSpecId = '';

async function openSpecImpact(specId, refresh = false) {
  if (!specId) return;
  impactSpecId = specId;
  try {
    const data = await api(
      `/api/admin/specs/${encodeURIComponent(specId)}/impact${refresh ? '?refresh=1' : ''}`
    );
    renderImpact(data);
    if (!els.impactSheet.open) els.impactSheet.showModal();
  } catch (err) {
    els.impactMsg.className = 'msg is-bad';
    els.impactMsg.textContent = err.message;
    els.impactRefresh.disabled = false;
    if (!els.impactSheet.open) els.impactSheet.showModal();
  }
}

function renderImpact(data) {
  const impact = data.impact || {};
  const findings = Array.isArray(impact.findings) ? impact.findings : [];
  els.impactTitle.textContent = impact.specTitle || t('admin.specs.impactTitle', adminLang);
  els.impactMeta.textContent = [
    impact.specVersion,
    data.cached
      ? t('admin.specs.impactCached', adminLang)
      : t('admin.specs.impactFresh', adminLang)
  ]
    .filter(Boolean)
    .join(' · ');
  els.impactSummary.textContent = impact.summary || '';
  els.impactStamp.textContent = impact.createdAt
    ? `${t('admin.specs.impactAt', adminLang)}: ${fmtDateTime(impact.createdAt)}${
        impact.createdBy ? ' · ' + impact.createdBy : ''
      }`
    : '';
  els.impactBody.innerHTML = findings
    .map((item) => {
      const kind =
        item.kind === 'open_nc'
          ? t('admin.specs.impactOpen', adminLang)
          : t('admin.specs.impactHistory', adminLang);
      const ref = item.refNo ? esc(item.refNo) : `#${item.id}`;
      return `<tr>
        <td><button class="link-btn" type="button" data-impact-open="${item.id}">${ref}</button><br /><small>${esc(
          item.title || ''
        )}</small></td>
        <td>${esc(kind)}</td>
        <td class="mono">${esc(item.designNo || '—')}</td>
        <td class="mono">${esc(item.serialNo || '—')}</td>
        <td>${item.testType ? esc(t(`app.nc.test.${item.testType}`, adminLang)) : '—'}</td>
        <td>${esc(t(`admin.reports.${item.status}`, adminLang))}</td>
      </tr>`;
    })
    .join('');
  els.impactEmpty.hidden = findings.length > 0;
  els.impactMsg.className = 'msg';
  els.impactMsg.textContent = '';
  els.impactRefresh.disabled = false;
}

/* ---------------- rapor inceleme ve atama ---------------- */

let rsState = null;
let rsBusy = false;
let rsMfilesBusy = false;

function factList(pairs) {
  return pairs
    .map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${value}</dd></div>`)
    .join('');
}

function tOr(key, fallback) {
  const value = t(key, adminLang);
  return value === key ? fallback : value;
}

async function openReportSheet(kind, id) {
  try {
    const data = await api(`/api/admin/reports/${kind}/${id}`);
    rsState = data.report;
    renderReportSheet();
    els.reportSheet.showModal();
  } catch (err) {
    toast(err.message);
  }
}

function renderAdminSimilar(matches) {
  const list = Array.isArray(matches) ? matches : [];
  els.rsMemory.hidden = list.length === 0;
  els.rsMemoryList.hidden = true;
  els.rsMemoryList.innerHTML = list
    .map((match) => {
      const meta = [];
      if (match.designNo) meta.push(t('app.memory.design', adminLang, { value: match.designNo }));
      if (match.serialNo) meta.push(t('app.memory.serial', adminLang, { value: match.serialNo }));
      if (match.closedAt) {
        meta.push(t('app.memory.closed', adminLang, { date: fmtDateTime(match.closedAt) }));
      }
      if (match.verified) meta.push(t('app.memory.verified', adminLang));
      return `<li class="memory__item">
        <div class="memory__head"><strong>${esc(match.refNo || '#' + match.id)}</strong> ${esc(
          match.title || ''
        )}</div>
        ${meta.length ? `<div class="memory__meta">${esc(meta.join(' · '))}</div>` : ''}
        <div class="memory__solution"><span>${esc(
          t('app.memory.solution', adminLang)
        )}</span> ${esc(match.solution || '')}</div>
      </li>`;
    })
    .join('');
  els.rsMemoryYes.disabled = false;
  els.rsMemoryNo.disabled = false;
}

function safeMfilesUrl(value) {
  const text = String(value || '').trim();
  if (!/^https?:\/\//i.test(text)) return '';
  try {
    const url = new URL(text);
    if (
      !['http:', 'https:'].includes(url.protocol) ||
      url.username ||
      url.password
    ) {
      return '';
    }
    return url.href;
  } catch {
    return '';
  }
}

function renderMfilesCurrent() {
  const reference = rsState?.mfilesRef || '';
  const url = safeMfilesUrl(rsState?.mfilesUrl);
  els.rsMfilesCurrent.replaceChildren();
  if (reference && url) {
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.textContent = reference;
    els.rsMfilesCurrent.append(link);
  } else {
    els.rsMfilesCurrent.textContent = reference;
  }
}

async function saveMfilesLink() {
  if (!rsState || rsState.kind !== 'nonconformities' || rsMfilesBusy) return;
  const reference = els.rsMfilesRef.value.trim();
  const url = els.rsMfilesUrl.value.trim();
  rsMfilesBusy = true;
  els.rsMfilesSave.disabled = true;
  els.rsMfilesMsg.className = 'msg';
  els.rsMfilesMsg.textContent = '';
  try {
    const result = await api(
      `/api/admin/reports/nonconformities/${rsState.id}/mfiles-link`,
      {
        method: 'POST',
        body: JSON.stringify({ externalId: reference, externalUrl: url }),
      }
    );
    rsState.mfilesRef = result.externalId || '';
    rsState.mfilesUrl = result.externalUrl || '';
    renderMfilesCurrent();
    toast(
      t(
        result.changed ? 'admin.reports.mfilesSaved' : 'admin.reports.noChange',
        adminLang
      )
    );
  } catch (error) {
    els.rsMfilesMsg.className = 'msg is-bad';
    els.rsMfilesMsg.textContent = error.message;
  } finally {
    rsMfilesBusy = false;
    els.rsMfilesSave.disabled = false;
  }
}

function renderReportSheet() {
  const r = rsState;
  if (!r || !els.reportSheet) return;
  const isNear = r.kind === 'nearmisses';
  els.rsTitle.textContent = r.title || `#${r.id}`;
  els.rsMeta.textContent = [
    t(`admin.reports.${r.status}`, adminLang),
    isNear ? hazardLabel(r.hazard) : categoryLabel(r.category),
    r.ownerName || t('admin.reports.unassigned', adminLang),
  ]
    .filter(Boolean)
    .join(' · ');

  els.rsPhotoWrap.hidden = !r.photo;
  if (r.photo) {
    els.rsPhoto.src = `/api/photo/${encodeURIComponent(r.photo)}?v=${Date.now()}`;
  } else {
    els.rsPhoto.removeAttribute('src');
  }
  els.rsDesc.textContent = r.description || '';

  const facts = [];
  const reporter = isNear
    ? r.anonymous
      ? t('admin.reports.anonymous', adminLang)
      : `${esc(r.staffName)}${r.department ? ' · ' + esc(deptLabel(r.department, adminLang)) : ''}`
    : `${esc(r.staffName)}${r.department ? ' · ' + esc(deptLabel(r.department, adminLang)) : ''}`;
  facts.push([t('admin.reports.who', adminLang), reporter]);
  if (r.refNo) facts.push([t('admin.reports.ref', adminLang), esc(r.refNo)]);
  if (isNear) {
    if (r.eventType) facts.push([t('app.near.typeLabel', adminLang), esc(isgTypeLabel(r.eventType))]);
    if (r.eventAt) {
      facts.push([t('app.near.eventAt', adminLang), esc(fmtDateTime(r.eventAt))]);
    }
    if (r.hazard) facts.push([t('admin.reports.hazard', adminLang), esc(hazardLabel(r.hazard))]);
    if (r.area) facts.push([t('app.near.area', adminLang), esc(r.area)]);
    if (r.location) facts.push([t('app.task.meta.location', adminLang), esc(r.location)]);
    if (r.activity) facts.push([t('app.near.activity', adminLang), esc(r.activity)]);
    if (r.energy) facts.push([t('app.near.energy', adminLang), esc(isgEnergyLabel(r.energy))]);
    if (r.equipment) facts.push([t('app.near.equipment', adminLang), esc(r.equipment)]);
    if (r.personsAtRisk) {
      facts.push([t('app.near.persons', adminLang), esc(String(r.personsAtRisk))]);
    }
    if (r.consequence) {
      facts.push([t('app.near.consequence', adminLang), esc(isgConsequenceLabel(r.consequence))]);
    }
    if (r.ppe) facts.push([t('app.near.ppe', adminLang), esc(isgPpeLabel(r.ppe))]);
    if (r.riskScore) {
      facts.push([
        t('admin.isg.colRisk', adminLang),
        esc(`${r.riskScore} · ${isgBandLabel(isgBandOf(r))}`)
      ]);
    }
    if (r.immediateAction) {
      facts.push([t('app.near.immediate', adminLang), esc(r.immediateAction)]);
    }
    if (r.suggestion) facts.push([t('app.near.suggestion', adminLang), esc(r.suggestion)]);
    if (r.witnesses) facts.push([t('app.near.witnesses', adminLang), esc(r.witnesses)]);
  } else {
    const route = r.route ? ` → ${esc(routeLabel(r.route))}` : '';
    facts.push([t('admin.reports.category', adminLang), `${esc(categoryLabel(r.category))}${route}`]);
    if (r.workRef) facts.push([t('admin.reports.workRef', adminLang), esc(r.workRef)]);
    if (r.designNo) facts.push([t('admin.reports.design', adminLang), esc(r.designNo)]);
    if (r.serialNo) facts.push([t('admin.reports.serial', adminLang), esc(r.serialNo)]);
    if (r.subassemblyNo) facts.push([t('admin.reports.subassembly', adminLang), esc(r.subassemblyNo)]);
    if (r.testType) {
      facts.push([
        t('admin.reports.testType', adminLang),
        esc(t(`app.nc.test.${r.testType}`, adminLang))
      ]);
    }
  }
  facts.push([t('app.task.meta.created', adminLang), esc(fmtDateTime(r.createdAt))]);
  if (r.assignedAt) facts.push([t('admin.reports.assignedAt', adminLang), esc(fmtDateTime(r.assignedAt))]);
  if (r.dueAt) facts.push([t('admin.reports.due', adminLang), esc(dateValue(r.dueAt))]);
  if (r.closedAt) facts.push([t('admin.reports.closedAt', adminLang), esc(fmtDateTime(r.closedAt))]);
  els.rsFacts.innerHTML = factList(facts);

  const review = [];
  if (isNear) {
    if (r.riskLevel) {
      review.push([
        t('app.task.near.risk', adminLang),
        esc(t(`app.task.risk.${r.riskLevel}`, adminLang)),
      ]);
    }
    if (r.riskNote) review.push([t('app.task.near.riskNote', adminLang), esc(r.riskNote)]);
    if (r.correctiveAction) {
      review.push([t('app.task.near.corrective', adminLang), esc(r.correctiveAction)]);
    }
    if (r.actionDue) {
      review.push([t('app.task.near.actionDue', adminLang), esc(dateValue(r.actionDue))]);
    }
  } else {
    if (r.rootCause) {
      review.push([t('app.task.nc.root', adminLang), esc(t(`app.task.root.${r.rootCause}`, adminLang))]);
    }
    if (r.actionType) {
      review.push([
        t('app.task.nc.actionType', adminLang),
        esc(t(`app.task.act.${r.actionType}`, adminLang)),
      ]);
    }
    if (r.supplier) review.push([t('admin.reports.supplier', adminLang), esc(r.supplier)]);
    if (r.lot) review.push([t('admin.reports.lot', adminLang), esc(r.lot)]);
    if (r.componentCode) {
      review.push([
        t('admin.reports.component', adminLang),
        esc(supComponentLabel(r.componentCode))
      ]);
    }
    if (r.componentLot) {
      review.push([t('admin.reports.componentLot', adminLang), esc(r.componentLot)]);
    }
    if (r.technicalDetail) {
      review.push([t('admin.reports.technical', adminLang), esc(r.technicalDetail)]);
    }
    if (r.suggestedAction) {
      const key = `app.task.act.${r.suggestedAction}`;
      const label = t(key, adminLang);
      review.push([
        t('admin.reports.suggested', adminLang),
        esc(label === key ? r.suggestedAction : label)
      ]);
    }
    if (r.rpn) {
      const band = t(`app.rpn.band.${r.rpnBand}`, adminLang);
      review.push([
        t('admin.reports.rpn', adminLang),
        `${r.rpn} · ${esc(band)} (S${r.rpnS} × O${r.rpnO} × D${r.rpnD})`
      ]);
    }
    if (r.rpnNote) review.push([t('admin.reports.rpnNote', adminLang), esc(r.rpnNote)]);
    if (r.actionNote) review.push([t('app.task.nc.note', adminLang), esc(r.actionNote)]);
  }
  els.rsReview.hidden = review.length === 0;
  els.rsReviewBody.innerHTML = factList(review);

  renderAdminSimilar(r.similar);

  const history = r.history || [];
  els.rsHistory.innerHTML = history
    .map(
      (entry) => `
      <li>
        <strong>${esc(tOr(`admin.reports.hist.${entry.action}`, entry.action))}</strong>
        ${esc(entry.summary)}
        <small>${esc(entry.actorName || entry.actorRole || '—')} · ${esc(
          fmtDateTime(entry.createdAt)
        )}</small>
      </li>`
    )
    .join('');
  els.rsHistoryEmpty.hidden = history.length > 0;

  const staff = r.staff || [];
  const recommended = new Set(r.recommended || []);
  const sorted = [...staff].sort((a, b) => {
    const rank = (person) => (recommended.has(person.id) ? 0 : 1);
    return rank(a) - rank(b) || String(a.name).localeCompare(String(b.name), 'tr');
  });
  let options = `<option value="">${esc(t('admin.reports.unassigned', adminLang))}</option>`;
  let found = !r.ownerId;
  options += sorted
    .map((person) => {
      const selected = person.id === r.ownerId;
      if (selected) found = true;
      const mark = recommended.has(person.id)
        ? ` · ${t('admin.reports.recommended', adminLang)}`
        : '';
      return `<option value="${esc(person.id)}"${selected ? ' selected' : ''}>${esc(
        person.name
      )} · ${esc(deptLabel(person.department, adminLang))}${esc(mark)}</option>`;
    })
    .join('');
  if (!found) {
    options += `<option value="${esc(r.ownerId)}" selected>${esc(
      r.ownerName || r.ownerId
    )}</option>`;
  }
  els.rsOwner.innerHTML = options;
  els.rsDue.value = dateValue(r.dueAt);
  els.rsNote.value = '';
  els.rsStatus.innerHTML = statusOptions(r.kind, r.status);
  els.rsMfilesSection.hidden = r.kind !== 'nonconformities';
  els.rsMfilesRef.value = r.mfilesRef || '';
  els.rsMfilesUrl.value = r.mfilesUrl || '';
  renderMfilesCurrent();
  els.rsMfilesMsg.textContent = '';
  els.rsMfilesMsg.className = 'msg';
  els.rsUnassign.disabled = !r.ownerId;
  els.rsMsg.textContent = '';
  els.rsMsg.className = 'msg';
}

async function saveReportSheet() {
  if (!rsState || rsBusy) return;
  const r = rsState;
  const payload = {};
  const owner = els.rsOwner.value;
  const note = els.rsNote.value.trim();
  const initialDue = dateValue(r.dueAt);
  if (owner !== (r.ownerId || '') || note) {
    payload.ownerId = owner;
    if (note) payload.assignNote = note;
  }
  if (els.rsDue.value !== initialDue) payload.dueDate = els.rsDue.value;
  if (els.rsStatus.value !== r.status) payload.status = els.rsStatus.value;
  if (payload.ownerId && r.status === 'new' && !r.ownerId && !payload.status) {
    payload.status = 'open';
  }
  if (!Object.keys(payload).length) {
    els.rsMsg.className = 'msg';
    els.rsMsg.textContent = t('admin.reports.noChange', adminLang);
    return;
  }
  rsBusy = true;
  els.rsSave.disabled = true;
  try {
    await submitReportUpdate(r.kind, r.id, payload);
    toast(t('admin.reports.updated', adminLang));
    els.reportSheet.close();
    await loadReports();
  } catch (err) {
    els.rsMsg.className = 'msg is-bad';
    els.rsMsg.textContent = err.message;
  } finally {
    rsBusy = false;
    els.rsSave.disabled = false;
  }
}

async function submitReportUpdate(kind, id, payload) {
  const path = `/api/admin/reports/${kind}/${id}`;
  return api(path, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

async function unassignReport() {
  if (!rsState || rsBusy || !rsState.ownerId) return;
  rsBusy = true;
  els.rsUnassign.disabled = true;
  try {
    await api(`/api/admin/reports/${rsState.kind}/${rsState.id}`, {
      method: 'POST',
      body: JSON.stringify({ ownerId: '' })
    });
    toast(t('admin.reports.updated', adminLang));
    els.reportSheet.close();
    await loadReports();
  } catch (err) {
    els.rsMsg.className = 'msg is-bad';
    els.rsMsg.textContent = err.message;
  } finally {
    rsBusy = false;
    els.rsUnassign.disabled = false;
  }
}

function wireReportSheet() {
  if (!els.reportSheet) return;
  els.rsClose.addEventListener('click', () => els.reportSheet.close());
  els.reportSheet.addEventListener('click', (event) => {
    if (event.target === els.reportSheet) els.reportSheet.close();
  });
  els.rsOwner.addEventListener('change', () => {
    if (els.rsOwner.value && els.rsStatus.value === 'new') els.rsStatus.value = 'open';
    els.rsUnassign.disabled = !els.rsOwner.value;
  });
  els.rsSave.addEventListener('click', saveReportSheet);
  els.rsMfilesSave.addEventListener('click', saveMfilesLink);
  els.rsUnassign.addEventListener('click', unassignReport);
  els.rsPhotoOpen.addEventListener('click', () => openAdminPhoto(els.rsPhoto.src));
  els.rsMemoryYes.addEventListener('click', () => {
    els.rsMemoryList.hidden = false;
    els.rsMemoryYes.disabled = true;
    els.rsMemoryNo.disabled = false;
  });
  els.rsMemoryNo.addEventListener('click', () => {
    els.rsMemoryList.hidden = true;
    els.rsMemoryYes.disabled = false;
    els.rsMemoryAsk.hidden = false;
  });
  els.adminPhotoClose.addEventListener('click', () => els.adminPhotoView.close());
  els.adminPhotoView.addEventListener('click', (event) => {
    if (event.target === els.adminPhotoView) els.adminPhotoView.close();
  });
  els.adminPhotoImg.addEventListener('load', () => {
    if (!els.adminPhotoSize) return;
    els.adminPhotoSize.textContent = `${els.adminPhotoImg.naturalWidth} × ${els.adminPhotoImg.naturalHeight} px`;
  });
  els.adminPhotoFit?.addEventListener('click', () => {
    const actual = els.adminPhotoView.classList.toggle('is-actual');
    els.adminPhotoFit.textContent = t(actual ? 'app.photo.fit' : 'app.photo.actual', adminLang);
  });
}

/* ---------------- gelecek entegrasyonları ---------------- */

async function loadFuture() {
  try {
    state.future = await api('/api/admin/future');
    renderFuture();
  } catch (err) {
    toast(err.message);
  }
}

function renderFuture() {
  const data = state.future;
  if (!data || !els.futureList) return;
  els.futureList.innerHTML = (data.items || [])
    .map((item) => {
      const ready = item.status === 'ready';
      const meta = [];
      if (item.target) meta.push(t('admin.future.target', adminLang, { target: item.target }));
      if (typeof item.records === 'number') {
        meta.push(t('admin.future.records', adminLang, { count: item.records }));
      }
      if (item.languages) meta.push(item.languages.join(' · ').toUpperCase());
      if (item.mode === 'read_only') meta.push(t('admin.future.readOnly', adminLang));
      if (item.schemaReady) meta.push(t('admin.future.schemaReady', adminLang));
      if (item.lastRunStatus) {
        const runKey = `admin.future.run.${item.lastRunStatus}`;
        const runStatus = t(runKey, adminLang);
        meta.push(
          t('admin.future.lastRun', adminLang, {
            status: runStatus === runKey ? item.lastRunStatus : runStatus
          })
        );
      }
      return `
        <article class="future-card${ready ? ' is-ready' : ''}">
          <header>
            <h3>${esc(t(`admin.future.${item.id}.title`, adminLang))}</h3>
            <span class="future-chip">${esc(
              t(ready ? 'admin.future.ready' : 'admin.future.planned', adminLang)
            )}</span>
          </header>
          <p>${esc(t(`admin.future.${item.id}.desc`, adminLang))}</p>
          <p class="future-meta">${esc(meta.join(' · '))}</p>
        </article>`;
    })
    .join('');
}

/* ---------------- operasyon ayarları ---------------- */

const OPS_DAYS = [0, 1, 2, 3, 4, 5, 6];

function opsDayLabel(day) {
  return t(`admin.ops.day.${day}`, adminLang);
}

function opsSetMsg(el, text, ok) {
  el.className = ok === false ? 'msg is-bad' : ok ? 'msg is-ok' : 'msg';
  el.textContent = text || '';
}

function opsTestLabel(type) {
  if (!type) return t('admin.ops.threshold.allTests', adminLang);
  const key = `app.nc.test.${type}`;
  const label = t(key, adminLang);
  return label === key ? type : label;
}

function opsCategoryLabel(code) {
  if (!code) return t('admin.ops.threshold.allCategories', adminLang);
  const key = `app.nc.cat.${code}`;
  const label = t(key, adminLang);
  return label === key ? code : label;
}

async function loadOpsSettings() {
  try {
    state.ops = await api('/api/admin/ops-settings');
    renderOpsSettings();
  } catch (err) {
    toast(err.message);
  }
}

function renderOpsSettings() {
  const data = state.ops;
  if (!data) return;
  const canEdit = Boolean(data.canEdit);
  els.opsReadonly.hidden = canEdit;

  const week = new Set(data.workWeek || []);
  els.opsWeek.innerHTML = OPS_DAYS.map(
    (day) => `<label class="ops-day">
      <input type="checkbox" value="${day}" ${week.has(day) ? 'checked' : ''} ${canEdit ? '' : 'disabled'} />
      <span>${esc(opsDayLabel(day))}</span>
    </label>`
  ).join('');
  els.opsWeekSave.disabled = !canEdit;
  opsSetMsg(els.opsWeekMsg, '');

  const holidays = data.holidays || [];
  els.opsHolidayEmpty.hidden = holidays.length > 0;
  els.opsHolidayList.innerHTML = holidays
    .map(
      (item) => `<li>
        <span class="ops-list__main"><span class="mono">${esc(item.day)}</span> ${esc(
          item.label || '—'
        )}</span>
        ${
          canEdit
            ? `<button class="link-btn" type="button" data-ops-holiday-remove="${esc(item.day)}">${esc(
                t('common.delete', adminLang)
              )}</button>`
            : ''
        }
      </li>`
    )
    .join('');
  els.opsHolidayAdd.disabled = !canEdit;
  els.opsHolidayDay.disabled = !canEdit;
  els.opsHolidayLabel.disabled = !canEdit;
  opsSetMsg(els.opsHolidayMsg, '');

  const categories = data.categories || [];
  const testTypes = data.testTypes || [];
  const currentCategory = els.opsThresholdCategory.value;
  const currentTest = els.opsThresholdTest.value;
  els.opsThresholdCategory.innerHTML = [
    `<option value="">${esc(t('admin.ops.threshold.allCategories', adminLang))}</option>`,
    ...categories.map(
      (code) => `<option value="${esc(code)}">${esc(opsCategoryLabel(code))}</option>`
    )
  ].join('');
  els.opsThresholdTest.innerHTML = [
    `<option value="">${esc(t('admin.ops.threshold.allTests', adminLang))}</option>`,
    ...testTypes.map(
      (code) => `<option value="${esc(code)}">${esc(opsTestLabel(code))}</option>`
    )
  ].join('');
  if (currentCategory) els.opsThresholdCategory.value = currentCategory;
  if (currentTest) els.opsThresholdTest.value = currentTest;
  els.opsThresholdCategory.disabled = !canEdit;
  els.opsThresholdTest.disabled = !canEdit;
  els.opsThresholdValue.disabled = !canEdit;
  els.opsThresholdSave.disabled = !canEdit;
  els.opsDefaultThreshold.textContent = String(data.defaultThreshold || 3);
  opsSetMsg(els.opsThresholdMsg, '');

  els.opsPartDefault.textContent = String(data.partMatchDefaultPct ?? 5);
  els.opsPartTolerance.value = String(data.partMatchTolerancePct ?? 5);
  els.opsPartTolerance.disabled = !canEdit;
  els.opsPartSave.disabled = !canEdit;
  opsSetMsg(els.opsPartMsg, '');

  const thresholds = data.thresholds || [];
  els.opsThresholdEmpty.hidden = thresholds.length > 0;
  els.opsThresholdList.innerHTML = thresholds
    .map(
      (item) => `<li>
        <span class="ops-list__main">${esc(opsCategoryLabel(item.category))} · ${esc(
          opsTestLabel(item.testType)
        )} — <strong>${item.threshold}</strong></span>
        ${
          canEdit
            ? `<button class="link-btn" type="button" data-ops-threshold-remove="${esc(
                item.category
              )}|${esc(item.testType)}">${esc(t('common.delete', adminLang))}</button>`
            : ''
        }
      </li>`
    )
    .join('');
}

async function opsPost(body) {
  const data = await api('/api/admin/ops-settings', {
    method: 'POST',
    body: JSON.stringify(body)
  });
  state.ops = data.settings;
  renderOpsSettings();
  return data;
}

async function durationPost(body) {
  const days = els.range.value || '0';
  const data = await api(
    `/api/admin/duration-standards?days=${encodeURIComponent(days)}`,
    {
      method: 'POST',
      body: JSON.stringify(body)
    }
  );
  state.durations = data.durations;
  renderOpsDurations();
  renderHomeDurations();
  return data;
}

async function loadOpsDurations() {
  try {
    state.durations = await api('/api/admin/duration-standards');
    renderOpsDurations();
  } catch (err) {
    toast(err.message);
  }
}

function renderOpsDurations() {
  const data = state.durations;
  if (!data || !els.opsDurationUnit) return;
  const canEdit = Boolean(data.canEdit);
  const units = data.units || [];
  const current = els.opsDurationUnit.value;
  els.opsDurationUnit.innerHTML = units
    .map((unit) => `<option value="${esc(unit.key)}">${esc(unit.label)}</option>`)
    .join('');
  if (current && units.some((unit) => unit.key === current)) {
    els.opsDurationUnit.value = current;
  }
  els.opsDurationStart.value = String(data.workStartHour ?? 8);
  els.opsDurationEnd.value = String(data.workEndHour ?? 18);
  if (!els.opsDurationTolerance.value) {
    els.opsDurationTolerance.value = String(data.defaultTolerancePct ?? 50);
  }
  [
    els.opsDurationUnit,
    els.opsDurationOperation,
    els.opsDurationVoltage,
    els.opsDurationExpected,
    els.opsDurationTolerance,
    els.opsDurationStart,
    els.opsDurationEnd
  ].forEach((el) => {
    if (el) el.disabled = !canEdit;
  });
  els.opsDurationSave.disabled = !canEdit;
  els.opsDurationHoursSave.disabled = !canEdit;
  opsSetMsg(els.opsDurationMsg, '');
  const rows = data.standards || [];
  const labels = new Map(units.map((unit) => [unit.key, unit.label]));
  els.opsDurationEmpty.hidden = rows.length > 0;
  els.opsDurationBody.innerHTML = rows
    .map(
      (item) => `<tr>
        <td>${esc(labels.get(item.unitKey) || item.unitKey)}</td>
        <td>${esc(item.operation)}</td>
        <td>${esc(item.voltageClass || '—')}</td>
        <td>${esc(item.expectedMinutes)}</td>
        <td>%${esc(item.tolerancePct)}</td>
        <td>${esc(item.limitMinutes)}</td>
        <td>${
          item.active
            ? `<span class="chip chip--ok">${esc(t('admin.ops.duration.on', adminLang))}</span>`
            : `<span class="chip">${esc(t('admin.ops.duration.off', adminLang))}</span>`
        }</td>
        <td>${
          canEdit
            ? `<div class="status-stack">
                <button class="btn btn--ghost btn--sm" type="button" data-duration-toggle="${esc(
                  item.id
                )}">${esc(
                  t(
                    item.active ? 'admin.ops.duration.disable' : 'admin.ops.duration.enable',
                    adminLang
                  )
                )}</button>
                <button class="link-btn" type="button" data-duration-delete="${esc(
                  item.id
                )}">${esc(t('common.delete', adminLang))}</button>
              </div>`
            : '—'
        }</td>
      </tr>`
    )
    .join('');
}

async function saveDurationStandard() {
  const operation = els.opsDurationOperation.value.trim();
  const expected = Number(els.opsDurationExpected.value);
  if (!els.opsDurationUnit.value) {
    opsSetMsg(els.opsDurationMsg, t('admin.ops.duration.unitRequired', adminLang), false);
    return;
  }
  if (operation.length < 2) {
    opsSetMsg(
      els.opsDurationMsg,
      t('admin.ops.duration.operationRequired', adminLang),
      false
    );
    return;
  }
  if (!Number.isFinite(expected) || expected < 1) {
    opsSetMsg(
      els.opsDurationMsg,
      t('admin.ops.duration.expectedRequired', adminLang),
      false
    );
    return;
  }
  els.opsDurationSave.disabled = true;
  try {
    await durationPost({
      action: 'save',
      unitKey: els.opsDurationUnit.value,
      operation,
      voltageClass: els.opsDurationVoltage.value.trim(),
      expectedMinutes: expected,
      tolerancePct: Number(els.opsDurationTolerance.value || 0)
    });
    els.opsDurationOperation.value = '';
    els.opsDurationVoltage.value = '';
    els.opsDurationExpected.value = '';
    opsSetMsg(els.opsDurationMsg, t('admin.ops.saved', adminLang), true);
  } catch (err) {
    opsSetMsg(els.opsDurationMsg, err.message, false);
  } finally {
    els.opsDurationSave.disabled = !state.durations?.canEdit;
  }
}

async function saveDurationHours() {
  const start = Number(els.opsDurationStart.value);
  const end = Number(els.opsDurationEnd.value);
  if (!Number.isFinite(start) || start < 0 || start > 23) {
    opsSetMsg(els.opsDurationMsg, t('admin.ops.duration.hoursInvalid', adminLang), false);
    return;
  }
  if (!Number.isFinite(end) || end <= start || end > 24) {
    opsSetMsg(els.opsDurationMsg, t('admin.ops.duration.hoursInvalid', adminLang), false);
    return;
  }
  els.opsDurationHoursSave.disabled = true;
  try {
    await durationPost({ action: 'work-hours', workStartHour: start, workEndHour: end });
    opsSetMsg(els.opsDurationMsg, t('admin.ops.saved', adminLang), true);
  } catch (err) {
    opsSetMsg(els.opsDurationMsg, err.message, false);
  } finally {
    els.opsDurationHoursSave.disabled = !state.durations?.canEdit;
  }
}

const DURATION_FILTER_LABELS = {
  all: 'admin.duration.filter.all',
  ok: 'admin.duration.filter.ok',
  over: 'admin.duration.filter.over'
};

async function loadHomeDurations() {
  try {
    const days = els.range.value || '0';
    state.durations = await api(
      `/api/admin/duration-standards?days=${encodeURIComponent(days)}`
    );
    renderHomeDurations();
  } catch {}
}

function durationSampleChip(item) {
  if (item.status === 'over') {
    return `<span class="chip chip--hot">${esc(
      t(
        item.acknowledgedAt
          ? 'admin.duration.sample.overAcked'
          : 'admin.duration.sample.over',
        adminLang
      )
    )}</span>`;
  }
  return `<span class="chip chip--ok">${esc(t('admin.duration.sample.ok', adminLang))}</span>`;
}

function durationDeviation(item) {
  const expected = Number(item.expectedMinutes || 0);
  if (!expected) return '—';
  const diff = Number(item.elapsedMinutes || 0) - expected;
  const pct = Math.round((diff * 1000) / expected) / 10;
  const sign = diff > 0 ? '+' : '';
  return `${sign}${diff} dk · ${sign}${pct}%`;
}

function renderHomeDurations() {
  const data = state.durations;
  if (!data || !els.homeDurationPanel) return;
  els.homeDurationPanel.hidden = false;

  const stats = data.stats || {};
  els.homeDurationMeasured.textContent = String(stats.measured || 0);
  els.homeDurationOnTime.textContent = String(stats.onTime || 0);
  els.homeDurationOver.textContent = String(stats.over || 0);
  els.homeDurationOnTimePct.textContent = `${Number(stats.onTimePct || 0).toFixed(1)}%`;
  const deviation = Number(stats.avgDeviationPct || 0);
  els.homeDurationDeviation.textContent = `${deviation > 0 ? '+' : ''}${deviation.toFixed(1)}%`;
  els.homeDurationDeviationCard.classList.toggle('stat--hot', deviation > 0);

  const alerts = data.alerts || [];
  els.homeDurationEmpty.hidden = alerts.length > 0;
  els.homeDurationBody.innerHTML = alerts
    .map(
      (item) => `<tr>
        <td>${esc(item.unitLabel || item.unitKey || '—')}</td>
        <td>${durationWorkCell(item)}</td>
        <td>${esc(item.operation || '—')}</td>
        <td>${durationStateChip(item)}</td>
        <td><strong>${esc(item.elapsedMinutes)}</strong></td>
        <td>${esc(item.limitMinutes)}</td>
        <td>${
          item.state === 'completed'
            ? `<button class="btn btn--ghost btn--sm" type="button" data-home-dur-ack="${esc(
                item.id
              )}">${esc(t('admin.duration.ack', adminLang))}</button>`
            : '—'
        }</td>
      </tr>`
    )
    .join('');

  const filter = DURATION_FILTER_LABELS[state.durationsFilter]
    ? state.durationsFilter
    : 'all';
  const recent = data.recent || [];
  const rows =
    filter === 'all' ? recent : recent.filter((item) => item.status === filter);
  $$('#homeDurationKpis [data-duration-filter]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.durationFilter === filter));
  });
  els.homeDurationFilter.hidden = filter === 'all';
  if (filter !== 'all') {
    els.homeDurationFilterText.textContent = t(
      'admin.duration.filter.text',
      adminLang,
      {
        label: t(DURATION_FILTER_LABELS[filter], adminLang),
        count: rows.length
      }
    );
  }
  els.homeDurationSamplesEmpty.hidden = rows.length > 0;
  els.homeDurationSamples.innerHTML = rows
    .map(
      (item) => `<tr>
        <td>${esc(item.unitLabel || item.unitKey || '—')}</td>
        <td>${durationWorkCell(item)}</td>
        <td>${esc(item.operation || '—')}</td>
        <td>${esc(item.endedAt ? fmtDateTime(item.endedAt) : '—')}</td>
        <td><strong>${esc(item.elapsedMinutes)}</strong></td>
        <td>${esc(item.expectedMinutes)}</td>
        <td>${esc(item.limitMinutes)}</td>
        <td>${durationDeviation(item)}</td>
        <td>${durationSampleChip(item)}</td>
      </tr>`
    )
    .join('');
}

function setHomeDurationFilter(filter, scroll = true) {
  const next = DURATION_FILTER_LABELS[filter] ? filter : 'all';
  state.durationsFilter = next === 'all' ? '' : next;
  renderHomeDurations();
  if (next !== 'all' && scroll) {
    $('#homeDurationFilter')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

async function ackHomeDuration(id, button) {
  if (button) button.disabled = true;
  try {
    const data = await durationPost({ action: 'ack', id });
    renderHomeDurations();
    if (state.currentTab === 'ops') renderOpsDurations();
    toast(t('admin.duration.acked', adminLang));
  } catch (err) {
    if (button) button.disabled = false;
    toast(err.message);
  }
}

async function saveOpsWeek() {
  const days = $$('#opsWeek input:checked').map((input) => Number(input.value));
  if (!days.length) {
    opsSetMsg(els.opsWeekMsg, t('admin.ops.week.required', adminLang), false);
    return;
  }
  els.opsWeekSave.disabled = true;
  try {
    await opsPost({ action: 'work-week', days });
    opsSetMsg(els.opsWeekMsg, t('admin.ops.saved', adminLang), true);
  } catch (err) {
    opsSetMsg(els.opsWeekMsg, err.message, false);
  } finally {
    els.opsWeekSave.disabled = false;
  }
}

async function addOpsHoliday() {
  const day = els.opsHolidayDay.value;
  if (!day) {
    opsSetMsg(els.opsHolidayMsg, t('admin.ops.holiday.required', adminLang), false);
    return;
  }
  els.opsHolidayAdd.disabled = true;
  try {
    await opsPost({
      action: 'holiday-add',
      day,
      label: els.opsHolidayLabel.value.trim()
    });
    els.opsHolidayDay.value = '';
    els.opsHolidayLabel.value = '';
    opsSetMsg(els.opsHolidayMsg, t('admin.ops.saved', adminLang), true);
  } catch (err) {
    opsSetMsg(els.opsHolidayMsg, err.message, false);
  } finally {
    els.opsHolidayAdd.disabled = false;
  }
}

async function removeOpsHoliday(day) {
  try {
    await opsPost({ action: 'holiday-remove', day });
    opsSetMsg(els.opsHolidayMsg, t('admin.ops.saved', adminLang), true);
  } catch (err) {
    opsSetMsg(els.opsHolidayMsg, err.message, false);
  }
}

async function saveOpsThreshold() {
  const category = els.opsThresholdCategory.value;
  const testType = els.opsThresholdTest.value;
  if (!category && !testType) {
    opsSetMsg(els.opsThresholdMsg, t('admin.ops.threshold.required', adminLang), false);
    return;
  }
  const threshold = Number(els.opsThresholdValue.value);
  if (!Number.isFinite(threshold) || threshold < 1 || threshold > 50) {
    opsSetMsg(els.opsThresholdMsg, t('admin.ops.threshold.range', adminLang), false);
    return;
  }
  els.opsThresholdSave.disabled = true;
  try {
    await opsPost({ action: 'threshold-set', category, testType, threshold });
    opsSetMsg(els.opsThresholdMsg, t('admin.ops.saved', adminLang), true);
  } catch (err) {
    opsSetMsg(els.opsThresholdMsg, err.message, false);
  } finally {
    els.opsThresholdSave.disabled = false;
  }
}

async function saveOpsPartTolerance() {
  const value = Number(String(els.opsPartTolerance.value).replace(',', '.'));
  if (!Number.isFinite(value) || value < 0.1 || value > 20) {
    opsSetMsg(els.opsPartMsg, t('admin.ops.part.range', adminLang), false);
    return;
  }
  els.opsPartSave.disabled = true;
  try {
    await opsPost({ action: 'part-tolerance-set', value });
    opsSetMsg(els.opsPartMsg, t('admin.ops.saved', adminLang), true);
  } catch (err) {
    opsSetMsg(els.opsPartMsg, err.message, false);
  } finally {
    els.opsPartSave.disabled = false;
  }
}

async function removeOpsThreshold(raw) {
  const [category, testType] = String(raw).split('|');
  try {
    await opsPost({ action: 'threshold-remove', category, testType });
    opsSetMsg(els.opsThresholdMsg, t('admin.ops.saved', adminLang), true);
  } catch (err) {
    opsSetMsg(els.opsThresholdMsg, err.message, false);
  }
}

/* ---------------- ülke standartları ---------------- */

function renderCountries() {
  if (!els.countryList) return;
  if (els.countryCount) els.countryCount.textContent = String(COUNTRIES.length);
  els.countryList.innerHTML = COUNTRIES.map((country) => {
    const standards = country.standards
      .map((std) => {
        const level = t(
          std.level === 'full' ? 'admin.countries.full' : 'admin.countries.summary',
          adminLang
        );
        return `<li class="country-std${std.level === 'full' ? ' is-full' : ''}" title="${esc(level)}">${esc(std.id)}</li>`;
      })
      .join('');
    return `
      <article class="country-card">
        <header>
          <h3>${esc(countryName(country, adminLang))}</h3>
          <span class="country-freq">${esc(t('admin.countries.freq', adminLang, { freq: country.freq }))}</span>
        </header>
        <ul class="country-std-list">${standards}</ul>
        <p class="country-meta"><strong>${esc(t('admin.countries.certs', adminLang))}:</strong> ${esc(country.certs.join(' · '))}</p>
        <p class="country-note">${esc(country.note[adminLang] || country.note.tr)}</p>
        <p class="country-tags">${esc(country.tags.slice(0, 3).map((alias) => `@${alias}`).join(' · '))}</p>
      </article>`;
  }).join('');
}

/* ---------------- standart operasyon prosedürleri ---------------- */

async function loadSops() {
  if (state.mode === 'unit') return;
  els.sopMsg.className = 'msg';
  els.sopMsg.textContent = '';
  try {
    const data = await api('/api/admin/sops');
    state.sops = data.items || [];
    state.sopUnits = data.units || [];
    state.sopsLoaded = true;
    fillSopUnitOptions();
    renderSops();
  } catch (err) {
    els.sopMsg.className = 'msg is-bad';
    els.sopMsg.textContent = err.message;
  }
}

function sopUnitText(sop) {
  return sop.unitLabel || t('admin.sops.general', adminLang);
}

function fillSopUnitOptions() {
  const units = state.sopUnits.map((unit) => unit.label).filter(Boolean);
  const filterValue = els.sopUnitFilter.value;
  const editorValue = els.sopUnit.value;
  els.sopUnitFilter.innerHTML = [
    `<option value="">${esc(t('admin.sops.filter.all', adminLang))}</option>`,
    `<option value="__general">${esc(t('admin.sops.general', adminLang))}</option>`,
    ...units.map((label) => `<option value="${esc(label)}">${esc(label)}</option>`)
  ].join('');
  els.sopUnit.innerHTML = [
    `<option value="">${esc(t('admin.sops.general', adminLang))}</option>`,
    ...units.map((label) => `<option value="${esc(label)}">${esc(label)}</option>`)
  ].join('');
  els.sopUnitFilter.value = filterValue;
  els.sopUnit.value = editorValue;
}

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

function sopMatchesFilters(sop) {
  const unitFilter = els.sopUnitFilter.value;
  if (unitFilter === '__general' && sop.unitLabel) return false;
  if (unitFilter && unitFilter !== '__general' && sop.unitLabel !== unitFilter) return false;
  if (state.sopStat === 'published' && sop.status !== 'published') return false;
  if (state.sopStat === 'draft' && sop.status === 'published') return false;
  if (state.sopStat === 'unit' && !sop.unitLabel) return false;
  const needle = sopFold(els.sopSearch.value.trim());
  if (!needle) return true;
  return sopFold(
    [sop.code, sop.title, sop.summary, sop.unitLabel, (sop.tags || []).join(' ')].join(' ')
  ).includes(needle);
}

function setSopStat(kind) {
  state.sopStat =
    kind === 'total' || state.sopStat === kind ? '' : kind;
  renderSops();
}

function renderSops() {
  const items = state.sops || [];
  const visible = items.filter(sopMatchesFilters);
  els.sopStatTotal.textContent = String(items.length);
  els.sopStatPublished.textContent = String(items.filter((sop) => sop.status === 'published').length);
  els.sopStatDraft.textContent = String(items.filter((sop) => sop.status !== 'published').length);
  els.sopStatUnits.textContent = String(new Set(items.map((sop) => sop.unitLabel || '')).size);
  els.sopCount.textContent = String(items.length);
  const active = markStatButtons(els.sopStats, '[data-sop-stat]', 'sopStat', state.sopStat);
  setStatBar(els.sopStats, active, visible.length, () => setSopStat(state.sopStat));
  els.sopBody.innerHTML = visible
    .map((sop) => {
      const published = sop.status === 'published';
      return `<tr>
        <td><code>${esc(sop.code)}</code></td>
        <td><strong>${esc(sop.title)}</strong>${
          sop.summary ? `<br><small>${esc(sop.summary)}</small>` : ''
        }</td>
        <td>${esc(sopUnitText(sop))}</td>
        <td>Rev. ${esc(sop.revision)}</td>
        <td>${sop.effectiveAt ? esc(fmtDate(sop.effectiveAt)) : '—'}</td>
        <td><span class="status-pill status-pill--${published ? 'active' : 'pending'}">${esc(
          t(published ? 'admin.sops.status.published' : 'admin.sops.status.draft', adminLang)
        )}</span></td>
        <td>${esc(fmtDate(sop.updatedAt))}</td>
        <td><div class="status-stack">
          <button class="btn btn--ghost btn--sm" type="button" data-sop-edit="${esc(sop.id)}">${esc(
            t('admin.train.edit', adminLang)
          )}</button>
          <button class="btn btn--danger btn--sm" type="button" data-sop-delete="${esc(sop.id)}">${esc(
            t('admin.sops.delete', adminLang)
          )}</button>
        </div></td>
      </tr>`;
    })
    .join('');
  els.sopEmpty.hidden = visible.length > 0;
}

function renderSopSteps(steps) {
  els.sopSteps.innerHTML = steps
    .map(
      (step, index) => `<div class="sop-step" data-sop-step>
        <div class="sop-step__head">
          <span class="sop-step__index">${index + 1}</span>
          <button class="btn btn--ghost btn--sm" type="button" data-sop-step-remove data-i18n="admin.sops.form.removeStep">Adımı kaldır</button>
        </div>
        <input class="sop-step__title" maxlength="140" value="${esc(step.title || '')}" placeholder="Adım başlığı" data-i18n-ph="admin.sops.form.stepTitle" />
        <textarea class="sop-step__text" rows="2" maxlength="2000" placeholder="Adım açıklaması" data-i18n-ph="admin.sops.form.stepText">${esc(step.text || '')}</textarea>
        <input class="sop-step__warning" maxlength="400" value="${esc(step.warning || '')}" placeholder="Uyarı" data-i18n-ph="admin.sops.form.stepWarning" />
      </div>`
    )
    .join('');
  applyI18n(adminLang, els.sopSteps);
}

function collectSopSteps() {
  return $$('[data-sop-step]', els.sopSteps)
    .map((row) => ({
      title: $('.sop-step__title', row).value.trim(),
      text: $('.sop-step__text', row).value.trim(),
      warning: $('.sop-step__warning', row).value.trim()
    }))
    .filter((step) => step.title || step.text);
}

function openSopEditor(id, { scroll = true } = {}) {
  const sop = id ? state.sops.find((item) => item.id === id) : null;
  els.sopEditor.hidden = false;
  els.sopEditorTitle.textContent = t(
    sop ? 'admin.sops.form.editTitle' : 'admin.sops.form.newTitle',
    adminLang
  );
  els.sopId.value = sop?.id || '';
  els.sopTitle.value = sop?.title || '';
  els.sopUnit.value = sop?.unitLabel || '';
  els.sopCode.value = sop?.code || '';
  els.sopRevision.value = sop?.revision || '01';
  els.sopEffective.value = sop?.effectiveAt
    ? new Date(sop.effectiveAt * 1000).toISOString().slice(0, 10)
    : '';
  els.sopTags.value = (sop?.tags || []).join(', ');
  els.sopSummary.value = sop?.summary || '';
  els.sopNotes.value = sop?.notes || '';
  els.sopStatus.value = sop?.status || 'draft';
  renderSopSteps(sop?.steps?.length ? sop.steps : [{ title: '', text: '', warning: '' }]);
  els.sopFormMsg.className = 'msg';
  els.sopFormMsg.textContent = '';
  if (scroll) els.sopEditor.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function closeSopEditor() {
  els.sopEditor.hidden = true;
  els.sopForm.reset();
  els.sopId.value = '';
  els.sopFormMsg.className = 'msg';
  els.sopFormMsg.textContent = '';
}

async function saveSop(event) {
  event.preventDefault();
  const title = els.sopTitle.value.trim();
  if (title.length < 3) {
    els.sopFormMsg.className = 'msg is-bad';
    els.sopFormMsg.textContent = t('admin.sops.form.titleRequired', adminLang);
    return;
  }
  const effective = els.sopEffective.value;
  const payload = {
    title,
    unitLabel: els.sopUnit.value,
    code: els.sopCode.value.trim(),
    revision: els.sopRevision.value.trim() || '01',
    effectiveAt: effective ? Math.floor(new Date(`${effective}T00:00:00`).getTime() / 1000) : 0,
    tags: els.sopTags.value.trim(),
    summary: els.sopSummary.value.trim(),
    steps: collectSopSteps(),
    notes: els.sopNotes.value.trim(),
    status: els.sopStatus.value
  };
  const id = els.sopId.value;
  els.sopFormMsg.className = 'msg';
  els.sopFormMsg.textContent = t('admin.sops.form.saving', adminLang);
  try {
    await api(id ? `/api/admin/sops/${encodeURIComponent(id)}` : '/api/admin/sops', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    await loadSops();
    closeSopEditor();
    toast(t('admin.sops.saved', adminLang));
  } catch (err) {
    els.sopFormMsg.className = 'msg is-bad';
    els.sopFormMsg.textContent = err.message;
  }
}

async function deleteSop(id) {
  const sop = state.sops.find((item) => item.id === id);
  if (!sop) return;
  const message = t('admin.sops.confirmDelete', adminLang, {
    code: sop.code,
    title: sop.title
  });
  if (!window.confirm(message)) return;
  try {
    await api(`/api/admin/sops/${encodeURIComponent(id)}`, { method: 'DELETE' });
    await loadSops();
    toast(t('admin.sops.deleted', adminLang));
  } catch (err) {
    els.sopMsg.className = 'msg is-bad';
    els.sopMsg.textContent = err.message;
  }
}

/* ---------------- birimler ---------------- */

async function loadDepartmentCatalog() {
  try {
    const data = await api('/api/units');
    applyDepartmentCatalog((data.units || []).map((unit) => unit.label));
  } catch {
    // Liste alınamazsa i18n.js içindeki varsayılan birimler korunur.
  }
}

function applyDepartmentCatalog(labels) {
  const list = labels.map((label) => String(label || '').trim()).filter(Boolean);
  if (!list.length) return;
  setDepartments(list);
  refreshDepartmentSelects();
}

function refreshDepartmentSelects() {
  if (els.mDept) {
    const dept = els.mDept.value;
    renderDeptOptions(els.mDept, { lang: adminLang });
    if (dept) els.mDept.value = dept;
  }
  if (els.calDepartment) {
    renderCalibrationDepartmentOptions(els.calDepartment, els.calDepartment.value);
  }
  if (els.calFormDepartment) {
    renderCalibrationDepartmentOptions(els.calFormDepartment, els.calFormDepartment.value);
  }
  if (els.fmeaDepartment) {
    renderFmeaDepartments(els.fmeaDepartment, els.fmeaDepartment.value);
  }
  if (els.fmeaFormDepartment) {
    renderFmeaDepartments(els.fmeaFormDepartment, els.fmeaFormDepartment.value);
  }
  if (els.tDept) fillTrainingTargets();
}

async function loadUnits() {
  if (state.mode === 'unit') return;
  els.deptMsg.className = 'msg';
  els.deptMsg.textContent = '';
  try {
    const data = await api('/api/admin/units');
    state.units = data.items || [];
    applyDepartmentCatalog(state.units.map((unit) => unit.label));
    renderUnits();
  } catch (err) {
    els.deptMsg.className = 'msg is-bad';
    els.deptMsg.textContent = err.message;
  }
}

function unitMatchesFilters(unit) {
  if (state.deptStat === 'staffed' && !unit.staffCount) return false;
  if (state.deptStat === 'empty' && unit.staffCount) return false;
  const needle = sopFold(els.deptSearch.value.trim());
  if (!needle) return true;
  return sopFold(`${unit.label} ${deptLabel(unit.label, adminLang)}`).includes(needle);
}

function setDeptStat(kind) {
  state.deptStat = kind === 'total' || state.deptStat === kind ? '' : kind;
  renderUnits();
}

function renderUnits() {
  const items = state.units || [];
  const visible = items.filter(unitMatchesFilters);
  els.deptStatTotal.textContent = String(items.length);
  els.deptStatStaffed.textContent = String(items.filter((unit) => unit.staffCount).length);
  els.deptStatEmpty.textContent = String(items.filter((unit) => !unit.staffCount).length);
  els.deptCount.textContent = String(items.length);
  const active = markStatButtons(els.deptStats, '[data-dept-stat]', 'deptStat', state.deptStat);
  setStatBar(els.deptStats, active, visible.length, () => setDeptStat(state.deptStat));
  els.deptBody.innerHTML = visible
    .map((unit) => {
      const locked = unit.staffCount > 0 || unit.sopCount > 0;
      const reason = unit.staffCount
        ? t('admin.units.lockedStaff', adminLang, { count: unit.staffCount })
        : t('admin.units.lockedSop', adminLang, { count: unit.sopCount });
      return `<tr>
        <td><strong>${esc(deptLabel(unit.label, adminLang))}</strong></td>
        <td>${unit.staffCount}</td>
        <td>${unit.sopCount}</td>
        <td><button class="btn btn--danger btn--sm" type="button" data-dept-remove="${esc(unit.key)}"${
          locked ? ` disabled title="${esc(reason)}"` : ''
        }>${esc(t('admin.units.remove', adminLang))}</button></td>
      </tr>`;
    })
    .join('');
  els.deptEmpty.hidden = visible.length > 0;
}

async function addUnit(event) {
  event.preventDefault();
  const label = els.deptLabel.value.trim();
  if (label.length < 2) {
    els.deptMsg.className = 'msg is-bad';
    els.deptMsg.textContent = t('admin.units.form.required', adminLang);
    return;
  }
  els.deptMsg.className = 'msg';
  els.deptMsg.textContent = t('admin.units.form.saving', adminLang);
  try {
    await api('/api/admin/units', {
      method: 'POST',
      body: JSON.stringify({ label })
    });
    els.deptForm.reset();
    await loadUnits();
    toast(t('admin.units.added', adminLang, { label }));
  } catch (err) {
    els.deptMsg.className = 'msg is-bad';
    els.deptMsg.textContent = err.message;
  }
}

async function removeUnit(key) {
  const unit = state.units.find((item) => item.key === key);
  if (!unit) return;
  const message = t('admin.units.confirmRemove', adminLang, {
    label: deptLabel(unit.label, adminLang)
  });
  if (!window.confirm(message)) return;
  try {
    await api(`/api/admin/units/${encodeURIComponent(key)}`, { method: 'DELETE' });
    await loadUnits();
    toast(t('admin.units.removed', adminLang, { label: deptLabel(unit.label, adminLang) }));
  } catch (err) {
    els.deptMsg.className = 'msg is-bad';
    els.deptMsg.textContent = err.message;
  }
}

/* ---------------- sektörden haberler ---------------- */

const NEWS_CATEGORY_KEYS = ['sector', 'technology', 'standards', 'market'];

function newsCategoryText(category) {
  const key = NEWS_CATEGORY_KEYS.includes(category) ? category : 'sector';
  return t(`admin.news.cat.${key}`, adminLang);
}

function fillNewsCategoryOptions() {
  const filterValue = els.newsCategoryFilter.value;
  const editorValue = els.newsCategory.value;
  const feedValue = els.newsFeedCategory.value;
  const options = NEWS_CATEGORY_KEYS.map(
    (key) => `<option value="${key}">${esc(newsCategoryText(key))}</option>`
  ).join('');
  els.newsCategoryFilter.innerHTML = `<option value="">${esc(
    t('admin.news.filter.all', adminLang)
  )}</option>${options}`;
  els.newsCategory.innerHTML = options;
  els.newsFeedCategory.innerHTML = options;
  els.newsCategoryFilter.value = filterValue;
  els.newsCategory.value = editorValue || 'sector';
  els.newsFeedCategory.value = feedValue || 'sector';
}

async function loadNewsAdmin() {
  if (state.mode === 'unit') return;
  els.newsMsg.className = 'msg';
  els.newsMsg.textContent = '';
  try {
    const data = await api('/api/admin/news');
    state.news = data.items || [];
    state.newsFeeds = data.feeds || [];
    state.newsLoaded = true;
    fillNewsCategoryOptions();
    renderNewsAdmin();
    renderNewsFeeds();
  } catch (err) {
    els.newsMsg.className = 'msg is-bad';
    els.newsMsg.textContent = err.message;
  }
}

function newsMatchesFilters(item) {
  const category = els.newsCategoryFilter.value;
  if (category && item.category !== category) return false;
  if (state.newsStat === 'published' && item.status !== 'published') return false;
  if (state.newsStat === 'draft' && item.status === 'published') return false;
  const needle = sopFold(els.newsSearch.value.trim());
  if (!needle) return true;
  return sopFold(
    [item.title, item.summary, item.source, (item.tags || []).join(' ')].join(' ')
  ).includes(needle);
}

function setNewsStat(kind) {
  state.newsStat =
    kind === 'total' || state.newsStat === kind ? '' : kind;
  renderNewsAdmin();
}

function renderNewsAdmin() {
  const items = state.news || [];
  const visible = items.filter(newsMatchesFilters);
  els.newsStatTotal.textContent = String(items.length);
  els.newsStatPublished.textContent = String(
    items.filter((item) => item.status === 'published').length
  );
  els.newsStatDraft.textContent = String(
    items.filter((item) => item.status !== 'published').length
  );
  els.newsStatFeeds.textContent = String((state.newsFeeds || []).length);
  els.newsCount.textContent = String(items.length);
  const active = markStatButtons(els.newsStats, '[data-news-stat]', 'newsStat', state.newsStat);
  setStatBar(els.newsStats, active, visible.length, () => setNewsStat(state.newsStat));
  els.newsBody.innerHTML = visible
    .map((item) => {
      const published = item.status === 'published';
      const link = item.url
        ? ` · <a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${esc(
            t('admin.news.open', adminLang)
          )}</a>`
        : '';
      return `<tr>
        <td><strong>${esc(item.title)}</strong><br><small>${esc(
          item.source
        )}${link}</small></td>
        <td>${esc(newsCategoryText(item.category))}</td>
        <td>${item.publishedAt ? esc(fmtDate(item.publishedAt)) : '—'}</td>
        <td><span class="status-pill status-pill--${published ? 'active' : 'pending'}">${esc(
          t(
            published ? 'admin.news.status.published' : 'admin.news.status.draft',
            adminLang
          )
        )}</span></td>
        <td><div class="status-stack">
          <button class="btn btn--ghost btn--sm" type="button" data-news-edit="${esc(
            item.id
          )}">${esc(t('admin.train.edit', adminLang))}</button>
          <button class="btn btn--ghost btn--sm" type="button" data-news-toggle="${esc(
            item.id
          )}">${esc(
            t(published ? 'admin.news.unpublish' : 'admin.news.publish', adminLang)
          )}</button>
          <button class="btn btn--danger btn--sm" type="button" data-news-delete="${esc(
            item.id
          )}">${esc(t('admin.news.delete', adminLang))}</button>
        </div></td>
      </tr>`;
    })
    .join('');
  els.newsEmpty.hidden = visible.length > 0;
}

function renderNewsFeeds() {
  const feeds = state.newsFeeds || [];
  els.newsFeedBody.innerHTML = feeds
    .map((feed) => {
      const status = feed.lastStatus
        ? `<br><small title="${esc(feed.lastStatus)}">${esc(
            feed.lastStatus.length > 60
              ? `${feed.lastStatus.slice(0, 60)}…`
              : feed.lastStatus
          )}</small>`
        : '';
      return `<tr>
        <td><strong>${esc(feed.label)}</strong>${
          feed.enabled ? '' : ` <span class="status-pill status-pill--blocked">${esc(
            t('admin.news.feeds.disabled', adminLang)
          )}</span>`
        }<br><small>${esc(feed.url)}</small></td>
        <td>${esc(newsCategoryText(feed.category))}</td>
        <td>${feed.lastFetchedAt ? esc(fmtDate(feed.lastFetchedAt)) : '—'}${status}</td>
        <td>${esc(String(feed.lastCount || 0))}</td>
        <td><div class="status-stack">
          <button class="btn btn--ghost btn--sm" type="button" data-feed-edit="${esc(
            feed.id
          )}">${esc(t('admin.train.edit', adminLang))}</button>
          <button class="btn btn--danger btn--sm" type="button" data-feed-delete="${esc(
            feed.id
          )}">${esc(t('admin.news.feeds.delete', adminLang))}</button>
        </div></td>
      </tr>`;
    })
    .join('');
  els.newsFeedEmpty.hidden = feeds.length > 0;
}

function openNewsEditor(id) {
  const item = id ? state.news.find((row) => row.id === id) : null;
  els.newsEditor.hidden = false;
  els.newsEditorTitle.textContent = t(
    item ? 'admin.news.form.editTitle' : 'admin.news.form.newTitle',
    adminLang
  );
  els.newsId.value = item?.id || '';
  els.newsTitle.value = item?.title || '';
  els.newsSource.value = item?.source || '';
  els.newsUrl.value = item?.url || '';
  els.newsCategory.value = item?.category || 'sector';
  els.newsPublished.value = dateValue(item?.publishedAt || Date.now() / 1000);
  els.newsStatus.value = item?.status || 'draft';
  els.newsTags.value = (item?.tags || []).join(', ');
  els.newsSummary.value = item?.summary || '';
  els.newsFormMsg.className = 'msg';
  els.newsFormMsg.textContent = '';
  els.newsEditor.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function closeNewsEditor() {
  els.newsEditor.hidden = true;
  els.newsForm.reset();
  els.newsId.value = '';
  els.newsFormMsg.className = 'msg';
  els.newsFormMsg.textContent = '';
}

function newsPayload(status) {
  const published = els.newsPublished.value;
  return {
    title: els.newsTitle.value.trim(),
    source: els.newsSource.value.trim(),
    url: els.newsUrl.value.trim(),
    category: els.newsCategory.value,
    publishedAt: published
      ? Math.floor(new Date(`${published}T00:00:00`).getTime() / 1000)
      : 0,
    tags: els.newsTags.value.trim(),
    summary: els.newsSummary.value.trim(),
    status
  };
}

async function saveNews(event) {
  event.preventDefault();
  if (els.newsTitle.value.trim().length < 3) {
    els.newsFormMsg.className = 'msg is-bad';
    els.newsFormMsg.textContent = t('admin.news.form.titleRequired', adminLang);
    return;
  }
  const id = els.newsId.value;
  els.newsFormMsg.className = 'msg';
  els.newsFormMsg.textContent = t('admin.news.form.saving', adminLang);
  try {
    await api(id ? `/api/admin/news/${encodeURIComponent(id)}` : '/api/admin/news', {
      method: 'POST',
      body: JSON.stringify(newsPayload(els.newsStatus.value))
    });
    await loadNewsAdmin();
    closeNewsEditor();
    toast(t('admin.news.saved', adminLang));
  } catch (err) {
    els.newsFormMsg.className = 'msg is-bad';
    els.newsFormMsg.textContent = err.message;
  }
}

async function toggleNewsPublish(id) {
  const item = state.news.find((row) => row.id === id);
  if (!item) return;
  const status = item.status === 'published' ? 'draft' : 'published';
  try {
    await api(`/api/admin/news/${encodeURIComponent(id)}`, {
      method: 'POST',
      body: JSON.stringify({
        title: item.title,
        source: item.source,
        url: item.url,
        category: item.category,
        publishedAt: item.publishedAt,
        tags: (item.tags || []).join(', '),
        summary: item.summary,
        status
      })
    });
    await loadNewsAdmin();
    toast(
      t(
        status === 'published' ? 'admin.news.publishedMsg' : 'admin.news.unpublishedMsg',
        adminLang
      )
    );
  } catch (err) {
    els.newsMsg.className = 'msg is-bad';
    els.newsMsg.textContent = err.message;
  }
}

async function deleteNews(id) {
  const item = state.news.find((row) => row.id === id);
  if (!item) return;
  if (!window.confirm(t('admin.news.confirmDelete', adminLang, { title: item.title }))) {
    return;
  }
  try {
    await api(`/api/admin/news/${encodeURIComponent(id)}`, { method: 'DELETE' });
    await loadNewsAdmin();
    toast(t('admin.news.deleted', adminLang));
  } catch (err) {
    els.newsMsg.className = 'msg is-bad';
    els.newsMsg.textContent = err.message;
  }
}

function openNewsFeedEditor(id) {
  const feed = id ? state.newsFeeds.find((row) => row.id === id) : null;
  els.newsFeedEditor.hidden = false;
  els.newsFeedId.value = feed?.id || '';
  els.newsFeedLabel.value = feed?.label || '';
  els.newsFeedUrl.value = feed?.url || '';
  els.newsFeedCategory.value = feed?.category || 'sector';
  els.newsFeedEnabled.checked = feed ? Boolean(feed.enabled) : true;
  els.newsFeedMsg.className = 'msg';
  els.newsFeedMsg.textContent = '';
  els.newsFeedEditor.scrollIntoView({ behavior: 'smooth', block: 'start' });
  els.newsFeedLabel.focus();
}

function closeNewsFeedEditor() {
  els.newsFeedEditor.hidden = true;
  els.newsFeedForm.reset();
  els.newsFeedId.value = '';
  els.newsFeedMsg.className = 'msg';
  els.newsFeedMsg.textContent = '';
}

async function saveNewsFeed(event) {
  event.preventDefault();
  if (els.newsFeedLabel.value.trim().length < 2) {
    els.newsFeedMsg.className = 'msg is-bad';
    els.newsFeedMsg.textContent = t('admin.news.feeds.form.labelRequired', adminLang);
    return;
  }
  const id = els.newsFeedId.value;
  els.newsFeedMsg.className = 'msg';
  els.newsFeedMsg.textContent = t('admin.news.form.saving', adminLang);
  try {
    await api(
      id ? `/api/admin/news/feeds/${encodeURIComponent(id)}` : '/api/admin/news/feeds',
      {
        method: 'POST',
        body: JSON.stringify({
          label: els.newsFeedLabel.value.trim(),
          url: els.newsFeedUrl.value.trim(),
          category: els.newsFeedCategory.value,
          enabled: els.newsFeedEnabled.checked
        })
      }
    );
    await loadNewsAdmin();
    closeNewsFeedEditor();
    toast(t('admin.news.feeds.saved', adminLang));
  } catch (err) {
    els.newsFeedMsg.className = 'msg is-bad';
    els.newsFeedMsg.textContent = err.message;
  }
}

async function deleteNewsFeed(id) {
  const feed = state.newsFeeds.find((row) => row.id === id);
  if (!feed) return;
  if (
    !window.confirm(t('admin.news.feeds.confirmDelete', adminLang, { label: feed.label }))
  ) {
    return;
  }
  try {
    await api(`/api/admin/news/feeds/${encodeURIComponent(id)}`, { method: 'DELETE' });
    await loadNewsAdmin();
    toast(t('admin.news.feeds.deleted', adminLang));
  } catch (err) {
    els.newsMsg.className = 'msg is-bad';
    els.newsMsg.textContent = err.message;
  }
}

async function fetchNewsNow() {
  const label = els.newsFetch.textContent;
  els.newsFetch.disabled = true;
  els.newsFetch.textContent = t('admin.news.fetching', adminLang);
  try {
    const result = await api('/api/admin/news/fetch', { method: 'POST', body: '{}' });
    await loadNewsAdmin();
    toast(t('admin.news.fetchDone', adminLang, { count: result.added || 0 }));
  } catch (err) {
    els.newsMsg.className = 'msg is-bad';
    els.newsMsg.textContent = err.message;
  } finally {
    els.newsFetch.disabled = false;
    els.newsFetch.textContent = label;
  }
}

/* ---------------- satış fırsatları ---------------- */

const SALES_STAGES = ['new', 'contacted', 'quote', 'won', 'lost'];
const SALES_CHANNELS = ['tender', 'listing', 'web', 'referral'];

function salesStageText(stage) {
  return t(`admin.sales.stage.${SALES_STAGES.includes(stage) ? stage : 'new'}`, adminLang);
}

function salesChannelText(channel) {
  return t(
    `admin.sales.channel.${SALES_CHANNELS.includes(channel) ? channel : 'web'}`,
    adminLang
  );
}

function salesPersonDepartment(department) {
  const fold = sopFold(department);
  return fold.includes('satis') || fold.includes('pazarlama') || fold.includes('sales');
}

function salesTeam() {
  const staff = state.salesStaff || [];
  const sales = staff.filter((person) => salesPersonDepartment(person.department));
  return sales.length ? sales : staff;
}

function fillSalesOwnerFields() {
  const team = salesTeam();
  const noneLabel = esc(t('admin.sales.form.ownerNone', adminLang));
  const allLabel = esc(t('admin.sales.filter.all', adminLang));
  const options = team
    .map((person) => `<option value="${esc(person.id)}">${esc(person.name)}</option>`)
    .join('');
  const legacy = els.salesOwner.dataset.legacy || '';
  const legacyOption = legacy
    ? `<option value="__legacy">${esc(legacy)}</option>`
    : '';
  const editorValue = els.salesOwner.value;
  const filterValue = els.salesOwnerFilter.value;
  els.salesOwner.innerHTML = `<option value="">${noneLabel}</option>${options}${legacyOption}`;
  els.salesOwnerFilter.innerHTML =
    `<option value="">${allLabel}</option><option value="none">${noneLabel}</option>${options}`;
  els.salesOwner.value = editorValue;
  els.salesOwnerFilter.value = filterValue;
}

function fillSalesOptions() {
  const stageFilter = els.salesStageFilter.value;
  const channelFilter = els.salesChannelFilter.value;
  const editorStage = els.salesStage.value;
  const editorChannel = els.salesChannel.value;
  const stageOptions = SALES_STAGES.map(
    (stage) => `<option value="${stage}">${esc(salesStageText(stage))}</option>`
  ).join('');
  const channelOptions = SALES_CHANNELS.map(
    (channel) => `<option value="${channel}">${esc(salesChannelText(channel))}</option>`
  ).join('');
  const allLabel = esc(t('admin.sales.filter.all', adminLang));
  els.salesStageFilter.innerHTML = `<option value="">${allLabel}</option>${stageOptions}`;
  els.salesChannelFilter.innerHTML = `<option value="">${allLabel}</option>${channelOptions}`;
  els.salesStage.innerHTML = stageOptions;
  els.salesChannel.innerHTML = channelOptions;
  fillSalesOwnerFields();
  els.salesStageFilter.value = stageFilter;
  els.salesChannelFilter.value = channelFilter;
  els.salesStage.value = editorStage || 'new';
  els.salesChannel.value = editorChannel || 'web';
}

async function loadSalesAdmin() {
  if (state.mode === 'unit') return;
  els.salesMsg.className = 'msg';
  els.salesMsg.textContent = '';
  try {
    const data = await api('/api/admin/sales-leads');
    state.sales = data.items || [];
    try {
      state.salesStaff = (await api('/api/admin/staff')).staff || [];
    } catch {
      state.salesStaff = [];
    }
    state.salesLoaded = true;
    fillSalesOptions();
    renderSalesAdmin();
  } catch (err) {
    els.salesMsg.className = 'msg is-bad';
    els.salesMsg.textContent = err.message;
  }
}

function salesMatchesFilters(item) {
  if (els.salesStageFilter.value && item.stage !== els.salesStageFilter.value) return false;
  if (els.salesChannelFilter.value && item.channel !== els.salesChannelFilter.value) {
    return false;
  }
  const owner = els.salesOwnerFilter.value;
  if (owner === 'none' && (item.ownerId || item.owner)) return false;
  if (owner && owner !== 'none' && item.ownerId !== owner) return false;
  if (state.salesStat === 'active' && !['new', 'contacted', 'quote'].includes(item.stage)) {
    return false;
  }
  if (state.salesStat === 'won' && item.stage !== 'won') return false;
  if (state.salesStat === 'lost' && item.stage !== 'lost') return false;
  const needle = sopFold(els.salesSearch.value.trim());
  if (!needle) return true;
  return sopFold(
    [
      item.company,
      item.contact,
      item.role,
      item.email,
      item.phone,
      item.owner,
      item.location,
      item.productType,
      item.power,
      item.notes
    ].join(' ')
  ).includes(needle);
}

function setSalesStat(kind) {
  const clearing = kind === 'total' || state.salesStat === kind;
  state.salesStat = clearing ? '' : kind;
  if (!clearing) els.salesStageFilter.value = '';
  renderSalesAdmin();
}

function renderSalesAdmin() {
  const items = state.sales || [];
  const visible = items.filter(salesMatchesFilters);
  els.salesStatTotal.textContent = String(items.length);
  els.salesStatActive.textContent = String(
    items.filter((item) => ['new', 'contacted', 'quote'].includes(item.stage)).length
  );
  els.salesStatWon.textContent = String(
    items.filter((item) => item.stage === 'won').length
  );
  els.salesStatLost.textContent = String(
    items.filter((item) => item.stage === 'lost').length
  );
  els.salesCount.textContent = String(
    items.filter((item) => ['new', 'contacted', 'quote'].includes(item.stage)).length
  );
  const active = markStatButtons(els.salesStats, '[data-sales-stat]', 'salesStat', state.salesStat);
  setStatBar(els.salesStats, active, visible.length, () => setSalesStat(state.salesStat));
  els.salesBody.innerHTML = visible
    .map((item) => {
      const contact = [item.contact, item.role].filter(Boolean).join(' · ');
      const link = item.url
        ? ` · <a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${esc(
            t('admin.sales.open', adminLang)
          )}</a>`
        : '';
      const product = [item.productType, item.power]
        .filter(Boolean)
        .join(' · ');
      const quantity = item.quantity ? ` · ${item.quantity}×` : '';
      const stageOptions = SALES_STAGES.map(
        (stage) =>
          `<option value="${stage}"${
            stage === item.stage ? ' selected' : ''
          }>${esc(salesStageText(stage))}</option>`
      ).join('');
      return `<tr>
        <td><strong>${esc(item.company)}</strong>${
          contact ? `<br><small>${esc(contact)}</small>` : ''
        }${link}</td>
        <td>${esc(salesChannelText(item.channel))}</td>
        <td>${product ? esc(product) : '—'}${esc(quantity)}</td>
        <td>${item.location ? esc(item.location) : '—'}</td>
        <td>${item.deadline ? esc(fmtDate(item.deadline)) : '—'}</td>
        <td><select class="status-select" data-sales-stage="${esc(
          item.id
        )}" aria-label="${esc(t('admin.sales.col.stage', adminLang))}">${stageOptions}</select></td>
        <td>${item.owner ? esc(item.owner) : '—'}</td>
        <td>${esc(fmtDate(item.updatedAt))}</td>
        <td><div class="status-stack">
          <button class="btn btn--ghost btn--sm" type="button" data-sales-edit="${esc(
            item.id
          )}">${esc(t('admin.train.edit', adminLang))}</button>
          <button class="btn btn--danger btn--sm" type="button" data-sales-delete="${esc(
            item.id
          )}">${esc(t('admin.sales.delete', adminLang))}</button>
        </div></td>
      </tr>`;
    })
    .join('');
  els.salesEmpty.hidden = visible.length > 0;
}

function openSalesEditor(id) {
  const item = id ? state.sales.find((row) => row.id === id) : null;
  els.salesEditor.hidden = false;
  els.salesEditorTitle.textContent = t(
    item ? 'admin.sales.form.editTitle' : 'admin.sales.form.newTitle',
    adminLang
  );
  els.salesId.value = item?.id || '';
  els.salesCompany.value = item?.company || '';
  els.salesContact.value = item?.contact || '';
  els.salesRole.value = item?.role || '';
  els.salesEmail.value = item?.email || '';
  els.salesPhone.value = item?.phone || '';
  els.salesUrl.value = item?.url || '';
  els.salesChannel.value = item?.channel || 'web';
  els.salesStage.value = item?.stage || 'new';
  els.salesOwner.dataset.legacy =
    item && !item.ownerId && item.owner ? item.owner : '';
  fillSalesOwnerFields();
  els.salesOwner.value = item?.ownerId || (item?.owner ? '__legacy' : '');
  els.salesProductType.value = item?.productType || '';
  els.salesPower.value = item?.power || '';
  els.salesQuantity.value = item?.quantity ? String(item.quantity) : '';
  els.salesLocation.value = item?.location || '';
  els.salesDeadline.value = item?.deadline ? dateValue(item.deadline) : '';
  els.salesNotes.value = item?.notes || '';
  els.salesFormMsg.className = 'msg';
  els.salesFormMsg.textContent = '';
  els.salesEditor.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function closeSalesEditor() {
  els.salesEditor.hidden = true;
  els.salesForm.reset();
  els.salesId.value = '';
  delete els.salesOwner.dataset.legacy;
  els.salesFormMsg.className = 'msg';
  els.salesFormMsg.textContent = '';
}

function salesPayload(stage) {
  const deadline = els.salesDeadline.value;
  const ownerChoice = els.salesOwner.value;
  const keepLegacyOwner = ownerChoice === '__legacy';
  return {
    company: els.salesCompany.value.trim(),
    contact: els.salesContact.value.trim(),
    role: els.salesRole.value.trim(),
    email: els.salesEmail.value.trim(),
    phone: els.salesPhone.value.trim(),
    channel: els.salesChannel.value,
    url: els.salesUrl.value.trim(),
    productType: els.salesProductType.value.trim(),
    power: els.salesPower.value.trim(),
    quantity: Number(els.salesQuantity.value) || 0,
    location: els.salesLocation.value.trim(),
    deadline: deadline
      ? Math.floor(new Date(`${deadline}T00:00:00`).getTime() / 1000)
      : 0,
    stage,
    owner: keepLegacyOwner ? els.salesOwner.dataset.legacy || '' : '',
    ownerId: ownerChoice && !keepLegacyOwner ? ownerChoice : '',
    notes: els.salesNotes.value.trim()
  };
}

async function saveSales(event) {
  event.preventDefault();
  if (els.salesCompany.value.trim().length < 2) {
    els.salesFormMsg.className = 'msg is-bad';
    els.salesFormMsg.textContent = t('admin.sales.form.companyRequired', adminLang);
    return;
  }
  const id = els.salesId.value;
  els.salesFormMsg.className = 'msg';
  els.salesFormMsg.textContent = t('admin.sales.form.saving', adminLang);
  try {
    await api(
      id ? `/api/admin/sales-leads/${encodeURIComponent(id)}` : '/api/admin/sales-leads',
      { method: 'POST', body: JSON.stringify(salesPayload(els.salesStage.value)) }
    );
    await loadSalesAdmin();
    closeSalesEditor();
    toast(t('admin.sales.saved', adminLang));
  } catch (err) {
    els.salesFormMsg.className = 'msg is-bad';
    els.salesFormMsg.textContent = err.message;
  }
}

async function updateSalesStage(id, select) {
  const item = state.sales.find((row) => row.id === id);
  if (!item) return;
  if (select.value === item.stage) return;
  try {
    await api(`/api/admin/sales-leads/${encodeURIComponent(id)}`, {
      method: 'POST',
      body: JSON.stringify({
        company: item.company,
        contact: item.contact,
        role: item.role,
        email: item.email,
        phone: item.phone,
        channel: item.channel,
        url: item.url,
        productType: item.productType,
        power: item.power,
        quantity: item.quantity,
        location: item.location,
        deadline: item.deadline,
        stage: select.value,
        owner: item.owner,
        ownerId: item.ownerId || '',
        notes: item.notes
      })
    });
    await loadSalesAdmin();
    toast(t('admin.sales.stageUpdated', adminLang));
  } catch (err) {
    els.salesMsg.className = 'msg is-bad';
    els.salesMsg.textContent = err.message;
    select.value = item.stage;
  }
}

async function deleteSales(id) {
  const item = state.sales.find((row) => row.id === id);
  if (!item) return;
  if (!window.confirm(t('admin.sales.confirmDelete', adminLang, { company: item.company }))) {
    return;
  }
  try {
    await api(`/api/admin/sales-leads/${encodeURIComponent(id)}`, { method: 'DELETE' });
    await loadSalesAdmin();
    toast(t('admin.sales.deleted', adminLang));
  } catch (err) {
    els.salesMsg.className = 'msg is-bad';
    els.salesMsg.textContent = err.message;
  }
}

/* ---------------- teklifler ---------------- */

const QUOTE_STATUSES = ['draft', 'pending', 'approved', 'rejected', 'sent', 'won', 'lost'];
const QUOTE_CATEGORIES = ['material', 'labor', 'external', 'other'];
const QUOTE_ACCESSORIES = [
  'tempGauge',
  'subassemblyTemp',
  'pressureRelief',
  'skid'
];
const QUOTE_TECH_FIELDS = [
  ['productType', 'admin.quotes.form.productType'],
  ['bodyType', 'admin.quotes.form.bodyType'],
  ['subassemblyMaterial', 'admin.quotes.form.subassemblyMaterial'],
  ['inVoltage', 'admin.quotes.form.inVoltage'],
  ['outVoltage', 'admin.quotes.form.outVoltage'],
  ['connectionType', 'admin.quotes.form.connectionType'],
  ['frequency', 'admin.quotes.form.frequency'],
  ['impedance', 'admin.quotes.form.impedance'],
  ['tapRange', 'admin.quotes.form.tapRange'],
  ['cooling', 'admin.quotes.form.cooling'],
  ['altitude', 'admin.quotes.form.altitude'],
  ['ambient', 'admin.quotes.form.ambient'],
  ['standards', 'admin.quotes.form.standards'],
  ['enclosure', 'admin.quotes.form.enclosure']
];
const QUOTE_TERM_FIELDS = [
  ['validityDays', 'admin.quotes.form.validityDays'],
  ['deliveryWeeks', 'admin.quotes.form.deliveryWeeks'],
  ['warrantyMonths', 'admin.quotes.form.warrantyMonths'],
  ['paymentTerms', 'admin.quotes.form.paymentTerms'],
  ['incoterm', 'admin.quotes.form.incoterm'],
  ['bidBond', 'admin.quotes.form.bidBond'],
  ['notes', 'admin.quotes.form.notes']
];

function quoteStatusText(status) {
  return t(
    `admin.quotes.status.${QUOTE_STATUSES.includes(status) ? status : 'draft'}`,
    adminLang
  );
}

function quoteCategoryText(category) {
  return t(
    `admin.quotes.cat.${QUOTE_CATEGORIES.includes(category) ? category : 'other'}`,
    adminLang
  );
}

function quoteStatusTone(status) {
  if (status === 'approved' || status === 'won') return 'active';
  if (status === 'pending' || status === 'sent') return 'pending';
  if (status === 'rejected' || status === 'lost') return 'blocked';
  return 'muted';
}

function quoteMoney(value, currency) {
  const amount = Number(value) || 0;
  const unit = currency || state.quoteDraft?.currency || 'TRY';
  const formatted = new Intl.NumberFormat(localeFor(adminLang), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(amount);
  return `${formatted} ${unit}`;
}

function quoteCatalogLabel(entry) {
  if (!entry) return '';
  if (adminLang === 'en') return entry.labelEn || entry.labelTr;
  return entry.labelTr;
}

function newQuoteDraft() {
  return {
    id: '',
    code: '',
    revision: 1,
    status: 'draft',
    customerName: '',
    contact: '',
    email: '',
    phone: '',
    location: '',
    currency: 'TRY',
    quantity: 1,
    powerW: 0,
    overheadPct: 10,
    profitPct: 15,
    discountPct: 0,
    vatPct: 20,
    designNo: '',
    productSerial: '',
    payload: { accessories: [] },
    items: []
  };
}

function quoteComputeClient(draft) {
  const totals = { material: 0, labor: 0, external: 0, other: 0 };
  (draft.items || []).forEach((item) => {
    const category = QUOTE_CATEGORIES.includes(item.category) ? item.category : 'other';
    const amount = (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
    item.amount = Math.round(amount * 100) / 100;
    totals[category] += item.amount;
  });
  const round = (value) => Math.round(value * 100) / 100;
  const subtotal = round(totals.material + totals.labor + totals.external + totals.other);
  const overhead = round((subtotal * (Number(draft.overheadPct) || 0)) / 100);
  const cost = round(subtotal + overhead);
  const profit = round((cost * (Number(draft.profitPct) || 0)) / 100);
  const gross = round(cost + profit);
  const discount = round((gross * (Number(draft.discountPct) || 0)) / 100);
  const net = round(gross - discount);
  const vat = round((net * (Number(draft.vatPct) || 0)) / 100);
  const grand = round(net + vat);
  const quantity = Math.max(1, Number(draft.quantity) || 1);
  return {
    material: round(totals.material),
    labor: round(totals.labor),
    external: round(totals.external),
    other: round(totals.other),
    subtotal,
    overhead,
    cost,
    profit,
    gross,
    discount,
    net,
    vat,
    grand,
    unit: round(grand / quantity)
  };
}

function fillQuoteCatalogOptions() {
  const groups = QUOTE_CATEGORIES.map((category) => {
    const rows = state.quoteCatalog.filter((entry) => entry.category === category);
    if (!rows.length) return '';
    return `<optgroup label="${esc(quoteCategoryText(category))}">${rows
      .map(
        (entry) =>
          `<option value="${esc(entry.key)}">${esc(quoteCatalogLabel(entry))} (${esc(
            entry.unit
          )})</option>`
      )
      .join('')}</optgroup>`;
  }).join('');
  els.quoteItemPick.innerHTML =
    `<option value="">${esc(t('admin.quotes.form.catalogPlaceholder', adminLang))}</option>` +
    groups;
}

function fillQuoteStatusOptions() {
  const current = els.quoteStatusFilter.value;
  els.quoteStatusFilter.innerHTML =
    `<option value="">${esc(t('admin.quotes.filter.all', adminLang))}</option>` +
    QUOTE_STATUSES.map(
      (status) =>
        `<option value="${status}">${esc(quoteStatusText(status))}</option>`
    ).join('');
  els.quoteStatusFilter.value = current;
}

async function loadQuotes() {
  if (state.mode === 'unit') return;
  els.quoteMsg.className = 'msg';
  els.quoteMsg.textContent = '';
  try {
    const [list, catalog] = await Promise.all([
      api('/api/admin/quotes'),
      api('/api/admin/quote-catalog')
    ]);
    state.quotes = list.items || [];
    state.quoteCatalog = catalog.items || [];
    state.quoteLoaded = true;
    fillQuoteStatusOptions();
    fillQuoteCatalogOptions();
    renderQuotes();
  } catch (err) {
    els.quoteMsg.className = 'msg is-bad';
    els.quoteMsg.textContent = err.message;
  }
}

function quoteMatchesFilters(item) {
  if (els.quoteStatusFilter.value && item.status !== els.quoteStatusFilter.value) {
    return false;
  }
  if (state.quoteStat && state.quoteStat !== 'total' && item.status !== state.quoteStat) {
    return false;
  }
  const needle = sopFold(els.quoteSearch.value.trim());
  if (!needle) return true;
  return sopFold(
    [
      item.code,
      item.customerName,
      item.contact,
      item.location,
      item.designNo,
      item.productSerial,
      item.updatedBy
    ].join(' ')
  ).includes(needle);
}

function setQuoteStat(kind) {
  const clearing = kind === 'total' || state.quoteStat === kind;
  state.quoteStat = clearing ? '' : kind;
  if (!clearing) els.quoteStatusFilter.value = '';
  renderQuotes();
}

function renderQuotes() {
  const items = state.quotes || [];
  const visible = items.filter(quoteMatchesFilters);
  els.quoteStatTotal.textContent = String(items.length);
  els.quoteStatDraft.textContent = String(
    items.filter((item) => item.status === 'draft').length
  );
  els.quoteStatPending.textContent = String(
    items.filter((item) => item.status === 'pending').length
  );
  els.quoteStatWon.textContent = String(
    items.filter((item) => item.status === 'won').length
  );
  els.quoteCount.textContent = String(
    items.filter((item) => item.status === 'pending').length
  );
  const active = markStatButtons(
    els.quoteStats,
    '[data-quote-stat]',
    'quoteStat',
    state.quoteStat
  );
  setStatBar(els.quoteStats, active, visible.length, () =>
    setQuoteStat(state.quoteStat)
  );
  els.quoteBody.innerHTML = visible
    .map((item) => {
      const scope = [
        item.powerW ? `${item.powerW} W` : '',
        item.quantity ? `${item.quantity}×` : ''
      ]
        .filter(Boolean)
        .join(' · ');
      const sub = [item.contact, item.location].filter(Boolean).join(' · ');
      const deleteBtn =
        item.status === 'draft'
          ? `<button class="btn btn--danger btn--sm" type="button" data-quote-delete="${esc(
              item.id
            )}">${esc(t('admin.quotes.delete', adminLang))}</button>`
          : '';
      return `<tr>
        <td><strong>${esc(item.code)}</strong><br><small>rev ${item.revision}</small></td>
        <td>${esc(item.customerName)}${
          sub ? `<br><small>${esc(sub)}</small>` : ''
        }</td>
        <td>${scope ? esc(scope) : '—'}</td>
        <td><strong>${esc(quoteMoney(item.grandTotal, item.currency))}</strong></td>
        <td><span class="status-pill status-pill--${quoteStatusTone(
          item.status
        )}">${esc(quoteStatusText(item.status))}</span></td>
        <td>${esc(fmtDate(item.updatedAt))}</td>
        <td><div class="status-stack">
          <button class="btn btn--ghost btn--sm" type="button" data-quote-open="${esc(
            item.id
          )}">${esc(t('admin.quotes.open', adminLang))}</button>
          ${deleteBtn}
        </div></td>
      </tr>`;
    })
    .join('');
  els.quoteEmpty.hidden = visible.length > 0;
}

function quoteEditable(draft) {
  return Boolean(draft) && ['draft', 'rejected'].includes(draft.status);
}

function fillQuoteForm() {
  const draft = state.quoteDraft || newQuoteDraft();
  state.quoteDraft = draft;
  if (!Array.isArray(draft.items)) draft.items = [];
  if (!draft.payload || typeof draft.payload !== 'object') draft.payload = {};
  if (!Array.isArray(draft.payload.accessories)) draft.payload.accessories = [];
  const saved = Boolean(draft.id);
  els.quoteEditorTitle.textContent = t(
    saved ? 'admin.quotes.form.editTitle' : 'admin.quotes.form.newTitle',
    adminLang
  );
  els.quoteEditorMeta.textContent = saved
    ? `${draft.code} · rev ${draft.revision} · ${t('admin.quotes.updatedAt', adminLang)} ${fmtDateTime(
        draft.updatedAt
      )}`
    : t('admin.quotes.form.newSub', adminLang);
  els.quoteEditorStatus.textContent = quoteStatusText(draft.status);
  els.quoteEditorStatus.className = `status-pill status-pill--${quoteStatusTone(
    draft.status
  )}`;
  els.quoteId.value = draft.id || '';
  els.quoteCustomerName.value = draft.customerName || '';
  els.quoteContact.value = draft.contact || '';
  els.quoteEmail.value = draft.email || '';
  els.quotePhone.value = draft.phone || '';
  els.quoteLocation.value = draft.location || '';
  els.quoteQuantity.value = String(draft.quantity || 1);
  els.quotePowerW.value = draft.powerW ? String(draft.powerW) : '';
  els.quoteCurrency.value = draft.currency || 'TRY';
  els.quoteDesignNo.value = draft.designNo || '';
  els.quoteSerial.value = draft.productSerial || '';
  els.quoteOverheadPct.value = String(draft.overheadPct ?? 0);
  els.quoteProfitPct.value = String(draft.profitPct ?? 0);
  els.quoteDiscountPct.value = String(draft.discountPct ?? 0);
  els.quoteVatPct.value = String(draft.vatPct ?? 0);
  $$('#quoteForm [data-quote-payload]').forEach((input) => {
    const key = input.dataset.quotePayload;
    input.value = draft.payload[key] ?? '';
  });
  $$('#quoteForm [data-quote-accessory]').forEach((input) => {
    input.checked = draft.payload.accessories.includes(input.dataset.quoteAccessory);
  });
  const canEdit = quoteEditable(draft);
  $$('#quoteForm input, #quoteForm select, #quoteForm textarea').forEach(
    (input) => {
      if (input.closest('.quote-add') || input.dataset.catalogKey) return;
      input.disabled = !canEdit;
    }
  );
  els.quoteItemAdd.disabled = !canEdit;
  els.quoteItemCustom.disabled = !canEdit;
  els.quoteItemPick.disabled = !canEdit;
  els.quoteFormMsg.className = 'msg';
  els.quoteFormMsg.textContent = '';
  renderQuoteItems();
  renderQuoteTotals();
  const isPending = draft.status === 'pending';
  const isApproved = draft.status === 'approved';
  const isSent = draft.status === 'sent';
  els.quoteSaveBtn.hidden = !canEdit;
  els.quoteSubmitBtn.hidden = !canEdit;
  els.quoteApproveBtn.hidden = !isPending;
  els.quoteRejectBtn.hidden = !isPending;
  els.quoteSentBtn.hidden = !isApproved;
  els.quoteWonBtn.hidden = !(isApproved || isSent);
  els.quoteLostBtn.hidden = !(isApproved || isSent);
  els.quoteReviseBtn.hidden = !['approved', 'rejected', 'sent', 'won', 'lost'].includes(
    draft.status
  );
  els.quotePrintBtn.hidden = false;
  const canOrder =
    Boolean(draft.id) &&
    (draft.status === 'approved' || draft.status === 'won') &&
    !draft.workOrder;
  els.quoteWorkOrderBtn.hidden = !canOrder;
  els.quoteWorkOrderOpenBtn.hidden = !draft.workOrder;
  els.quoteWorkOrderOpenBtn.title = draft.workOrder?.code || '';
}

async function openQuoteEditor(id) {
  let item = id ? state.quotes.find((row) => row.id === id) : null;
  if (id && !item) {
    try {
      const data = await api(`/api/admin/quotes/${encodeURIComponent(id)}`);
      item = data.item;
    } catch (err) {
      els.quoteMsg.className = 'msg is-bad';
      els.quoteMsg.textContent = err.message;
      return;
    }
  }
  state.quoteDraft = item ? JSON.parse(JSON.stringify(item)) : newQuoteDraft();
  fillQuoteForm();
  els.quoteEditor.hidden = false;
  els.quoteEditor.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function closeQuoteEditor() {
  els.quoteEditor.hidden = true;
  state.quoteDraft = null;
}

function collectQuoteDraft() {
  const draft = state.quoteDraft || newQuoteDraft();
  draft.customerName = els.quoteCustomerName.value.trim();
  draft.contact = els.quoteContact.value.trim();
  draft.email = els.quoteEmail.value.trim();
  draft.phone = els.quotePhone.value.trim();
  draft.location = els.quoteLocation.value.trim();
  draft.quantity = Math.max(1, Number(els.quoteQuantity.value) || 1);
  draft.powerW = Number(els.quotePowerW.value) || 0;
  draft.currency = els.quoteCurrency.value;
  draft.designNo = els.quoteDesignNo.value.trim();
  draft.productSerial = els.quoteSerial.value.trim();
  draft.overheadPct = Number(els.quoteOverheadPct.value) || 0;
  draft.profitPct = Number(els.quoteProfitPct.value) || 0;
  draft.discountPct = Number(els.quoteDiscountPct.value) || 0;
  draft.vatPct = Number(els.quoteVatPct.value) || 0;
  $$('#quoteForm [data-quote-payload]').forEach((input) => {
    const key = input.dataset.quotePayload;
    draft.payload[key] = input.value.trim();
  });
  draft.payload.accessories = $$('#quoteForm [data-quote-accessory]')
    .filter((input) => input.checked)
    .map((input) => input.dataset.quoteAccessory);
  draft.items.forEach((item) => {
    item.quantity = Math.max(0, Number(item.quantity) || 0);
    item.unitPrice = Math.max(0, Number(item.unitPrice) || 0);
  });
  quoteComputeClient(draft);
  state.quoteDraft = draft;
  return draft;
}

function renderQuoteItems() {
  const draft = state.quoteDraft || newQuoteDraft();
  const disabled = quoteEditable(draft) ? '' : ' disabled';
  els.quoteItemBody.innerHTML = draft.items
    .map((item, index) => {
      const categoryOptions = QUOTE_CATEGORIES.map(
        (category) =>
          `<option value="${category}"${
            category === item.category ? ' selected' : ''
          }>${esc(quoteCategoryText(category))}</option>`
      ).join('');
      const amount = (Number(item.quantity) || 0) * (Number(item.unitPrice) || 0);
      return `<tr data-quote-row="${index}">
        <td><input data-item-field="label" maxlength="120" value="${esc(
          item.label
        )}"${disabled}></td>
        <td><select data-item-field="category"${disabled}>${categoryOptions}</select></td>
        <td><input data-item-field="unit" maxlength="20" value="${esc(
          item.unit
        )}"${disabled} class="quote-input--unit"></td>
        <td><input data-item-field="quantity" type="number" min="0" step="0.01" value="${
          item.quantity
        }"${disabled} class="quote-input--num"></td>
        <td><input data-item-field="unitPrice" type="number" min="0" step="0.01" value="${
          item.unitPrice
        }"${disabled} class="quote-input--num"></td>
        <td class="quote-amount">${esc(quoteMoney(amount, draft.currency))}</td>
        <td>${
          quoteEditable(draft)
            ? `<button class="btn btn--danger btn--sm" type="button" data-item-remove="${index}">${esc(
                t('admin.quotes.item.remove', adminLang)
              )}</button>`
            : ''
        }</td>
      </tr>`;
    })
    .join('');
  els.quoteItemEmpty.hidden = draft.items.length > 0;
}

function renderQuoteTotals() {
  const draft = state.quoteDraft || newQuoteDraft();
  const totals = quoteComputeClient(draft);
  const money = (value) => quoteMoney(value, draft.currency);
  els.quoteSumMaterial.textContent = money(totals.material);
  els.quoteSumLabor.textContent = money(totals.labor);
  els.quoteSumExternal.textContent = money(totals.external);
  els.quoteSumOther.textContent = money(totals.other);
  els.quoteSumSubtotal.textContent = money(totals.subtotal);
  els.quoteSumOverhead.textContent = money(totals.overhead);
  els.quoteSumCost.textContent = money(totals.cost);
  els.quoteSumProfit.textContent = money(totals.profit);
  els.quoteSumGross.textContent = money(totals.gross);
  els.quoteSumDiscount.textContent = money(totals.discount);
  els.quoteSumNet.textContent = money(totals.net);
  els.quoteSumVat.textContent = money(totals.vat);
  els.quoteSumGrand.textContent = money(totals.grand);
  els.quoteSumUnit.textContent = money(totals.unit);
}

function addQuoteCatalogItem() {
  const key = els.quoteItemPick.value;
  if (!key) return;
  const entry = state.quoteCatalog.find((row) => row.key === key);
  if (!entry) return;
  const draft = collectQuoteDraft();
  draft.items.push({
    catalogKey: entry.key,
    category: entry.category,
    label: quoteCatalogLabel(entry),
    unit: entry.unit,
    quantity: 1,
    unitPrice: entry.unitPrice || 0
  });
  renderQuoteItems();
  renderQuoteTotals();
  els.quoteItemPick.value = '';
}

function addQuoteCustomItem() {
  const draft = collectQuoteDraft();
  draft.items.push({
    catalogKey: '',
    category: 'other',
    label: t('admin.quotes.item.custom', adminLang),
    unit: 'adet',
    quantity: 1,
    unitPrice: 0
  });
  renderQuoteItems();
  renderQuoteTotals();
}

async function saveQuote(event) {
  event.preventDefault();
  const draft = collectQuoteDraft();
  if (draft.customerName.length < 2) {
    els.quoteFormMsg.className = 'msg is-bad';
    els.quoteFormMsg.textContent = t('admin.quotes.form.customerRequired', adminLang);
    return;
  }
  if (!draft.items.length) {
    els.quoteFormMsg.className = 'msg is-bad';
    els.quoteFormMsg.textContent = t('admin.quotes.form.itemRequired', adminLang);
    return;
  }
  if (draft.designNo && !designNoValid(draft.designNo)) {
    els.quoteFormMsg.className = 'msg is-bad';
    els.quoteFormMsg.textContent = t('admin.common.designFormat', adminLang);
    return;
  }
  draft.designNo = designNoClean(draft.designNo);
  els.quoteFormMsg.className = 'msg';
  els.quoteFormMsg.textContent = t('admin.quotes.form.saving', adminLang);
  const body = {
    customerName: draft.customerName,
    contact: draft.contact,
    email: draft.email,
    phone: draft.phone,
    location: draft.location,
    currency: draft.currency,
    quantity: draft.quantity,
    powerW: draft.powerW,
    overheadPct: draft.overheadPct,
    profitPct: draft.profitPct,
    discountPct: draft.discountPct,
    vatPct: draft.vatPct,
    designNo: draft.designNo,
    productSerial: draft.productSerial,
    payload: draft.payload,
    items: draft.items
  };
  try {
    await api(
      draft.id
        ? `/api/admin/quotes/${encodeURIComponent(draft.id)}`
        : '/api/admin/quotes',
      { method: 'POST', body: JSON.stringify(body) }
    );
    await loadQuotes();
    closeQuoteEditor();
    toast(t('admin.quotes.saved', adminLang));
  } catch (err) {
    els.quoteFormMsg.className = 'msg is-bad';
    els.quoteFormMsg.textContent = err.message;
  }
}

async function quoteAction(kind) {
  const draft = collectQuoteDraft();
  if (!draft.id) {
    els.quoteFormMsg.className = 'msg is-bad';
    els.quoteFormMsg.textContent = t('admin.quotes.form.saveFirst', adminLang);
    return;
  }
  const base = `/api/admin/quotes/${encodeURIComponent(draft.id)}`;
  let path = '';
  let body = {};
  if (kind === 'submit') path = `${base}/submit`;
  else if (kind === 'approve' || kind === 'reject') {
    path = `${base}/decision`;
    body = { decision: kind };
  } else if (kind === 'revise') path = `${base}/revise`;
  else {
    path = `${base}/status`;
    body = { status: kind };
  }
  els.quoteFormMsg.className = 'msg';
  els.quoteFormMsg.textContent = t('admin.quotes.form.working', adminLang);
  try {
    await api(path, { method: 'POST', body: JSON.stringify(body) });
    await loadQuotes();
    await openQuoteEditor(draft.id);
    toast(t('admin.quotes.updated', adminLang));
  } catch (err) {
    els.quoteFormMsg.className = 'msg is-bad';
    els.quoteFormMsg.textContent = err.message;
  }
}

async function deleteQuote(id) {
  const item = state.quotes.find((row) => row.id === id);
  if (!item) return;
  if (!window.confirm(t('admin.quotes.confirmDelete', adminLang, { code: item.code }))) {
    return;
  }
  try {
    await api(`/api/admin/quotes/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (state.quoteDraft?.id === id) closeQuoteEditor();
    await loadQuotes();
    toast(t('admin.quotes.deleted', adminLang));
  } catch (err) {
    els.quoteMsg.className = 'msg is-bad';
    els.quoteMsg.textContent = err.message;
  }
}

function toggleQuoteCatalog(show) {
  const next = typeof show === 'boolean' ? show : els.quoteCatalogPanel.hidden;
  els.quoteCatalogPanel.hidden = !next;
  if (next) {
    renderQuoteCatalog();
    els.quoteCatalogPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function renderQuoteCatalog() {
  els.quoteCatalogBody.innerHTML = state.quoteCatalog
    .map(
      (entry) => `<tr data-catalog-row="${esc(entry.key)}">
        <td>${esc(quoteCatalogLabel(entry))}</td>
        <td>${esc(quoteCategoryText(entry.category))}</td>
        <td><input data-catalog-unit maxlength="20" value="${esc(
          entry.unit
        )}" class="quote-input--unit"></td>
        <td><input data-catalog-price type="number" min="0" step="0.01" value="${
          entry.unitPrice
        }" class="quote-input--num"></td>
        <td><small>${esc(entry.note || '—')}</small></td>
        <td><button class="btn btn--ghost btn--sm" type="button" data-catalog-save="${esc(
          entry.key
        )}">${esc(t('admin.quotes.catalog.save', adminLang))}</button></td>
      </tr>`
    )
    .join('');
  els.quoteCatalogMsg.className = 'msg';
  els.quoteCatalogMsg.textContent = '';
}

async function saveQuoteCatalogItem(key) {
  const row = els.quoteCatalogBody.querySelector(`[data-catalog-row="${key}"]`);
  if (!row) return;
  const entry = state.quoteCatalog.find((item) => item.key === key);
  if (!entry) return;
  try {
    const data = await api('/api/admin/quote-catalog', {
      method: 'POST',
      body: JSON.stringify({
        key,
        unit: row.querySelector('[data-catalog-unit]').value.trim(),
        unitPrice: Number(row.querySelector('[data-catalog-price]').value) || 0,
        labelTr: entry.labelTr,
        labelEn: entry.labelEn
      })
    });
    state.quoteCatalog = state.quoteCatalog.map((item) =>
      item.key === key ? data.item : item
    );
    fillQuoteCatalogOptions();
    renderQuoteCatalog();
    toast(t('admin.quotes.catalog.saved', adminLang));
  } catch (err) {
    els.quoteCatalogMsg.className = 'msg is-bad';
    els.quoteCatalogMsg.textContent = err.message;
  }
}

function quotePayloadLines(draft) {
  const rows = [];
  QUOTE_TECH_FIELDS.forEach(([key, labelKey]) => {
    const value = draft.payload?.[key];
    if (value) rows.push([t(labelKey, adminLang), value]);
  });
  const accessories = draft.payload?.accessories || [];
  if (accessories.length) {
    rows.push([
      t('admin.quotes.form.accessories', adminLang),
      accessories
        .map((key) => t(`admin.quotes.acc.${key}`, adminLang))
        .join(', ')
    ]);
  }
  return rows;
}

function quoteTermLines(draft) {
  return QUOTE_TERM_FIELDS.map(([key, labelKey]) => {
    const value = draft.payload?.[key];
    return value ? [t(labelKey, adminLang), value] : null;
  }).filter(Boolean);
}

function printQuote() {
  const draft = collectQuoteDraft();
  const win = window.open('', '_blank');
  if (!win) {
    toast(t('admin.toast.printBlocked', adminLang));
    return;
  }
  const totals = quoteComputeClient(draft);
  const money = (value) => quoteMoney(value, draft.currency);
  const techRows = quotePayloadLines(draft)
    .map(
      ([label, value]) =>
        `<tr><th>${esc(label)}</th><td>${esc(value)}</td></tr>`
    )
    .join('');
  const termRows = quoteTermLines(draft)
    .map(
      ([label, value]) =>
        `<tr><th>${esc(label)}</th><td>${esc(value)}</td></tr>`
    )
    .join('');
  const itemRows = draft.items
    .map(
      (item) => `<tr>
        <td>${esc(item.label)}</td>
        <td>${esc(quoteCategoryText(item.category))}</td>
        <td>${esc(item.unit)}</td>
        <td class="num">${esc(String(item.quantity))}</td>
        <td class="num">${esc(money(item.unitPrice))}</td>
        <td class="num">${esc(money(item.amount))}</td>
      </tr>`
    )
    .join('');
  const title = `${t('admin.quotes.printTitle', adminLang)} ${draft.code || ''}`.trim();
  const metaLine = [
    draft.customerName,
    draft.contact,
    draft.location,
    draft.designNo ? `${t('admin.quotes.form.designNo', adminLang)}: ${draft.designNo}` : '',
    draft.productSerial
      ? `${t('admin.quotes.form.serial', adminLang)}: ${draft.productSerial}`
      : '',
    fmtDate(Math.floor(Date.now() / 1000))
  ]
    .filter(Boolean)
    .join(' · ');
  const html = `<!doctype html><html lang="${esc(adminLang)}"><head><meta charset="utf-8">
<title>${esc(title)}</title>
<style>
  *{box-sizing:border-box}
  body{font:12px/1.55 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;color:#111;margin:26px}
  h1{font-size:19px;margin:0 0 4px}
  h2{font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#555;margin:18px 0 6px}
  .meta{color:#555;font-size:11.5px;margin:0 0 10px}
  table{width:100%;border-collapse:collapse;margin-bottom:8px}
  th,td{border:1px solid #c9c9c9;padding:6px 7px;vertical-align:top;text-align:left}
  thead th{background:#f1f1f1;font-size:11px;text-transform:uppercase;letter-spacing:.04em}
  .pairs th{width:32%;background:#fafafa;font-weight:600}
  td.num{text-align:right;white-space:nowrap}
  .totals{width:56%;margin-left:auto}
  .totals th{text-align:left;background:#fafafa;font-weight:500}
  .totals td{text-align:right;white-space:nowrap}
  .totals tr.grand th,.totals tr.grand td{font-weight:700;background:#eef4ff}
  .note{margin-top:10px;color:#555;font-size:10.5px}
  @media print{body{margin:0}tr{page-break-inside:avoid}}
</style></head><body>
<h1>${esc(title)}</h1>
<p class="meta">${esc(metaLine)}</p>
${techRows ? `<h2>${esc(t('admin.quotes.form.sectionTechnical', adminLang))}</h2><table class="pairs">${techRows}</table>` : ''}
<h2>${esc(t('admin.quotes.form.sectionItems', adminLang))}</h2>
<table><thead><tr>
  <th>${esc(t('admin.quotes.item.label', adminLang))}</th>
  <th>${esc(t('admin.quotes.item.category', adminLang))}</th>
  <th>${esc(t('admin.quotes.item.unit', adminLang))}</th>
  <th>${esc(t('admin.quotes.item.quantity', adminLang))}</th>
  <th>${esc(t('admin.quotes.item.unitPrice', adminLang))}</th>
  <th>${esc(t('admin.quotes.item.amount', adminLang))}</th>
</tr></thead><tbody>${itemRows}</tbody></table>
<table class="totals">
  <tr><th>${esc(t('admin.quotes.totals.subtotal', adminLang))}</th><td>${esc(money(totals.subtotal))}</td></tr>
  <tr><th>${esc(t('admin.quotes.totals.overhead', adminLang))}</th><td>${esc(money(totals.overhead))}</td></tr>
  <tr><th>${esc(t('admin.quotes.totals.cost', adminLang))}</th><td>${esc(money(totals.cost))}</td></tr>
  <tr><th>${esc(t('admin.quotes.totals.profit', adminLang))}</th><td>${esc(money(totals.profit))}</td></tr>
  <tr><th>${esc(t('admin.quotes.totals.discount', adminLang))}</th><td>${esc(money(totals.discount))}</td></tr>
  <tr><th>${esc(t('admin.quotes.totals.net', adminLang))}</th><td>${esc(money(totals.net))}</td></tr>
  <tr><th>${esc(t('admin.quotes.totals.vat', adminLang))}</th><td>${esc(money(totals.vat))}</td></tr>
  <tr class="grand"><th>${esc(t('admin.quotes.totals.grand', adminLang))}</th><td>${esc(money(totals.grand))}</td></tr>
  <tr><th>${esc(t('admin.quotes.totals.unit', adminLang))}</th><td>${esc(money(totals.unit))}</td></tr>
</table>
${termRows ? `<h2>${esc(t('admin.quotes.form.sectionTerms', adminLang))}</h2><table class="pairs">${termRows}</table>` : ''}
<p class="note">${esc(t('admin.quotes.printNote', adminLang))}</p>
</body></html>`;
  win.document.write(html);
  win.document.close();
  win.focus();
  win.print();
}

/* ---------------- ihaleler ---------------- */

const TENDER_KINDS = ['ted', 'wb', 'pl', 'fts', 'sam', 'prozorro', 'ekapb', 'rss'];
const TENDER_STATUSES = ['new', 'converted', 'ignored'];

function tenderStatusText(status) {
  return t(
    `admin.tenders.status.${TENDER_STATUSES.includes(status) ? status : 'new'}`,
    adminLang
  );
}

function tenderKindText(kind) {
  if (kind === 'manual' || kind === 'csv' || kind === 'ekap') {
    return t(`admin.tenders.kind.${kind}`, adminLang);
  }
  return t(`admin.tenders.kind.${TENDER_KINDS.includes(kind) ? kind : 'ted'}`, adminLang);
}

function tenderSourceKindText(kind) {
  return t(`admin.tenders.kind.${TENDER_KINDS.includes(kind) ? kind : 'ted'}`, adminLang);
}

function fillTenderOptions() {
  const statusFilter = els.tenderStatusFilter.value;
  const sourceFilter = els.tenderSourceFilter.value;
  const countryFilter = els.tenderCountryFilter.value;
  const editorKind = els.tenderSourceKind.value;
  els.tenderStatusFilter.innerHTML = `<option value="">${esc(
    t('admin.tenders.filter.all', adminLang)
  )}</option>${TENDER_STATUSES.map(
    (status) =>
      `<option value="${status}">${esc(tenderStatusText(status))}</option>`
  ).join('')}`;
  const labels = new Map();
  const noteLabel = (label, kind) => {
    if (!label) return;
    if (!labels.has(label)) labels.set(label, new Set());
    labels.get(label).add(kind);
  };
  (state.tenderSources || []).forEach((source) => noteLabel(source.label, source.kind));
  (state.tenders || []).forEach((item) => noteLabel(item.sourceLabel, item.sourceKind));
  els.tenderSourceFilter.innerHTML = `<option value="">${esc(
    t('admin.tenders.filter.all', adminLang)
  )}</option>${[...labels.keys()]
    .sort((a, b) => a.localeCompare(b))
    .map((label) => {
      const kinds = labels.get(label);
      const kind = kinds.size === 1 ? [...kinds][0] : '';
      const text = kind === 'manual' || kind === 'csv' ? tenderKindText(kind) : label;
      return `<option value="${esc(label)}">${esc(text)}</option>`;
    })
    .join('')}`;
  const countries = [
    ...new Set(
      (state.tenders || [])
        .map((item) => String(item.country || '').trim())
        .filter(Boolean)
    )
  ].sort((a, b) => a.localeCompare(b, 'tr'));
  els.tenderCountryFilter.innerHTML = `<option value="">${esc(
    t('admin.tenders.filter.all', adminLang)
  )}</option>${countries
    .map((name) => `<option value="${esc(name)}">${esc(name)}</option>`)
    .join('')}`;
  els.tenderStatusFilter.value = statusFilter;
  els.tenderSourceFilter.value = sourceFilter;
  els.tenderCountryFilter.value = countries.includes(countryFilter) ? countryFilter : '';
  els.tenderSourceKind.innerHTML = TENDER_KINDS.map(
    (kind) => `<option value="${kind}">${esc(tenderSourceKindText(kind))}</option>`
  ).join('');
  els.tenderSourceKind.value = TENDER_KINDS.includes(editorKind) ? editorKind : 'ted';
}

async function loadTenders() {
  if (state.mode === 'unit') return;
  els.tenderMsg.className = 'msg';
  els.tenderMsg.textContent = '';
  try {
    if (!state.salesStaff.length) {
      try {
        state.salesStaff = (await api('/api/admin/staff')).staff || [];
      } catch {
        state.salesStaff = [];
      }
    }
    const data = await api('/api/admin/tenders');
    state.tenders = data.items || [];
    state.tenderSources = data.sources || [];
    state.tenderStats = data.stats || null;
    state.tenderKeywords = data.keywords || [];
    state.tenderScanLog = data.scanLog || [];
    state.tendersLoaded = true;
    fillTenderOptions();
    renderTenders();
    renderTenderSources();
    renderTenderKeywords();
    renderTenderLog();
  } catch (err) {
    els.tenderMsg.className = 'msg is-bad';
    els.tenderMsg.textContent = err.message;
  }
}

function tenderMatchesFilters(item) {
  if (els.tenderSourceFilter.value && item.sourceLabel !== els.tenderSourceFilter.value) {
    return false;
  }
  if (els.tenderStatusFilter.value && item.status !== els.tenderStatusFilter.value) {
    return false;
  }
  if (els.tenderCountryFilter.value && item.country !== els.tenderCountryFilter.value) {
    return false;
  }
  const days = Number(els.tenderDateFilter.value || 0);
  if (days > 0) {
    const since = Math.floor(Date.now() / 1000) - days * 86400;
    if (!item.publishedAt || item.publishedAt < since) return false;
  }
  const deadlineFilter = els.tenderDeadlineFilter?.value || '';
  if (deadlineFilter) {
    const now = Math.floor(Date.now() / 1000);
    if (deadlineFilter === 'expired') {
      if (!item.deadlineAt || item.deadlineAt >= now) return false;
    } else {
      const limit = now + Number(deadlineFilter) * 86400;
      if (!item.deadlineAt || item.deadlineAt <= now || item.deadlineAt > limit) {
        return false;
      }
    }
  }
  const needle = sopFold(els.tenderSearch.value.trim());
  if (!needle) return true;
  return sopFold(
    [
      item.title,
      item.buyer,
      item.country,
      item.noticeRef,
      item.summary,
      item.amount,
      item.sourceLabel,
      tenderKindText(item.sourceKind)
    ].join(' ')
  ).includes(needle);
}

const TENDER_SORTS = {
  title: (item) => sopFold(item.title || ''),
  buyer: (item) => sopFold(item.buyer || ''),
  country: (item) => sopFold(item.country || ''),
  published: (item) => item.publishedAt || null,
  deadline: (item) => item.deadlineAt || null,
  amount: (item) => item.amountValue || null,
  source: (item) => sopFold(item.sourceLabel || tenderKindText(item.sourceKind)),
  status: (item) => TENDER_STATUSES.indexOf(item.status)
};

function sortTenders(rows) {
  const key = state.tenderSortKey;
  if (!key || !TENDER_SORTS[key]) return rows;
  const dir = state.tenderSortDir === 'desc' ? -1 : 1;
  return rows.slice().sort((a, b) => {
    const av = TENDER_SORTS[key](a);
    const bv = TENDER_SORTS[key](b);
    if (av == null && bv == null) return 0;
    if (av == null) return 1;
    if (bv == null) return -1;
    if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
    return String(av).localeCompare(String(bv), 'tr') * dir;
  });
}

function setTenderSort(key) {
  if (state.tenderSortKey !== key) {
    state.tenderSortKey = key;
    state.tenderSortDir = 'asc';
  } else if (state.tenderSortDir === 'asc') {
    state.tenderSortDir = 'desc';
  } else {
    state.tenderSortKey = '';
    state.tenderSortDir = 'asc';
  }
  renderTenders();
}

function updateTenderSortHeaders() {
  if (!els.tenderTable) return;
  $$('th[data-sort-key]', els.tenderTable).forEach((th) => {
    const active = th.dataset.sortKey === state.tenderSortKey;
    if (active) {
      th.setAttribute(
        'aria-sort',
        state.tenderSortDir === 'desc' ? 'descending' : 'ascending'
      );
    } else {
      th.removeAttribute('aria-sort');
    }
  });
}

function setTenderStat(kind) {
  if (kind === 'total') {
    els.tenderSourceFilter.value = '';
    els.tenderStatusFilter.value = '';
    els.tenderCountryFilter.value = '';
    els.tenderDateFilter.value = '';
    if (els.tenderDeadlineFilter) els.tenderDeadlineFilter.value = '';
    els.tenderSearch.value = '';
  } else if (kind === 'soon') {
    const active = els.tenderDeadlineFilter?.value === '7';
    if (els.tenderDeadlineFilter) {
      els.tenderDeadlineFilter.value = active ? '' : '7';
    }
    if (!active) els.tenderStatusFilter.value = 'new';
  } else {
    els.tenderStatusFilter.value =
      els.tenderStatusFilter.value === kind ? '' : kind;
  }
  renderTenders();
}

function tenderStatusClass(status) {
  if (status === 'converted') return 'status-pill--active';
  if (status === 'new') return 'status-pill--pending';
  return '';
}

function tenderAmountText(item) {
  const text = String(item.amount || '').trim();
  const currency = String(item.currency || '').trim();
  if (!text && !item.amountValue) return '—';
  const base = text || Number(item.amountValue).toLocaleString(localeFor(adminLang));
  if (currency && !base.toUpperCase().includes(currency.toUpperCase())) {
    return `${base} ${currency}`;
  }
  return base;
}

function tenderDeadlineSoon(item) {
  if (!item.deadlineAt) return false;
  const now = Math.floor(Date.now() / 1000);
  return item.deadlineAt > now && item.deadlineAt <= now + 7 * 86400;
}

function renderTenders() {
  const items = state.tenders || [];
  const visible = sortTenders(items.filter(tenderMatchesFilters));
  const stats = state.tenderStats || {};
  els.tenderStatTotal.textContent = String(stats.total ?? items.length);
  els.tenderStatNew.textContent = String(stats.new ?? 0);
  if (els.tenderStatSoon) els.tenderStatSoon.textContent = String(stats.soon ?? 0);
  els.tenderStatConverted.textContent = String(stats.converted ?? 0);
  els.tenderStatIgnored.textContent = String(stats.ignored ?? 0);
  els.tenderCount.textContent = String(stats.soon ?? 0);
  const deadlineFilter = els.tenderDeadlineFilter?.value || '';
  $$('[data-tender-stat]', els.tenderStats).forEach((btn) => {
    const stat = btn.dataset.tenderStat;
    const pressed =
      stat === 'soon' ? deadlineFilter === '7' : stat === els.tenderStatusFilter.value;
    btn.setAttribute('aria-pressed', String(pressed));
  });
  updateTenderSortHeaders();
  els.tenderBody.innerHTML = visible
    .map((item) => {
      const link = item.url
        ? ` · <a href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${esc(
            t('admin.tenders.open', adminLang)
          )}</a>`
        : '';
      const ref = item.noticeRef ? `<br><small>${esc(item.noticeRef)}</small>` : '';
      const soon = tenderDeadlineSoon(item);
      const deadline = item.deadlineAt
        ? `<span class="${soon ? 'tender-deadline tender-deadline--soon' : 'tender-deadline'}">${esc(
            fmtDate(item.deadlineAt)
          )}</span>`
        : '—';
      const actions = [];
      if (item.status !== 'converted') {
        actions.push(
          `<button class="btn btn--ghost btn--sm" type="button" data-tender-convert="${esc(
            item.id
          )}">${esc(t('admin.tenders.convert', adminLang))}</button>`
        );
        const nextStatus = item.status === 'ignored' ? 'new' : 'ignored';
        actions.push(
          `<button class="btn btn--ghost btn--sm" type="button" data-tender-status="${esc(
            item.id
          )}" data-tender-next="${nextStatus}">${esc(
            t(
              nextStatus === 'new' ? 'admin.tenders.restore' : 'admin.tenders.ignore',
              adminLang
            )
          )}</button>`
        );
      } else if (item.leadId) {
        actions.push(
          `<button class="btn btn--ghost btn--sm" type="button" data-tender-assign="${esc(
            item.id
          )}">${esc(t('admin.tenders.assign.button', adminLang))}</button>`
        );
      }
      actions.push(
        `<button class="btn btn--ghost btn--sm" type="button" data-tender-edit="${esc(
          item.id
        )}">${esc(t('admin.train.edit', adminLang))}</button>`,
        `<button class="btn btn--danger btn--sm" type="button" data-tender-delete="${esc(
          item.id
        )}">${esc(t('admin.tenders.delete', adminLang))}</button>`
      );
      const ownerLine =
        item.status === 'converted'
          ? `<br><small class="tender-owner">${esc(
              item.leadOwner
                ? t('admin.tenders.assign.ownerLine', adminLang, { name: item.leadOwner })
                : t('admin.tenders.assign.unassigned', adminLang)
            )}</small>`
          : '';
      return `<tr class="${soon ? 'tender-row--soon' : ''}">
        <td><strong>${esc(item.title)}</strong>${link}${ref}${
          item.summary ? `<br><small>${esc(item.summary)}</small>` : ''
        }</td>
        <td>${item.buyer ? esc(item.buyer) : '—'}</td>
        <td>${item.country ? esc(item.country) : '—'}</td>
        <td>${item.publishedAt ? esc(fmtDate(item.publishedAt)) : '—'}</td>
        <td>${deadline}</td>
        <td class="tender-amount">${esc(tenderAmountText(item))}</td>
        <td>${
          item.sourceKind === 'manual' || item.sourceKind === 'csv' || item.sourceKind === 'ekap'
            ? esc(tenderKindText(item.sourceKind))
            : `${esc(item.sourceLabel || '—')}<br><small>${esc(
                tenderKindText(item.sourceKind)
              )}</small>`
        }</td>
        <td><span class="status-pill ${tenderStatusClass(item.status)}">${esc(
          tenderStatusText(item.status)
        )}</span>${ownerLine}</td>
        <td><div class="status-stack">${actions.join('')}</div></td>
      </tr>`;
    })
    .join('');
  els.tenderEmpty.hidden = visible.length > 0;
}

function openTenderEditor(id) {
  const item = id ? state.tenders.find((row) => row.id === id) : null;
  els.tenderEditor.hidden = false;
  els.tenderEditorTitle.textContent = t(
    item ? 'admin.tenders.form.editTitle' : 'admin.tenders.form.newTitle',
    adminLang
  );
  els.tenderId.value = item?.id || '';
  els.tenderTitle.value = item?.title || '';
  els.tenderBuyer.value = item?.buyer || '';
  els.tenderCountry.value = item?.country || '';
  els.tenderRef.value = item?.noticeRef || '';
  els.tenderDeadline.value = item?.deadlineAt ? dateValue(item.deadlineAt) : '';
  els.tenderUrl.value = item?.url || '';
  els.tenderAmount.value = item?.amount || '';
  els.tenderCurrency.value = item?.currency || '';
  els.tenderSummary.value = item?.summary || '';
  state.tenderPaste = [];
  state.tenderPastePicked = null;
  els.tenderPasteText.value = '';
  els.tenderPasteResults.innerHTML = '';
  els.tenderPasteResults.hidden = true;
  els.tenderPasteSaveAll.hidden = true;
  els.tenderPasteMsg.className = 'msg';
  els.tenderPasteMsg.textContent = '';
  els.tenderFormMsg.className = 'msg';
  els.tenderFormMsg.textContent = '';
  els.tenderEditor.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function closeTenderEditor() {
  els.tenderEditor.hidden = true;
  els.tenderForm.reset();
  els.tenderId.value = '';
  state.tenderPaste = [];
  state.tenderPastePicked = null;
  els.tenderPasteResults.innerHTML = '';
  els.tenderPasteResults.hidden = true;
  els.tenderPasteSaveAll.hidden = true;
  els.tenderPasteMsg.className = 'msg';
  els.tenderPasteMsg.textContent = '';
  els.tenderFormMsg.className = 'msg';
  els.tenderFormMsg.textContent = '';
}

async function saveTender(event) {
  event.preventDefault();
  if (els.tenderTitle.value.trim().length < 2) {
    els.tenderFormMsg.className = 'msg is-bad';
    els.tenderFormMsg.textContent = t('admin.tenders.form.titleRequired', adminLang);
    return;
  }
  const id = els.tenderId.value;
  const deadline = els.tenderDeadline.value;
  const picked = state.tenderPastePicked;
  const keepPicked = picked && (picked.noticeRef || '') === els.tenderRef.value.trim();
  const payload = {
    title: els.tenderTitle.value.trim(),
    buyer: els.tenderBuyer.value.trim(),
    country: els.tenderCountry.value.trim(),
    noticeRef: els.tenderRef.value.trim(),
    url: els.tenderUrl.value.trim(),
    amount: els.tenderAmount.value.trim(),
    currency: els.tenderCurrency.value.trim(),
    summary: els.tenderSummary.value.trim(),
    classification: keepPicked ? picked.classification || '' : '',
    sourceKind: keepPicked ? picked.sourceKind || '' : '',
    deadline: deadline
      ? Math.floor(new Date(`${deadline}T00:00:00`).getTime() / 1000)
      : 0
  };
  els.tenderFormMsg.className = 'msg';
  els.tenderFormMsg.textContent = t('admin.tenders.form.saving', adminLang);
  try {
    await api(
      id ? `/api/admin/tenders/${encodeURIComponent(id)}` : '/api/admin/tenders',
      { method: 'POST', body: JSON.stringify(payload) }
    );
    await loadTenders();
    closeTenderEditor();
    toast(t('admin.tenders.saved', adminLang));
  } catch (err) {
    els.tenderFormMsg.className = 'msg is-bad';
    els.tenderFormMsg.textContent = err.message;
  }
}

function tenderPayloadFromItem(item) {
  return {
    title: item.title,
    buyer: item.buyer || '',
    country: item.country || '',
    noticeRef: item.noticeRef || '',
    url: item.url || '',
    amount: item.amount || '',
    currency: item.currency || '',
    summary: item.summary || '',
    classification: item.classification || '',
    sourceKind: item.sourceKind || '',
    publishedAt: item.publishedAt || 0,
    deadline: item.deadlineAt || 0
  };
}

function renderTenderPaste() {
  const items = state.tenderPaste;
  els.tenderPasteResults.innerHTML = items
    .map((item, index) => {
      const meta = [
        item.classification,
        item.buyer,
        item.noticeRef,
        item.deadlineAt ? fmtDate(item.deadlineAt) : ''
      ]
        .filter(Boolean)
        .map((part) => esc(part))
        .join(' · ');
      return `<div class="tender-paste__item">
        <div class="tender-paste__body">
          <strong>${esc(item.title)}</strong>
          ${meta ? `<small>${meta}</small>` : ''}
        </div>
        <button class="btn btn--ghost btn--sm" type="button" data-paste-fill="${index}">${esc(
          t('admin.tenders.paste.fill', adminLang)
        )}</button>
      </div>`;
    })
    .join('');
  els.tenderPasteResults.hidden = items.length === 0;
  els.tenderPasteSaveAll.hidden = items.length < 2;
}

function fillTenderFromPaste(index) {
  const item = state.tenderPaste[index];
  if (!item) return;
  state.tenderPastePicked = item;
  els.tenderTitle.value = item.title || '';
  els.tenderBuyer.value = item.buyer || '';
  els.tenderCountry.value = item.country || '';
  els.tenderRef.value = item.noticeRef || '';
  els.tenderDeadline.value = item.deadlineAt ? dateValue(item.deadlineAt) : '';
  els.tenderUrl.value = item.url || '';
  els.tenderAmount.value = item.amount || '';
  els.tenderCurrency.value = item.currency || '';
  els.tenderSummary.value = item.summary || '';
  els.tenderPasteMsg.className = 'msg';
  els.tenderPasteMsg.textContent = t('admin.tenders.paste.filled', adminLang);
  els.tenderTitle.focus();
}

async function parseTenderPaste() {
  const text = els.tenderPasteText.value.trim();
  els.tenderPasteMsg.className = 'msg';
  if (text.length < 5) {
    els.tenderPasteMsg.className = 'msg is-bad';
    els.tenderPasteMsg.textContent = t('admin.tenders.paste.parseEmpty', adminLang);
    return;
  }
  els.tenderPasteMsg.textContent = t('admin.tenders.paste.parsing', adminLang);
  try {
    const data = await api('/api/admin/tenders/parse', {
      method: 'POST',
      body: JSON.stringify({ text, okas: els.tenderEkapOkas.value.trim() })
    });
    state.tenderPaste = Array.isArray(data.items) ? data.items : [];
    renderTenderPaste();
    if (!state.tenderPaste.length) {
      els.tenderPasteMsg.className = 'msg is-bad';
      els.tenderPasteMsg.textContent = t('admin.tenders.paste.none', adminLang);
      return;
    }
    els.tenderPasteMsg.textContent = t('admin.tenders.paste.parsed', adminLang, {
      count: state.tenderPaste.length
    });
  } catch (err) {
    state.tenderPaste = [];
    renderTenderPaste();
    els.tenderPasteMsg.className = 'msg is-bad';
    els.tenderPasteMsg.textContent = err.message;
  }
}

async function saveTenderPasteAll() {
  const items = state.tenderPaste;
  if (!items.length) return;
  let ok = 0;
  let fail = 0;
  els.tenderPasteSaveAll.disabled = true;
  els.tenderPasteMsg.className = 'msg';
  els.tenderPasteMsg.textContent = t('admin.tenders.paste.saving', adminLang);
  try {
    for (const item of items) {
      try {
        await api('/api/admin/tenders', {
          method: 'POST',
          body: JSON.stringify(tenderPayloadFromItem(item))
        });
        ok += 1;
      } catch {
        fail += 1;
      }
    }
    await loadTenders();
    if (ok && !fail) {
      closeTenderEditor();
      toast(t('admin.tenders.paste.saved', adminLang, { count: ok }));
    } else if (ok) {
      state.tenderPaste = [];
      renderTenderPaste();
      els.tenderPasteMsg.textContent = t('admin.tenders.paste.savedPartial', adminLang, {
        ok,
        fail
      });
    } else {
      els.tenderPasteMsg.className = 'msg is-bad';
      els.tenderPasteMsg.textContent = t('admin.tenders.paste.failed', adminLang);
    }
  } finally {
    els.tenderPasteSaveAll.disabled = false;
  }
}

async function setTenderStatus(id, status) {
  try {
    await api(`/api/admin/tenders/${encodeURIComponent(id)}/status`, {
      method: 'POST',
      body: JSON.stringify({ status })
    });
    await loadTenders();
    toast(
      t(status === 'ignored' ? 'admin.tenders.ignored' : 'admin.tenders.restored', adminLang)
    );
  } catch (err) {
    els.tenderMsg.className = 'msg is-bad';
    els.tenderMsg.textContent = err.message;
  }
}

function fillTenderAssignOwner(selected) {
  const team = salesTeam();
  const noneLabel = esc(t('admin.tenders.assign.none', adminLang));
  els.tenderAssignOwner.innerHTML =
    `<option value="">${noneLabel}</option>` +
    team
      .map((person) => `<option value="${esc(person.id)}">${esc(person.name)}</option>`)
      .join('');
  els.tenderAssignOwner.value =
    selected && team.some((person) => person.id === selected) ? selected : '';
}

function openTenderAssign(id) {
  const item = state.tenders.find((row) => row.id === id);
  if (!item) return;
  const mode = item.status === 'converted' ? 'assign' : 'convert';
  state.tenderAssign = { id: item.id, mode };
  els.tenderAssignTitle.textContent = t(
    mode === 'assign' ? 'admin.tenders.assign.title' : 'admin.tenders.convertTitle',
    adminLang
  );
  els.tenderAssignSub.textContent = item.title || '';
  els.tenderAssignSubmit.textContent = t(
    mode === 'assign' ? 'admin.tenders.assign.save' : 'admin.tenders.convert',
    adminLang
  );
  fillTenderAssignOwner(item.leadOwnerId || '');
  els.tenderAssignMsg.className = 'msg';
  els.tenderAssignMsg.textContent = '';
  if (!els.tenderAssign.open) els.tenderAssign.showModal();
  els.tenderAssignOwner.focus();
}

function closeTenderAssign() {
  state.tenderAssign = null;
  els.tenderAssignMsg.className = 'msg';
  els.tenderAssignMsg.textContent = '';
  if (els.tenderAssign.open) els.tenderAssign.close();
}

async function saveTenderAssign(event) {
  event.preventDefault();
  const ctx = state.tenderAssign;
  if (!ctx) return;
  const ownerId = els.tenderAssignOwner.value;
  if (ctx.mode === 'assign' && !ownerId) {
    els.tenderAssignMsg.className = 'msg is-bad';
    els.tenderAssignMsg.textContent = t('admin.tenders.assign.ownerRequired', adminLang);
    return;
  }
  els.tenderAssignSubmit.disabled = true;
  els.tenderAssignMsg.className = 'msg';
  els.tenderAssignMsg.textContent = t('admin.tenders.form.saving', adminLang);
  try {
    const data = await api(
      `/api/admin/tenders/${encodeURIComponent(ctx.id)}/${
        ctx.mode === 'assign' ? 'assign' : 'convert'
      }`,
      { method: 'POST', body: JSON.stringify({ ownerId }) }
    );
    const mode = ctx.mode;
    closeTenderAssign();
    await loadTenders();
    toast(
      mode === 'assign'
        ? t('admin.tenders.assign.saved', adminLang)
        : t('admin.tenders.converted', adminLang, { company: data.lead?.company || '' })
    );
  } catch (err) {
    els.tenderAssignMsg.className = 'msg is-bad';
    els.tenderAssignMsg.textContent = err.message;
  } finally {
    els.tenderAssignSubmit.disabled = false;
  }
}

async function deleteTender(id) {
  const item = state.tenders.find((row) => row.id === id);
  if (!item) return;
  if (!window.confirm(t('admin.tenders.confirmDelete', adminLang, { title: item.title }))) {
    return;
  }
  try {
    await api(`/api/admin/tenders/${encodeURIComponent(id)}`, { method: 'DELETE' });
    await loadTenders();
    toast(t('admin.tenders.deleted', adminLang));
  } catch (err) {
    els.tenderMsg.className = 'msg is-bad';
    els.tenderMsg.textContent = err.message;
  }
}

async function scanTenders() {
  els.tenderScan.disabled = true;
  els.tenderMsg.className = 'msg';
  els.tenderMsg.textContent = t('admin.tenders.scanning', adminLang);
  try {
    const data = await api('/api/admin/tenders/scan', {
      method: 'POST',
      body: JSON.stringify({})
    });
    const result = data.result || {};
    await loadTenders();
    const failed = (result.sources || []).filter((source) => source.status !== 'ok');
    toast(
      t('admin.tenders.scanned', adminLang, {
        added: result.added || 0,
        updated: result.updated || 0
      })
    );
    if (failed.length) {
      els.tenderMsg.className = 'msg is-bad';
      els.tenderMsg.textContent = failed
        .map((source) => `${source.label}: ${source.message || source.status}`)
        .join(' · ');
    }
  } catch (err) {
    els.tenderMsg.className = 'msg is-bad';
    els.tenderMsg.textContent = err.message;
  } finally {
    els.tenderScan.disabled = false;
  }
}

async function importTenderCsv(event) {
  const file = event.target.files && event.target.files[0];
  event.target.value = '';
  if (!file) return;
  els.tenderMsg.className = 'msg';
  els.tenderMsg.textContent = t('admin.tenders.importing', adminLang);
  try {
    const text = await file.text();
    const data = await api('/api/admin/tenders/import', {
      method: 'POST',
      body: JSON.stringify({ csv: text })
    });
    await loadTenders();
    toast(
      t('admin.tenders.imported', adminLang, {
        added: data.added || 0,
        updated: data.updated || 0
      })
    );
    const skipped = data.skipped || [];
    if (skipped.length) {
      els.tenderMsg.className = 'msg is-bad';
      els.tenderMsg.textContent = skipped
        .slice(0, 5)
        .map((row) =>
          t('admin.tenders.import.skipLine', adminLang, {
            line: row.line,
            reason: t(`admin.tenders.import.reason.${row.reason}`, adminLang)
          })
        )
        .join(' · ');
    }
  } catch (err) {
    els.tenderMsg.className = 'msg is-bad';
    els.tenderMsg.textContent = err.message;
  }
}

function tenderDurationText(ms) {
  const value = Number(ms || 0);
  if (!value) return '—';
  if (value < 1000) return `${value} ms`;
  return `${(value / 1000).toFixed(1)} s`;
}

function renderTenderSources() {
  const sources = state.tenderSources || [];
  els.tenderSourceBody.innerHTML = sources
    .map((source) => {
      const last = source.lastScanAt ? fmtDate(source.lastScanAt) : '—';
      let result = '—';
      if (source.lastScanAt) {
        result =
          source.lastStatus === 'ok'
            ? t('admin.tenders.sources.statusOk', adminLang, {
                added: source.lastAdded || 0,
                updated: source.lastUpdated || 0
              })
            : source.lastStatus || '—';
      }
      const query =
        source.kind === 'rss'
          ? source.url || '—'
          : source.kind === 'ekapb'
          ? t('admin.tenders.sources.ekapbScope', adminLang)
          : source.query || '—';
      return `<tr>
        <td><strong>${esc(source.label)}</strong>${
          source.enabled ? '' : ` · <small>${esc(t('admin.tenders.sources.disabled', adminLang))}</small>`
        }${
          source.needsKey
            ? ` · <small class="is-warn">${esc(
                t('admin.tenders.sources.keyMissing', adminLang)
              )}</small>`
            : ''
        }</td>
        <td>${esc(tenderSourceKindText(source.kind))}</td>
        <td><small>${esc(query)}</small></td>
        <td>${esc(t('admin.tenders.sources.days', adminLang, { days: source.lookbackDays }))}</td>
        <td>${esc(last)}</td>
        <td>${esc(result)}</td>
        <td class="mono">${esc(tenderDurationText(source.lastDurationMs))}</td>
        <td><div class="status-stack">
          <button class="btn btn--ghost btn--sm" type="button" data-source-edit="${esc(
            source.id
          )}">${esc(t('admin.train.edit', adminLang))}</button>
          <button class="btn btn--danger btn--sm" type="button" data-source-delete="${esc(
            source.id
          )}">${esc(t('admin.tenders.delete', adminLang))}</button>
        </div></td>
      </tr>`;
    })
    .join('');
  els.tenderSourceEmpty.hidden = sources.length > 0;
}

function renderTenderKeywords() {
  if (!els.tenderKeywordList) return;
  const words = state.tenderKeywords || [];
  els.tenderKeywordList.innerHTML = words.length
    ? words.map((word) => `<span class="chip">${esc(word)}</span>`).join('')
    : `<span class="tender-hint">${esc(t('admin.tenders.keywords.off', adminLang))}</span>`;
}

function toggleTenderKeywordForm(open) {
  if (!els.tenderKeywordForm) return;
  const show = typeof open === 'boolean' ? open : els.tenderKeywordForm.hidden;
  els.tenderKeywordForm.hidden = !show;
  if (show) {
    els.tenderKeywordText.value = (state.tenderKeywords || []).join('\n');
    els.tenderKeywordMsg.className = 'msg';
    els.tenderKeywordMsg.textContent = '';
  }
}

async function saveTenderKeywords(event) {
  event.preventDefault();
  const words = els.tenderKeywordText.value
    .split('\n')
    .map((word) => word.trim())
    .filter(Boolean);
  if (words.length > 40) {
    els.tenderKeywordMsg.className = 'msg is-bad';
    els.tenderKeywordMsg.textContent = t('admin.tenders.keywords.tooMany', adminLang);
    return;
  }
  els.tenderKeywordMsg.className = 'msg';
  els.tenderKeywordMsg.textContent = t('admin.tenders.form.saving', adminLang);
  try {
    const data = await api('/api/admin/tender-keywords', {
      method: 'POST',
      body: JSON.stringify({ keywords: words })
    });
    state.tenderKeywords = data.keywords || words;
    renderTenderKeywords();
    toggleTenderKeywordForm(false);
    toast(t('admin.tenders.keywords.saved', adminLang));
  } catch (err) {
    els.tenderKeywordMsg.className = 'msg is-bad';
    els.tenderKeywordMsg.textContent = err.message;
  }
}

function renderTenderLog() {
  if (!els.tenderLogBody) return;
  const rows = state.tenderScanLog || [];
  els.tenderLogBody.innerHTML = rows
    .map(
      (row) => `<tr>
        <td>${esc(fmtDateTime(row.startedAt))}</td>
        <td>${esc(row.sourceLabel || '—')}</td>
        <td><span class="status-pill ${
          row.status === 'ok' ? 'status-pill--active' : 'status-pill--pending'
        }">${esc(
          t(
            row.status === 'ok' ? 'admin.tenders.log.ok' : 'admin.tenders.log.error',
            adminLang
          )
        )}</span></td>
        <td>${esc(String(row.added || 0))}</td>
        <td>${esc(String(row.updated || 0))}</td>
        <td class="mono">${esc(tenderDurationText(row.durationMs))}</td>
        <td>${esc(row.message || '—')}</td>
      </tr>`
    )
    .join('');
  els.tenderLogEmpty.hidden = rows.length > 0;
}

function syncTenderSourceFields() {
  const kind = els.tenderSourceKind.value;
  els.tenderSourceQueryRow.hidden = kind === 'rss' || kind === 'ekapb';
  els.tenderSourceUrlRow.hidden = kind !== 'rss';
  if (els.tenderSourceEkapbHint) els.tenderSourceEkapbHint.hidden = kind !== 'ekapb';
}

function openTenderSourceEditor(id) {
  const source = id ? state.tenderSources.find((row) => row.id === id) : null;
  els.tenderSourceEditor.hidden = false;
  els.tenderSourceId.value = source?.id || '';
  els.tenderSourceLabel.value = source?.label || '';
  els.tenderSourceKind.value = source?.kind || 'ted';
  els.tenderSourceLookback.value = String(source?.lookbackDays || 30);
  els.tenderSourceQuery.value = source?.query || '';
  els.tenderSourceUrl.value = source?.url || '';
  els.tenderSourceEnabled.checked = source ? Boolean(source.enabled) : true;
  els.tenderSourceMsg.className = 'msg';
  els.tenderSourceMsg.textContent = '';
  syncTenderSourceFields();
  els.tenderSourceEditor.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function closeTenderSourceEditor() {
  els.tenderSourceEditor.hidden = true;
  els.tenderSourceForm.reset();
  els.tenderSourceId.value = '';
  els.tenderSourceMsg.className = 'msg';
  els.tenderSourceMsg.textContent = '';
}

async function saveTenderSource(event) {
  event.preventDefault();
  if (els.tenderSourceLabel.value.trim().length < 2) {
    els.tenderSourceMsg.className = 'msg is-bad';
    els.tenderSourceMsg.textContent = t('admin.tenders.sources.form.labelRequired', adminLang);
    return;
  }
  const id = els.tenderSourceId.value;
  const payload = {
    label: els.tenderSourceLabel.value.trim(),
    kind: els.tenderSourceKind.value,
    query: els.tenderSourceQuery.value.trim(),
    url: els.tenderSourceUrl.value.trim(),
    lookbackDays: Number(els.tenderSourceLookback.value) || 30,
    enabled: els.tenderSourceEnabled.checked
  };
  els.tenderSourceMsg.className = 'msg';
  els.tenderSourceMsg.textContent = t('admin.tenders.form.saving', adminLang);
  try {
    await api(
      id
        ? `/api/admin/tender-sources/${encodeURIComponent(id)}`
        : '/api/admin/tender-sources',
      { method: 'POST', body: JSON.stringify(payload) }
    );
    await loadTenders();
    closeTenderSourceEditor();
    toast(t('admin.tenders.sources.saved', adminLang));
  } catch (err) {
    els.tenderSourceMsg.className = 'msg is-bad';
    els.tenderSourceMsg.textContent = err.message;
  }
}

async function deleteTenderSource(id) {
  const source = state.tenderSources.find((row) => row.id === id);
  if (!source) return;
  if (
    !window.confirm(
      t('admin.tenders.sources.confirmDelete', adminLang, { label: source.label })
    )
  ) {
    return;
  }
  try {
    await api(`/api/admin/tender-sources/${encodeURIComponent(id)}`, { method: 'DELETE' });
    await loadTenders();
    toast(t('admin.tenders.sources.deleted', adminLang));
  } catch (err) {
    els.tenderMsg.className = 'msg is-bad';
    els.tenderMsg.textContent = err.message;
  }
}

async function updateReportStatus(kind, id, select) {

  if (kind === 'nonconformities' && select.value === 'closed') {
    const row = findNc(id);
    select.value = row?.status || 'open';
    if (row) openClosureWizard(row);
    return;
  }
  try {
    await api(`/api/admin/reports/${kind}/${id}`, {
      method: 'POST',
      body: JSON.stringify({ status: select.value })
    });
    toast(t('admin.reports.updated', adminLang));
    await loadReports();
  } catch (err) {
    toast(err.message);
  }
}

async function updateReportFields(kind, id, payload) {
  try {
    await submitReportUpdate(kind, id, payload);
    toast(t('admin.reports.updated', adminLang));
    await loadReports();
  } catch (err) {
    toast(err.message);
  }
}

async function loadAudit() {
  try {
    const data = await api('/api/admin/audit?limit=200');
    state.audit = data.entries || [];
    renderAudit();
  } catch (err) {
    toast(err.message);
  }
}

function auditLabel(prefix, value) {
  const key = `${prefix}.${value}`;
  const label = t(key, adminLang);
  return label === key ? value : label;
}

function renderAudit() {
  if (!els.auditBody) return;
  const rows = state.audit || [];
  els.auditBody.innerHTML = rows
    .map(
      (row) => `
      <tr>
        <td>${esc(fmtDateTime(row.createdAt))}</td>
        <td>${esc(row.actorName || row.actorRole || '—')}<br /><small>${esc(row.actorRole)}</small></td>
        <td>${esc(auditLabel('admin.audit.action', row.action))}</td>
        <td>${esc(auditLabel('admin.audit.entity', row.entity))}${
          row.entityId ? `<br /><small>#${esc(row.entityId)}</small>` : ''
        }</td>
        <td>${esc(row.summary)}</td>
      </tr>`
    )
    .join('');
  els.auditEmpty.hidden = rows.length > 0;
}

/* ---------------- şartnameler ---------------- */

let editingSpecId = '';

async function loadSpecsAdmin() {
  try {
    const data = await api('/api/admin/specs');
    state.specs = data.specs || [];
    state.specsLoaded = true;
    renderSpecs();
  } catch (err) {
    toast(err.message);
  }
}

function specSize(chars) {
  return t('admin.specs.size', adminLang, {
    n: Number(chars || 0).toLocaleString(localeFor(adminLang))
  });
}

function renderSpecs() {
  if (!els.specsBody) return;
  els.specsCount.textContent = String(state.specs.length);
  els.specsEmpty.hidden = state.specs.length > 0;
  els.specsBody.innerHTML = state.specs
    .map((spec) => {
      const badge = spec.isDefault
        ? ` <span class="chip">${esc(t('admin.specs.defaultBadge', adminLang))}</span>`
        : '';
      const defaultBtn = spec.isDefault
        ? ''
        : `<button class="btn btn--ghost btn--sm" type="button" data-spec-default="${esc(spec.id)}">${esc(t('admin.specs.makeDefault', adminLang))}</button>`;
      const accessBadge =
        spec.access === 'admin'
          ? ` <span class="chip">${esc(t('admin.specs.accessAdmin', adminLang))}</span>`
          : '';
      const tagged = spec.slug
        ? `<br /><small class="mono">@${esc(spec.slug)}${
            Array.isArray(spec.aliases) && spec.aliases.length
              ? ` · ${spec.aliases.map((tag) => `@${esc(tag)}`).join(' ')}`
              : ''
          }</small>`
        : '';
      return `
      <tr>
        <td>${esc(spec.country)}<br /><small>${esc(spec.company)}</small></td>
        <td>${esc(spec.title)}${badge}${accessBadge}${tagged}</td>
        <td>${esc(spec.version)}</td>
        <td class="mono">${esc(spec.effectiveDate || '—')}</td>
        <td>${esc(specSize(spec.chars))}</td>
        <td><div class="row-actions">
          <button class="btn btn--ghost btn--sm" type="button" data-spec-edit="${esc(spec.id)}">${esc(t('admin.specs.edit', adminLang))}</button>
          <button class="btn btn--ghost btn--sm" type="button" data-spec-impact="${esc(spec.id)}">${esc(t('admin.specs.impact', adminLang))}</button>
          ${defaultBtn}
          <button class="btn btn--danger btn--sm" type="button" data-spec-del="${esc(spec.id)}">${esc(t('common.delete', adminLang))}</button>
        </div></td>
      </tr>`;
    })
    .join('');
}

function openSpecEditor(spec) {
  editingSpecId = spec ? spec.id : '';
  els.specEditorTitle.textContent = t(
    spec ? 'admin.specs.editorEdit' : 'admin.specs.editorNew',
    adminLang
  );
  els.specCountry.value = spec ? spec.country || '' : '';
  els.specCompany.value = spec ? spec.company || '' : '';
  els.specTitle.value = spec ? spec.title || '' : '';
  els.specVersion.value = spec ? spec.version || '' : '';
  els.specEffective.value = spec ? spec.effectiveDate || '' : '';
  els.specSlug.value = spec ? spec.slug || '' : '';
  els.specAliases.value = spec && Array.isArray(spec.aliases) ? spec.aliases.join(', ') : '';
  els.specAccess.value = spec && spec.access === 'admin' ? 'admin' : 'staff';
  els.specContent.value = spec ? spec.content || '' : '';
  els.specMsg.textContent = '';
  els.specMsg.className = 'msg';
  if (typeof els.specEditor.showModal === 'function') els.specEditor.showModal();
  else els.specEditor.setAttribute('open', '');
  setTimeout(() => els.specCountry.focus({ preventScroll: true }), 60);
}

async function editSpec(id) {
  try {
    const data = await api(`/api/admin/specs/${encodeURIComponent(id)}`);
    openSpecEditor(data.spec);
  } catch (err) {
    toast(err.message);
  }
}

async function saveSpec(event) {
  event.preventDefault();
  const payload = {
    country: els.specCountry.value.trim(),
    company: els.specCompany.value.trim(),
    title: els.specTitle.value.trim(),
    version: els.specVersion.value.trim(),
    effectiveDate: els.specEffective.value,
    aliases: els.specAliases.value
      .split(/[,\s]+/)
      .map((tag) => tag.trim())
      .filter(Boolean),
    access: els.specAccess.value === 'admin' ? 'admin' : 'staff',
    content: els.specContent.value
  };
  if (editingSpecId) payload.id = editingSpecId;
  const submit = els.specForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  els.specMsg.textContent = t('admin.specs.saving', adminLang);
  els.specMsg.className = 'msg';
  try {
    await api('/api/admin/specs', { method: 'POST', body: JSON.stringify(payload) });
    els.specEditor.close();
    toast(t('admin.specs.saved', adminLang));
    await loadSpecsAdmin();
  } catch (err) {
    els.specMsg.textContent = err.message;
    els.specMsg.className = 'msg';
  } finally {
    submit.disabled = false;
  }
}

async function deleteSpec(spec) {
  const name = `${spec.company} ${spec.version}`;
  if (!confirm(t('admin.specs.deleteConfirm', adminLang, { title: name }))) return;
  try {
    await api(`/api/admin/specs/${encodeURIComponent(spec.id)}`, { method: 'DELETE' });
    toast(t('admin.specs.deleted', adminLang));
    await loadSpecsAdmin();
  } catch (err) {
    toast(err.message);
  }
}

async function makeSpecDefault(spec) {
  try {
    await api(`/api/admin/specs/${encodeURIComponent(spec.id)}/default`, {
      method: 'POST',
      body: '{}'
    });
    toast(t('admin.specs.defaultSet', adminLang));
    await loadSpecsAdmin();
  } catch (err) {
    toast(err.message);
  }
}

const SPEC_UPLOAD_MAX = 50 * 1024 * 1024;
const SPEC_UPLOAD_EXTS = ['pdf', 'docx', 'xlsx', 'xls', 'csv', 'txt'];

function specUploadError(status, data) {
  const code = data?.code || '';
  const ext = data?.ext || '';
  const keys = {
    legacy_doc: 'admin.specs.fileLegacyDoc',
    legacy_xls: 'admin.specs.fileLegacyXls',
    unsupported: 'admin.specs.fileUnsupported',
    mime: 'admin.specs.fileMime',
    empty: 'admin.specs.fileEmpty',
    empty_file: 'admin.specs.fileEmptyFile',
    too_large: 'admin.specs.tooLarge'
  };
  if (code === 'encoding') return data?.error || t('admin.specs.fileError', adminLang);
  if (keys[code]) return t(keys[code], adminLang, { ext });
  if (status === 413) return t('admin.specs.tooLarge', adminLang);
  if (status === 401) {
    showLogin();
    return t('admin.err.session', adminLang);
  }
  return data?.error || t('admin.specs.fileError', adminLang);
}

async function importSpecFile() {
  const file = els.specFile.files && els.specFile.files[0];
  els.specFile.value = '';
  if (!file) return;
  const dot = file.name.lastIndexOf('.');
  const ext = dot >= 0 ? file.name.slice(dot + 1).toLowerCase() : '';
  const showError = (message) => {
    els.specMsg.textContent = message;
    els.specMsg.className = 'msg';
  };
  if (ext === 'doc') {
    showError(t('admin.specs.fileLegacyDoc', adminLang));
    return;
  }
  if (ext === 'xls') {
    showError(t('admin.specs.fileLegacyXls', adminLang));
    return;
  }
  if (dot < 0 || !SPEC_UPLOAD_EXTS.includes(ext)) {
    showError(t('admin.specs.fileUnsupported', adminLang, { ext: ext ? `.${ext}` : '—' }));
    return;
  }
  if (file.size > SPEC_UPLOAD_MAX) {
    showError(t('admin.specs.tooLarge', adminLang));
    return;
  }
  els.specImport.disabled = true;
  els.specMsg.textContent = t('admin.specs.extracting', adminLang);
  els.specMsg.className = 'msg';
  try {
    const res = await fetch('/api/admin/specs/extract', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
        'X-Profesor-Filename': encodeURIComponent(file.name)
      },
      body: file
    });
    let data = null;
    try {
      data = await res.json();
    } catch {}
    if (!res.ok) throw new Error(specUploadError(res.status, data));
    els.specContent.value = data.text || '';
    const chars = Number(data.chars || 0).toLocaleString(localeFor(adminLang));
    let message = t('admin.specs.fileLoaded', adminLang, { name: file.name, chars });
    if (data.truncated) message += ` ${t('admin.specs.fileTruncated', adminLang)}`;
    els.specMsg.textContent = message;
    els.specMsg.className = 'msg is-ok';
  } catch (err) {
    showError(err.message);
  } finally {
    els.specImport.disabled = false;
  }
}

async function saveIdeaNote(id, button) {
  const idea = (state.reports?.ideas || []).find((row) => row.id === id);
  const input = $(`[data-report-note="${id}"]`);
  const select = $(`[data-report-status="ideas"][data-id="${id}"]`);
  if (!input || !select) return;
  button.disabled = true;
  try {
    await api(`/api/admin/reports/ideas/${id}`, {
      method: 'POST',
      body: JSON.stringify({ status: select.value, note: input.value.trim() })
    });
    toast(t('admin.reports.updated', adminLang));
    await loadReports();
  } catch (err) {
    toast(err.message);
  } finally {
    button.disabled = false;
  }
}

async function exportReportCsv(type) {
  try {
    const res = await fetch(
      `/api/admin/report.csv?type=${encodeURIComponent(type)}&days=${els.range.value}&lang=${encodeURIComponent(adminLang)}`,
      { credentials: 'same-origin', headers: deviceHeader() }
    );
    if (!res.ok) throw new Error(t('admin.err.server', adminLang));
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `profesor-${type}-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  } catch (err) {
    toast(err.message);
  }
}

/* ---------------- görünüm ---------------- */

function renderOverview() {
  const o = state.overview;
  if (!o) return;

  els.stTotal.textContent = o.total;
  els.stStaff.textContent = o.staffCount;
  els.stPending.textContent = o.pendingCount || 0;
  els.stTopics.textContent = o.topics.length;
  els.stNoMatch.textContent = o.noMatch;

  els.pendingCount.textContent = String(o.pendingCount || 0);
  els.pendingCount.classList.toggle('is-hot', (o.pendingCount || 0) > 0);
  if (els.staffCount) els.staffCount.textContent = String(o.staffCount || 0);

  renderTopics(o.topics);
  renderUnmatched(o.unmatched);
  renderRequests(o.pending || []);
  renderStaff(o.staff);
  renderAdminHome();
}

function renderAdminHome() {
  const overview = state.overview;
  const totals = state.qualityOverview?.totals;
  els.homeActiveStaff.textContent = overview
    ? String(overview.staffCount ?? 0)
    : '—';
  els.homePending.textContent = overview
    ? String(overview.pendingCount ?? 0)
    : '—';
  els.homeOpenNc.textContent = totals ? String(totals.openNc ?? 0) : '—';
  els.homeOpenCapa.textContent = totals ? String(totals.openCapa ?? 0) : '—';
  els.homeCalibrationDue.textContent = totals
    ? String(totals.calibrationDue ?? 0)
    : '—';
}

/* ---------------- sistem sağlığı ---------------- */

const HEALTH_WARNINGS = {
  aiNone: 'admin.health.warn.aiNone',
  aiAllCooling: 'admin.health.warn.aiAllCooling',
  diskLow: 'admin.health.warn.diskLow',
  backupMissing: 'admin.health.warn.backupMissing',
  backupStale: 'admin.health.warn.backupStale',
  backupCorrupt: 'admin.health.warn.backupCorrupt',
  errors: 'admin.health.warn.errors',
  aiExhausted: 'admin.health.warn.aiExhausted'
};

function fmtBytes(value) {
  const bytes = Math.max(0, Number(value) || 0);
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let size = bytes / 1024;
  let unit = 0;
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024;
    unit += 1;
  }
  return `${size >= 10 ? Math.round(size) : size.toFixed(1)} ${units[unit]}`;
}

function fmtSpan(seconds) {
  const total = Math.max(0, Math.round(Number(seconds) || 0));
  if (total < 60) return t('admin.health.spanSeconds', adminLang, { n: total });
  if (total < 3600) {
    return t('admin.health.spanMinutes', adminLang, { n: Math.floor(total / 60) });
  }
  if (total < 86400) {
    return t('admin.health.spanHours', adminLang, {
      h: Math.floor(total / 3600),
      m: Math.floor((total % 3600) / 60)
    });
  }
  return t('admin.health.spanDays', adminLang, {
    d: Math.floor(total / 86400),
    h: Math.floor((total % 86400) / 3600)
  });
}

function healthTile(label, value, note, tone) {
  return `<div class="health-tile${tone ? ` health-tile--${tone}` : ''}">
    <span>${esc(label)}</span>
    <strong>${esc(value)}</strong>
    <small>${esc(note || '')}</small>
  </div>`;
}

async function loadHealth() {
  if (!state.owner || !els.healthPanel) return;
  els.healthMsg.className = 'msg';
  els.healthMsg.textContent = '';
  try {
    state.health = await api('/api/admin/health');
    renderHealth();
  } catch (error) {
    els.healthMsg.className = 'msg is-bad';
    els.healthMsg.textContent = error.message;
  }
}

function renderHealth() {
  const data = state.health;
  if (!data) return;
  const req = data.requests || {};
  const db = data.db || {};
  const disk = data.disk || {};
  const backup = data.backup || {};
  const warnings = data.warnings || [];
  const lowDisk = Boolean(disk.freeBytes) && disk.freeBytes < 2 * 1024 ** 3;

  els.healthGrid.innerHTML = [
    healthTile(
      t('admin.health.uptime', adminLang),
      fmtSpan(data.uptimeSeconds),
      t('admin.health.since', adminLang, { time: fmtDateTime(data.startedAt) })
    ),
    healthTile(
      t('admin.health.rpm', adminLang),
      String(req.perMinute ?? 0),
      t('admin.health.requestsTotal', adminLang, { n: req.total ?? 0 })
    ),
    healthTile(
      t('admin.health.db', adminLang),
      fmtBytes(db.sizeBytes),
      t('admin.health.dbWal', adminLang, { size: fmtBytes(db.walBytes) })
    ),
    healthTile(
      t('admin.health.disk', adminLang),
      fmtBytes(disk.freeBytes),
      t('admin.health.diskOf', adminLang, { size: fmtBytes(disk.totalBytes) }),
      lowDisk ? 'warn' : ''
    ),
    healthTile(
      t('admin.health.backup', adminLang),
      backup.lastAt
        ? fmtSpan(backup.ageSeconds)
        : t('admin.health.backupNone', adminLang),
      backup.lastAt
        ? t('admin.health.backupMeta', adminLang, {
            count: backup.count ?? 0,
            size: fmtBytes(backup.sizeBytes)
          })
        : '',
      backup.lastAt ? '' : 'warn'
    ),
    healthTile(
      t('admin.health.errors', adminLang),
      String(req.s5xx ?? 0),
      t('admin.health.clientErrors', adminLang, { n: req.s4xx ?? 0 }),
      req.s5xx ? 'warn' : ''
    )
  ].join('');

  const items = warnings
    .filter((item) => HEALTH_WARNINGS[item.code])
    .map((item) => {
      const vars = { n: item.value ?? 0 };
      if (item.code === 'diskLow') vars.size = fmtBytes(item.value);
      if (item.code === 'backupStale') vars.age = fmtSpan(item.value);
      return `<li>${esc(t(HEALTH_WARNINGS[item.code], adminLang, vars))}</li>`;
    });
  els.healthWarnings.innerHTML = items.join('');
  els.healthWarnings.hidden = items.length === 0;
  els.healthOk.hidden = items.length > 0;
  els.healthStatus.textContent = items.length
    ? t('admin.health.warnCount', adminLang, { n: items.length })
    : t('admin.health.healthy', adminLang);
  els.healthStatus.className = `status-pill status-pill--${items.length ? 'pending' : 'active'}`;
  els.healthMeta.textContent = t('admin.health.meta', adminLang, {
    time: fmtDateTime(data.time),
    pid: data.pid ?? '—'
  });
}

function renderRequests(rows) {
  els.requests.innerHTML = '';
  els.requestsEmpty.hidden = rows.length > 0;
  rows.forEach((person) => {
    const card = document.createElement('article');
    card.className = 'request';
    const initial = (person.name || '?').trim().charAt(0).toLocaleUpperCase(localeFor(adminLang));
    card.innerHTML = `
      <div class="request__avatar" aria-hidden="true">${esc(initial || '?')}</div>
      <div class="request__body">
        <strong>${esc(person.name)}</strong>
        <span>${esc(deptLabel(person.department, adminLang))} · ${fmtDateTime(person.registeredAt)}</span>
      </div>
      <div class="request__actions">
        <button class="btn btn--primary" type="button" data-approve="${esc(person.id)}">${esc(t('common.approve', adminLang))}</button>
        <button class="btn btn--ghost" type="button" data-reject="${esc(person.id)}">${esc(t('common.reject', adminLang))}</button>
      </div>`;
    els.requests.appendChild(card);
  });
}

const TOAST_KEYS = {
  approve: 'admin.toast.approved',
  reject: 'admin.toast.rejected',
  block: 'admin.toast.blocked',
  unblock: 'admin.toast.unblocked',
  delete: 'admin.toast.deleted',
  'grant-admin': 'admin.toast.granted',
  'revoke-admin': 'admin.toast.revoked',
  'set-unit': 'admin.toast.unitGranted',
  'clear-unit': 'admin.toast.unitCleared',
  'grant-team': 'admin.toast.teamGranted',
  'clear-team': 'admin.toast.teamCleared'
};

async function staffAction(id, action) {
  try {
    await api(`/api/admin/staff/${encodeURIComponent(id)}`, {
      method: 'POST',
      body: JSON.stringify({ action })
    });
    toast(t(TOAST_KEYS[action] || 'admin.toast.done', adminLang));
    await loadOverview();
  } catch (err) {
    toast(err.message);
  }
}

let credTarget = null;

function openCredentials(person) {
  credTarget = person;
  els.credWho.textContent = `${person.name} · ${deptLabel(person.department, adminLang)}`;
  els.credUser.value = person.username || '';
  els.credPass.value = '';
  els.credMsg.textContent = '';
  els.credMsg.className = 'msg';
  if (typeof els.cred.showModal === 'function') els.cred.showModal();
  else els.cred.setAttribute('open', '');
  setTimeout(() => els.credUser.focus({ preventScroll: true }), 60);
}

function closeCredentials() {
  if (typeof els.cred.close === 'function') els.cred.close();
  else els.cred.removeAttribute('open');
  credTarget = null;
}

async function saveCredentials(event) {
  event.preventDefault();
  if (!credTarget) return;
  const username = els.credUser.value.trim().toLowerCase();
  const password = els.credPass.value;
  els.credMsg.textContent = '';
  els.credMsg.className = 'msg';
  try {
    await api(`/api/admin/staff/${encodeURIComponent(credTarget.id)}`, {
      method: 'POST',
      body: JSON.stringify({ action: 'set-credentials', username, password })
    });
    closeCredentials();
    toast(t('admin.cred.saved', adminLang));
    await loadOverview();
  } catch (err) {
    els.credMsg.textContent = err.message;
    els.credMsg.className = 'msg';
  }
}

async function resetPassword(person) {
  if (!confirm(t('admin.confirm.reset', adminLang))) return;
  try {
    const data = await api(`/api/admin/staff/${encodeURIComponent(person.id)}`, {
      method: 'POST',
      body: JSON.stringify({ action: 'reset-password' })
    });
    els.tempUser.textContent = data.username || person.username || '—';
    els.tempPass.textContent = data.temporaryPassword || '—';
    if (typeof els.temp.showModal === 'function') els.temp.showModal();
    else els.temp.setAttribute('open', '');
    await loadOverview();
  } catch (err) {
    toast(err.message);
  }
}

function closeTemp() {
  if (typeof els.temp.close === 'function') els.temp.close();
  else els.temp.removeAttribute('open');
  els.tempPass.textContent = '—';
}

function renderTopics(topics) {
  els.topics.innerHTML = '';
  els.topicsEmpty.hidden = topics.length > 0;

  topics.forEach((topic, index) => {
    const card = document.createElement('article');
    card.className = 'topic';

    const deps = topic.departments
      .slice(0, 3)
      .map((d) => `<span>${esc(deptLabel(d.name, adminLang))} · ${d.count}</span>`)
      .join('');
    const samples = topic.samples
      .slice(0, 3)
      .map((s) => `<li>${esc(s)}</li>`)
      .join('');
    const title = topic.title || topic.id;
    const category = topic.category;
    const meta = t('admin.topics.meta', adminLang, {
      count: topic.count,
      staff: topic.staff,
      date: fmtDate(topic.lastAt)
    });

    card.innerHTML = `
      <div class="topic__rank">${String(index + 1).padStart(2, '0')}</div>
      <div>
        <div class="topic__head">
          <h3>${esc(title)}</h3>
          ${category ? `<span class="chip">${esc(category)}</span>` : ''}
        </div>
        <div class="topic__meta">${esc(meta)}</div>
        ${deps ? `<div class="topic__deps">${deps}</div>` : ''}
        ${samples ? `<ul class="topic__samples">${samples}</ul>` : ''}
      </div>
      <div class="topic__actions">
        <button class="btn btn--primary" type="button" data-draft="${esc(topic.id)}">${esc(t('admin.topics.draft', adminLang))}</button>
      </div>`;

    els.topics.appendChild(card);
  });
}

function renderUnmatched(rows) {
  els.unmatched.innerHTML = '';
  els.unmatchedEmpty.hidden = rows.length > 0;
  rows.slice(0, 12).forEach((row) => {
    const li = document.createElement('li');
    const dept = row.department ? ` · ${esc(deptLabel(row.department, adminLang))}` : '';
    li.innerHTML = `
      <span>${esc(row.text)}</span>
      <small>${esc(row.staff_name || '')}${dept} · ${fmtDate(row.created_at)}</small>`;
    els.unmatched.appendChild(li);
  });
}

function staffInFilter(person) {
  if (!state.staffFilter) return true;
  if (state.staffFilter !== 'active') {
    return (person.status || 'active') === state.staffFilter;
  }
  const days = Number(state.overview?.days);
  const since = !Number.isFinite(days) || days <= 0
    ? 0
    : Math.floor(Date.now() / 1000) - days * 86400;
  return (person.status || 'active') === 'active' && (person.lastSeen || 0) >= since;
}

function renderStaff(rows) {
  const visible = rows.filter(staffInFilter);
  els.staffBody.innerHTML = '';
  els.staffEmpty.hidden = visible.length > 0 || Boolean(state.staffFilter);
  els.staffEmptyFilter.hidden = visible.length > 0 || !state.staffFilter;
  const owner = state.owner;
  visible.forEach((person) => {
    const topics = person.topTopics.length
      ? person.topTopics
          .map((topic) => `<span class="chip">${esc(topic.title)}</span>`)
          .join('')
      : '<span style="color:var(--muted)">—</span>';
    const status = person.status || 'active';
    const isAdminRow = person.role === 'admin';
    const isUnitRow = person.role === 'unit_admin';
    const isLeadRow = person.role === 'team_lead';
    const roleClass = isAdminRow ? 'admin' : isUnitRow || isLeadRow ? 'unit' : 'staff';
    const actions = [];
    if (status === 'pending') {
      actions.push(`<button class="btn btn--primary btn--sm" type="button" data-staff-action="approve" data-id="${esc(person.id)}">${esc(t('common.approve', adminLang))}</button>`);
      if (owner) {
        actions.push(`<button class="btn btn--ghost btn--sm" type="button" data-staff-action="reject" data-id="${esc(person.id)}">${esc(t('common.reject', adminLang))}</button>`);
      }
    }
    if (owner && status === 'active' && !isAdminRow) {
      actions.push(`<button class="btn btn--ghost btn--sm" type="button" data-staff-action="block" data-id="${esc(person.id)}">${esc(t('admin.action.block', adminLang))}</button>`);
    }
    if (owner && status === 'blocked' && !isAdminRow) {
      actions.push(`<button class="btn btn--ghost btn--sm" type="button" data-staff-action="unblock" data-id="${esc(person.id)}">${esc(t('admin.action.unblock', adminLang))}</button>`);
    }
    if (owner && status === 'active' && !isAdminRow) {
      actions.push(`<button class="btn btn--ghost btn--sm" type="button" data-staff-action="grant-admin" data-id="${esc(person.id)}">${esc(t('admin.action.grant', adminLang))}</button>`);
    }
    if (owner && status === 'active' && !isAdminRow && !isUnitRow && !isLeadRow) {
      actions.push(`<button class="btn btn--ghost btn--sm" type="button" data-staff-action="set-unit" data-id="${esc(person.id)}">${esc(t('admin.action.grantUnit', adminLang))}</button>`);
    }
    if (owner && status === 'active' && !isAdminRow && !isUnitRow && !isLeadRow) {
      actions.push(`<button class="btn btn--ghost btn--sm" type="button" data-staff-action="grant-team" data-id="${esc(person.id)}">${esc(t('admin.action.grantTeam', adminLang))}</button>`);
    }
    if (owner && isLeadRow) {
      actions.push(`<button class="btn btn--ghost btn--sm" type="button" data-staff-action="clear-team" data-id="${esc(person.id)}">${esc(t('admin.action.revokeTeam', adminLang))}</button>`);
    }
    if (owner && isUnitRow) {
      actions.push(`<button class="btn btn--ghost btn--sm" type="button" data-staff-action="clear-unit" data-id="${esc(person.id)}">${esc(t('admin.action.revokeUnit', adminLang))}</button>`);
    }
    if (owner && isAdminRow) {
      actions.push(`<button class="btn btn--ghost btn--sm" type="button" data-staff-action="revoke-admin" data-id="${esc(person.id)}">${esc(t('admin.action.revoke', adminLang))}</button>`);
    }
    if (owner && !isAdminRow) {
      actions.push(`<button class="btn btn--danger btn--sm" type="button" data-staff-action="delete" data-id="${esc(person.id)}">${esc(t('common.delete', adminLang))}</button>`);
    }
    if (owner) {
      actions.push(`<button class="btn btn--ghost btn--sm" type="button" data-staff-action="set-credentials" data-id="${esc(person.id)}">${esc(t('admin.action.credentials', adminLang))}</button>`);
      actions.push(`<button class="btn btn--ghost btn--sm" type="button" data-staff-action="reset-password" data-id="${esc(person.id)}">${esc(t('admin.action.reset', adminLang))}</button>`);
    }

    const userLine = person.username
      ? `<span class="person__user">${esc(person.username)}</span>`
      : `<span class="person__user">${esc(t('admin.staff.noUsername', adminLang))}</span>`;

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><b>${esc(person.name)}</b>${userLine}</td>
      <td>${esc(deptLabel(person.department, adminLang))}</td>
      <td><span class="status-pill status-pill--${esc(status)}">${esc(statusLabel(status))}</span></td>
      <td><span class="chip role-chip role-chip--${roleClass}">${esc(roleLabel(person.role))}</span></td>
      <td>${person.count}</td>
      <td>${topics}</td>
      <td class="mono">${fmtDate(person.lastSeen)}</td>
      <td><div class="row-actions">${actions.join('')}</div></td>`;
    els.staffBody.appendChild(tr);
  });
}

function moduleMeta(module) {
  const parts = [];
  if (module.department) parts.push(deptLabel(module.department, adminLang));
  parts.push(`${module.duration} ${t('common.minutes', adminLang)}`);
  parts.push(`${module.objectives.length} ${t('common.objectives', adminLang)}`);
  parts.push(`${module.quiz.length} ${t('common.questions', adminLang)}`);
  parts.push(fmtDate(module.createdAt));
  return parts.join(' · ');
}

function renderModules() {
  els.modules.innerHTML = '';
  els.modulesEmpty.hidden = state.modules.length > 0;

  state.modules.forEach((module) => {
    const card = document.createElement('article');
    card.className = 'module';
    card.innerHTML = `
      <div>
        <h3>${esc(module.title)}</h3>
        <p>${esc(moduleMeta(module))}</p>
      </div>
      <div class="module__actions">
        <button class="btn btn--primary" type="button" data-assign="${module.id}">${esc(t('admin.modules.assign', adminLang))}</button>
        <button class="btn" type="button" data-view="${module.id}">${esc(t('admin.modules.view', adminLang))}</button>
        <button class="btn btn--ghost" type="button" data-print="${module.id}">${esc(t('admin.modules.print', adminLang))}</button>
        <button class="btn btn--danger" type="button" data-del="${module.id}">${esc(t('common.delete', adminLang))}</button>
      </div>`;
    els.modules.appendChild(card);
  });
}

/* ---------------- eğitim taslağı ---------------- */

function findTopic(id) {
  return state.overview?.topics.find((t) => t.id === id) || null;
}

function buildDraft(topic) {
  const entry = KB.find((e) => e.id === topic.id);
  const points = (entry?.points || []).slice(0, 8);
  const formulas = (entry?.formulas || []).slice(0, 4);
  const standards = entry?.standards || [];
  const department = topic.departments[0]?.name || '';
  const title = entry?.title || topic.title || topic.id;

  const content = [
    '## Kapsam',
    entry?.summary || title,
    standards.length ? `\n**İlgili standartlar:** ${standards.join(', ')}` : '',
    entry?.body ? `\n## Neden önemli\n${entry.body}` : '',
    points.length ? `\n## Ana noktalar\n${points.map((p) => `- ${p}`).join('\n')}` : '',
    formulas.length
      ? `\n## Kritik değerler\n${formulas.map((f) => `- **${f.label}:** \`${f.expr}\``).join('\n')}`
      : '',
    '\n## Üretimde uygulama\n- Bu konuyu ilgili iş talimatı ve kontrol listesiyle eşleştirin.\n- Tereddütte sınır değerleri güncel standarttan doğrulayın.\n- Sapmaları kayıt altına alın ve şef onayına sunun.',
    topic.samples.length
      ? `\n## Personelin son soruları\n${topic.samples.map((s) => `- ${s}`).join('\n')}`
      : ''
  ]
    .filter(Boolean)
    .join('\n');

  const objectives = [
    `${title} kapsamındaki standartları ve temel tanımları açıklar.`,
    'Kritik parametreleri ve sınır değerleri listeler.',
    ...points.slice(0, 4)
  ].slice(0, 7);

  const quiz = [
    {
      q: `${title} hangi standartlara dayanır?`,
      a: standards.length ? standards.join(', ') : 'İlgili kurumsal kayıtlar.'
    },
    {
      q: 'Bu konuda kritik parametreler nelerdir?',
      a: points.slice(0, 3).join(' ') || (entry?.summary || '')
    },
    {
      q: 'Üretimde veya testte bu konuda en sık yapılan hata nedir, nasıl önlenir?',
      a: 'Tartışma sorusu — saha örnekleri ve kök neden analiziyle ele alınmalı.'
    },
    {
      q: 'Hangi durumda uzman veya şef onayı gerekir?',
      a: 'Sınır değer aşımı, standart yorumu belirsizliği ve emniyet kritik kararlarda.'
    }
  ];

  const duration = Math.min(90, Math.max(30, Math.round((points.length * 7 + 20) / 5) * 5));

  return {
    topicId: topic.id,
    title,
    department: DEPARTMENTS.includes(department) ? department : '',
    duration,
    objectives,
    content,
    quiz,
    source: 'local'
  };
}

function openEditor(topic) {
  state.topic = topic;
  const draft = buildDraft(topic);
  els.editorTopic.textContent = t('admin.editor.topicLine', adminLang, {
    title: topic.title || topic.id,
    count: topic.count
  });
  els.mTitle.value = draft.title;
  els.mDept.value = draft.department;
  els.mDuration.value = draft.duration;
  els.mObjectives.value = draft.objectives.join('\n');
  els.mContent.value = draft.content;
  els.mQuiz.value = draft.quiz.map((q) => `${q.q} | ${q.a}`).join('\n');
  els.editor.showModal();
}

function editorPayload() {
  const objectives = els.mObjectives.value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const quiz = els.mQuiz.value
    .split('\n')
    .map((line) => {
      const idx = line.indexOf('|');
      if (idx < 0) return null;
      const q = line.slice(0, idx).trim();
      const a = line.slice(idx + 1).trim();
      return q ? { q, a } : null;
    })
    .filter(Boolean);

  return {
    topicId: state.topic?.id || '',
    title: els.mTitle.value.trim(),
    department: els.mDept.value,
    duration: Number(els.mDuration.value) || 45,
    objectives,
    content: els.mContent.value.trim(),
    quiz,
    source: 'local'
  };
}

async function saveModule(event) {
  event.preventDefault();
  const payload = editorPayload();
  if (!payload.title) {
    toast(t('admin.toast.titleRequired', adminLang));
    return;
  }
  try {
    await api('/api/admin/modules', { method: 'POST', body: JSON.stringify(payload) });
    els.editor.close();
    toast(t('admin.toast.moduleSaved', adminLang));
    await loadModules();
    switchTab('content');
  } catch (err) {
    toast(err.message);
  }
}

/* ---------------- görüntüle / yazdır ---------------- */

function moduleBody(module) {
  const objectives = module.objectives.length
    ? `<h2>${esc(t('admin.md.objectives', adminLang))}</h2><ul>${module.objectives.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>`
    : '';
  const quiz = module.quiz.length
    ? `<section class="quiz"><h2>${esc(t('admin.md.quiz', adminLang))}</h2><dl>${module.quiz
        .map((q) => `<dt>${esc(q.q)}</dt><dd>${esc(q.a)}</dd>`)
        .join('')}</dl></section>`
    : '';
  return `${objectives}${renderMarkdown(module.content || '')}${quiz}`;
}

function updateViewerMeta(module) {
  const dept = module.department ? deptLabel(module.department, adminLang) : t('common.general', adminLang);
  els.viewerMeta.textContent = `${dept} · ${module.duration} ${t('common.minutes', adminLang)} · ${fmtDate(module.createdAt)}`;
}

function openViewer(module) {
  state.viewing = module;
  els.viewerTitle.textContent = module.title;
  updateViewerMeta(module);
  els.viewerBody.innerHTML = moduleBody(module);
  els.viewer.showModal();
}

function printModule(module) {
  const win = window.open('', '_blank');
  if (!win) {
    toast(t('admin.toast.printBlocked', adminLang));
    return;
  }
  const dept = module.department ? deptLabel(module.department, adminLang) : t('common.general', adminLang);
  const meta = `${esc(dept)} · ${module.duration} ${esc(t('common.minutes', adminLang))} · ${new Date(module.createdAt * 1000).toLocaleDateString(localeFor(adminLang))}`;
  const html = `<!doctype html><html lang="${esc(adminLang)}"><head><meta charset="utf-8">
<title>${esc(module.title)}</title>
<style>
  body{font:14px/1.65 -apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;color:#111;max-width:760px;margin:32px auto;padding:0 24px}
  h1{font-size:24px;margin:0 0 4px}h2{font-size:16px;margin:22px 0 6px;border-bottom:1px solid #ddd;padding-bottom:4px}
  .meta{color:#666;font-size:12px;margin-bottom:18px}
  code{background:#f2f2f2;padding:1px 5px;border-radius:4px;font-size:12.5px}
  pre{background:#f6f6f6;padding:10px;border-radius:6px;overflow:auto}
  ul{padding-left:20px}dt{font-weight:600;margin-top:10px}dd{margin:2px 0 0;color:#444}
  .quiz{border-top:1px solid #ddd;margin-top:20px}
  @media print{body{margin:0}}
</style></head><body>
<h1>${esc(module.title)}</h1>
<p class="meta">${meta}</p>
${moduleBody(module)}
</body></html>`;
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 350);
}

async function deleteModule(id) {
  if (!confirm(t('admin.confirm.deleteModule', adminLang))) return;
  try {
    await api(`/api/admin/modules/${id}`, { method: 'DELETE' });
    toast(t('admin.toast.moduleDeleted', adminLang));
    await loadModules();
  } catch (err) {
    toast(err.message);
  }
}

/* ---------------- dışa aktarma ---------------- */

async function exportCsv() {
  try {
    const res = await fetch(`/api/admin/export.csv?lang=${encodeURIComponent(adminLang)}`, {
      credentials: 'same-origin',
      headers: deviceHeader()
    });
    if (!res.ok) {
      throw new Error(t(res.status === 401 ? 'admin.err.session' : 'admin.err.server', adminLang));
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `profesor-questions-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  } catch (err) {
    toast(err.message);
  }
}

/* ---------------- ürün dosyaları ---------------- */

function trStageLabel(stage) {
  return t(`admin.products.stage.${stage}`, adminLang);
}

function trGateLabel(status) {
  return t(`admin.products.gate.${status}`, adminLang);
}

function trActionLabel(action) {
  return t(`admin.products.action.${action}`, adminLang);
}

function trBlockerLabel(blocker) {
  if (blocker.type === 'nc') {
    return t('admin.products.blockers.nc', adminLang, {
      refs: (blocker.refs || []).join(', ') || '—'
    });
  }
  if (blocker.type === 'measurement_missing') {
    return t('admin.products.blockers.measurement_missing', adminLang);
  }
  if (blocker.type === 'measurement_failed') {
    return t('admin.products.blockers.measurement_failed', adminLang, {
      refs: (blocker.refs || []).map(trParamLabel).join(', ') || '—'
    });
  }
  if (blocker.type === 'measurement_unverified') {
    return t('admin.products.blockers.measurement_unverified', adminLang);
  }
  return t('admin.products.blockers.sequence', adminLang);
}

function trParamLabel(key) {
  const label = t(`admin.measurements.param.${key}`, adminLang);
  return label === `admin.measurements.param.${key}` ? key : label;
}

function trTestLabel(type) {
  const label = t(`admin.measurements.test.${type}`, adminLang);
  return label === `admin.measurements.test.${type}` ? type : label;
}

function trMeasureStatusLabel(status) {
  return t(`admin.measurements.status.${status}`, adminLang);
}

function trNum(value, decimals = 4) {
  if (value === null || value === undefined || value === '') return '—';
  const num = Number(value);
  if (!Number.isFinite(num)) return '—';
  return num.toLocaleString(localeFor(adminLang), {
    maximumFractionDigits: decimals
  });
}

function trLimitText(item) {
  if (item.specMin === null && item.specMax === null) {
    return t('admin.measurements.noLimits', adminLang);
  }
  const parts = [];
  if (item.specMin !== null) parts.push(`≥ ${trNum(item.specMin, 4)}`);
  if (item.specMax !== null) parts.push(`≤ ${trNum(item.specMax, 4)}`);
  return parts.join(' · ');
}

function trGateChips(item) {
  const cls = item.stale ? 'is-stale' : `is-${item.status}`;
  const suffix = item.stale
    ? ` · ${esc(t('admin.products.gate.stale', adminLang))}`
    : '';
  return `<span class="gate-chip ${cls}">${esc(trStageLabel(item.stage))} · ${esc(
    trGateLabel(item.status)
  )}${suffix}</span>`;
}

/* ---------------- iş emirleri ---------------- */

function woStatusText(status) {
  return t(`admin.workorders.status.${status}`, adminLang);
}

function woStatusTone(status) {
  if (status === 'completed') return 'active';
  if (status === 'active') return 'pending';
  return 'muted';
}

function woIsPendingPre(item) {
  return (item.units || []).some(
    (unit) => unit.preStatus === 'pending' && !unit.quarantine
  );
}

function woIsPendingFinal(item) {
  return (item.units || []).some(
    (unit) =>
      unit.preStatus === 'confirmed' &&
      unit.finalStatus === 'pending' &&
      !unit.quarantine
  );
}

function woHasQuarantine(item) {
  return (item.units || []).some((unit) => unit.quarantine);
}

function woMatchesFilters(item) {
  if (state.woStat === 'active' && item.status !== 'active') return false;
  if (state.woStat === 'pre' && !woIsPendingPre(item)) return false;
  if (state.woStat === 'final' && !woIsPendingFinal(item)) return false;
  if (state.woStat === 'quarantine' && !woHasQuarantine(item)) return false;
  const needle = sopFold(state.woQuery);
  if (!needle) return true;
  return sopFold(
    [
      item.code,
      item.designNo,
      item.customer,
      item.quoteCode,
      (item.locations || []).join(' ')
    ].join(' ')
  ).includes(needle);
}

async function loadWorkOrders() {
  if (state.mode === 'unit') return;
  els.woMsg.className = 'msg';
  els.woMsg.textContent = '';
  try {
    const data = await api('/api/admin/work-orders');
    state.workorders = data.items || [];
    state.workordersLoaded = true;
    renderWorkOrders();
  } catch (err) {
    els.woMsg.className = 'msg is-bad';
    els.woMsg.textContent = err.message;
  }
}

function setWoStat(kind) {
  const clearing = kind === 'total' || state.woStat === kind;
  state.woStat = clearing ? '' : kind;
  renderWorkOrders();
}

function renderWorkOrders() {
  if (!els.woBody) return;
  const items = state.workorders || [];
  const visible = items.filter(woMatchesFilters);
  els.woStatTotal.textContent = String(items.length);
  els.woStatActive.textContent = String(
    items.filter((item) => item.status === 'active').length
  );
  els.woStatPre.textContent = String(items.filter(woIsPendingPre).length);
  els.woStatFinal.textContent = String(items.filter(woIsPendingFinal).length);
  els.woStatQuarantine.textContent = String(
    items.filter(woHasQuarantine).length
  );
  if (els.workOrderCount) {
    els.workOrderCount.textContent = String(
      items.filter((item) => item.status !== 'completed').length
    );
  }
  const active = markStatButtons(
    els.woStats,
    '[data-wo-stat]',
    'woStat',
    state.woStat
  );
  setStatBar(els.woStats, active, visible.length, () =>
    setWoStat(state.woStat)
  );
  els.woBody.innerHTML = visible
    .map((item) => {
      const scope = [item.rating, item.voltage].filter(Boolean).join(' · ');
      const quarantine = item.quarantineCount
        ? `<span class="gate-chip is-fail">${item.quarantineCount}</span>`
        : '—';
      return `<tr>
        <td><button class="link-btn" type="button" data-wo-open="${esc(
          item.id
        )}">${esc(item.code)}</button>${
          item.sasNo ? `<br><small class="mono">${esc(item.sasNo)}</small>` : ''
        }${
          item.quoteCode ? `<br><small>${esc(item.quoteCode)}</small>` : ''
        }</td>
        <td>${esc(item.designNo || '—')}</td>
        <td>${esc(item.customer || '—')}${
          scope ? `<br><small>${esc(scope)}</small>` : ''
        }</td>
        <td><strong>${item.finalCount}/${item.unitCount}</strong></td>
        <td><span class="gate-chip ${
          item.preCount === item.unitCount ? 'is-pass' : 'is-waived'
        }">${item.preCount}/${item.unitCount}</span></td>
        <td><span class="gate-chip ${
          item.finalCount === item.unitCount ? 'is-pass' : 'is-waived'
        }">${item.finalCount}/${item.unitCount}</span></td>
        <td>${quarantine}</td>
        <td>${esc((item.locations || []).join(' · ') || '—')}</td>
        <td class="mono">${esc(fmtDateTime(item.updatedAt))}</td>
      </tr>`;
    })
    .join('');
  els.woEmpty.hidden = visible.length > 0;
}

async function openWorkOrder(id) {
  try {
    const data = await api(`/api/admin/work-orders/${encodeURIComponent(id)}`);
    state.workOrder = data.item;
    renderWorkOrder();
    loadParts(data.item.designNo);
    if (!els.woSheet.open) els.woSheet.showModal();
  } catch (err) {
    toast(err.message);
  }
}

function woBlockerLabel(blocker) {
  if (blocker.type === 'quarantine') {
    return t('admin.workorders.blocker.quarantine', adminLang);
  }
  if (blocker.type === 'pre') {
    return t('admin.workorders.blocker.pre', adminLang);
  }
  if (blocker.type === 'nc') {
    return t('admin.workorders.blocker.nc', adminLang, {
      refs: (blocker.refs || []).filter(Boolean).join(', ') || '—'
    });
  }
  if (blocker.type === 'part_match') {
    const base = t('admin.workorders.blocker.partMatch', adminLang, {
      count: blocker.count || 0
    });
    const details = (blocker.subassemblies || []).map((bucket) =>
      t('admin.workorders.part.matchSubassembly', adminLang, {
        label: bucket.label,
        spread:
          bucket.spreadPct == null ? '—' : Number(bucket.spreadPct).toFixed(2),
        dev:
          bucket.maxDevPct == null
            ? '—'
            : `${bucket.maxDevPct >= 0 ? '+' : ''}${Number(
                bucket.maxDevPct
              ).toFixed(2)}`
      })
    );
    return details.length ? `${base} (${details.join(' · ')})` : base;
  }
  return blocker.type;
}

function woUnitActionButtons(unit) {
  const actions = [];
  if (unit.quarantine) {
    actions.push(
      `<button class="btn btn--primary btn--sm" type="button" data-wo-unit-action="release" data-wo-unit-id="${esc(
        unit.id
      )}">${esc(t('admin.workorders.action.release', adminLang))}</button>`
    );
  } else {
    actions.push(
      `<button class="btn btn--danger btn--sm" type="button" data-wo-unit-action="quarantine" data-wo-unit-id="${esc(
        unit.id
      )}">${esc(t('admin.workorders.action.quarantine', adminLang))}</button>`
    );
  }
  if (unit.preStatus === 'confirmed') {
    actions.push(
      `<button class="btn btn--ghost btn--sm" type="button" data-wo-unit-action="pre-reset" data-wo-unit-id="${esc(
        unit.id
      )}">${esc(t('admin.workorders.action.reset', adminLang))}</button>`
    );
  } else if (!unit.quarantine) {
    actions.push(
      `<button class="btn btn--primary btn--sm" type="button" data-wo-unit-action="pre" data-wo-unit-id="${esc(
        unit.id
      )}">${esc(t('admin.workorders.action.pre', adminLang))}</button>`
    );
  }
  if (unit.finalStatus === 'confirmed') {
    actions.push(
      `<button class="btn btn--ghost btn--sm" type="button" data-wo-unit-action="final-reset" data-wo-unit-id="${esc(
        unit.id
      )}">${esc(t('admin.workorders.action.reset', adminLang))}</button>`
    );
  } else if (!unit.quarantine && unit.preStatus === 'confirmed') {
    actions.push(
      `<button class="btn btn--primary btn--sm" type="button" data-wo-unit-action="final" data-wo-unit-id="${esc(
        unit.id
      )}">${esc(t('admin.workorders.action.final', adminLang))}</button>`
    );
  }
  if (!unit.quarantine && unit.finalStatus !== 'confirmed') {
    actions.push(
      `<button class="btn btn--ghost btn--sm" type="button" data-wo-unit-action="parts" data-wo-unit-id="${esc(
        unit.id
      )}">${esc(t('admin.workorders.action.parts', adminLang))}</button>`
    );
  }
  if (
    (unit.openNcs || []).length &&
    (unit.partMatch?.count || 0) === 3 &&
    !unit.quarantine &&
    unit.finalStatus !== 'confirmed'
  ) {
    actions.push(
      `<button class="btn btn--ghost btn--sm" type="button" data-wo-unit-action="replace" data-wo-unit-id="${esc(
        unit.id
      )}">${esc(t('admin.workorders.replace.action', adminLang))}</button>`
    );
  }
  actions.push(
    `<button class="btn btn--ghost btn--sm" type="button" data-wo-unit-action="location" data-wo-unit-id="${esc(
      unit.id
    )}">${esc(t('admin.workorders.action.location', adminLang))}</button>`
  );
  return actions.join('');
}

function woConfirmChip(status) {
  if (status === 'confirmed') {
    return `<span class="gate-chip is-pass">${esc(
      t('admin.workorders.chip.confirmed', adminLang)
    )}</span>`;
  }
  return `<span class="gate-chip is-waived">${esc(
    t('admin.workorders.chip.pending', adminLang)
  )}</span>`;
}

function woPartCell(unit) {
  const match = unit.partMatch || {};
  const count = match.count || 0;
  if (!count) return '—';
  const pct = (value) =>
    value == null ? '—' : `%${Number(value).toFixed(2)}`;
  if (!match.complete) {
    return `<span class="gate-chip is-waived">${count}/3</span><br><small>${esc(
      t('admin.workorders.part.measurePending', adminLang)
    )}</small>`;
  }
  const chip = match.passed ? 'is-pass' : 'is-fail';
  const buckets = match.subassemblies || [];
  if (buckets.length) {
    const chips = buckets
      .map((bucket) => {
        const tone = bucket.ok ? 'is-pass' : 'is-fail';
        const spread =
          bucket.spreadPct == null
            ? '—'
            : `%${Number(bucket.spreadPct).toFixed(2)}`;
        const dev =
          bucket.maxDevPct == null
            ? ''
            : ` / ${bucket.maxDevPct >= 0 ? '+' : ''}${Number(
                bucket.maxDevPct
              ).toFixed(2)}%`;
        return `<span class="gate-chip ${tone}">${esc(bucket.label)} ${esc(
          spread
        )}${esc(dev)}</span>`;
      })
      .join(' ');
    return `<span class="gate-chip ${chip}">${count}/3</span> ${chips}<br><small>${esc(
      t('admin.workorders.part.toleranceShort', adminLang, {
        pct: match.tolerancePct
      })
    )}</small>`;
  }
  return `<span class="gate-chip ${chip}">${count}/3</span> <span class="gate-chip ${chip}">Giriş ${esc(
    pct(match.in_side.spreadPct)
  )}</span> <span class="gate-chip ${chip}">Çıkış ${esc(
    pct(match.out_side.spreadPct)
  )}</span><br><small>${esc(
    t('admin.workorders.part.toleranceShort', adminLang, {
      pct: match.tolerancePct
    })
  )}</small>`;
}

function woRouteStrip(unit) {
  const route = unit.route || [];
  if (!unit.routed || !route.length) return '';
  const steps = route
    .map((step) => {
      const tone =
        step.state === 'done' || step.state === 'active' ? step.state : 'waiting';
      return `<span class="route-strip__step is-${tone}" title="${esc(
        step.unit || ''
      )}"><span class="route-strip__dot"></span>${esc(step.label)}</span>`;
    })
    .join('<span class="route-strip__link"></span>');
  return `<span class="route-strip" aria-label="${esc(
    t('admin.workorders.route.label', adminLang)
  )}">${steps}</span>`;
}

function renderWorkOrder() {
  const wo = state.workOrder;
  if (!wo || !els.woTitle) return;
  els.woTitle.textContent = wo.code || '—';
  els.woMeta.textContent = [
    wo.sasNo,
    wo.designNo,
    wo.customer,
    wo.rating,
    wo.voltage,
    wo.quoteCode
  ]
    .filter(Boolean)
    .join(' · ');
  els.woQuoteBtn.hidden = !wo.quoteId;
  els.woFacts.innerHTML = [
    trFact(t('admin.workorders.col.sas', adminLang), wo.sasNo),
    trFact(t('admin.workorders.col.design', adminLang), wo.designNo),
    trFact(t('admin.workorders.col.customer', adminLang), wo.customer),
    trFact(t('admin.workorders.units', adminLang), String(wo.unitCount)),
    trFact(t('admin.workorders.create.rating', adminLang), wo.rating),
    trFact(t('admin.workorders.create.voltage', adminLang), wo.voltage),
    trFact(t('admin.workorders.quote', adminLang), wo.quoteCode),
    trFact(t('admin.workorders.statusLabel', adminLang), woStatusText(wo.status)),
    trFact(t('admin.workorders.createdBy', adminLang), wo.createdBy),
    trFact(t('admin.workorders.col.updated', adminLang), fmtDateTime(wo.updatedAt))
  ].join('');
  const units = wo.units || [];
  els.woUnitBody.innerHTML = units
    .map((unit) => {
      const serialCell = unit.serialNo
        ? `<strong>${esc(unit.serialNo)}</strong>${
            unit.profesorId ? `<br><small>${esc(unit.profesorId)}</small>` : ''
          }`
        : '—';
      const ncChips = (unit.openNcs || [])
        .map(
          (nc) =>
            `<span class="gate-chip is-fail">${esc(nc.refNo || '#' + nc.id)}</span>`
        )
        .join(' ');
      const preMeta = unit.preAt
        ? `<br><small>${esc(
            [unit.preBy, fmtDate(unit.preAt)].filter(Boolean).join(' · ')
          )}</small>`
        : '';
      const finalMeta = unit.finalAt
        ? `<br><small>${esc(
            [unit.finalBy, fmtDate(unit.finalAt)].filter(Boolean).join(' · ')
          )}</small>`
        : '';
      const quarantineCell = unit.quarantine
        ? `<span class="gate-chip is-fail" title="${esc(
            unit.quarantineReason
          )}">${esc(t('admin.workorders.chip.quarantine', adminLang))}</span>` +
          (unit.quarantineReason
            ? `<br><small>${esc(unit.quarantineReason)}</small>`
            : '')
        : '—';
      const locationCell = unit.routed
        ? `${woRouteStrip(unit)}<br><small>${esc(
            t('admin.workorders.route.stage', adminLang, {
              seq: unit.stageSeq,
              total: unit.stageTotal
            })
          )}${unit.stageUnit ? ` · ${esc(unit.stageUnit)}` : ''}</small>`
        : esc(unit.location || '—');
      return `<tr>
        <td><strong>${unit.unitNo}</strong></td>
        <td class="mono">${esc(unit.sasCode || '—')}</td>
        <td>${serialCell}${ncChips ? `<br>${ncChips}` : ''}</td>
        <td>${locationCell}</td>
        <td>${woConfirmChip(unit.preStatus)}${preMeta}</td>
        <td>${woConfirmChip(unit.finalStatus)}${finalMeta}</td>
        <td>${quarantineCell}</td>
        <td>${woPartCell(unit)}</td>
        <td><div class="status-stack">${woUnitActionButtons(unit)}</div></td>
      </tr>`;
    })
    .join('');
  els.woSheetMsg.className = 'msg';
  els.woSheetMsg.textContent = '';
}

function openWoUnitDialog(action, unit) {
  const wo = state.workOrder;
  if (!wo || !unit) return;
  state.woUnitState = { action, unitId: unit.id };
  els.woUnitId.value = unit.id;
  els.woUnitAction.value = action;
  els.woUnitOrder.value = wo.id;
  els.woUnitTitle.textContent = `${t(
    `admin.workorders.action.${action}`,
    adminLang
  )} · ${t('admin.workorders.unitNo', adminLang, { no: unit.unitNo })}`;
  els.woUnitMeta.textContent = [wo.code, wo.designNo, wo.customer]
    .filter(Boolean)
    .join(' · ');
  els.woUnitSummary.innerHTML = [
    woRouteStrip(unit),
    `${esc(t('admin.workorders.unit.pre', adminLang))}: ${woConfirmChip(
      unit.preStatus
    )}`,
    `${esc(t('admin.workorders.unit.final', adminLang))}: ${woConfirmChip(
      unit.finalStatus
    )}`,
    unit.quarantine
      ? `<span class="gate-chip is-fail">${esc(
          t('admin.workorders.chip.quarantine', adminLang)
        )}</span>`
      : ''
  ]
    .filter(Boolean)
    .join(' ');
  const blockers = unit.blockers || [];
  const matchBlocker = blockers.find((blocker) => blocker.type === 'part_match');
  const ncOffers =
    matchBlocker && (matchBlocker.subassemblies || []).length
      ? ncOffersFromBuckets(matchBlocker.subassemblies, unit)
      : ncLegacyUnitOffers(unit);
  state.woUnitOffers = ncOffers;
  els.woUnitBlockers.hidden = blockers.length === 0;
  els.woUnitBlockers.innerHTML =
    blockers
      .map((blocker) => `<li>${esc(woBlockerLabel(blocker))}</li>`)
      .join('') +
    (ncOffers.length
      ? `<li class="blocker-nc">${ncWarningMarkup(ncOffers)}</li>`
      : '');
  const isFinal = action === 'final';
  const isQuarantine = action === 'quarantine';
  const isLocation = action === 'location';
  els.woUnitSerialField.hidden = !isFinal;
  els.woUnitSerial.value = isFinal ? unit.serialNo || '' : '';
  els.woUnitSerial.placeholder = `${designNoClean(wo?.designNo) || 'P3010'} 000001`;
  els.woUnitLocationField.hidden = !isLocation;
  els.woUnitLocation.value = isLocation ? unit.location || '' : '';
  els.woUnitNoteField.hidden = false;
  els.woUnitNoteLabel.textContent = t(
    isQuarantine ? 'admin.workorders.quarantineReason' : 'admin.workorders.note',
    adminLang
  );
  els.woUnitNote.value = '';
  els.woUnitNoteHint.textContent = t(
    `admin.workorders.noteHint.${action}`,
    adminLang
  );
  els.woUnitMsg.className = 'msg';
  els.woUnitMsg.textContent = '';
  els.woUnitSave.disabled = false;
  if (!els.woUnitSheet.open) els.woUnitSheet.showModal();
  setTimeout(() => {
    if (isFinal) els.woUnitSerial.focus();
    else if (isLocation) els.woUnitLocation.focus();
    else els.woUnitNote.focus();
  }, 60);
}

async function saveWoUnit() {
  const pending = state.woUnitState;
  const wo = state.workOrder;
  if (!pending || !wo) return;
  const action = pending.action;
  const note = els.woUnitNote.value.trim();
  let endpoint = action;
  let payload = null;
  if (action === 'pre') {
    payload = { action: 'confirm', note };
  } else if (action === 'final') {
    const serialNo = finalSerialClean(els.woUnitSerial.value);
    if (serialNo && !finalSerialValid(serialNo, wo.designNo)) {
      els.woUnitMsg.className = 'msg is-bad';
      els.woUnitMsg.textContent = t('admin.common.serialFormat', adminLang);
      return;
    }
    payload = { action: 'confirm', serialNo, note };
  } else if (action === 'quarantine') {
    if (note.length < 5) {
      els.woUnitMsg.className = 'msg is-bad';
      els.woUnitMsg.textContent = t(
        'admin.workorders.reasonRequired',
        adminLang
      );
      return;
    }
    payload = { action: 'set', reason: note };
  } else if (action === 'location') {
    payload = { location: els.woUnitLocation.value.trim(), note };
  } else {
    return;
  }
  els.woUnitSave.disabled = true;
  els.woUnitMsg.className = 'msg is-ok';
  els.woUnitMsg.textContent = t('admin.workorders.saving', adminLang);
  try {
    const data = await api(
      `/api/admin/work-orders/${encodeURIComponent(
        wo.id
      )}/units/${encodeURIComponent(pending.unitId)}/${endpoint}`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
    state.workOrder = data.item;
    els.woUnitSheet.close();
    renderWorkOrder();
    loadWorkOrders();
    toast(data.message || t('admin.workorders.saved', adminLang));
  } catch (err) {
    els.woUnitMsg.className = 'msg is-bad';
    els.woUnitMsg.textContent = err.message;
    els.woUnitSave.disabled = false;
  }
}

async function woQuickAction(action, unitId) {
  const wo = state.workOrder;
  if (!wo) return;
  const unit = (wo.units || []).find((row) => row.id === unitId);
  if (!unit) return;
  let endpoint = '';
  let payload = null;
  let confirmKey = '';
  if (action === 'pre-reset') {
    endpoint = 'pre';
    payload = { action: 'reset' };
    confirmKey = 'admin.workorders.confirmResetPre';
  } else if (action === 'final-reset') {
    endpoint = 'final';
    payload = { action: 'reset' };
    confirmKey = 'admin.workorders.confirmResetFinal';
  } else if (action === 'release') {
    endpoint = 'quarantine';
    payload = { action: 'release' };
    confirmKey = 'admin.workorders.confirmRelease';
  } else {
    return;
  }
  if (
    !window.confirm(
      t(confirmKey, adminLang, { no: unit.unitNo, code: wo.code })
    )
  ) {
    return;
  }
  try {
    const data = await api(
      `/api/admin/work-orders/${encodeURIComponent(
        wo.id
      )}/units/${encodeURIComponent(unitId)}/${endpoint}`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
    state.workOrder = data.item;
    renderWorkOrder();
    loadWorkOrders();
    toast(data.message || t('admin.workorders.saved', adminLang));
  } catch (err) {
    els.woSheetMsg.className = 'msg is-bad';
    els.woSheetMsg.textContent = err.message;
  }
}

function partById(id) {
  return (state.parts || []).find((row) => row.id === id) || null;
}

async function loadParts(design) {
  if (!els.partBody) return;
  state.partDesign = String(design || '').trim();
  els.partMsg.className = 'msg';
  els.partMsg.textContent = '';
  try {
    const q = state.partDesign
      ? `?design=${encodeURIComponent(state.partDesign)}`
      : '';
    const data = await api(`/api/admin/parts${q}`);
    state.parts = data.items || [];
    renderParts();
  } catch (err) {
    els.partMsg.className = 'msg is-bad';
    els.partMsg.textContent = err.message;
  }
}

function fmtOhm(value) {
  return value == null ? '—' : Number(value).toFixed(4);
}

function renderParts() {
  if (!els.partBody) return;
  const parts = state.parts || [];
  els.partCount.textContent = t('admin.workorders.part.count', adminLang, {
    count: parts.length
  });
  els.partEmpty.hidden = parts.length > 0;
  els.partBody.innerHTML = parts
    .map((part) => {
      const volts = [part.inVoltage, part.outVoltage]
        .filter(Boolean)
        .join(' / ');
      const m = part.measurement || {};
      const dcCell = m.complete
        ? `<span class="mono">Giriş ${esc(fmtOhm(m.in20))} Ω</span><br><small class="mono">Çıkış ${esc(
            fmtOhm(m.out20)
          )} Ω</small>`
        : `<span class="gate-chip is-waived">${esc(
            t('admin.workorders.part.measureMissing', adminLang)
          )}</span>`;
      const usage = part.usedBy
        ? `<br><small>${esc(
            t('admin.workorders.part.usedBy', adminLang, {
              code: part.usedBy.workOrder,
              no: part.usedBy.unitNo
            })
          )}</small>`
        : '';
      const retired = part.retired
        ? `<br><span class="gate-chip is-fail">${esc(
            t('admin.workorders.part.retired', adminLang)
          )}</span>` +
          (part.retiredReason
            ? `<br><small>${esc(
                t('admin.workorders.part.retiredNote', adminLang, {
                  reason: part.retiredReason
                })
              )}</small>`
            : '')
        : '';
      return `<tr>
        <td><strong class="mono">${esc(part.serial)}</strong>${usage}${retired}${
          part.notes ? `<br><small>${esc(part.notes)}</small>` : ''
        }</td>
        <td>${esc(part.workCenter || '—')}</td>
        <td class="mono">${esc(part.sasNo || '—')}</td>
        <td>${part.powerW ? esc(`${part.powerW} W`) : '—'}</td>
        <td>${esc(volts || '—')}</td>
        <td>${dcCell}</td>
        <td>${esc(part.connectionType || '—')}</td>
        <td class="mono">${esc(fmtDateTime(part.updatedAt))}</td>
        <td><div class="status-stack">
          <button class="btn btn--ghost btn--sm" type="button" data-part-label="${esc(
            part.id
          )}">${esc(t('admin.workorders.part.label', adminLang))}</button>
          <button class="btn btn--ghost btn--sm" type="button" data-part-edit="${esc(
            part.id
          )}">${esc(t('admin.workorders.part.edit', adminLang))}</button>
        </div></td>
      </tr>`;
    })
    .join('');
}

function stockById(id) {
  return (
    (state.partStock?.items || []).find((row) => row.id === id) || null
  );
}

function stockMatches(item) {
  if (state.stockDesign && item.designNo !== state.stockDesign) return false;
  if (state.stockQuery) {
    const needle = state.stockQuery.toLowerCase();
    const hay = [
      item.serial,
      item.designNo,
      item.workCenter,
      item.sasNo,
      item.location,
      item.reservation?.workOrder,
      item.reservation?.sasNo
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    if (!hay.includes(needle)) return false;
  }
  if (state.stockState === 'pendingMeasure') {
    return (
      (item.stockState === 'stock' || item.stockState === 'reserved') &&
      !item.measurement?.complete
    );
  }
  if (state.stockState) return item.stockState === state.stockState;
  return true;
}

function setStockStat(kind) {
  const clearing = kind === 'total' || state.stockState === kind;
  state.stockState = clearing ? '' : kind;
  renderPartStock();
}

function applyStockFilters() {
  state.stockQuery = els.stockSearch?.value.trim() || '';
  state.stockDesign =
    els.stockDesignInput?.value.trim().toUpperCase().replace(/\s+/g, '') || '';
  renderPartStock();
}

async function loadPartStock() {
  if (!els.stockBody) return;
  els.stockMsg.className = 'msg';
  els.stockMsg.textContent = '';
  try {
    const data = await api('/api/admin/part-stock');
    state.partStock = data;
    renderPartStock();
  } catch (err) {
    state.partStock = null;
    els.stockMsg.className = 'msg is-bad';
    els.stockMsg.textContent = err.message;
  }
}

function stockStateCell(item) {
  const map = {
    stock: ['is-pass', 'admin.stock.state.stock'],
    reserved: ['is-waived', 'admin.stock.state.reserved'],
    assigned: ['is-unverified', 'admin.stock.state.assigned'],
    rework: ['is-waived', 'admin.stock.state.rework'],
    blocked: ['is-fail', 'admin.stock.state.blocked'],
    retired: ['is-fail', 'admin.stock.state.retired']
  };
  const [cls, key] = map[item.stockState] || [
    'is-unverified',
    'admin.stock.state.stock'
  ];
  const used =
    item.stockState === 'assigned' && item.usedBy
      ? `<br><small>${esc(
          t('admin.workorders.part.usedBy', adminLang, {
            code: item.usedBy.workOrder,
            no: item.usedBy.unitNo
          })
        )}</small>`
      : '';
  const dispositionNote =
    (item.stockState === 'rework' || item.stockState === 'blocked') &&
    item.dispositionNcRef
      ? `<br><small>${esc(item.dispositionNcRef)}</small>`
      : '';
  return `<span class="gate-chip ${cls}">${esc(
    t(key, adminLang)
  )}</span>${used}${dispositionNote}`;
}

function renderPartStock() {
  if (!els.stockBody) return;
  const items = state.partStock?.items || [];
  const summary = state.partStock?.summary || {};
  const visible = items.filter(stockMatches);
  els.stockStatTotal.textContent = String(summary.total || 0);
  els.stockStatStock.textContent = String(summary.stock || 0);
  els.stockStatReserved.textContent = String(summary.reserved || 0);
  els.stockStatAssigned.textContent = String(summary.assigned || 0);
  if (els.stockStatRework) els.stockStatRework.textContent = String(summary.rework || 0);
  if (els.stockStatBlocked) els.stockStatBlocked.textContent = String(summary.blocked || 0);
  els.stockStatRetired.textContent = String(summary.retired || 0);
  els.stockStatPending.textContent = String(summary.pendingMeasure || 0);
  if (els.partStockCount) {
    els.partStockCount.textContent = String(
      (summary.stock || 0) + (summary.reserved || 0)
    );
  }
  const active = markStatButtons(
    els.stockStats,
    '[data-stock-stat]',
    'stockStat',
    state.stockState
  );
  setStatBar(els.stockStats, active, visible.length, () =>
    setStockStat(state.stockState)
  );
  els.stockBody.innerHTML = visible
    .map((item) => {
      const m = item.measurement || {};
      const measureCell = m.complete
        ? `<span class="mono">Giriş ${esc(fmtOhm(m.in20))} Ω</span><br><small class="mono">Çıkış ${esc(
            fmtOhm(m.out20)
          )} Ω</small>`
        : `<span class="gate-chip is-waived">${esc(
            t('admin.stock.measureMissing', adminLang)
          )}</span>`;
      const unitReservation = item.reservation?.source === 'unit';
      const reservation = item.reservation
        ? `<strong>${esc(item.reservation.workOrder || '—')}</strong><br><small>${
            unitReservation
              ? esc(
                  t('admin.stock.reservationUnit', adminLang, {
                    no: item.reservation.unitNo
                  })
                )
              : esc(item.reservation.by || '—') +
                ' · ' +
                esc(fmtDateTime(item.reservation.at))
          }</small>`
        : '—';
      const actions = [];
      if (item.stockState === 'stock') {
        const blocked = !m.complete;
        actions.push(
          `<button class="btn btn--ghost btn--sm" type="button" data-stock-reserve="${esc(
            item.id
          )}"${blocked ? ` disabled title="${esc(
            t('admin.stock.reserveNeedMeasure', adminLang)
          )}"` : ''}>${esc(t('admin.stock.reserve', adminLang))}</button>`
        );
      }
      if (item.stockState === 'reserved') {
        actions.push(
          `<button class="btn btn--ghost btn--sm" type="button" data-stock-release="${esc(
            item.id
          )}"${
            unitReservation
              ? ` disabled title="${esc(
                  t('admin.stock.releaseUnitBlocked', adminLang)
                )}"`
              : ''
          }>${esc(t('admin.stock.release', adminLang))}</button>`
        );
      }
      actions.push(
        `<button class="btn btn--ghost btn--sm" type="button" data-stock-location="${esc(
          item.id
        )}">${esc(t('admin.stock.location', adminLang))}</button>`
      );
      if (item.stockState === 'blocked' || item.stockState === 'rework') {
        actions.push(
          `<button class="btn btn--danger btn--sm" type="button" data-stock-disposition="${esc(
            item.id
          )}">${esc(t('admin.stock.disposition.button', adminLang))}</button>`
        );
      }
      const place = [item.workCenter, item.sasNo].filter(Boolean).join(' · ');
      return `<tr>
        <td><strong class="mono">${esc(item.serial)}</strong>${
          item.notes ? `<br><small>${esc(item.notes)}</small>` : ''
        }</td>
        <td>${esc(item.designNo)}${place ? `<br><small>${esc(place)}</small>` : ''}</td>
        <td>${stockStateCell(item)}</td>
        <td class="stock-measure">${measureCell}</td>
        <td>${esc(item.location || '—')}</td>
        <td>${reservation}</td>
        <td class="mono">${esc(fmtDateTime(item.updatedAt))}</td>
        <td><div class="status-stack">${actions.join('')}</div></td>
      </tr>`;
    })
    .join('');
  els.stockEmpty.hidden = visible.length > 0;
}

async function openStockReserve(id) {
  const part = stockById(id);
  if (!part) return;
  state.stockAction = part;
  els.stockReservePart.value = part.id;
  els.stockReserveSub.textContent = [part.serial, part.designNo]
    .filter(Boolean)
    .join(' · ');
  els.stockReserveMsg.className = 'msg';
  els.stockReserveMsg.textContent = '';
  els.stockReserveOrder.innerHTML = '';
  els.stockReserveApply.disabled = true;
  if (!els.stockReserveSheet.open) els.stockReserveSheet.showModal();
  if (!state.workordersLoaded) await loadWorkOrders();
  const options = (state.workorders || []).filter(
    (wo) => wo.designNo === part.designNo && wo.status !== 'completed'
  );
  els.stockReserveOrder.innerHTML = options
    .map(
      (wo) =>
        `<option value="${esc(wo.id)}">${esc(wo.code)} · ${esc(
          wo.customer || '—'
        )} · ${wo.finalCount}/${wo.unitCount}</option>`
    )
    .join('');
  if (!options.length) {
    els.stockReserveMsg.className = 'msg is-bad';
    els.stockReserveMsg.textContent = t('admin.stock.reserve.none', adminLang);
    return;
  }
  if (options.length === 1) els.stockReserveOrder.value = options[0].id;
  els.stockReserveApply.disabled = false;
}

async function applyStockReserve() {
  const partId = els.stockReservePart.value;
  const woId = els.stockReserveOrder.value;
  if (!partId || !woId) {
    els.stockReserveMsg.className = 'msg is-bad';
    els.stockReserveMsg.textContent = t('admin.stock.reserve.pick', adminLang);
    return;
  }
  els.stockReserveApply.disabled = true;
  try {
    const data = await api(
      `/api/admin/parts/${encodeURIComponent(partId)}/stock`,
      {
        method: 'POST',
        body: JSON.stringify({ action: 'reserve', workOrderId: woId })
      }
    );
    els.stockReserveSheet.close();
    toast(data.message || t('admin.stock.reserve.done', adminLang));
    await loadPartStock();
  } catch (err) {
    els.stockReserveMsg.className = 'msg is-bad';
    els.stockReserveMsg.textContent = err.message;
  } finally {
    els.stockReserveApply.disabled = false;
  }
}

async function releaseStockPart(id) {
  const part = stockById(id);
  if (!part) return;
  try {
    const data = await api(
      `/api/admin/parts/${encodeURIComponent(id)}/stock`,
      { method: 'POST', body: JSON.stringify({ action: 'release' }) }
    );
    toast(data.message || t('admin.stock.release.done', adminLang));
    await loadPartStock();
  } catch (err) {
    toast(err.message);
  }
}

function openStockLocation(id) {
  const part = stockById(id);
  if (!part) return;
  state.stockAction = part;
  els.stockLocationPart.value = part.id;
  els.stockLocationSub.textContent = [part.serial, part.designNo]
    .filter(Boolean)
    .join(' · ');
  els.stockLocationInput.value = part.location || '';
  els.stockLocationMsg.className = 'msg';
  els.stockLocationMsg.textContent = '';
  if (!els.stockLocationSheet.open) els.stockLocationSheet.showModal();
  els.stockLocationInput.focus();
}

async function applyStockLocation() {
  const partId = els.stockLocationPart.value;
  if (!partId) return;
  els.stockLocationApply.disabled = true;
  try {
    const data = await api(
      `/api/admin/parts/${encodeURIComponent(partId)}/stock`,
      {
        method: 'POST',
        body: JSON.stringify({
          action: 'location',
          location: els.stockLocationInput.value.trim()
        })
      }
    );
    els.stockLocationSheet.close();
    toast(data.message || t('admin.stock.location.done', adminLang));
    await loadPartStock();
  } catch (err) {
    els.stockLocationMsg.className = 'msg is-bad';
    els.stockLocationMsg.textContent = err.message;
  } finally {
    els.stockLocationApply.disabled = false;
  }
}

function openStockDisposition(id) {
  const part = stockById(id);
  if (!part) return;
  state.stockAction = part;
  els.stockDispositionPart.value = part.id;
  els.stockDispositionSub.textContent = [
    part.serial,
    part.designNo,
    part.dispositionNcRef || ''
  ]
    .filter(Boolean)
    .join(' · ');
  const action = part.stockState === 'rework' ? 'resolved' : 'rework';
  if (els.stockDispositionAction) els.stockDispositionAction.value = action;
  els.stockDispositionReason.value =
    action === 'resolved'
      ? t('admin.stock.disposition.reasonResolved', adminLang)
      : t('admin.workorders.reject.reasonDefault', adminLang);
  els.stockDispositionMsg.className = 'msg';
  els.stockDispositionMsg.textContent = '';
  els.stockDispositionApply.disabled = false;
  if (!els.stockDispositionSheet.open) els.stockDispositionSheet.showModal();
  els.stockDispositionReason.focus();
}

async function applyStockDisposition() {
  const partId = els.stockDispositionPart.value;
  if (!partId) return;
  const action = els.stockDispositionAction?.value || 'scrap';
  els.stockDispositionApply.disabled = true;
  els.stockDispositionMsg.className = 'msg is-ok';
  els.stockDispositionMsg.textContent = t('admin.workorders.saving', adminLang);
  try {
    const data = await api(
      `/api/admin/parts/${encodeURIComponent(partId)}/disposition`,
      {
        method: 'POST',
        body: JSON.stringify({
          action,
          reason: els.stockDispositionReason.value.trim()
        })
      }
    );
    els.stockDispositionSheet.close();
    state.stockAction = null;
    toast(data.message || t('admin.stock.disposition.done', adminLang));
    await loadPartStock();
  } catch (err) {
    els.stockDispositionMsg.className = 'msg is-bad';
    els.stockDispositionMsg.textContent = err.message;
    els.stockDispositionApply.disabled = false;
  }
}

const PART_K = { cu: 235, al: 225 };
function partNumber(value) {
  const text = String(value || '').trim().replace(',', '.');
  const amount = Number(text);
  return text && Number.isFinite(amount) ? amount : null;
}

const OHM_UNITS = {
  ohm: { factor: 1, label: 'Ω', digits: 6 },
  mohm: { factor: 0.001, label: 'mΩ', digits: 4 },
  uohm: { factor: 0.000001, label: 'µΩ', digits: 1 }
};
const SUBASSEMBLY_ROLES = ['in', 'mid', 'out'];

function fmtNumber(value, digits = 4) {
  if (value == null || !Number.isFinite(Number(value))) return '—';
  return new Intl.NumberFormat(localeFor(adminLang), {
    maximumFractionDigits: digits
  }).format(Number(value));
}

function inputNumber(value) {
  if (value == null) return null;
  const text = String(value).trim().replace(',', '.');
  if (!text) return null;
  const amount = Number(text);
  return Number.isFinite(amount) ? amount : null;
}

function fmtInput(value, digits = 6) {
  const amount = inputNumber(value);
  if (amount == null) return '';
  return new Intl.NumberFormat(localeFor(adminLang), {
    maximumFractionDigits: digits,
    useGrouping: false
  }).format(amount);
}

function unitForOhm(value) {
  const abs = Math.abs(Number(value) || 0);
  if (abs && abs < 0.001) return 'uohm';
  if (abs && abs < 1) return 'mohm';
  return 'ohm';
}

function ohmTriplet(value) {
  if (value == null || !Number.isFinite(Number(value))) return '—';
  const ohm = Number(value);
  return `${fmtNumber(ohm, 6)} Ω · ${fmtNumber(ohm * 1e3, 4)} mΩ · ${fmtNumber(
    ohm * 1e6,
    1
  )} µΩ`;
}

function r20Of(ohm, temp, material) {
  const k = PART_K[material];
  if (!k || temp == null || !Number.isFinite(Number(ohm))) return null;
  return (Number(ohm) * (k + 20)) / (k + temp);
}

function r75Of(r20, material) {
  const k = PART_K[material];
  if (!k || r20 == null) return null;
  return (r20 * (k + 75)) / (k + 20);
}

function activeSubassemblyRows(rows) {
  return (rows || []).filter((row) => row.active);
}

function partMeasurementRows(designRows) {
  const active = activeSubassemblyRows(designRows);
  if (active.length) return active;
  return [
    { label: 'Giriş', role: 'in', voltageKv: null, r20Ohm: null, active: false },
    { label: 'Çıkış', role: 'out', voltageKv: null, r20Ohm: null, active: false }
  ];
}

async function loadDesignSubassemblies(designNo) {
  state.designSubassemblies = [];
  state.designSubassembliesDesign = designNo || '';
  if (!designNo) return [];
  try {
    const data = await api(
      `/api/admin/design-subassemblies?design=${encodeURIComponent(designNo)}`
    );
    state.designSubassemblies = data.items || [];
  } catch (err) {
    state.designSubassemblies = [];
  }
  return state.designSubassemblies;
}

function subassemblyRoleLabel(role) {
  if (!role) return '';
  const key = `admin.workorders.project.role${role
    .charAt(0)
    .toUpperCase()}${role.slice(1)}`;
  return t(key, adminLang);
}

function refreshSubassemblyRow(rowEl) {
  if (!rowEl) return;
  const raw = rowEl.querySelector('[data-subassembly-ohm]').value.trim();
  const unit = rowEl.querySelector('[data-subassembly-unit]').value || 'ohm';
  const entered = partNumber(raw);
  const ohm = entered == null ? null : entered * OHM_UNITS[unit].factor;
  const material = els.partMaterial.value;
  const temp = partNumber(els.partTemp.value);
  const r20 = ohm == null ? null : r20Of(ohm, temp, material);
  const r75 = r20 == null ? null : r75Of(r20, material);
  const project = partNumber(rowEl.dataset.projectR20);
  const dev = r20 != null && project ? ((r20 - project) / project) * 100 : null;
  const tolerance = Number(state.ops?.partMatchTolerancePct ?? 5) || 5;
  const r20El = rowEl.querySelector('[data-subassembly-r20]');
  const r75El = rowEl.querySelector('[data-subassembly-r75]');
  if (r20El) {
    r20El.textContent =
      r20 == null
        ? '—'
        : `${fmtNumber(r20, 6)} Ω${
            dev == null
              ? ''
              : ` · Δ ${dev >= 0 ? '+' : ''}${fmtNumber(dev, 2)}%`
          }`;
    r20El.classList.toggle('is-bad', dev != null && Math.abs(dev) > tolerance);
    r20El.classList.toggle(
      'is-warn',
      dev != null &&
        Math.abs(dev) > tolerance * 0.4 &&
        Math.abs(dev) <= tolerance
    );
  }
  if (r75El) {
    r75El.textContent = r75 == null ? '—' : `${fmtNumber(r75, 6)} Ω`;
  }
  renderPartR20Note();
}

function renderPartSubassemblies(part) {
  if (!els.partSubassemblies) return;
  const rows = partMeasurementRows(state.designSubassemblies);
  const active = activeSubassemblyRows(state.designSubassemblies);
  const stored = new Map(
    (((part && part.measurement && part.measurement.subassemblies) || [])).map(
      (item) => [item.label, item]
    )
  );
  els.partSubassemblyHint.textContent = active.length
    ? t('admin.workorders.part.projectHint', adminLang, {
        count: active.length
      })
    : t('admin.workorders.part.legacyHint', adminLang);
  els.partSubassemblies.innerHTML = rows
    .map((row) => {
      const item = stored.get(row.label) || {};
      const project = row.r20Ohm ?? null;
      const unit =
        item.rtOhm != null ? unitForOhm(item.rtOhm) : unitForOhm(project);
      const value =
        item.rtOhm != null
          ? fmtInput(item.rtOhm / OHM_UNITS[unit].factor, 6)
          : '';
      const voltage =
        row.voltageKv != null ? `${fmtNumber(row.voltageKv, 3)} kV` : '';
      const placeholder =
        project != null
          ? t('admin.workorders.part.projectValue', adminLang, {
              value: fmtNumber(project, 6)
            })
          : t('admin.workorders.part.measureValue', adminLang);
      return `<div class="subassembly-row" data-subassembly-row data-subassembly-label="${esc(
        row.label
      )}" data-subassembly-role="${esc(row.role || '')}" data-subassembly-kv="${
        row.voltageKv != null ? esc(row.voltageKv) : ''
      }" data-project-r20="${project != null ? esc(project) : ''}">
        <span class="subassembly-row__label"><strong>${esc(
          row.label
        )}</strong><small>${esc(subassemblyRoleLabel(row.role))}</small></span>
        <span class="subassembly-row__voltage mono">${esc(voltage || '—')}</span>
        <input class="subassembly-row__value" data-subassembly-ohm inputmode="decimal" maxlength="16" placeholder="${esc(
          placeholder
        )}" value="${esc(value)}" />
        <select class="subassembly-row__unit" data-subassembly-unit>${Object.entries(
          OHM_UNITS
        )
          .map(
            ([key, meta]) =>
              `<option value="${key}" ${
                key === unit ? 'selected' : ''
              }>${esc(meta.label)}</option>`
          )
          .join('')}</select>
        <span class="subassembly-row__calc mono" data-subassembly-r20>—</span>
        <span class="subassembly-row__calc mono" data-subassembly-r75>—</span>
      </div>`;
    })
    .join('');
  $$('#partSubassemblies [data-subassembly-row]').forEach(refreshSubassemblyRow);
}

function renderPartR20Note() {
  if (!els.partR20Note) return;
  const lines = [];
  $$('#partSubassemblies [data-subassembly-row]').forEach((row) => {
    const raw = row.querySelector('[data-subassembly-ohm]').value.trim();
    const entered = partNumber(raw);
    if (entered == null) return;
    const unit = row.querySelector('[data-subassembly-unit]').value || 'ohm';
    lines.push(
      `${row.dataset.subassemblyLabel}: ${ohmTriplet(
        entered * OHM_UNITS[unit].factor
      )}`
    );
  });
  els.partR20Note.textContent = lines.length
    ? lines.join(' · ')
    : t('admin.workorders.part.r20Hint', adminLang);
}

function partSubassemblyPayload() {
  const material = els.partMaterial.value;
  const temp = partNumber(els.partTemp.value);
  const subassemblies = [];
  let invalid = false;
  $$('#partSubassemblies [data-subassembly-row]').forEach((row) => {
    const raw = row.querySelector('[data-subassembly-ohm]').value.trim();
    if (!raw) return;
    const entered = partNumber(raw);
    if (entered == null) {
      invalid = true;
      return;
    }
    const unit = row.querySelector('[data-subassembly-unit]').value || 'ohm';
    subassemblies.push({
      label: row.dataset.subassemblyLabel,
      role: row.dataset.subassemblyRole,
      voltageKv: row.dataset.subassemblyKv ? Number(row.dataset.subassemblyKv) : null,
      material,
      tempC: temp,
      rtOhm: entered * OHM_UNITS[unit].factor
    });
  });
  return { subassemblies, material, temp, invalid };
}

async function openPartDialog(part) {
  if (!els.partSheet) return;
  const wo = state.workOrder;
  if (!wo && !part) return;
  state.part = part || null;
  const editing = Boolean(part);
  els.partId.value = part ? part.id : '';
  els.partDesign.value = part ? part.designNo : wo?.designNo || '';
  els.partSerial.value = part ? part.serial : '';
  els.partWorkCenter.value = 'Alt montaj';
  els.partPower.value = part && part.powerW ? String(part.powerW) : '';
  els.partIn.value = part ? part.inVoltage || '' : '';
  els.partOut.value = part ? part.outVoltage || '' : '';
  const measure = (part && part.measurement) || {};
  els.partMaterial.value = measure.material || '';
  els.partTemp.value = measure.tempC != null ? String(measure.tempC) : '';
  els.partConnection.value = part ? part.connectionType || '' : '';
  els.partNotes.value = part ? part.notes || '' : '';
  els.partSheetTitle.textContent = t(
    editing
      ? 'admin.workorders.part.editTitle'
      : 'admin.workorders.part.newTitle',
    adminLang
  );
  els.partSheetSub.textContent = [wo?.code, els.partDesign.value]
    .filter(Boolean)
    .join(' · ');
  els.partFormMsg.className = 'msg';
  els.partFormMsg.textContent = '';
  els.partSave.disabled = false;
  if (!els.partSheet.open) els.partSheet.showModal();
  await loadDesignSubassemblies(els.partDesign.value);
  renderPartSubassemblies(part);
  setTimeout(() => els.partPower.focus(), 60);
}

async function savePart(event) {
  event.preventDefault();
  const wo = state.workOrder;
  const id = els.partId.value;
  const measured = partSubassemblyPayload();
  if (measured.invalid) {
    els.partFormMsg.className = 'msg is-bad';
    els.partFormMsg.textContent = t(
      'admin.workorders.part.measureInvalid',
      adminLang
    );
    return;
  }
  if (
    measured.subassemblies.length &&
    (!measured.material || measured.temp == null)
  ) {
    els.partFormMsg.className = 'msg is-bad';
    els.partFormMsg.textContent = t(
      'admin.workorders.part.measureBase',
      adminLang
    );
    return;
  }
  const payload = {
    designNo: els.partDesign.value.trim(),
    workCenter: 'Alt montaj',
    powerW: els.partPower.value.trim(),
    inVoltage: els.partIn.value.trim(),
    outVoltage: els.partOut.value.trim(),
    material: measured.material,
    subassemblies: measured.subassemblies,
    connectionType: els.partConnection.value.trim(),
    notes: els.partNotes.value.trim()
  };
  els.partSave.disabled = true;
  els.partFormMsg.className = 'msg is-ok';
  els.partFormMsg.textContent = t('admin.workorders.part.saving', adminLang);
  try {
    const data = await api(
      id ? `/api/admin/parts/${encodeURIComponent(id)}` : '/api/admin/parts',
      { method: 'POST', body: JSON.stringify(payload) }
    );
    els.partSheet.close();
    await loadParts(state.partDesign || wo?.designNo || '');
    toast(
      id
        ? t('admin.workorders.part.saved', adminLang)
        : t('admin.workorders.part.created', adminLang, {
            serial: data.item?.serial || ''
          })
    );
  } catch (err) {
    els.partFormMsg.className = 'msg is-bad';
    els.partFormMsg.textContent = err.message;
    els.partSave.disabled = false;
  }
}

function designDraftFrom(rows) {
  return (rows || []).map((row) => ({
    label: row.label || '',
    role: row.role || 'in',
    voltageKv: row.voltageKv,
    r75Ohm: row.r75Ohm,
    r20Ohm: row.r20Ohm,
    ff20Ohm: row.ff20Ohm
  }));
}

function syncDesignDraft() {
  if (!els.designSubassemblyBody) return;
  state.designDraft = $$('#designSubassemblyBody tr').map((tr) => {
    const get = (name) =>
      tr.querySelector(`[data-design-field="${name}"]`)?.value.trim() || '';
    return {
      label: get('label'),
      role: get('role') || 'in',
      voltageKv: get('voltageKv'),
      r75Ohm: get('r75Ohm'),
      r20Ohm: get('r20Ohm'),
      ff20Ohm: get('ff20Ohm')
    };
  });
}

function renderDesignSubassemblies() {
  if (!els.designSubassemblyBody) return;
  const editable = Boolean(state.owner);
  const rows = state.designDraft || [];
  els.designSubassemblyBody.innerHTML = rows
    .map(
      (row, index) => `<tr data-design-row="${index}">
        <td><input data-design-field="label" maxlength="40" value="${esc(
          row.label || ''
        )}" ${editable ? '' : 'readonly'} /></td>
        <td><select data-design-field="role" ${
          editable ? '' : 'disabled'
        }>${SUBASSEMBLY_ROLES.map(
          (key) =>
            `<option value="${key}" ${
              key === row.role ? 'selected' : ''
            }>${esc(subassemblyRoleLabel(key))}</option>`
        ).join('')}</select></td>
        <td><input data-design-field="voltageKv" inputmode="decimal" maxlength="10" value="${esc(
          fmtInput(row.voltageKv, 4)
        )}" ${editable ? '' : 'readonly'} /></td>
        <td><input data-design-field="r75Ohm" inputmode="decimal" maxlength="16" value="${esc(
          fmtInput(row.r75Ohm, 9)
        )}" ${editable ? '' : 'readonly'} /></td>
        <td><input data-design-field="r20Ohm" inputmode="decimal" maxlength="16" value="${esc(
          fmtInput(row.r20Ohm, 9)
        )}" ${editable ? '' : 'readonly'} /></td>
        <td><input data-design-field="ff20Ohm" inputmode="decimal" maxlength="16" value="${esc(
          fmtInput(row.ff20Ohm, 9)
        )}" ${editable ? '' : 'readonly'} /></td>
        <td>${
          editable
            ? `<button class="icon-btn" type="button" data-design-remove="${index}" aria-label="${esc(
                t('admin.workorders.project.remove', adminLang)
              )}">×</button>`
            : ''
        }</td>
      </tr>`
    )
    .join('');
  if (!rows.length) {
    els.designSubassembliesNote.textContent = t(
      'admin.workorders.project.empty',
      adminLang
    );
  }
}

async function openDesignSubassemblies() {
  const designNo = state.workOrder?.designNo || els.partDesign.value.trim();
  if (!designNo || !els.designSubassembliesSheet) return;
  els.designSubassembliesSub.textContent = designNo;
  await loadDesignSubassemblies(designNo);
  state.designDraft = designDraftFrom(state.designSubassemblies);
  if (!state.designDraft.length && state.owner) {
    state.designDraft.push({
      label: '',
      role: 'in',
      voltageKv: '',
      r75Ohm: '',
      r20Ohm: '',
      ff20Ohm: ''
    });
  }
  const editable = Boolean(state.owner);
  els.designSubassembliesSave.hidden = !editable;
  els.designSubassemblyAdd.hidden = !editable;
  els.designSubassembliesSave.disabled = false;
  els.designSubassembliesMsg.className = 'msg';
  els.designSubassembliesMsg.textContent = '';
  els.designSubassembliesNote.textContent = editable
    ? t('admin.workorders.project.ownerNote', adminLang)
    : t('admin.workorders.project.readOnly', adminLang);
  renderDesignSubassemblies();
  if (!els.designSubassembliesSheet.open) els.designSubassembliesSheet.showModal();
}

async function saveDesignSubassemblies() {
  syncDesignDraft();
  const designNo = state.designSubassembliesDesign;
  const subassemblies = (state.designDraft || []).filter((row) =>
    String(row.label || '').trim()
  );
  els.designSubassembliesSave.disabled = true;
  els.designSubassembliesMsg.className = 'msg is-ok';
  els.designSubassembliesMsg.textContent = t('admin.workorders.saving', adminLang);
  try {
    const data = await api('/api/admin/design-subassemblies', {
      method: 'POST',
      body: JSON.stringify({ designNo, subassemblies })
    });
    state.designSubassemblies = data.items || [];
    state.designSubassembliesDesign = designNo;
    toast(t('admin.workorders.project.saved', adminLang));
    els.designSubassembliesSheet.close();
    await loadParts(designNo);
  } catch (err) {
    els.designSubassembliesMsg.className = 'msg is-bad';
    els.designSubassembliesMsg.textContent = err.message;
    els.designSubassembliesSave.disabled = false;
  }
}

function addDesignSubassemblyRow() {
  syncDesignDraft();
  state.designDraft.push({
    label: '',
    role: 'in',
    voltageKv: '',
    r75Ohm: '',
    r20Ohm: '',
    ff20Ohm: ''
  });
  els.designSubassembliesNote.textContent = '';
  renderDesignSubassemblies();
}

function removeDesignSubassemblyRow(index) {
  syncDesignDraft();
  state.designDraft.splice(index, 1);
  renderDesignSubassemblies();
}

function openPartLabel(part) {
  if (!part || !els.partLabelSheet) return;
  state.partLabel = part;
  els.partLabelSub.textContent = [part.serial, part.designNo]
    .filter(Boolean)
    .join(' · ');
  els.partLabelPreview.innerHTML = labelMarkup(part, adminLang);
  els.partLabelMsg.className = 'msg';
  els.partLabelMsg.textContent = '';
  if (!els.partLabelSheet.open) els.partLabelSheet.showModal();
}

function woPartAvailable(part, unit) {
  if (part.retired) return false;
  if (!part.measurement || !part.measurement.complete) return false;
  if (!part.usedBy) return true;
  const wo = state.workOrder;
  return (
    part.usedBy.workOrder === wo?.code &&
    Number(part.usedBy.unitNo) === Number(unit.unitNo)
  );
}

function spreadOf(values) {
  if (!values.length) return null;
  const avg = values.reduce((sum, value) => sum + value, 0) / values.length;
  if (!(avg > 0)) return null;
  return ((Math.max(...values) - Math.min(...values)) / avg) * 100;
}

async function openWoPartsDialog(unit) {
  const wo = state.workOrder;
  if (!wo || !unit || !els.woPartsSheet) return;
  state.woPartsUnit = unit.id;
  const tolerance = unit.partMatch?.tolerancePct ?? 5;
  await loadDesignSubassemblies(wo.designNo);
  await loadParts(wo.designNo);
  const match = unit.partMatch || {};
  const active = activeSubassemblyRows(state.designSubassemblies);
  const chosen = (match.parts || []).map((part) => part.id);
  els.woPartsMeta.textContent = [
    wo.code,
    t('admin.workorders.unitNo', adminLang, { no: unit.unitNo }),
    wo.designNo
  ]
    .filter(Boolean)
    .join(' · ');
  els.woPartsTolerance.textContent = t(
    'admin.workorders.part.matchTolerance',
    adminLang,
    { pct: tolerance }
  );
  els.woPartsSlots.innerHTML = [0, 1, 2]
    .map((slot) => {
      const options = (state.parts || []).filter((part) =>
        woPartAvailable(part, unit)
      );
      const list = options
        .map((part) => {
          const measure = part.measurement || {};
          const summary = active.length
            ? active
                .map((row) => {
                  const item = (measure.subassemblies || []).find(
                    (subassembly) => subassembly.label === row.label
                  );
                  return `${row.label} ${fmtOhm(item?.r20Ohm)} Ω`;
                })
                .join(' · ')
            : `Giriş ${fmtOhm(measure.in20)} Ω · Çıkış ${fmtOhm(measure.out20)} Ω`;
          return `<option value="${esc(part.id)}" ${
            chosen[slot] === part.id ? 'selected' : ''
          }>${esc(part.serial)} · ${esc(summary)}</option>`;
        })
        .join('');
      return `<label class="field"><span>${esc(
        t('admin.workorders.part.slot', adminLang, { no: slot + 1 })
      )}</span><select data-wo-part-slot="${slot}"><option value="">${esc(
        t('admin.workorders.part.slotNone', adminLang)
      )}</option>${list}</select></label>`;
    })
    .join('');
  els.woPartsClear.hidden = !(match.count > 0);
  els.woPartsMsg.className = 'msg';
  els.woPartsMsg.textContent = '';
  els.woPartsSave.disabled = false;
  renderWoPartsResult();
  if (!els.woPartsSheet.open) els.woPartsSheet.showModal();
}

function subassemblyPreview(picked, tolerance) {
  const active = activeSubassemblyRows(state.designSubassemblies);
  if (!active.length) return null;
  return active.map((design) => {
    const values = [];
    const devs = [];
    const missing = [];
    const measured = [];
    const project = Number(design.r20Ohm);
    picked.forEach((part, slot) => {
      const item = (part.measurement?.subassemblies || []).find(
        (subassembly) => subassembly.label === design.label
      );
      if (!item || !item.complete) {
        missing.push(part.serial);
        return;
      }
      const r20 = Number(item.r20Ohm);
      values.push(r20);
      const devPct = project > 0 ? ((r20 - project) / project) * 100 : null;
      if (devPct != null) devs.push(devPct);
      measured.push({
        id: part.id,
        serial: part.serial,
        slot: slot + 1,
        r20Ohm: r20,
        devPct
      });
    });
    const spreadPct =
      !missing.length && values.length === picked.length
        ? spreadOf(values)
        : null;
    const spreadOk = spreadPct != null && spreadPct <= tolerance + 1e-9;
    const devOk =
      !missing.length &&
      devs.length === picked.length &&
      devs.every((dev) => Math.abs(dev) <= tolerance + 1e-9);
    return {
      label: design.label,
      role: design.role,
      voltageKv: design.voltageKv,
      projectR20: design.r20Ohm,
      spreadPct,
      spreadOk,
      maxDevPct: devs.length
        ? devs.reduce(
            (best, dev) => (Math.abs(dev) > Math.abs(best) ? dev : best),
            devs[0]
          )
        : null,
      devOk,
      parts: measured,
      failing: measured.filter(
        (row) => row.devPct != null && Math.abs(row.devPct) > tolerance + 1e-9
      ),
      missing,
      ok: spreadOk && devOk
    };
  });
}

function signedPct(value) {
  if (value == null || Number.isNaN(Number(value))) return '—';
  const num = Number(value);
  return `${num >= 0 ? '+' : ''}${num.toFixed(2)}`;
}

function ncOffersFromBuckets(buckets, unit) {
  const wo = state.workOrder;
  if (!wo || !unit) return [];
  const tolerance = unit.partMatch?.tolerancePct ?? 5;
  const offers = [];
  (buckets || []).forEach((bucket) => {
    (bucket.failing || []).forEach((row) => {
      offers.push({
        kind: 'deviation',
        scope: t('admin.workorders.nc.scopeDeviation', adminLang, {
          label: bucket.label,
          serial: row.serial
        }),
        title: t('admin.workorders.nc.titleDeviation', adminLang, {
          label: bucket.label,
          serial: row.serial
        }),
        description: t('admin.workorders.nc.descDeviation', adminLang, {
          label: bucket.label,
          serial: row.serial,
          measured: fmtOhm(row.r20Ohm),
          project: fmtOhm(bucket.projectR20),
          dev: signedPct(row.devPct),
          tolerance
        }),
        technicalDetail: t('admin.workorders.nc.techDeviation', adminLang, {
          label: bucket.label,
          measured: fmtOhm(row.r20Ohm),
          project: fmtOhm(bucket.projectR20),
          dev: signedPct(row.devPct),
          tolerance
        }),
        designNo: wo.designNo || '',
        serialNo: row.serial || '',
        subassemblyNo: bucket.label || '',
        testType: 'contact_resistance',
        workRef: wo.code || '',
        unitId: unit.id,
        unitNo: unit.unitNo,
        partId: row.id,
        measuredOhm: row.r20Ohm,
        projectR20: bucket.projectR20,
        devPct: row.devPct,
        tolerance
      });
    });
    if (bucket.spreadPct != null && !bucket.spreadOk) {
      const serials = (bucket.parts || [])
        .map((row) => row.serial)
        .filter(Boolean)
        .join(', ');
      offers.push({
        kind: 'spread',
        scope: t('admin.workorders.nc.scopeSpread', adminLang, {
          label: bucket.label
        }),
        title: t('admin.workorders.nc.titleSpread', adminLang, {
          label: bucket.label
        }),
        description: t('admin.workorders.nc.descSpread', adminLang, {
          label: bucket.label,
          spread: Number(bucket.spreadPct).toFixed(2),
          serials: serials || '—',
          tolerance
        }),
        technicalDetail: t('admin.workorders.nc.techSpread', adminLang, {
          label: bucket.label,
          spread: Number(bucket.spreadPct).toFixed(2),
          serials: serials || '—',
          tolerance
        }),
        designNo: wo.designNo || '',
        serialNo: unit.serialNo || '',
        subassemblyNo: bucket.label || '',
        testType: 'contact_resistance',
        workRef: wo.code || '',
        unitId: unit.id,
        unitNo: unit.unitNo
      });
    }
  });
  return offers;
}

function ncLegacyUnitOffers(unit) {
  const match = unit?.partMatch;
  if (!match || !match.complete || match.project?.available) return [];
  const parts = (match.parts || []).map((part) => ({ serial: part.serial }));
  const buckets = [
    {
      label: t('admin.workorders.project.roleIn', adminLang),
      spreadPct: match.in_side?.spreadPct,
      spreadOk: match.in_side?.ok,
      parts
    },
    {
      label: t('admin.workorders.project.roleOut', adminLang),
      spreadPct: match.out_side?.spreadPct,
      spreadOk: match.out_side?.ok,
      parts
    }
  ];
  return ncOffersFromBuckets(buckets, unit);
}

function ncWarningMarkup(offers) {
  if (!offers.length) return '';
  return `<span class="match-warn">${esc(
    t('admin.workorders.nc.warning', adminLang)
  )}</span><span class="match-warn__actions">${offers
    .map((offer, idx) => {
      if (offer.kind === 'deviation') {
        return `<button class="btn btn--danger btn--sm" type="button" data-part-reject="${idx}" title="${esc(
          offer.scope
        )}">${esc(
          t('admin.workorders.reject.short', adminLang, {
            serial: offer.serialNo
          })
        )}</button>`;
      }
      return `<button class="btn btn--danger btn--sm" type="button" data-nc-open="${idx}">${esc(
        offer.scope
      )}</button>`;
    })
    .join('')}</span>`;
}


function renderWoPartsResult() {
  if (!els.woPartsResult) return;
  const unit = (state.workOrder?.units || []).find(
    (row) => row.id === state.woPartsUnit
  );
  const tolerance = unit?.partMatch?.tolerancePct ?? 5;
  const ids = $$('#woPartsSlots select')
    .map((select) => select.value)
    .filter(Boolean);
  if (ids.length < 3) {
    state.woPartsOffers = [];
    els.woPartsResult.textContent = t(
      'admin.workorders.part.matchPending',
      adminLang,
      { count: ids.length }
    );
    return;
  }
  const picked = ids
    .map((id) => partById(id))
    .filter((part) => part && part.measurement?.complete);
  if (picked.length < 3) {
    state.woPartsOffers = [];
    els.woPartsResult.textContent = t(
      'admin.workorders.part.matchPending',
      adminLang,
      { count: picked.length }
    );
    return;
  }
  const buckets = subassemblyPreview(picked, tolerance);
  if (buckets) {
    const lines = buckets.map((bucket) =>
      bucket.missing.length
        ? t('admin.workorders.part.matchSubassemblyMissing', adminLang, {
            label: bucket.label,
            serials: bucket.missing.join(', ')
          })
        : t('admin.workorders.part.matchSubassembly', adminLang, {
            label: bucket.label,
            spread:
              bucket.spreadPct == null
                ? '—'
                : Number(bucket.spreadPct).toFixed(2),
            dev:
              bucket.maxDevPct == null
                ? '—'
                : `${bucket.maxDevPct >= 0 ? '+' : ''}${Number(
                    bucket.maxDevPct
                  ).toFixed(2)}`
          })
    );
    lines.push(
      t('admin.workorders.part.matchVerdict', adminLang, {
        verdict: buckets.every((bucket) => bucket.ok)
          ? t('admin.workorders.part.matchPass', adminLang)
          : t('admin.workorders.part.matchFail', adminLang)
      })
    );
    const offers = ncOffersFromBuckets(buckets, unit);
    state.woPartsOffers = offers;
    els.woPartsResult.innerHTML =
      lines.map(esc).join('<br>') + ncWarningMarkup(offers);
    return;
  }
  const in_side = spreadOf(picked.map((part) => part.measurement.in20));
  const out_side = spreadOf(picked.map((part) => part.measurement.out20));
  const pct = (value) => (value == null ? '—' : `%${value.toFixed(2)}`);
  const fallback = [
    {
      label: t('admin.workorders.project.roleIn', adminLang),
      spreadPct: in_side,
      spreadOk: in_side != null && in_side <= tolerance,
      parts: picked.map((part) => ({ serial: part.serial }))
    },
    {
      label: t('admin.workorders.project.roleOut', adminLang),
      spreadPct: out_side,
      spreadOk: out_side != null && out_side <= tolerance,
      parts: picked.map((part) => ({ serial: part.serial }))
    }
  ];
  const offers = ncOffersFromBuckets(fallback, unit);
  state.woPartsOffers = offers;
  els.woPartsResult.innerHTML =
    [
      t('admin.workorders.part.matchIn', adminLang, {
        pct: pct(in_side),
        tolerance
      }),
      t('admin.workorders.part.matchOut', adminLang, {
        pct: pct(out_side),
        tolerance
      }),
      t('admin.workorders.part.matchVerdict', adminLang, {
        verdict:
          in_side != null && out_side != null && in_side <= tolerance && out_side <= tolerance
            ? t('admin.workorders.part.matchPass', adminLang)
            : t('admin.workorders.part.matchFail', adminLang)
      })
    ]
      .filter(Boolean)
      .map(esc)
      .join('<br>') + ncWarningMarkup(offers);
}

async function saveWoParts(ids) {
  const wo = state.workOrder;
  const unitId = state.woPartsUnit;
  if (!wo || !unitId) return;
  els.woPartsSave.disabled = true;
  els.woPartsMsg.className = 'msg is-ok';
  els.woPartsMsg.textContent = t('admin.workorders.saving', adminLang);
  try {
    const data = await api(
      `/api/admin/work-orders/${encodeURIComponent(
        wo.id
      )}/units/${encodeURIComponent(unitId)}/parts`,
      { method: 'POST', body: JSON.stringify({ parts: ids }) }
    );
    state.workOrder = data.item;
    els.woPartsSheet.close();
    renderWorkOrder();
    loadWorkOrders();
    loadParts(wo.designNo);
    toast(data.message || t('admin.workorders.saved', adminLang));
  } catch (err) {
    els.woPartsMsg.className = 'msg is-bad';
    els.woPartsMsg.textContent = err.message;
    els.woPartsSave.disabled = false;
  }
}

function submitWoParts() {
  const ids = $$('#woPartsSlots select')
    .map((select) => select.value)
    .filter(Boolean);
  if (ids.length !== 3) {
    els.woPartsMsg.className = 'msg is-bad';
    els.woPartsMsg.textContent = t(
      'admin.workorders.part.matchSelect',
      adminLang
    );
    return;
  }
  if (new Set(ids).size !== 3) {
    els.woPartsMsg.className = 'msg is-bad';
    els.woPartsMsg.textContent = t(
      'admin.workorders.part.matchDuplicate',
      adminLang
    );
    return;
  }
  saveWoParts(ids);
}

function clearWoParts() {
  const unit = (state.workOrder?.units || []).find(
    (row) => row.id === state.woPartsUnit
  );
  if (!unit) return;
  if (
    !window.confirm(
      t('admin.workorders.part.confirmClear', adminLang, {
        no: unit.unitNo,
        code: state.workOrder.code
      })
    )
  ) {
    return;
  }
  saveWoParts([]);
}

function woPlanSubassemblyLine(subassembly) {
  const spread =
    subassembly.spreadPct == null ? '—' : `%${Number(subassembly.spreadPct).toFixed(2)}`;
  const dev =
    subassembly.maxDevPct == null ? '' : ` · ${signedPct(subassembly.maxDevPct)}%`;
  return `<span class="gate-chip ${
    subassembly.ok ? 'is-pass' : 'is-fail'
  }">${esc(subassembly.label)}</span> ${esc(spread + dev)}`;
}

function woPlanVerdictChip(passed) {
  return `<span class="gate-chip ${passed ? 'is-pass' : 'is-fail'}">${esc(
    t(
      passed
        ? 'admin.workorders.plan.verdictPass'
        : 'admin.workorders.plan.verdictFail',
      adminLang
    )
  )}</span>`;
}

function openWoPlanDialog() {
  const wo = state.workOrder;
  if (!wo || !els.woPlanSheet) return;
  state.woPlan = null;
  els.woPlanMeta.textContent = [wo.code, wo.designNo, wo.customer]
    .filter(Boolean)
    .join(' · ');
  els.woPlanFacts.innerHTML = '';
  els.woPlanNotes.innerHTML = '';
  els.woPlanEmpty.hidden = true;
  els.woPlanBody.innerHTML = `<tr><td colspan="4">${esc(
    t('admin.workorders.plan.loading', adminLang)
  )}</td></tr>`;
  els.woPlanMsg.className = 'msg';
  els.woPlanMsg.textContent = '';
  els.woPlanApply.disabled = true;
  if (!els.woPlanSheet.open) els.woPlanSheet.showModal();
  loadWoPlan();
}

async function loadWoPlan() {
  const wo = state.workOrder;
  if (!wo) return;
  els.woPlanReload.disabled = true;
  els.woPlanMsg.className = 'msg';
  els.woPlanMsg.textContent = t('admin.workorders.plan.loading', adminLang);
  try {
    const data = await api(
      `/api/admin/work-orders/${encodeURIComponent(wo.id)}/part-plan`,
      { method: 'POST', body: JSON.stringify({}) }
    );
    state.woPlan = data.plan || null;
    renderWoPlan();
    if (state.woPlan) els.woPlanMsg.textContent = '';
  } catch (err) {
    state.woPlan = null;
    els.woPlanBody.innerHTML = '';
    els.woPlanNotes.innerHTML = '';
    els.woPlanApply.disabled = true;
    els.woPlanMsg.className = 'msg is-bad';
    els.woPlanMsg.textContent = err.message;
  } finally {
    els.woPlanReload.disabled = false;
  }
}

function renderWoPlan() {
  const plan = state.woPlan;
  if (!plan) {
    els.woPlanApply.disabled = true;
    return;
  }
  els.woPlanMeta.textContent = [
    state.workOrder?.code,
    plan.workOrder?.designNo,
    t('admin.workorders.plan.tolerance', adminLang, {
      pct: plan.tolerancePct
    })
  ]
    .filter(Boolean)
    .join(' · ');
  const plans = plan.plans || [];
  const scope = plan.scope || [];
  const spares = plan.spares || [];
  const rejected = plan.rejected || [];
  const locked = plan.locked || [];
  els.woPlanFacts.innerHTML = [
    trFact(
      t('admin.workorders.plan.scope', adminLang),
      t('admin.workorders.plan.scopeValue', adminLang, {
        units: plans.length,
        parts: plans.length * 3
      })
    ),
    trFact(
      t('admin.workorders.plan.pool', adminLang),
      t('admin.workorders.plan.poolValue', adminLang, {
        eligible: plan.pool?.eligible ?? 0,
        rejected: plan.pool?.rejected ?? rejected.length
      })
    ),
    trFact(
      t('admin.workorders.plan.spares', adminLang),
      t('admin.workorders.plan.spareCount', adminLang, {
        count: spares.length
      })
    )
  ].join('');
  els.woPlanBody.innerHTML = plans
    .map((entry) => {
      const parts = (entry.slots || [])
        .map((slot, index) => {
          const dev =
            slot.worstDevPct == null
              ? ''
              : ` <small>${esc(signedPct(slot.worstDevPct) + '%')}</small>`;
          return `<span class="mono">${index + 1}. ${esc(
            slot.serial
          )}</span>${dev}`;
        })
        .join('<br>');
      const spread = (entry.subassemblies || [])
        .map(woPlanSubassemblyLine)
        .join('<br>');
      return `<tr>
        <td><strong>${entry.unitNo}</strong></td>
        <td>${parts}</td>
        <td>${spread}</td>
        <td>${woPlanVerdictChip(!!entry.passed)}</td>
      </tr>`;
    })
    .join('');
  els.woPlanEmpty.hidden = scope.length > 0;
  const notes = [];
  if (scope.length > plans.length) {
    notes.push(
      t('admin.workorders.plan.partial', adminLang, {
        count: scope.length - plans.length
      })
    );
  }
  if (plan.project && plan.project.available === false) {
    notes.push(t('admin.workorders.plan.projectFallback', adminLang));
  }
  if (locked.length) {
    notes.push(
      `<strong>${esc(
        t('admin.workorders.plan.lockedTitle', adminLang)
      )}</strong><br>` +
        locked
          .map((row) =>
            esc(
              t('admin.workorders.plan.lockedLine', adminLang, {
                no: row.unitNo,
                reason: t(
                  `admin.workorders.plan.locked.${row.reason}`,
                  adminLang
                )
              })
            )
          )
          .join('<br>')
    );
  }
  if (spares.length) {
    notes.push(
      `<strong>${esc(
        t('admin.workorders.plan.sparesTitle', adminLang)
      )}</strong><br>` +
        spares
          .map((part) =>
            esc(
              t('admin.workorders.plan.spareLine', adminLang, {
                serial: part.serial,
                dev:
                  part.worstDevPct == null
                    ? '—'
                    : Number(part.worstDevPct).toFixed(2)
              })
            )
          )
          .join('<br>')
    );
  }
  if (rejected.length) {
    notes.push(
      `<strong>${esc(
        t('admin.workorders.plan.rejectedTitle', adminLang)
      )}</strong><br>` +
        rejected
          .map((part) =>
            esc(
              t('admin.workorders.plan.rejectedLine', adminLang, {
                serial: part.serial,
                reason: t(
                  `admin.workorders.plan.rejected.${part.reason}`,
                  adminLang
                )
              })
            )
          )
          .join('<br>')
    );
  }
  els.woPlanNotes.innerHTML = notes.join('<br><br>');
  els.woPlanApply.disabled = plans.length === 0;
}

async function applyWoPlan() {
  const wo = state.workOrder;
  const plan = state.woPlan;
  const planned = (plan?.plans || []).length;
  if (!wo || !planned) return;
  if (
    !window.confirm(
      t('admin.workorders.plan.confirmApply', adminLang, {
        units: planned,
        parts: planned * 3
      })
    )
  ) {
    return;
  }
  els.woPlanApply.disabled = true;
  els.woPlanMsg.className = 'msg is-ok';
  els.woPlanMsg.textContent = t('admin.workorders.saving', adminLang);
  try {
    const data = await api(
      `/api/admin/work-orders/${encodeURIComponent(wo.id)}/part-plan/apply`,
      { method: 'POST', body: JSON.stringify({}) }
    );
    state.workOrder = data.item || state.workOrder;
    els.woPlanSheet.close();
    renderWorkOrder();
    loadWorkOrders();
    loadParts(wo.designNo);
    toast(data.message || t('admin.workorders.saved', adminLang));
  } catch (err) {
    els.woPlanMsg.className = 'msg is-bad';
    els.woPlanMsg.textContent = err.message;
    els.woPlanApply.disabled = false;
  }
}

function openWoReplaceDialog(unit) {
  const wo = state.workOrder;
  if (!wo || !unit || !els.woReplaceSheet) return;
  if ((unit.partMatch?.count || 0) !== 3) {
    toast(t('admin.workorders.part.matchSelect', adminLang));
    return;
  }
  const parts = unit.partMatch.parts || [];
  const failedSlots = new Set();
  (unit.partMatch.subassemblies || []).forEach((subassembly) => {
    (subassembly.failing || []).forEach((row) => failedSlots.add(Number(row.slot)));
  });
  const defaultSlot = failedSlots.size
    ? [...failedSlots].sort((a, b) => a - b)[0]
    : parts[0]?.slot || 1;
  state.woReplace = { unitId: unit.id, slot: defaultSlot, plan: null };
  els.woReplaceMeta.textContent = [
    wo.code,
    t('admin.workorders.unitNo', adminLang, { no: unit.unitNo }),
    wo.designNo
  ]
    .filter(Boolean)
    .join(' · ');
  els.woReplaceSlot.innerHTML = parts
    .map((part) => {
      const slot = Number(part.slot);
      return `<option value="${slot}" ${
        slot === defaultSlot ? 'selected' : ''
      }>${esc(
        t('admin.workorders.replace.slotOption', adminLang, {
          no: slot,
          serial: part.serial
        })
      )}</option>`;
    })
    .join('');
  els.woReplaceInfo.textContent = '';
  els.woReplaceCandidates.innerHTML = '';
  els.woReplaceEmpty.hidden = true;
  els.woReplaceReason.value = '';
  els.woReplaceMsg.className = 'msg';
  els.woReplaceMsg.textContent = '';
  els.woReplaceApply.disabled = true;
  if (!els.woReplaceSheet.open) els.woReplaceSheet.showModal();
  loadWoReplace();
}

async function loadWoReplace() {
  const wo = state.workOrder;
  const ctx = state.woReplace;
  if (!wo || !ctx?.unitId) return;
  els.woReplaceApply.disabled = true;
  els.woReplaceMsg.className = 'msg';
  els.woReplaceMsg.textContent = t('admin.workorders.replace.loading', adminLang);
  try {
    const data = await api(
      `/api/admin/work-orders/${encodeURIComponent(
        wo.id
      )}/units/${encodeURIComponent(ctx.unitId)}/part-replacement`,
      { method: 'POST', body: JSON.stringify({ slot: ctx.slot }) }
    );
    ctx.plan = data.plan || null;
    renderWoReplace();
    els.woReplaceMsg.textContent = '';
  } catch (err) {
    ctx.plan = null;
    els.woReplaceInfo.textContent = '';
    els.woReplaceCandidates.innerHTML = '';
    els.woReplaceEmpty.hidden = true;
    els.woReplaceMsg.className = 'msg is-bad';
    els.woReplaceMsg.textContent = err.message;
  }
}

function renderWoReplace() {
  const plan = state.woReplace?.plan;
  if (!plan) return;
  const fixed = (plan.fixed || []).map((row) => row.serial).join(', ');
  els.woReplaceInfo.innerHTML =
    `<strong>${esc(
      t('admin.workorders.replace.fixed', adminLang, { serials: fixed })
    )}</strong><br>` +
    esc(
      t('admin.workorders.replace.current', adminLang, {
        serial: plan.current?.serial || '—'
      })
    );
  const candidates = plan.candidates || [];
  els.woReplaceEmpty.hidden = candidates.length > 0;
  els.woReplaceCandidates.innerHTML = candidates
    .map((row) => {
      const values = (row.values || [])
        .filter((item) => item.r20Ohm != null)
        .map(
          (item) =>
            `${item.label} ${fmtOhm(item.r20Ohm)} Ω · ${signedPct(item.devPct)}%`
        )
        .join(' · ');
      const spread =
        row.worstSpreadPct == null
          ? '—'
          : `%${Number(row.worstSpreadPct).toFixed(2)}`;
      const dev =
        row.maxDevPct == null ? '' : ` · ${signedPct(row.maxDevPct)}%`;
      return `<label class="wo-replace__pick${
        row.passed ? ' is-ok' : ''
      }">
        <input type="radio" name="woReplacePick" value="${esc(row.id)}" />
        <span class="wo-replace__main">
          <strong class="mono">${esc(row.serial)}</strong>
          <small>${esc(values)}</small>
          <small>${esc(
            t('admin.workorders.plan.colSpread', adminLang)
          )}: ${esc(spread + dev)}</small>
        </span>
        ${woPlanVerdictChip(!!row.passed)}
      </label>`;
    })
    .join('');
  const pick = els.woReplaceCandidates.querySelector('input[type="radio"]');
  if (pick) pick.checked = true;
  els.woReplaceApply.disabled = candidates.length === 0;
}

function woReplaceSelected() {
  const input = els.woReplaceCandidates?.querySelector(
    'input[name="woReplacePick"]:checked'
  );
  return input ? input.value : '';
}

async function applyWoReplace() {
  const wo = state.workOrder;
  const ctx = state.woReplace;
  if (!wo || !ctx?.unitId) return;
  const partId = woReplaceSelected();
  if (!partId) {
    els.woReplaceMsg.className = 'msg is-bad';
    els.woReplaceMsg.textContent = t(
      'admin.workorders.replace.pickRequired',
      adminLang
    );
    return;
  }
  els.woReplaceApply.disabled = true;
  els.woReplaceMsg.className = 'msg is-ok';
  els.woReplaceMsg.textContent = t('admin.workorders.saving', adminLang);
  try {
    const data = await api(
      `/api/admin/work-orders/${encodeURIComponent(
        wo.id
      )}/units/${encodeURIComponent(ctx.unitId)}/part-replacement/apply`,
      {
        method: 'POST',
        body: JSON.stringify({
          slot: ctx.slot,
          partId,
          reason: els.woReplaceReason.value.trim()
        })
      }
    );
    state.workOrder = data.item || state.workOrder;
    els.woReplaceSheet.close();
    renderWorkOrder();
    loadWorkOrders();
    loadParts(wo.designNo);
    toast(data.message || t('admin.workorders.saved', adminLang));
  } catch (err) {
    els.woReplaceMsg.className = 'msg is-bad';
    els.woReplaceMsg.textContent = err.message;
    els.woReplaceApply.disabled = false;
  }
}

function openNonconformity(offer) {
  if (!offer || !els.ncSheet) return;
  state.ncDraft = offer;
  const wo = state.workOrder;
  els.ncSub.textContent = [
    wo?.code,
    offer.unitNo
      ? t('admin.workorders.unitNo', adminLang, { no: offer.unitNo })
      : '',
    offer.scope
  ]
    .filter(Boolean)
    .join(' · ');
  els.ncDesign.value = offer.designNo || '';
  els.ncSerial.value = offer.serialNo || '';
  els.ncSubassembly.value = offer.subassemblyNo || '';
  els.ncTechnical.value = offer.technicalDetail || '';
  els.ncDescription.value = offer.description || '';
  els.ncMsg.className = 'msg';
  els.ncMsg.textContent = '';
  els.ncSave.disabled = false;
  if (!els.ncSheet.open) els.ncSheet.showModal();
  setTimeout(() => els.ncDescription.focus(), 60);
}

async function refreshWorkOrderAfterNc() {
  const wo = state.workOrder;
  if (!wo) return;
  const unitState = state.woUnitState;
  try {
    const data = await api(
      `/api/admin/work-orders/${encodeURIComponent(wo.id)}`
    );
    state.workOrder = data.item;
    renderWorkOrder();
    loadWorkOrders();
    if (els.woUnitSheet?.open && unitState) {
      const unit = (data.item.units || []).find(
        (row) => row.id === unitState.unitId
      );
      if (unit) openWoUnitDialog(unitState.action, unit);
    }
  } catch (err) {
    toast(err.message);
  }
}

async function saveNonconformity() {
  const offer = state.ncDraft;
  if (!offer) return;
  const description = els.ncDescription.value.trim();
  if (description.length < 5) {
    els.ncMsg.className = 'msg is-bad';
    els.ncMsg.textContent = t(
      'admin.workorders.nc.descriptionRequired',
      adminLang
    );
    return;
  }
  els.ncSave.disabled = true;
  els.ncMsg.className = 'msg is-ok';
  els.ncMsg.textContent = t('admin.workorders.saving', adminLang);
  try {
    const data = await api('/api/admin/nonconformities', {
      method: 'POST',
      body: JSON.stringify({
        category: 'subassembly',
        title: offer.title,
        description,
        technicalDetail: els.ncTechnical.value.trim(),
        designNo: els.ncDesign.value.trim(),
        serialNo: els.ncSerial.value.trim(),
        subassemblyNo: els.ncSubassembly.value.trim(),
        testType: offer.testType || 'contact_resistance',
        workRef: offer.workRef || '',
        unitId: offer.unitId || ''
      })
    });
    els.ncSheet.close();
    const base = t('admin.workorders.nc.saved', adminLang, {
      ref: data.refNo
    });
    toast(data.earlyWarning ? `${base} · ${data.earlyWarning}` : base);
    await refreshWorkOrderAfterNc();
  } catch (err) {
    els.ncMsg.className = 'msg is-bad';
    els.ncMsg.textContent = err.message;
    els.ncSave.disabled = false;
  }
}

function openPartReject(offer) {
  if (!offer || !offer.partId || !els.partRejectSheet) return;
  state.partReject = offer;
  const wo = state.workOrder;
  els.partRejectSub.textContent = [
    wo?.code,
    offer.unitNo
      ? t('admin.workorders.unitNo', adminLang, { no: offer.unitNo })
      : '',
    offer.scope
  ]
    .filter(Boolean)
    .join(' · ');
  els.partRejectSummary.innerHTML = `<strong>${esc(
    offer.serialNo
  )}</strong><br>${esc(
    t('admin.workorders.reject.measure', adminLang, {
      label: offer.subassemblyNo,
      measured: fmtOhm(offer.measuredOhm),
      project: fmtOhm(offer.projectR20),
      dev: signedPct(offer.devPct),
      tolerance: offer.tolerance
    })
  )}`;
  els.partRejectReason.value = t(
    'admin.workorders.reject.reasonDefault',
    adminLang
  );
  if (els.partRejectDisposition) els.partRejectDisposition.value = 'scrap';
  els.partRejectMsg.className = 'msg';
  els.partRejectMsg.textContent = '';
  els.partRejectApply.disabled = false;
  if (!els.partRejectSheet.open) els.partRejectSheet.showModal();
  setTimeout(() => els.partRejectReason.focus(), 60);
}

async function applyPartReject() {
  const offer = state.partReject;
  if (!offer || !offer.partId) return;
  els.partRejectApply.disabled = true;
  els.partRejectMsg.className = 'msg is-ok';
  els.partRejectMsg.textContent = t('admin.workorders.saving', adminLang);
  try {
    const data = await api(
      `/api/admin/parts/${encodeURIComponent(offer.partId)}/reject`,
      {
        method: 'POST',
        body: JSON.stringify({
          subassemblyNo: offer.subassemblyNo || '',
          reason: els.partRejectReason.value.trim(),
          disposition: els.partRejectDisposition?.value || 'scrap',
          workRef: offer.workRef || '',
          unitId: offer.unitId || ''
        })
      }
    );
    els.partRejectSheet.close();
    state.partReject = null;
    const savedKey =
      data.disposition === 'rework'
        ? 'admin.workorders.reject.savedRework'
        : 'admin.workorders.reject.savedScrap';
    const base = t(savedKey, adminLang, {
      serial: offer.serialNo,
      ref: data.refNo
    });
    toast(data.earlyWarning ? `${base} · ${data.earlyWarning}` : base);
    const design = state.workOrder?.designNo || '';
    if (design) loadParts(design);
    if (state.partStock) loadPartStock();
    await refreshWorkOrderAfterNc();
    if (els.woPartsSheet?.open && state.woPartsUnit) {
      const unit = (state.workOrder?.units || []).find(
        (row) => row.id === state.woPartsUnit
      );
      if (unit) await openWoPartsDialog(unit);
    }
  } catch (err) {
    els.partRejectMsg.className = 'msg is-bad';
    els.partRejectMsg.textContent = err.message;
    els.partRejectApply.disabled = false;
  }
}

function woCreateCandidates() {
  return (state.quotes || []).filter(
    (quote) => ['approved', 'won'].includes(quote.status) && !quote.workOrder
  );
}

function fillWoCreateFromQuote() {
  const quote = (state.quotes || []).find(
    (row) => row.id === els.woCreateQuote.value
  );
  if (!quote) {
    els.woCreateQuoteHint.textContent = '';
    els.woCreateQuantity.value = '';
    return;
  }
  els.woCreateDesign.value = quote.designNo || '';
  els.woCreateQuantity.value = String(quote.quantity || 1);
  els.woCreateRating.value = quote.powerW
    ? `${quote.powerW} W`
    : '';
  els.woCreateVoltage.value = quote.payload?.inVoltage || '';
  els.woCreateQuoteHint.textContent = t(
    'admin.workorders.create.quoteHint',
    adminLang,
    {
      customer: quote.customerName || '—',
      quantity: quote.quantity || 1
    }
  );
}

function openWorkOrderCreate(quoteId = '') {
  if (state.mode === 'unit') return;
  if (!state.quotes.length) {
    loadQuotes().then(() => openWorkOrderCreate(quoteId));
    return;
  }
  const candidates = woCreateCandidates();
  if (!candidates.length) {
    toast(t('admin.workorders.create.noQuotes', adminLang));
    return;
  }
  els.woCreateQuote.innerHTML = candidates
    .map((quote) => {
      const label = [quote.code, quote.customerName, quote.designNo]
        .filter(Boolean)
        .join(' · ');
      return `<option value="${esc(quote.id)}">${esc(label)}</option>`;
    })
    .join('');
  if (quoteId && candidates.some((quote) => quote.id === quoteId)) {
    els.woCreateQuote.value = quoteId;
  }
  fillWoCreateFromQuote();
  els.woCreateNotes.value = '';
  els.woCreateMsg.className = 'msg';
  els.woCreateMsg.textContent = '';
  els.woCreateSubmit.disabled = false;
  if (!els.woCreateSheet.open) els.woCreateSheet.showModal();
  setTimeout(() => els.woCreateDesign.focus(), 60);
}

async function saveWorkOrderCreate(event) {
  event.preventDefault();
  const quoteId = els.woCreateQuote.value;
  const designNo = designNoClean(els.woCreateDesign.value);
  if (!quoteId) {
    els.woCreateMsg.className = 'msg is-bad';
    els.woCreateMsg.textContent = t(
      'admin.workorders.create.quoteRequired',
      adminLang
    );
    return;
  }
  if (!designNo) {
    els.woCreateMsg.className = 'msg is-bad';
    els.woCreateMsg.textContent = t(
      'admin.workorders.create.designRequired',
      adminLang
    );
    return;
  }
  if (!designNoValid(designNo)) {
    els.woCreateMsg.className = 'msg is-bad';
    els.woCreateMsg.textContent = t('admin.common.designFormat', adminLang);
    return;
  }
  els.woCreateSubmit.disabled = true;
  els.woCreateMsg.className = 'msg is-ok';
  els.woCreateMsg.textContent = t('admin.workorders.create.working', adminLang);
  try {
    const data = await api('/api/admin/work-orders', {
      method: 'POST',
      body: JSON.stringify({
        quoteId,
        designNo,
        rating: els.woCreateRating.value.trim(),
        voltage: els.woCreateVoltage.value.trim(),
        notes: els.woCreateNotes.value.trim()
      })
    });
    els.woCreateSheet.close();
    state.workOrder = data.item;
    if (state.quoteDraft && state.quoteDraft.id === quoteId) {
      state.quoteDraft.workOrder = {
        id: data.item.id,
        code: data.item.code
      };
      if (!els.quoteEditor.hidden) fillQuoteForm();
    }
    await Promise.all([loadWorkOrders(), loadQuotes()]);
    renderWorkOrder();
    loadParts(data.item.designNo);
    if (!els.woSheet.open) els.woSheet.showModal();
    toast(
      t('admin.workorders.create.created', adminLang, {
        code: data.item.code
      })
    );
  } catch (err) {
    els.woCreateMsg.className = 'msg is-bad';
    els.woCreateMsg.textContent = err.message;
    els.woCreateSubmit.disabled = false;
  }
}

async function loadProducts() {
  try {
    const q = state.trQuery ? `?q=${encodeURIComponent(state.trQuery)}` : '';
    const data = await api(`/api/products${q}`);
    state.products = data.products || [];
    state.productsLoaded = true;
    renderProducts();
  } catch (err) {
    toast(err.message);
  }
}

function setTrStat(kind) {
  state.trStat = kind === 'total' || state.trStat === kind ? '' : kind;
  renderProducts();
}

function renderProducts() {
  if (!els.trBody) return;
  const all = state.products;
  const rows = all.filter((row) => {
    if (state.trStat === 'ready') return Boolean(row.ready);
    if (state.trStat === 'open') return row.openCount > 0;
    if (state.trStat === 'blocked') return Boolean(row.blocked);
    return true;
  });
  els.productCount.textContent = String(all.length);
  els.trTotal.textContent = String(all.length);
  els.trReady.textContent = String(all.filter((row) => row.ready).length);
  els.trOpen.textContent = String(all.filter((row) => row.openCount > 0).length);
  els.trBlocked.textContent = String(all.filter((row) => row.blocked).length);
  const active = markStatButtons(els.trStats, '[data-tr-stat]', 'trStat', state.trStat);
  setStatBar(els.trStats, active, rows.length, () => setTrStat(state.trStat));
  els.trEmpty.hidden = rows.length > 0;
  els.trBody.innerHTML = rows
    .map((row) => {
      const parts = [
        `A: ${row.partA || '—'}`,
        `B: ${row.partB || '—'}`,
        `C: ${row.partC || '—'}`
      ].join(' · ');
      const gates = (row.gates || []).length
        ? row.gates.map(trGateChips).join(' ')
        : '';
      const openCls = row.openCount > 0 ? 'gate-chip is-blocked' : 'gate-chip';
      const measureCls = row.measurementFail > 0
        ? 'gate-chip is-fail'
        : 'gate-chip';
      return `<tr>
        <td><button class="link-btn" type="button" data-tr-open="${row.id}">${esc(
          row.profesorId || row.serialNo || '—'
        )}</button><br /><small>${esc(row.serialNo || '—')}${
          row.subassemblyNo || row.station
            ? ` · ${esc([row.subassemblyNo, row.station].filter(Boolean).join(' · '))}`
            : ''
        }</small></td>
        <td>${
          row.designNo
            ? `<button class="link-btn" type="button" data-tr-design-search="${esc(
                row.designNo
              )}">${esc(row.designNo)}</button>`
            : '—'
        }</td>
        <td>${esc(parts)}</td>
        <td>${esc(row.customer || '—')}</td>
        <td>${
          gates ||
          `<span class="gate-chip">${row.gatePassed || 0}/${row.gateTotal || 0}</span>`
        }</td>
        <td><span class="${measureCls}">${row.measurementCount || 0}</span></td>
        <td><span class="${openCls}">${row.openCount}</span></td>
        <td class="mono">${esc(fmtDateTime(row.updatedAt))}</td>
      </tr>`;
    })
    .join('');
}

async function openProduct(id) {
  try {
    const data = await api(`/api/products/${encodeURIComponent(id)}`);
    state.product = data.product;
    renderProduct();
    if (!els.trSheet.open) els.trSheet.showModal();
  } catch (err) {
    toast(err.message);
  }
}

function trFact(label, value) {
  return `<div><span>${esc(label)}</span><strong>${esc(value || '—')}</strong></div>`;
}

function renderProduct() {
  const tr = state.product;
  if (!tr || !els.trTitle) return;
  els.trTitle.textContent = tr.profesorId || tr.serialNo || '—';
  els.trMeta.textContent = [tr.designNo, tr.serialNo, tr.customer, tr.rating, tr.voltage]
    .filter(Boolean)
    .join(' · ');
  els.trFacts.innerHTML = [
    trFact(t('admin.products.profesorId', adminLang), tr.profesorId),
    trFact(t('admin.products.colSerial', adminLang), tr.serialNo),
    trFact(t('admin.products.colDesign', adminLang), tr.designNo),
    trFact(t('admin.products.partA', adminLang), tr.partA),
    trFact(t('admin.products.partB', adminLang), tr.partB),
    trFact(t('admin.products.partC', adminLang), tr.partC),
    tr.subassemblyNo
      ? trFact(t('admin.products.legacySubassembly', adminLang), tr.subassemblyNo)
      : '',
    trFact(t('admin.products.station', adminLang), tr.station),
    trFact(t('admin.products.customer', adminLang), tr.customer),
    trFact(t('admin.products.rating', adminLang), tr.rating),
    trFact(t('admin.products.voltage', adminLang), tr.voltage),
    trFact(t('admin.products.colUpdated', adminLang), fmtDateTime(tr.updatedAt)),
    tr.notes ? trFact(t('admin.products.notes', adminLang), tr.notes) : ''
  ].join('');

  els.trReadyBadge.hidden = false;
  els.trReadyBadge.className = `tr-ready${tr.ready ? '' : ' is-off'}`;
  els.trReadyBadge.textContent = t(
    tr.ready ? 'admin.products.ready' : 'admin.products.notReady',
    adminLang
  );

  const stages = tr.stages || [];
  els.trGatesEmpty.hidden = stages.length > 0;
  els.trGates.innerHTML = stages
    .map((item) => {
      const cls = item.stale ? 'is-stale' : `is-${item.status}`;
      const meta = item.decidedAt
        ? `${fmtDateTime(item.decidedAt)}${item.actorName ? ' · ' + item.actorName : ''}`
        : '';
      const blockers = (item.blockers || [])
        .map((blocker) => `<li>${esc(trBlockerLabel(blocker))}</li>`)
        .join('');
      const passDisabled = item.canPass ? '' : ' disabled';
      const locked = item.status === 'waived_concession';
      const actions = [
        locked
          ? ''
          : `<button class="btn btn--primary" type="button" data-tr-gate="${item.stage}" data-tr-action="pass"${passDisabled}>${esc(
              trActionLabel('pass')
            )}</button>`,
        locked
          ? ''
          : `<button class="btn btn--ghost" type="button" data-tr-gate="${item.stage}" data-tr-action="waive">${esc(
              trActionLabel('waive')
            )}</button>`,
        !locked && hasSpecial('approve_nc')
          ? `<button class="btn btn--ghost" type="button" data-tr-gate="${item.stage}" data-tr-action="concession">${esc(
              trActionLabel('concession')
            )}</button>`
          : '',
        `<button class="btn btn--ghost" type="button" data-tr-gate="${item.stage}" data-tr-action="block">${esc(
          trActionLabel('block')
        )}</button>`,
        !locked && item.status !== 'pending'
          ? `<button class="btn btn--ghost" type="button" data-tr-gate="${item.stage}" data-tr-action="reset">${esc(
              trActionLabel('reset')
            )}</button>`
          : ''
      ].join('');
      const concession = item.concession;
      const concessionMeta = concession
        ? [
            concession.customer
              ? t('admin.products.concessionCustomerShort', adminLang, {
                  ref: concession.customer
                })
              : '',
            concession.until
              ? t('admin.products.concessionUntilShort', adminLang, {
                  date: fmtDate(concession.until)
                })
              : '',
            concession.byName
          ]
            .filter(Boolean)
            .join(' · ')
        : '';
      return `<article class="gate-card ${cls}">
        <div class="gate-card__head">
          <span class="gate-card__name">${esc(trStageLabel(item.stage))}</span>
          <span class="gate-chip is-${item.stale ? 'stale' : item.status}">${esc(
            trGateLabel(item.status)
          )}${item.stale ? ' · ' + esc(t('admin.products.gate.stale', adminLang)) : ''}</span>
        </div>
        ${meta ? `<p class="gate-card__meta">${esc(meta)}</p>` : ''}
        ${
          concession
            ? `<div class="gate-concession-note">
                <strong>${esc(t('admin.products.concessionLocked', adminLang))}</strong>
                <p>${esc(concession.reason)}</p>
                ${concessionMeta ? `<p class="gate-concession-note__meta">${esc(concessionMeta)}</p>` : ''}
                ${
                  concession.expired
                    ? `<p class="gate-concession-note__expired">${esc(
                        t('admin.products.concessionExpired', adminLang)
                      )}</p>`
                    : ''
                }
              </div>`
            : ''
        }
        ${item.note ? `<p class="gate-card__note">${esc(item.note)}</p>` : ''}
        ${blockers ? `<ul class="gate-card__blockers">${blockers}</ul>` : ''}
        <div class="gate-card__actions">${actions}</div>
      </article>`;
    })
    .join('');

  const measures = tr.measurements || [];
  els.trMeasureEmpty.hidden = measures.length > 0;
  els.trMeasureBody.innerHTML = measures
    .map((item) => {
      const actions = [
        `<button class="link-btn" type="button" data-tr-trend="${esc(
          item.testType
        )}|${esc(item.paramKey)}">${esc(t('admin.measurements.trend', adminLang))}</button>`,
        item.status === 'fail' && !item.ncId
          ? `<button class="link-btn" type="button" data-tr-measure-nc="${item.id}">${esc(
              t('admin.measurements.ncOpen', adminLang)
            )}</button>`
          : '',
        item.ncId
          ? `<span class="gate-chip is-fail">${esc(
              t('admin.measurements.ncLinked', adminLang)
            )}</span>`
          : '',
        `<button class="link-btn" type="button" data-tr-measure-edit="${item.id}">${esc(
          t('admin.products.edit', adminLang)
        )}</button>`,
        `<button class="link-btn" type="button" data-tr-measure-del="${item.id}">${esc(
          t('common.delete', adminLang)
        )}</button>`
      ]
        .filter(Boolean)
        .join(' ');
      return `<tr>
        <td class="mono">${esc(fmtDate(item.measuredAt))}</td>
        <td>${esc(trTestLabel(item.testType))}</td>
        <td>${esc(trParamLabel(item.paramKey))}</td>
        <td class="mono">${esc(trNum(item.value, 4))} ${esc(item.unit || '')}</td>
        <td class="mono">${esc(trLimitText(item))}</td>
        <td><span class="gate-chip is-${item.status}">${esc(
          trMeasureStatusLabel(item.status)
        )}</span></td>
        <td>${
          item.deviceId
            ? `<span class="mono">${esc(item.deviceCode || item.deviceName || '—')}</span>${
                item.deviceState && item.deviceState !== 'valid'
                  ? ` ${calStateChip(item.deviceState)}`
                  : ''
              }`
            : '—'
        }</td>
        <td class="tr-measure-actions">${actions}</td>
      </tr>`;
    })
    .join('');

  const reports = tr.reports || [];
  els.trReportsEmpty.hidden = reports.length > 0;
  els.trReportsBody.innerHTML = reports
    .map(
      (row) => `<tr>
        <td><button class="link-btn" type="button" data-tr-report="${row.id}">${esc(
          row.refNo || '#' + row.id
        )}</button></td>
        <td>${esc(row.title || '')}</td>
        <td>${esc(categoryLabel(row.category))}</td>
        <td class="mono">${row.rpn || 0}</td>
        <td>${esc(t(`admin.reports.${row.status}`, adminLang))}</td>
        <td class="mono">${esc(fmtDate(row.createdAt))}</td>
      </tr>`
    )
    .join('');

  const events = tr.events || [];
  els.trEventsEmpty.hidden = events.length > 0;
  els.trEvents.innerHTML = events
    .map(
      (item) => `<li>
        <strong>${esc(trStageLabel(item.stage))} · ${esc(trActionLabel(item.action))}</strong>
        ${item.note ? esc(item.note) : ''}
        <small>${esc([item.actorName, fmtDateTime(item.createdAt)].filter(Boolean).join(' · '))}</small>
      </li>`
    )
    .join('');
  els.trSheetMsg.className = 'msg';
  els.trSheetMsg.textContent = '';
}

let trGate = null;

function openGateDialog(stage, action) {
  const tr = state.product;
  if (!tr) return;
  const item = (tr.stages || []).find((row) => row.stage === stage);
  trGate = { stage, action };
  els.trGateStage.value = stage;
  els.trGateAction.value = action;
  els.trGateTitle.textContent = `${trStageLabel(stage)} · ${trActionLabel(action)}`;
  els.trGateSub.textContent = t('admin.products.gateSub', adminLang, {
    serial: tr.serialNo || '—'
  });
  els.trGateNote.value = action === 'reset' ? '' : item?.note || '';
  const concession = action === 'concession';
  els.trConcessionFields.hidden = !concession;
  els.trConcessionCustomer.value = '';
  els.trConcessionUntil.value = '';
  const blockers = item?.blockers || [];
  els.trGateBlockers.hidden = blockers.length === 0;
  els.trGateBlockers.innerHTML = blockers
    .map((blocker) => `<li>${esc(trBlockerLabel(blocker))}</li>`)
    .join('');
  els.trGateHint.textContent = t(
    concession
      ? 'admin.products.concessionHint'
      : action === 'waive' || action === 'block'
        ? 'admin.products.gateHintReason'
        : 'admin.products.gateHint',
    adminLang
  );
  els.trGateMsg.className = 'msg';
  els.trGateMsg.textContent = '';
  els.trGateSave.disabled = false;
  if (!els.trGateSheet.open) els.trGateSheet.showModal();
}

async function saveGate() {
  if (!trGate || !state.product) return;
  const { stage, action } = trGate;
  const note = els.trGateNote.value.trim();
  if ((action === 'waive' || action === 'block') && note.length < 5) {
    els.trGateMsg.className = 'msg is-bad';
    els.trGateMsg.textContent = t('admin.products.gateReason', adminLang);
    return;
  }
  let payload = { action, note };
  if (action === 'concession') {
    if (note.length < 30) {
      els.trGateMsg.className = 'msg is-bad';
      els.trGateMsg.textContent = t('admin.products.concessionReason', adminLang);
      return;
    }
    const concessionUntil = els.trConcessionUntil.value;
    if (!concessionUntil) {
      els.trGateMsg.className = 'msg is-bad';
      els.trGateMsg.textContent = t('admin.products.concessionUntilRequired', adminLang);
      return;
    }
    payload = {
      action,
      reason: note,
      customer: els.trConcessionCustomer.value.trim(),
      concessionUntil
    };
  }
  els.trGateSave.disabled = true;
  els.trGateMsg.className = 'msg is-ok';
  els.trGateMsg.textContent = t('admin.products.saving', adminLang);
  try {
    const data = await api(
      `/api/admin/products/${state.product.id}/gates/${encodeURIComponent(stage)}`,
      { method: 'POST', body: JSON.stringify(payload) }
    );
    state.product = data.product;
    els.trGateSheet.close();
    renderProduct();
    loadProducts();
    toast(t('admin.products.gateSaved', adminLang));
  } catch (err) {
    els.trGateMsg.className = 'msg is-bad';
    els.trGateMsg.textContent = err.message;
    els.trGateSave.disabled = false;
  }
}

function openProductForm(tr) {
  els.trFormId.value = tr ? String(tr.id) : '';
  els.trFormSerial.value = tr ? tr.serialNo || '' : '';
  els.trFormDesign.value = tr ? tr.designNo || '' : '';
  els.trFormPartA.value = tr ? tr.partA || '' : '';
  els.trFormPartB.value = tr ? tr.partB || '' : '';
  els.trFormPartC.value = tr ? tr.partC || '' : '';
  els.trFormStation.value = tr ? tr.station || '' : '';
  els.trFormCustomer.value = tr ? tr.customer || '' : '';
  els.trFormRating.value = tr ? tr.rating || '' : '';
  els.trFormVoltage.value = tr ? tr.voltage || '' : '';
  els.trFormNotes.value = tr ? tr.notes || '' : '';
  els.trFormTitle.textContent = t(
    tr ? 'admin.products.formEdit' : 'admin.products.formTitle',
    adminLang
  );
  els.trFormMsg.className = 'msg';
  els.trFormMsg.textContent = '';
  els.trFormSave.disabled = false;
  if (!els.trForm.open) els.trForm.showModal();
  setTimeout(() => els.trFormDesign.focus(), 60);
}

async function saveProduct() {
  const id = Number(els.trFormId.value) || 0;
  const serialNo = finalSerialClean(els.trFormSerial.value);
  const designNo = designNoClean(els.trFormDesign.value);
  if (!designNo) {
    els.trFormMsg.className = 'msg is-bad';
    els.trFormMsg.textContent = t('admin.products.designRequired', adminLang);
    return;
  }
  if (!designNoValid(designNo)) {
    els.trFormMsg.className = 'msg is-bad';
    els.trFormMsg.textContent = t('admin.common.designFormat', adminLang);
    return;
  }
  if (!finalSerialValid(serialNo, designNo)) {
    els.trFormMsg.className = 'msg is-bad';
    els.trFormMsg.textContent = t('admin.common.serialFormat', adminLang);
    return;
  }
  els.trFormSave.disabled = true;
  els.trFormMsg.className = 'msg is-ok';
  els.trFormMsg.textContent = t('admin.products.saving', adminLang);
  try {
    const data = await api('/api/admin/products', {
      method: 'POST',
      body: JSON.stringify({
        id,
        serialNo,
        designNo,
        partA: els.trFormPartA.value.trim(),
        partB: els.trFormPartB.value.trim(),
        partC: els.trFormPartC.value.trim(),
        station: els.trFormStation.value.trim(),
        customer: els.trFormCustomer.value.trim(),
        rating: els.trFormRating.value.trim(),
        voltage: els.trFormVoltage.value.trim(),
        notes: els.trFormNotes.value.trim()
      })
    });
    els.trForm.close();
    state.product = data.product;
    renderProduct();
    loadProducts();
    toast(t('admin.products.saved', adminLang));
  } catch (err) {
    els.trFormMsg.className = 'msg is-bad';
    els.trFormMsg.textContent = err.message;
    els.trFormSave.disabled = false;
  }
}

function printProduct() {
  if (!state.product) return;
  const cleanup = () => document.body.classList.remove('printing-dossier');
  document.body.classList.add('printing-dossier');
  window.addEventListener('afterprint', cleanup, { once: true });
  setTimeout(() => {
    window.print();
    setTimeout(cleanup, 800);
  }, 80);
}

/* ---------------- ürün karnesi ---------------- */

function karneStatusLabel(status) {
  return t(`admin.karne.statusLabel.${status}`, adminLang);
}

function karneStageLabel(key) {
  return t(`admin.karne.stage.${key}`, adminLang);
}

function karneSourceLabel(source) {
  if (!source) return t('admin.karne.noRecord', adminLang);
  return t(`admin.karne.src.${source}`, adminLang);
}

function karneMeasStatusLabel(status) {
  return t(`admin.karne.measStatus.${status || 'recorded'}`, adminLang);
}

function karneGroupLabel(group) {
  const key = `admin.karne.measGroup.${group}`;
  const label = t(key, adminLang);
  if (label !== key) return label;
  const stageKey = `admin.karne.stage.${group}`;
  const stageLabel = t(stageKey, adminLang);
  return stageLabel === stageKey ? group || '—' : stageLabel;
}

function karneQualStatusLabel(status) {
  const key = `admin.karne.qualStatus.${status}`;
  const label = t(key, adminLang);
  return label === key ? status || '—' : label;
}

function karneDateTime(ts) {
  if (!ts) return t('admin.karne.noRecord', adminLang);
  const d = new Date(ts * 1000);
  return d.toLocaleString(localeFor(adminLang), {
    year: 'numeric',
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function karneNum(value) {
  if (value === null || value === undefined || value === '') return '—';
  const num = Number(value);
  if (!Number.isFinite(num)) return esc(value);
  return num.toLocaleString(localeFor(adminLang), { maximumFractionDigits: 4 });
}

function karneDuration(minutes) {
  const value = Math.round(Number(minutes) || 0);
  if (value <= 0) return t('admin.karne.dur.minutes', adminLang, { minutes: 0 });
  if (value < 60) {
    return t('admin.karne.dur.minutes', adminLang, { minutes: value });
  }
  if (value < 1440) {
    return t('admin.karne.dur.hours', adminLang, {
      hours: Math.floor(value / 60),
      minutes: value % 60
    });
  }
  return t('admin.karne.dur.days', adminLang, {
    days: Math.floor(value / 1440),
    hours: Math.floor((value % 1440) / 60)
  });
}

function karneCycle(minutes) {
  const value = Number(minutes) || 0;
  if (!value) return '—';
  return karneDuration(value);
}

function karneDemoBadge(on, extra = '') {
  if (!on) return '';
  return `<span class="karne-badge${extra ? ' ' + extra : ''}">${esc(
    t('admin.karne.demoBadge', adminLang)
  )}</span>`;
}

function karneStatusChip(status) {
  return `<span class="karne-status is-${esc(status)}">${esc(
    karneStatusLabel(status)
  )}</span>`;
}

async function loadKarne() {
  try {
    const params = new URLSearchParams();
    if (state.karneQuery) params.set('q', state.karneQuery);
    const status = state.karneStatus;
    if (status && status !== 'demo') params.set('status', status);
    params.set('demo', state.karneScope || 'all');
    const data = await api(`/api/admin/karne?${params.toString()}`);
    state.karne = data.items || [];
    state.karneCounts = data.counts || {};
    state.karneLoaded = true;
    renderKarne();
  } catch (err) {
    toast(err.message);
  }
}

function applyKarneFilters() {
  state.karneQuery = els.karneSearch.value.trim();
  state.karneStatus = els.karneStatus.value;
  state.karneScope = els.karneScope.value;
  loadKarne();
}

function setKarneStat(kind) {
  if (kind === 'demo') {
    state.karneScope = state.karneScope === 'demo' ? 'all' : 'demo';
    els.karneScope.value = state.karneScope;
    state.karneStatus = '';
    els.karneStatus.value = '';
    loadKarne();
    return;
  }
  state.karneStatus = state.karneStatus === kind ? '' : kind;
  els.karneStatus.value = state.karneStatus;
  loadKarne();
}

function renderKarne() {
  if (!els.karneBody) return;
  const counts = state.karneCounts || {};
  els.karneStatTotal.textContent = String(counts.total || 0);
  els.karneStatShipped.textContent = String(counts.shipped || 0);
  els.karneStatProgress.textContent = String(counts.in_progress || 0);
  els.karneStatQuarantine.textContent = String(counts.quarantined || 0);
  els.karneStatDemo.textContent = String(counts.demo || 0);

  const activeKey = state.karneScope === 'demo' ? 'demo' : state.karneStatus;
  const active = markStatButtons(
    els.karneStats,
    '[data-karne-stat]',
    'karneStat',
    activeKey
  );
  setStatBar(els.karneStats, active, state.karne.length, () => {
    state.karneStatus = '';
    state.karneScope = 'all';
    els.karneStatus.value = '';
    els.karneScope.value = 'all';
    loadKarne();
  });

  els.karneEmpty.hidden = state.karne.length > 0;
  els.karneBody.innerHTML = state.karne
    .map((row) => {
      const design = [row.designNo, row.sasNo].filter(Boolean).join(' · ');
      const rating = [row.rating, row.voltage].filter(Boolean).join(' · ');
      const warnCls = row.warningCount ? 'gate-chip is-fail' : 'gate-chip';
      return `<tr>
        <td><button class="link-btn" type="button" data-karne-open="${esc(
          row.serialNo
        )}">${esc(row.serialNo)}</button> ${karneDemoBadge(row.isDemo)}</td>
        <td>${esc(design || '—')}</td>
        <td>${esc(row.customer || '—')}</td>
        <td>${esc(rating || '—')}</td>
        <td>${karneStatusChip(row.status)}</td>
        <td>${esc(karneStageLabel(row.currentStage))}</td>
        <td class="mono">${esc(karneCycle(row.cycleMinutes))}</td>
        <td>${row.partCount || 0}</td>
        <td><span class="${warnCls}">${row.warningCount || 0}</span></td>
        <td class="mono">${esc(fmtDateTime(row.updatedAt))}</td>
      </tr>`;
    })
    .join('');
}

async function openKarne(serial) {
  try {
    const data = await api(`/api/admin/karne/${encodeURIComponent(serial)}`);
    state.karneDetail = data.karne;
    renderKarneDetail();
    els.karneDetail.hidden = false;
    els.karneDetail.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    toast(err.message);
  }
}

function closeKarneDetail() {
  state.karneDetail = null;
  els.karneDetail.hidden = true;
  els.karneDetail.innerHTML = '';
}

const KARNE_REPORT_CSS = `
@page { size: A4 landscape; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: #e8edf3; }
body { font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif; font-size: 8pt; color: #21303f; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.doc { display: flex; flex-direction: column; align-items: center; gap: 12mm; padding: 10mm; }
.page { display: flex; flex-direction: column; width: 297mm; min-height: 210mm; padding: 9mm 11mm 8mm; background: #fff; box-shadow: 0 8px 28px rgba(16, 31, 48, .22); }
.page-body { flex: 1; display: flex; flex-direction: column; }
.rp-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 8mm; padding-bottom: 2.6mm; border-bottom: 1.6pt solid #12314f; }
.brand { display: flex; align-items: center; gap: 3.2mm; }
.brand__mark { width: 11mm; height: 11mm; border-radius: 2mm; background: #12314f; color: #fff; font-size: 15pt; font-weight: 800; display: flex; align-items: center; justify-content: center; }
.brand__name { font-size: 13pt; font-weight: 800; letter-spacing: 1.6pt; color: #12314f; line-height: 1.05; }
.brand__sub { margin-top: .8mm; font-size: 6.8pt; text-transform: uppercase; letter-spacing: .6pt; color: #5a6b7d; }
.meta { display: grid; gap: .8mm; text-align: right; font-size: 7.2pt; color: #5a6b7d; }
.meta div { display: flex; justify-content: flex-end; gap: 2mm; }
.meta span { min-width: 16mm; }
.meta strong { color: #12314f; font-weight: 600; }
.rp-title { display: flex; align-items: flex-end; justify-content: space-between; gap: 6mm; margin: 4mm 0 4.5mm; }
.rp-title h1 { margin: 0; font-size: 15.5pt; letter-spacing: .3pt; color: #12314f; }
.rp-title p { margin: 1mm 0 0; font-size: 7.6pt; color: #5a6b7d; }
.rp-serial { text-align: right; }
.rp-serial span { display: block; font-size: 6.8pt; text-transform: uppercase; letter-spacing: .5pt; color: #5a6b7d; }
.rp-serial strong { display: block; margin-top: .6mm; font-size: 13pt; color: #1f6f6b; letter-spacing: .4pt; }
.demo { display: inline-block; margin-top: 1mm; padding: .4mm 1.8mm; border: .6pt solid #c98a2e; border-radius: 1.6mm; color: #8a5a12; background: #fdf6e9; font-size: 6.4pt; font-weight: 700; letter-spacing: .5pt; }
.sec { margin-bottom: 4mm; }
.sec__head { display: flex; align-items: center; gap: 2.4mm; padding-bottom: 1.2mm; margin-bottom: 2.4mm; border-bottom: .8pt solid #12314f; }
.sec__no { padding: .5mm 1.6mm; border-radius: 1mm; background: #12314f; color: #fff; font-size: 7pt; font-weight: 800; letter-spacing: .5pt; }
.sec__head h2 { margin: 0; font-size: 9.5pt; text-transform: uppercase; letter-spacing: .5pt; color: #12314f; }
.ident { display: grid; grid-template-columns: repeat(4, 1fr); gap: 2mm 4mm; }
.ident > div { padding-bottom: 1.2mm; border-bottom: .4pt solid #e1e7ee; }
.ident span { display: block; font-size: 6.4pt; text-transform: uppercase; letter-spacing: .4pt; color: #6b7b8c; }
.ident strong { display: block; margin-top: .5mm; font-size: 8pt; font-weight: 600; color: #20303f; }
.metrics { display: grid; grid-template-columns: repeat(5, 1fr); gap: 3mm; }
.metric { padding: 2.6mm 3mm; border: .6pt solid #d5dde5; border-top: 1.6pt solid #1f6f6b; background: #f7f9fb; }
.metric__label { font-size: 6.4pt; text-transform: uppercase; letter-spacing: .4pt; color: #5a6b7d; }
.metric__value { margin-top: .8mm; font-size: 11pt; font-weight: 700; color: #12314f; }
.metric__sub { margin-top: .6mm; font-size: 6.3pt; line-height: 1.3; color: #5a6b7d; }
.confirms { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3mm; }
.confirm { padding: 2.6mm 3mm; border: .6pt solid #d5dde5; border-left: 1.8pt solid #1f6f6b; background: #f7f9fb; }
.confirm.is-pending { border-left-color: #c4cfd9; background: #fbfcfd; }
.confirm h3 { margin: 0 0 1.4mm; font-size: 7.6pt; text-transform: uppercase; letter-spacing: .4pt; color: #12314f; }
.kv { display: grid; grid-template-columns: auto 1fr; gap: .7mm 2.4mm; font-size: 7.2pt; }
.kv span { color: #6b7b8c; }
.kv strong { font-weight: 600; color: #20303f; }
.alert { padding: 2.2mm 3mm; margin-bottom: 2.6mm; border: .7pt solid #e2b4b4; background: #fdf2f2; color: #7d2727; font-size: 7.2pt; }
.alert strong { display: block; margin-bottom: .8mm; }
.alert ul { margin: 0; padding-left: 4mm; }
.qgrid { display: grid; grid-template-columns: 1fr 1fr; gap: 2.6mm; }
.qcard { padding: 2.2mm 2.8mm; border: .6pt solid #d5dde5; background: #f7f9fb; }
.qcard.is-quarantine { border-color: #e2a3a3; background: #fdf2f2; }
.qcard__head { display: flex; align-items: center; justify-content: space-between; gap: 2mm; margin-bottom: .8mm; font-size: 7.6pt; color: #12314f; }
.qcard p { margin: .6mm 0; font-size: 7pt; color: #33465a; }
.qcard small { display: block; font-size: 6.4pt; color: #6b7b8c; }
.chip { display: inline-block; padding: .3mm 1.4mm; border: .5pt solid #c4cfd9; border-radius: 1.6mm; font-size: 6.2pt; font-weight: 600; white-space: nowrap; background: #fff; color: #5a6b7d; }
.chip.is-done, .chip.is-shipped, .chip.is-pass { color: #1f6f6b; border-color: #8fc7bf; background: #eef7f5; }
.chip.is-active, .chip.is-in_progress { color: #8a5a12; border-color: #e0c28d; background: #fdf6e9; }
.chip.is-pending, .chip.is-recorded, .chip.is-unverified { color: #6b7b8c; }
.chip.is-quarantine, .chip.is-quarantined, .chip.is-open, .chip.is-fail { color: #a02b2b; border-color: #e2a3a3; background: #fdf0f0; }
table { width: 100%; border-collapse: collapse; font-size: 7pt; table-layout: fixed; }
th { padding: 1.5mm 1.3mm; background: #12314f; color: #fff; font-size: 6.2pt; font-weight: 600; text-transform: uppercase; letter-spacing: .3pt; text-align: left; }
td { padding: 1.2mm 1.3mm; border-bottom: .4pt solid #dde4ec; vertical-align: top; line-height: 1.3; color: #2a3a4a; overflow-wrap: anywhere; }
tbody tr:nth-child(even) td { background: #f7f9fb; }
td small { display: block; margin-top: .4mm; font-size: 6pt; color: #6b7b8c; }
td strong { color: #12314f; font-weight: 600; }
.num { font-variant-numeric: tabular-nums; white-space: nowrap; }
.note { margin: 2mm 0 0; font-size: 6.6pt; color: #6b7b8c; font-style: italic; }
.empty-note { margin: 0; font-size: 7.2pt; color: #6b7b8c; }
.meas-group { margin: 3mm 0 1.5mm; padding-bottom: 1mm; border-bottom: .4pt solid #dde4ec; font-size: 7.6pt; font-weight: 600; color: #33465a; }
.signs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8mm; margin-top: auto; padding-top: 6mm; }
.sign { padding-top: 1.8mm; border-top: .9pt solid #12314f; font-size: 7.4pt; }
.sign span { display: block; font-size: 6.4pt; text-transform: uppercase; letter-spacing: .4pt; color: #6b7b8c; }
.sign strong { display: block; margin-top: .6mm; color: #12314f; }
.sign .line { height: 12mm; }
.sign small { display: block; font-size: 6.2pt; color: #7b8a99; }
.page-foot { display: flex; justify-content: space-between; gap: 4mm; margin-top: 3mm; padding-top: 1.8mm; border-top: .4pt solid #dde4ec; font-size: 6.2pt; color: #7b8a99; }
@media print {
  html, body { background: #fff; }
  .doc { display: block; padding: 0; }
  .page { width: auto; min-height: 0; box-shadow: none; break-after: page; }
  .page:last-child { break-after: auto; }
  .metric, .confirm, .qcard, .sign, tr { break-inside: avoid; }
  thead { display: table-header-group; }
}
`;

function karneReportStamp() {
  return new Date().toLocaleString(localeFor(adminLang), {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function karneReportValue(value) {
  return value === null || value === undefined || value === '' ? '—' : value;
}

function karneReportHead(meta) {
  return `<header class="rp-head">
    <div class="brand">
      <div class="brand__mark">P</div>
      <div>
        <div class="brand__name">PROFESÖR</div>
        <div class="brand__sub">${esc(t('admin.karne.report.branch', adminLang))}</div>
      </div>
    </div>
    <div class="meta">
      <div><span>${esc(t('admin.karne.report.docNo', adminLang))}</span><strong>${esc(meta.docNo)}</strong></div>
      <div><span>${esc(t('admin.karne.report.rev', adminLang))}</span><strong>${esc(t('admin.karne.report.revValue', adminLang))}</strong></div>
      <div><span>${esc(t('admin.karne.report.printed', adminLang))}</span><strong>${esc(meta.printed)}</strong></div>
    </div>
  </header>`;
}

function karneReportPage(meta, index, total, body) {
  return `<section class="page">
    ${karneReportHead(meta)}
    <div class="page-body">${body}</div>
    <footer class="page-foot">
      <span>${esc(t('admin.karne.report.foot', adminLang, { doc: meta.docNo }))}</span>
      <span>${esc(t('admin.karne.report.page', adminLang, { n: index, total }))}</span>
    </footer>
  </section>`;
}

function karneReportSection(no, title, body) {
  return `<section class="sec">
    <div class="sec__head"><span class="sec__no">${esc(no)}</span><h2>${esc(title)}</h2></div>
    ${body}
  </section>`;
}

function karneReportTitle(detail) {
  const identity = detail.identity || {};
  const demo = identity.isDemo
    ? `<span class="demo">${esc(t('admin.karne.report.demo', adminLang))}</span>`
    : '';
  return `<div class="rp-title">
    <div>
      <h1>${esc(t('admin.karne.report.docTitle', adminLang))}</h1>
      <p>${esc(t('admin.karne.report.subtitle', adminLang))}</p>
    </div>
    <div class="rp-serial">
      <span>${esc(t('admin.karne.identity.serial', adminLang))}</span>
      <strong>${esc(identity.serialNo || '—')}</strong>
      ${demo}
    </div>
  </div>`;
}

function karneReportIdentity(detail) {
  const identity = detail.identity || {};
  const items = [
    [t('admin.karne.identity.serial', adminLang), identity.serialNo],
    [t('admin.karne.identity.design', adminLang), identity.designNo],
    [t('admin.karne.identity.sas', adminLang), identity.sasNo],
    [t('admin.karne.identity.customer', adminLang), identity.customer],
    [
      t('admin.karne.identity.rating', adminLang),
      [identity.rating, identity.voltage].filter(Boolean).join(' · ')
    ],
    [t('admin.karne.identity.vector', adminLang), identity.connectionType],
    [t('admin.karne.identity.oil', adminLang), identity.coolantType],
    [t('admin.karne.identity.stage', adminLang), karneStageLabel(detail.currentStage)],
    [t('admin.karne.identity.status', adminLang), karneStatusLabel(detail.status)],
    [t('admin.karne.identity.cycle', adminLang), karneCycle(detail.cycleMinutes)],
    [t('admin.karne.identity.workOrder', adminLang), identity.workOrderCode],
    [t('admin.karne.identity.unit', adminLang), identity.unitNo]
  ];
  return `<div class="ident">${items
    .map(
      ([label, value]) =>
        `<div><span>${esc(label)}</span><strong>${esc(karneReportValue(value))}</strong></div>`
    )
    .join('')}</div>`;
}

function karneReportMetrics(detail) {
  const durations = detail.durations || {};
  const pre = detail.preConfirm || {};
  const final = detail.finalConfirm || {};
  const shipped = detail.status === 'shipped';
  const next = durations.nextStage
    ? `${karneStageLabel(durations.nextStage)}${
        durations.nextStageActor ? ' · ' + durations.nextStageActor : ''
      }`
    : t('admin.karne.report.nextNone', adminLang);
  const metric = (label, value, sub) => `<div class="metric">
    <div class="metric__label">${esc(label)}</div>
    <div class="metric__value">${esc(value)}</div>
    <div class="metric__sub">${esc(sub)}</div>
  </div>`;
  return `<div class="metrics">
    ${metric(
      t('admin.karne.report.m.preFinal', adminLang),
      pre.at && final.at ? karneDuration(durations.preToFinalMinutes) : '—',
      t('admin.karne.report.m.preFinalSub', adminLang)
    )}
    ${metric(
      t('admin.karne.report.m.finalNext', adminLang),
      durations.nextStage ? karneDuration(durations.finalToNextStageMinutes) : '—',
      next
    )}
    ${metric(
      t('admin.karne.report.m.finalShip', adminLang),
      shipped ? karneDuration(durations.finalToShippingMinutes) : t('admin.karne.report.notShipped', adminLang),
      t('admin.karne.report.m.finalShipSub', adminLang)
    )}
    ${metric(
      t('admin.karne.report.m.work', adminLang),
      karneDuration(durations.workMinutes),
      t('admin.karne.report.m.workSub', adminLang)
    )}
    ${metric(
      t('admin.karne.report.m.wait', adminLang),
      karneDuration(durations.waitMinutes),
      t('admin.karne.report.m.waitSub', adminLang)
    )}
  </div>`;
}

function karneReportConfirms(detail) {
  const shipping = (detail.timeline || []).find((stage) => stage.key === 'shipping') || {};
  const card = (title, item, pending) => {
    const at = item.at || 0;
    return `<div class="confirm${at ? '' : ' is-pending'}">
      <h3>${esc(title)}</h3>
      <div class="kv">
        <span>${esc(t('admin.karne.report.c.at', adminLang))}</span><strong>${esc(
          at ? karneDateTime(at) : pending
        )}</strong>
        <span>${esc(t('admin.karne.report.c.by', adminLang))}</span><strong>${esc(
          at ? item.by || '—' : '—'
        )}</strong>
        <span>${esc(t('admin.karne.report.c.note', adminLang))}</span><strong>${esc(
          at ? item.note || '—' : '—'
        )}</strong>
      </div>
    </div>`;
  };
  return `<div class="confirms">
    ${card(
      t('admin.karne.tl.preConfirm', adminLang),
      detail.preConfirm || {},
      t('admin.karne.notYet', adminLang)
    )}
    ${card(
      t('admin.karne.tl.finalConfirm', adminLang),
      detail.finalConfirm || {},
      t('admin.karne.notYet', adminLang)
    )}
    ${card(
      t('admin.karne.stage.shipping', adminLang),
      { at: shipping.finishedAt, by: shipping.actorName, note: shipping.note },
      detail.status === 'shipped'
        ? t('admin.karne.noRecord', adminLang)
        : t('admin.karne.report.notShipped', adminLang)
    )}
  </div>`;
}

function karneReportWarnText(warn) {
  if (warn.code === 'active_quarantine') {
    return `${t('admin.karne.warn.quarantine', adminLang)} · ${warn.reason || '—'}${
      warn.since ? ' · ' + karneDateTime(warn.since) : ''
    }`;
  }
  if (warn.code === 'open_nc') {
    return `${t('admin.karne.warn.openNc', adminLang)} · ${
      (warn.refs || []).join(', ') || warn.count || 0
    }`;
  }
  if (warn.code === 'missing_stages') {
    return `${t('admin.karne.warn.missingStages', adminLang)} · ${(warn.stages || [])
      .map(karneStageLabel)
      .join(', ')}`;
  }
  if (warn.code === 'missing_test') {
    return t('admin.karne.warn.missingTest', adminLang);
  }
  return warn.code;
}

function karneReportQuality(detail) {
  const quality = detail.quality || {};
  const warnings = detail.warnings || [];
  const parts = [];
  if (warnings.length) {
    parts.push(`<div class="alert"><strong>${esc(
      t('admin.karne.warn.title', adminLang)
    )}</strong><ul>${warnings
      .map((warn) => `<li>${esc(karneReportWarnText(warn))}</li>`)
      .join('')}</ul></div>`);
  }
  const cards = [];
  if (quality.quarantine) {
    const quarantine = quality.quarantine;
    cards.push(`<div class="qcard is-quarantine">
      <div class="qcard__head"><strong>${esc(
        t('admin.karne.qual.quarantine', adminLang)
      )}</strong><span class="chip is-${quarantine.active ? 'quarantined' : 'shipped'}">${esc(
        t(quarantine.active ? 'admin.karne.qual.active' : 'admin.karne.qual.released', adminLang)
      )}</span></div>
      <p>${esc(quarantine.reason || '—')}</p>
      <small>${esc(t('admin.karne.qual.by', adminLang))}: ${esc(
        quarantine.by || '—'
      )} · ${esc(quarantine.at ? karneDateTime(quarantine.at) : '—')}</small>
    </div>`);
  }
  (quality.nonconformities || []).forEach((nc) => {
    cards.push(`<div class="qcard">
      <div class="qcard__head"><strong>${esc(nc.refNo || '#' + nc.id)}</strong><span class="chip is-${esc(
        nc.status
      )}">${esc(karneQualStatusLabel(nc.status))}</span></div>
      <p>${esc(nc.title || nc.reason || '—')}</p>
      <small>${esc(categoryLabel(nc.category))} · ${esc(
        t('admin.karne.qual.opened', adminLang)
      )}: ${esc(nc.createdAt ? karneDateTime(nc.createdAt) : '—')} · ${esc(
        t('admin.karne.qual.closed', adminLang)
      )}: ${esc(nc.closedAt ? karneDateTime(nc.closedAt) : t('admin.karne.notYet', adminLang))}${
        nc.rpn ? ' · RPN ' + esc(nc.rpn) : ''
      }</small>
    </div>`);
  });
  (quality.capas || []).forEach((capa) => {
    cards.push(`<div class="qcard">
      <div class="qcard__head"><strong>${esc(capa.refNo || '#' + capa.id)}</strong><span class="chip is-${esc(
        capa.status
      )}">${esc(karneQualStatusLabel(capa.status))}</span></div>
      <p>${esc(
        [capa.champion, capa.leader, capa.method].filter(Boolean).join(' · ') || '—'
      )}</p>
      <small>${esc(t('admin.karne.qual.opened', adminLang))}: ${esc(
        capa.startedAt ? karneDateTime(capa.startedAt) : '—'
      )} · ${esc(t('admin.karne.qual.closed', adminLang))}: ${esc(
        capa.closedAt ? karneDateTime(capa.closedAt) : t('admin.karne.notYet', adminLang)
      )}</small>
    </div>`);
  });
  (quality.fmea || []).forEach((study) => {
    cards.push(`<div class="qcard">
      <div class="qcard__head"><strong>FMEA · ${esc(study.refNo || '#' + study.id)}</strong><span class="chip is-${esc(
        study.status
      )}">${esc(karneQualStatusLabel(study.status))}</span></div>
      <p>${esc(study.title || '—')}</p>
      <small>${esc(study.process || '—')} · ${esc(
        study.ownerName || '—'
      )} · ${esc(study.updatedAt ? karneDateTime(study.updatedAt) : '—')}</small>
    </div>`);
  });
  if (!parts.length && !cards.length) {
    parts.push(`<p class="empty-note">${esc(t('admin.karne.qual.none', adminLang))}</p>`);
  }
  return `${parts.join('')}${cards.length ? `<div class="qgrid">${cards.join('')}</div>` : ''}`;
}

function karneReportTimeline(detail) {
  const rows = (detail.timeline || [])
    .map((stage, index) => {
      const started = stage.startedAt || 0;
      const finished = stage.finishedAt || 0;
      const pending = stage.status === 'pending';
      const wait = Number(stage.waitMinutes) || 0;
      const handover = stage.handoverFrom
        ? `<small>${esc(t('admin.karne.report.handoverFrom', adminLang))}: ${esc(
            karneStageLabel(stage.handoverFrom)
          )}${stage.handoverFromActor ? ' · ' + esc(stage.handoverFromActor) : ''}</small>`
        : '';
      return `<tr>
        <td class="num">${index + 1}</td>
        <td><strong>${esc(karneStageLabel(stage.key))}</strong></td>
        <td>${esc(stage.workCenter || '—')}</td>
        <td><span class="chip is-${esc(stage.status)}">${esc(
          t(`admin.karne.tl.${stage.status}`, adminLang)
        )}</span></td>
        <td class="num">${esc(
          started
            ? karneDateTime(started)
            : pending
            ? t('admin.karne.notYet', adminLang)
            : t('admin.karne.noRecord', adminLang)
        )}</td>
        <td class="num">${esc(
          finished ? karneDateTime(finished) : pending ? t('admin.karne.notYet', adminLang) : '—'
        )}</td>
        <td class="num">${esc(
          started && finished ? karneDuration((finished - started) / 60) : '—'
        )}</td>
        <td class="num">${wait ? esc(karneDuration(wait)) : '—'}${handover}</td>
        <td>${esc(stage.actorName || t('admin.karne.noRecord', adminLang))}</td>
        <td>${esc(karneSourceLabel(stage.source))}${
          stage.deviceCode ? `<small>${esc(stage.deviceCode)}</small>` : ''
        }</td>
        <td>${esc(stage.note || '—')}</td>
      </tr>`;
    })
    .join('');
  return `<table>
    <colgroup>
      <col style="width:3%" /><col style="width:15%" /><col style="width:9%" />
      <col style="width:7%" /><col style="width:10%" /><col style="width:10%" />
      <col style="width:7%" /><col style="width:12%" /><col style="width:9%" />
      <col style="width:8%" /><col style="width:10%" />
    </colgroup>
    <thead><tr>
      <th>#</th>
      <th>${esc(t('admin.karne.tl.stage', adminLang))}</th>
      <th>${esc(t('admin.karne.report.col.workCenter', adminLang))}</th>
      <th>${esc(t('admin.karne.tl.status', adminLang))}</th>
      <th>${esc(t('admin.karne.tl.start', adminLang))}</th>
      <th>${esc(t('admin.karne.tl.end', adminLang))}</th>
      <th>${esc(t('admin.karne.tl.duration', adminLang))}</th>
      <th>${esc(t('admin.karne.tl.wait', adminLang))}</th>
      <th>${esc(t('admin.karne.tl.actor', adminLang))}</th>
      <th>${esc(t('admin.karne.tl.source', adminLang))}</th>
      <th>${esc(t('admin.karne.report.col.note', adminLang))}</th>
    </tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

function karneReportParts(detail) {
  const parts = detail.parts || [];
  if (!parts.length) {
    return `<p class="empty-note">${esc(t('admin.karne.report.empty', adminLang))}</p>`;
  }
  const rows = parts
    .map((part) => {
      const subassemblies = (part.subassemblies || [])
        .map(
          (subassembly) =>
            `${esc(subassembly.label || '—')}: ${esc(karneNum(subassembly.r20Ohm))} Ω / 20 °C${
              subassembly.tempC ? ` (${esc(karneNum(subassembly.tempC))} °C)` : ''
            }`
        )
        .join('<br />');
      return `<tr>
        <td class="num">${esc(part.slot)}</td>
        <td><strong>${esc(part.serial || '—')}</strong></td>
        <td>${esc(part.material || '—')}</td>
        <td>${esc(part.supplier || '—')}</td>
        <td class="num">${part.dcInOhm !== null && part.dcInOhm !== undefined ? esc(karneNum(part.dcInOhm)) + ' Ω' : '—'}</td>
        <td class="num">${part.dcOutOhm !== null && part.dcOutOhm !== undefined ? esc(karneNum(part.dcOutOhm)) + ' Ω' : '—'}</td>
        <td class="num">${part.dcTempC !== null && part.dcTempC !== undefined ? esc(karneNum(part.dcTempC)) + ' °C' : '—'}</td>
        <td>${esc(part.measuredBy || '—')}</td>
        <td class="num">${esc(part.measuredAt ? karneDateTime(part.measuredAt) : '—')}</td>
        <td><small>${subassemblies || '—'}</small></td>
      </tr>`;
    })
    .join('');
  return `<table>
    <colgroup>
      <col style="width:5%" /><col style="width:12%" /><col style="width:10%" />
      <col style="width:11%" /><col style="width:8%" /><col style="width:8%" />
      <col style="width:7%" /><col style="width:9%" /><col style="width:12%" />
      <col style="width:18%" />
    </colgroup>
    <thead><tr>
      <th>${esc(t('admin.karne.col.parts', adminLang))}</th>
      <th>${esc(t('admin.karne.col.serial', adminLang))}</th>
      <th>${esc(t('admin.karne.part.material', adminLang))}</th>
      <th>${esc(t('admin.karne.part.supplier', adminLang))}</th>
      <th>${esc(t('admin.karne.part.dcIn', adminLang))}</th>
      <th>${esc(t('admin.karne.part.dcOut', adminLang))}</th>
      <th>${esc(t('admin.karne.part.temp', adminLang))}</th>
      <th>${esc(t('admin.karne.part.measuredBy', adminLang))}</th>
      <th>${esc(t('admin.karne.part.measuredAt', adminLang))}</th>
      <th>${esc(t('admin.karne.measGroup.contact_resistance', adminLang))}</th>
    </tr></thead>
    <tbody>${rows}</tbody>
  </table>`;
}

function karneReportMeasurements(detail) {
  const rows = detail.measurements || [];
  if (!rows.length) {
    return `<p class="empty-note">${esc(t('admin.karne.meas.none', adminLang))}</p>`;
  }
  const groups = [];
  rows.forEach((row) => {
    let group = groups.find((item) => item.key === row.group);
    if (!group) {
      group = { key: row.group, rows: [] };
      groups.push(group);
    }
    group.rows.push(row);
  });
  return groups
    .map((group) => {
      const body = group.rows
        .map((row) => {
          const label =
            row.label && row.label !== row.paramKey ? row.label : trParamLabel(row.paramKey);
          return `<tr>
            <td>${esc(label)}${row.partSerial ? `<small>${esc(row.partSerial)}</small>` : ''}</td>
            <td class="num">${esc(karneNum(row.value))} ${esc(row.unit || '')}</td>
            <td class="num">${esc(karneSpec(row.specMin, row.specMax, row.unit))}</td>
            <td><span class="chip is-${esc(row.status || 'recorded')}">${esc(
              karneMeasStatusLabel(row.status)
            )}</span></td>
            <td class="num">${esc(row.measuredAt ? karneDateTime(row.measuredAt) : '—')}</td>
            <td>${esc(row.measuredBy || '—')}</td>
            <td>${esc(karneSourceLabel(row.source))}${
              row.deviceCode ? `<small>${esc(row.deviceCode)}</small>` : ''
            }</td>
          </tr>`;
        })
        .join('');
      return `<h3 class="meas-group">${esc(karneGroupLabel(group.key))}</h3>
      <table>
        <colgroup>
          <col style="width:26%" /><col style="width:12%" /><col style="width:14%" />
          <col style="width:10%" /><col style="width:14%" /><col style="width:12%" />
          <col style="width:12%" />
        </colgroup>
        <thead><tr>
          <th>${esc(t('admin.karne.meas.param', adminLang))}</th>
          <th>${esc(t('admin.karne.meas.value', adminLang))}</th>
          <th>${esc(t('admin.karne.meas.spec', adminLang))}</th>
          <th>${esc(t('admin.karne.meas.result', adminLang))}</th>
          <th>${esc(t('admin.karne.meas.at', adminLang))}</th>
          <th>${esc(t('admin.karne.meas.by', adminLang))}</th>
          <th>${esc(t('admin.karne.meas.source', adminLang))}</th>
        </tr></thead>
        <tbody>${body}</tbody>
      </table>`;
    })
    .join('');
}

function karneReportSigns() {
  const card = (label, role) => `<div class="sign">
    <span>${esc(label)} · ${esc(role)}</span>
    <div class="line"></div>
    <small>${esc(t('admin.karne.report.sign.name', adminLang))}</small>
    <small>${esc(t('admin.karne.report.sign.signature', adminLang))} / ${esc(
      t('admin.karne.report.sign.date', adminLang)
    )}</small>
  </div>`;
  return `<div class="signs">
    ${card(
      t('admin.karne.report.sign.prepared', adminLang),
      t('admin.karne.report.sign.preparedRole', adminLang)
    )}
    ${card(
      t('admin.karne.report.sign.checked', adminLang),
      t('admin.karne.report.sign.checkedRole', adminLang)
    )}
    ${card(
      t('admin.karne.report.sign.approved', adminLang),
      t('admin.karne.report.sign.approvedRole', adminLang)
    )}
  </div>`;
}

function karneReportDoc(detail) {
  const identity = detail.identity || {};
  const meta = {
    docNo: `KRN-${identity.serialNo || '—'}`,
    printed: karneReportStamp()
  };
  const total = 3;
  const pageOne = karneReportPage(
    meta,
    1,
    total,
    `${karneReportTitle(detail)}
      ${karneReportSection(
        '01',
        t('admin.karne.report.secIdentity', adminLang),
        karneReportIdentity(detail)
      )}
      ${karneReportSection(
        '02',
        t('admin.karne.report.secMetrics', adminLang),
        karneReportMetrics(detail)
      )}
      ${karneReportSection(
        '03',
        t('admin.karne.report.secConfirms', adminLang),
        karneReportConfirms(detail)
      )}
      ${karneReportSection(
        '04',
        t('admin.karne.report.secQuality', adminLang),
        karneReportQuality(detail)
      )}`
  );
  const pageTwo = karneReportPage(
    meta,
    2,
    total,
    karneReportSection(
      '05',
      t('admin.karne.report.secFlow', adminLang),
      `${karneReportTimeline(detail)}<p class="note">${esc(
        t('admin.karne.report.flowNote', adminLang)
      )}</p>`
    )
  );
  const pageThree = karneReportPage(
    meta,
    3,
    total,
    `${karneReportSection(
      '06',
      t('admin.karne.report.secParts', adminLang),
      karneReportParts(detail)
    )}
      ${karneReportSection(
        '07',
        t('admin.karne.report.secMeasure', adminLang),
        karneReportMeasurements(detail)
      )}
      ${karneReportSigns()}`
  );
  return `<!doctype html><html lang="${esc(adminLang)}"><head><meta charset="utf-8" />
    <title>${esc(t('admin.karne.report.docTitle', adminLang))} · ${esc(
    identity.serialNo || ''
  )}</title><style>${KARNE_REPORT_CSS}</style></head>
    <body><main class="doc">${pageOne}${pageTwo}${pageThree}</main></body></html>`;
}

function openKarneReport() {
  if (!state.karneDetail || !els.karneReport || !els.karneReportFrame) return;
  els.karneReportPdf.disabled = true;
  els.karneReportFrame.srcdoc = karneReportDoc(state.karneDetail);
  if (!els.karneReport.open) els.karneReport.showModal();
}

function closeKarneReport() {
  if (!els.karneReport) return;
  if (els.karneReport.open) els.karneReport.close();
}

function printKarneReport() {
  const frame = els.karneReportFrame;
  const win = frame && frame.contentWindow;
  if (!win || els.karneReportPdf.disabled) return;
  try {
    win.focus();
    win.print();
  } catch (err) {
    toast(err.message);
  }
}

function karneFact(label, value) {
  return `<div><span>${esc(label)}</span><strong>${esc(
    value === null || value === undefined || value === '' ? '—' : value
  )}</strong></div>`;
}

function karneSpec(min, max, unit) {
  const u = unit ? ` ${unit}` : '';
  if (min !== null && min !== undefined && max !== null && max !== undefined) {
    return `${karneNum(min)}–${karneNum(max)}${u}`;
  }
  if (min !== null && min !== undefined) {
    return `≥ ${karneNum(min)}${u}`;
  }
  if (max !== null && max !== undefined) {
    return `≤ ${karneNum(max)}${u}`;
  }
  return '—';
}

function karneWarningBlock(warnings) {
  if (!warnings || !warnings.length) return '';
  const items = warnings
    .map((warn) => {
      if (warn.code === 'active_quarantine') {
        return `<li><strong>${esc(
          t('admin.karne.warn.quarantine', adminLang)
        )}</strong> · ${esc(warn.reason || '—')} · ${esc(
          karneDateTime(warn.since)
        )}</li>`;
      }
      if (warn.code === 'open_nc') {
        return `<li><strong>${esc(
          t('admin.karne.warn.openNc', adminLang)
        )}</strong> · ${esc((warn.refs || []).join(', ') || String(warn.count || 0))}</li>`;
      }
      if (warn.code === 'missing_stages') {
        return `<li><strong>${esc(
          t('admin.karne.warn.missingStages', adminLang)
        )}</strong> · ${esc(
          (warn.stages || []).map(karneStageLabel).join(', ')
        )}</li>`;
      }
      if (warn.code === 'missing_test') {
        return `<li><strong>${esc(
          t('admin.karne.warn.missingTest', adminLang)
        )}</strong></li>`;
      }
      return `<li>${esc(warn.code)}</li>`;
    })
    .join('');
  return `<div class="karne-warn" role="alert"><strong>${esc(
    t('admin.karne.warn.title', adminLang)
  )}</strong><ul>${items}</ul></div>`;
}

function karnePartCard(part) {
  const windows = (part.subassemblies || [])
    .map(
      (w) =>
        `<li>${esc(w.label)} · ${karneNum(w.r20Ohm)} Ω (20 °C)${
          w.tempC ? ` · ${karneNum(w.tempC)} °C` : ''
        }</li>`
    )
    .join('');
  return `<div class="karne-part">
    <h4>${esc(t('admin.karne.part.slot', adminLang, { slot: part.slot }))} · ${esc(
      part.serial || '—'
    )}</h4>
    <div class="karne-facts">
      ${karneFact(t('admin.karne.part.material', adminLang), part.material)}
      ${karneFact(t('admin.karne.part.supplier', adminLang), part.supplier)}
      ${karneFact(t('admin.karne.part.dcIn', adminLang), `${karneNum(part.dcInOhm)} Ω`)}
      ${karneFact(t('admin.karne.part.dcOut', adminLang), `${karneNum(part.dcOutOhm)} Ω`)}
      ${karneFact(t('admin.karne.part.temp', adminLang), part.dcTempC ? `${karneNum(part.dcTempC)} °C` : '')}
      ${karneFact(t('admin.karne.part.measuredBy', adminLang), part.measuredBy)}
      ${karneFact(t('admin.karne.part.measuredAt', adminLang), part.measuredAt ? karneDateTime(part.measuredAt) : '')}
    </div>
    ${windows ? `<ul class="karne-subassemblies">${windows}</ul>` : ''}
  </div>`;
}

function karneTimelineRows(timeline) {
  let previousDone = 0;
  return timeline
    .map((stage) => {
      const started = stage.startedAt || 0;
      const finished = stage.finishedAt || 0;
      const point = started || finished;
      const wait = point && previousDone && point >= previousDone ? point - previousDone : null;
      if (finished) previousDone = finished;
      const pending = stage.status === 'pending';
      const rowCls = [
        'karne-tl-row',
        `is-${stage.status}`,
        stage.key === 'quarantine' ? 'is-quarantine' : ''
      ]
        .filter(Boolean)
        .join(' ');
      const confirm =
        stage.confirm && !(stage.key === 'pre_confirm' && stage.confirm === 'pre')
          ? `<span class="karne-confirm is-${esc(stage.confirm)}">${esc(
              stage.confirm === 'pre'
                ? t('admin.karne.tl.preConfirm', adminLang)
                : t('admin.karne.tl.finalConfirm', adminLang)
            )}</span>`
          : '';
      return `<tr class="${rowCls}">
        <td><strong>${esc(karneStageLabel(stage.key))}</strong>${
          stage.workCenter ? `<br /><small>${esc(stage.workCenter)}</small>` : ''
        }${confirm}</td>
        <td>${esc(t(`admin.karne.tl.${stage.status}`, adminLang))}</td>
        <td class="mono">${esc(
          started ? karneDateTime(started) : pending ? t('admin.karne.notYet', adminLang) : t('admin.karne.noRecord', adminLang)
        )}</td>
        <td class="mono">${esc(
          finished ? karneDateTime(finished) : pending ? t('admin.karne.notYet', adminLang) : '—'
        )}</td>
        <td>${started && finished ? esc(karneDuration((finished - started) / 60)) : '—'}</td>
        <td>${wait === null ? '—' : esc(karneDuration(wait / 60))}${
          stage.handoverFrom
            ? `<br /><small>${esc(t('admin.karne.report.handoverFrom', adminLang))}: ${esc(
                karneStageLabel(stage.handoverFrom)
              )}${stage.handoverFromActor ? ' · ' + esc(stage.handoverFromActor) : ''}</small>`
            : ''
        }</td>
        <td>${esc(stage.actorName || t('admin.karne.noRecord', adminLang))}</td>
        <td>${esc(karneSourceLabel(stage.source))}${
          stage.deviceCode
            ? `<br /><small>${esc(stage.deviceCode)}${stage.deviceName ? ' · ' + esc(stage.deviceName) : ''}</small>`
            : ''
        }</td>
      </tr>`;
    })
    .join('');
}

function karneConfirms(detail) {
  const pre = detail.preConfirm || {};
  const final = detail.finalConfirm || {};
  const chip = (label, item) => {
    if (!item || !item.at) {
      return `<div class="karne-confirm-row"><span>${esc(label)}</span><strong>${esc(
        t('admin.karne.notYet', adminLang)
      )}</strong></div>`;
    }
    return `<div class="karne-confirm-row"><span>${esc(label)}</span><strong>${esc(
      karneDateTime(item.at)
    )} · ${esc(item.by || t('admin.karne.noRecord', adminLang))}</strong></div>`;
  };
  return `<div class="karne-confirms">
    ${chip(t('admin.karne.tl.preConfirm', adminLang), pre)}
    ${chip(t('admin.karne.tl.finalConfirm', adminLang), final)}
  </div>`;
}

function karneMeasurements(rows) {
  if (!rows || !rows.length) {
    return `<p class="empty">${esc(t('admin.karne.meas.none', adminLang))}</p>`;
  }
  const groups = [];
  rows.forEach((row) => {
    let group = groups.find((item) => item.key === row.group);
    if (!group) {
      group = { key: row.group, rows: [] };
      groups.push(group);
    }
    group.rows.push(row);
  });
  return groups
    .map((group) => {
      const body = group.rows
        .map((row) => {
          const label =
            row.label && row.label !== row.paramKey
              ? row.label
              : trParamLabel(row.paramKey);
          const status = row.status || 'recorded';
          return `<tr>
            <td>${esc(label)}${row.partSerial ? `<br /><small>${esc(row.partSerial)}</small>` : ''}</td>
            <td class="mono">${esc(karneNum(row.value))} ${esc(row.unit || '')}</td>
            <td class="mono">${esc(karneSpec(row.specMin, row.specMax, row.unit))}</td>
            <td><span class="karne-status is-${esc(status)}">${esc(
              karneMeasStatusLabel(status)
            )}</span></td>
            <td class="mono">${esc(row.measuredAt ? karneDateTime(row.measuredAt) : t('admin.karne.noRecord', adminLang))}</td>
            <td>${esc(row.measuredBy || t('admin.karne.noRecord', adminLang))}</td>
            <td>${esc(karneSourceLabel(row.source))}${
              row.deviceCode
                ? `<br /><small>${esc(row.deviceCode)}${row.deviceName ? ' · ' + esc(row.deviceName) : ''}</small>`
                : ''
            }</td>
            <td>${esc(row.note || '—')}</td>
          </tr>`;
        })
        .join('');
      return `<h4 class="karne-meas-title">${esc(
        karneGroupLabel(group.key)
      )}</h4>
      <div class="table-wrap"><table class="karne-meas">
        <thead><tr>
          <th>${esc(t('admin.karne.meas.param', adminLang))}</th>
          <th>${esc(t('admin.karne.meas.value', adminLang))}</th>
          <th>${esc(t('admin.karne.meas.spec', adminLang))}</th>
          <th>${esc(t('admin.karne.meas.result', adminLang))}</th>
          <th>${esc(t('admin.karne.meas.at', adminLang))}</th>
          <th>${esc(t('admin.karne.meas.by', adminLang))}</th>
          <th>${esc(t('admin.karne.meas.source', adminLang))}</th>
          <th>${esc(t('admin.karne.meas.note', adminLang))}</th>
        </tr></thead>
        <tbody>${body}</tbody>
      </table></div>`;
    })
    .join('');
}

function karneQualityBlock(quality) {
  if (!quality || !quality.hasAny) {
    return `<p class="empty">${esc(t('admin.karne.qual.none', adminLang))}</p>`;
  }
  const parts = [];
  const quarantine = quality.quarantine;
  if (quarantine) {
    parts.push(`<div class="karne-qual-card is-quarantine">
      <div class="karne-qual-head"><strong>${esc(
        t('admin.karne.qual.quarantine', adminLang)
      )}</strong><span class="karne-status is-${
        quarantine.active ? 'quarantined' : 'shipped'
      }">${esc(
        t(quarantine.active ? 'admin.karne.qual.active' : 'admin.karne.qual.released', adminLang)
      )}</span></div>
      <p>${esc(quarantine.reason || '—')}</p>
      <div class="karne-facts">
        ${karneFact(t('admin.karne.qual.by', adminLang), quarantine.by)}
        ${karneFact(t('admin.karne.qual.opened', adminLang), quarantine.at ? karneDateTime(quarantine.at) : '')}
        ${karneFact(
          t('admin.karne.qual.released', adminLang),
          quarantine.releasedAt ? karneDateTime(quarantine.releasedAt) : t('admin.karne.notYet', adminLang)
        )}
      </div>
    </div>`);
  }
  (quality.nonconformities || []).forEach((nc) => {
    parts.push(`<div class="karne-qual-card">
      <div class="karne-qual-head">
        <button class="link-btn" type="button" data-karne-nc="${nc.id}">${esc(nc.refNo || '#' + nc.id)}</button>
        <span class="karne-status is-${esc(nc.status)}">${esc(karneQualStatusLabel(nc.status))}</span>
      </div>
      <strong>${esc(nc.title || '—')}</strong>
      <p>${esc(nc.reason || '—')}</p>
      <div class="karne-facts">
        ${karneFact(t('admin.karne.qual.category', adminLang), categoryLabel(nc.category))}
        ${karneFact(t('admin.karne.qual.decisionBy', adminLang), nc.decisionBy || nc.ownerName)}
        ${karneFact(t('admin.karne.qual.opened', adminLang), nc.createdAt ? karneDateTime(nc.createdAt) : '')}
        ${karneFact(t('admin.karne.qual.closed', adminLang), nc.closedAt ? karneDateTime(nc.closedAt) : t('admin.karne.notYet', adminLang))}
        ${nc.rpn ? karneFact('RPN', nc.rpn) : ''}
      </div>
    </div>`);
  });
  (quality.capas || []).forEach((capa) => {
    parts.push(`<div class="karne-qual-card">
      <div class="karne-qual-head">
        <button class="link-btn" type="button" data-karne-capa="${capa.id}">${esc(capa.refNo || '#' + capa.id)}</button>
        <span class="karne-status is-${esc(capa.status)}">${esc(karneQualStatusLabel(capa.status))}</span>
      </div>
      <div class="karne-facts">
        ${karneFact(t('admin.karne.qual.champion', adminLang), capa.champion)}
        ${karneFact(t('admin.karne.qual.leader', adminLang), capa.leader)}
        ${karneFact(t('admin.karne.qual.method', adminLang), capa.method)}
        ${karneFact(t('admin.karne.qual.opened', adminLang), capa.startedAt ? karneDateTime(capa.startedAt) : '')}
        ${karneFact(t('admin.karne.qual.closed', adminLang), capa.closedAt ? karneDateTime(capa.closedAt) : t('admin.karne.notYet', adminLang))}
        ${karneFact(t('admin.karne.qual.verify', adminLang), capa.verifyResult)}
      </div>
    </div>`);
  });
  (quality.fmea || []).forEach((study) => {
    parts.push(`<div class="karne-qual-card">
      <div class="karne-qual-head"><strong>FMEA · ${esc(study.refNo || '#' + study.id)}</strong><span class="karne-status is-${esc(study.status)}">${esc(karneQualStatusLabel(study.status))}</span></div>
      <strong>${esc(study.title || '—')}</strong>
      <div class="karne-facts">
        ${karneFact(t('admin.karne.qual.process', adminLang), study.process)}
        ${karneFact(t('admin.karne.qual.owner', adminLang), study.ownerName)}
        ${karneFact(t('admin.karne.col.updated', adminLang), study.updatedAt ? karneDateTime(study.updatedAt) : '')}
      </div>
    </div>`);
  });
  return `<div class="karne-qual">${parts.join('')}</div>`;
}

function karneDurationsGrid(detail) {
  const durations = detail.durations || {};
  const pre = detail.preConfirm || {};
  const final = detail.finalConfirm || {};
  const next = durations.nextStage
    ? `${karneStageLabel(durations.nextStage)}${
        durations.nextStageActor ? ' · ' + durations.nextStageActor : ''
      }`
    : t('admin.karne.report.nextNone', adminLang);
  const item = (label, value, sub) => `<div class="karne-duration-card">
    <span>${esc(label)}</span>
    <strong>${esc(value)}</strong>
    <small>${esc(sub)}</small>
  </div>`;
  return `<div class="karne-durations">
    ${item(
      t('admin.karne.report.m.preFinal', adminLang),
      pre.at && final.at ? karneDuration(durations.preToFinalMinutes) : '—',
      t('admin.karne.report.m.preFinalSub', adminLang)
    )}
    ${item(
      t('admin.karne.report.m.finalNext', adminLang),
      durations.nextStage ? karneDuration(durations.finalToNextStageMinutes) : '—',
      next
    )}
    ${item(
      t('admin.karne.report.m.finalShip', adminLang),
      detail.status === 'shipped'
        ? karneDuration(durations.finalToShippingMinutes)
        : t('admin.karne.report.notShipped', adminLang),
      t('admin.karne.report.m.finalShipSub', adminLang)
    )}
    ${item(
      t('admin.karne.report.m.work', adminLang),
      karneDuration(durations.workMinutes),
      t('admin.karne.report.m.workSub', adminLang)
    )}
    ${item(
      t('admin.karne.report.m.wait', adminLang),
      karneDuration(durations.waitMinutes),
      t('admin.karne.report.m.waitSub', adminLang)
    )}
  </div>`;
}

function renderKarneDetail() {
  const detail = state.karneDetail;
  if (!detail || !els.karneDetail) return;
  const identity = detail.identity || {};
  const demo = karneDemoBadge(identity.isDemo, 'is-large');
  const rating = [identity.rating, identity.voltage].filter(Boolean).join(' · ');
  const facts = [
    karneFact(t('admin.karne.identity.serial', adminLang), identity.serialNo),
    karneFact(t('admin.karne.identity.design', adminLang), identity.designNo),
    karneFact(t('admin.karne.identity.sas', adminLang), identity.sasNo),
    karneFact(t('admin.karne.identity.customer', adminLang), identity.customer),
    karneFact(t('admin.karne.identity.rating', adminLang), rating),
    karneFact(t('admin.karne.identity.vector', adminLang), identity.connectionType),
    karneFact(t('admin.karne.identity.oil', adminLang), identity.coolantType),
    karneFact(t('admin.karne.identity.stage', adminLang), karneStageLabel(detail.currentStage)),
    karneFact(t('admin.karne.identity.status', adminLang), karneStatusLabel(detail.status)),
    karneFact(t('admin.karne.identity.cycle', adminLang), karneCycle(detail.cycleMinutes)),
    karneFact(t('admin.karne.identity.workOrder', adminLang), identity.workOrderCode),
    karneFact(t('admin.karne.identity.unit', adminLang), identity.unitNo || ''),
    karneFact(t('admin.karne.identity.updated', adminLang), detail.updatedAt ? karneDateTime(detail.updatedAt) : '')
  ].join('');
  const parts = (detail.parts || []).map(karnePartCard).join('');
  els.karneDetail.innerHTML = `<div class="panel karne-card">
    <div class="panel__head">
      <div>
        <h2>${esc(t('admin.karne.detail.title', adminLang))} · ${esc(
          identity.serialNo || '—'
        )} ${demo}</h2>
        <p class="panel__sub">${esc(
          [identity.designNo, identity.sasNo, identity.customer].filter(Boolean).join(' · ') || '—'
        )}</p>
      </div>
      <div class="an-actions">
        <button class="btn btn--primary" type="button" data-karne-pdf data-i18n="admin.karne.detail.pdf">${esc(
          t('admin.karne.detail.pdf', adminLang)
        )}</button>
        <button class="btn btn--ghost" type="button" data-karne-close data-i18n="admin.karne.detail.close">${esc(
          t('admin.karne.detail.close', adminLang)
        )}</button>
      </div>
    </div>
    ${karneWarningBlock(detail.warnings)}
    <h3 class="karne-sec">${esc(t('admin.karne.secA', adminLang))}</h3>
    <div class="karne-facts">${facts}</div>
    <h4 class="karne-meas-title">${esc(t('admin.karne.report.metricsTitle', adminLang))}</h4>
    ${karneDurationsGrid(detail)}
    <h4 class="karne-meas-title">${esc(t('admin.karne.part.title', adminLang))}</h4>
    <div class="karne-parts">${parts || `<p class="empty">${esc(t('admin.karne.noRecord', adminLang))}</p>`}</div>
    <h3 class="karne-sec">${esc(t('admin.karne.secB', adminLang))}</h3>
    <div class="karne-confirms-wrap">${karneConfirms(detail)}</div>
    <div class="table-wrap"><table class="karne-timeline">
      <thead><tr>
        <th>${esc(t('admin.karne.tl.stage', adminLang))}</th>
        <th>${esc(t('admin.karne.tl.status', adminLang))}</th>
        <th>${esc(t('admin.karne.tl.start', adminLang))}</th>
        <th>${esc(t('admin.karne.tl.end', adminLang))}</th>
        <th>${esc(t('admin.karne.tl.duration', adminLang))}</th>
        <th>${esc(t('admin.karne.tl.wait', adminLang))}</th>
        <th>${esc(t('admin.karne.tl.actor', adminLang))}</th>
        <th>${esc(t('admin.karne.tl.source', adminLang))}</th>
      </tr></thead>
      <tbody>${karneTimelineRows(detail.timeline || [])}</tbody>
    </table></div>
    <h3 class="karne-sec">${esc(t('admin.karne.secC', adminLang))}</h3>
    ${karneMeasurements(detail.measurements || [])}
    <h3 class="karne-sec">${esc(t('admin.karne.secD', adminLang))}</h3>
    ${karneQualityBlock(detail.quality)}
  </div>`;
}

async function seedKarneDemo() {
  els.karneSeed.disabled = true;
  setKarneMsg('');
  try {
    const data = await api('/api/admin/karne/demo', {
      method: 'POST',
      body: JSON.stringify({ action: 'seed' })
    });
    toast(
      t('admin.karne.seed.done', adminLang, {
        count: (data.created || []).length
      })
    );
    await loadKarne();
  } catch (err) {
    setKarneMsg(err.message, true);
  } finally {
    els.karneSeed.disabled = false;
  }
}

async function clearKarneDemo() {
  if (!window.confirm(t('admin.karne.clearConfirm', adminLang))) return;
  els.karneClear.disabled = true;
  setKarneMsg('');
  try {
    const data = await api('/api/admin/karne/demo', {
      method: 'POST',
      body: JSON.stringify({ action: 'clear' })
    });
    const cleared = data.cleared || {};
    toast(
      t('admin.karne.clear.done', adminLang, {
        count: cleared.products || 0
      })
    );
    closeKarneDetail();
    await loadKarne();
  } catch (err) {
    setKarneMsg(err.message, true);
  } finally {
    els.karneClear.disabled = false;
  }
}

function setKarneMsg(message, bad = false) {
  if (!els.karneMsg) return;
  els.karneMsg.className = `msg${bad ? ' is-bad' : ''}`;
  els.karneMsg.textContent = message || '';
}

async function exportProducts() {
  try {
    const res = await fetch(
      `/api/admin/products.csv?lang=${encodeURIComponent(adminLang)}`,
      { credentials: 'same-origin', headers: deviceHeader() }
    );
    if (!res.ok) {
      throw new Error(t(res.status === 401 ? 'admin.err.session' : 'admin.err.server', adminLang));
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `profesor-products-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  } catch (err) {
    toast(err.message);
  }
}

/* ---------------- test ölçümleri / SPC ---------------- */

function isoDay(ts) {
  const d = ts ? new Date(ts * 1000) : new Date();
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

async function loadTrParams() {
  if (state.trParams.length) return state.trParams;
  const data = await api('/api/admin/test-parameters');
  state.trParams = data.parameters || [];
  return state.trParams;
}

function trFillMeasureParams(type, selected) {
  const list = state.trMeasureParams.filter((item) => item.testType === type);
  els.trMeasureParam.innerHTML = list
    .map(
      (item) =>
        `<option value="${esc(item.paramKey)}">${esc(trParamLabel(item.paramKey))}</option>`
    )
    .join('');
  const chosen = list.find((item) => item.paramKey === selected) || list[0];
  if (chosen) {
    els.trMeasureParam.value = chosen.paramKey;
    els.trMeasureUnit.value = chosen.unit || '';
  }
}

async function loadTrDevices() {
  const data = await api('/api/admin/calibration/devices');
  state.trDevices = data.devices || [];
}

function fillMeasureDevices() {
  if (!els.trMeasureDevice) return;
  const type = els.trMeasureType.value;
  const current = state.trMeasureDevice || 0;
  const options = [
    `<option value="">${esc(t('admin.measurements.deviceNone', adminLang))}</option>`
  ];
  state.trDevices
    .filter((item) => {
      const category = item.category || 'general';
      if (item.id === current) return true;
      return (
        item.status === 'active' &&
        item.allowed &&
        (category === 'general' || category === type)
      );
    })
    .forEach((item) => {
      const label = [
        item.code ? `${item.code} · ${item.name}` : item.name,
        `(${calStateLabel(item.state)})`
      ].join(' ');
      options.push(`<option value="${item.id}">${esc(label)}</option>`);
    });
  els.trMeasureDevice.innerHTML = options.join('');
  els.trMeasureDevice.value = current ? String(current) : '';
  updateMeasureDeviceHint();
}

function updateMeasureDeviceHint() {
  if (!els.trMeasureDeviceHint) return;
  const id = Number(els.trMeasureDevice.value) || 0;
  state.trMeasureDevice = id;
  const item = state.trDevices.find((row) => row.id === id);
  if (!item) {
    els.trMeasureDeviceHint.className = 'field__note';
    els.trMeasureDeviceHint.textContent = t(
      'admin.measurements.deviceHint',
      adminLang
    );
    return;
  }
  if (item.allowed) {
    els.trMeasureDeviceHint.className = 'field__note';
    els.trMeasureDeviceHint.textContent = t(
      'admin.measurements.deviceSelected',
      adminLang,
      { state: calStateLabel(item.state), date: fmtDate(item.dueAt) }
    );
  } else {
    els.trMeasureDeviceHint.className = 'field__note is-bad';
    els.trMeasureDeviceHint.textContent = t(
      'admin.measurements.deviceBlocked',
      adminLang,
      { state: calStateLabel(item.state) }
    );
  }
}

async function openMeasureDialog(item) {
  const tr = state.product;
  if (!tr) return;
  let params;
  try {
    params = await loadTrParams();
    await loadTrDevices();
  } catch (err) {
    toast(err.message);
    return;
  }
  state.trMeasureParams = params;
  const types = [];
  params.forEach((param) => {
    if (!types.includes(param.testType)) types.push(param.testType);
  });
  els.trMeasureType.innerHTML = types
    .map((type) => `<option value="${esc(type)}">${esc(trTestLabel(type))}</option>`)
    .join('');
  state.trMeasureEditing = item ? item.id : 0;
  els.trMeasureId.value = item ? String(item.id) : '';
  const type = item ? item.testType : types[0];
  els.trMeasureType.value = type;
  trFillMeasureParams(type, item ? item.paramKey : '');
  els.trMeasureValue.value = item ? String(item.value).replace('.', ',') : '';
  if (item) els.trMeasureUnit.value = item.unit || '';
  els.trMeasureMin.value =
    item && item.specMin !== null ? String(item.specMin).replace('.', ',') : '';
  els.trMeasureMax.value =
    item && item.specMax !== null ? String(item.specMax).replace('.', ',') : '';
  els.trMeasureDate.value = item ? isoDay(item.measuredAt) : isoDay();
  els.trMeasureBy.value = item
    ? item.measuredBy || ''
    : state.staff?.name || '';
  els.trMeasureNote.value = item ? item.note || '' : '';
  state.trMeasureDevice = item ? item.deviceId || 0 : 0;
  fillMeasureDevices();
  els.trMeasureTitle.textContent = t(
    item ? 'admin.measurements.formEdit' : 'admin.measurements.formTitle',
    adminLang
  );
  els.trMeasureSub.textContent = [tr.serialNo, tr.designNo].filter(Boolean).join(' · ');
  els.trMeasureMsg.className = 'msg';
  els.trMeasureMsg.textContent = '';
  els.trMeasureSave.disabled = false;
  if (!els.trMeasureSheet.open) els.trMeasureSheet.showModal();
  setTimeout(() => els.trMeasureValue.focus(), 60);
}

async function saveMeasure() {
  const tr = state.product;
  if (!tr) return;
  const value = els.trMeasureValue.value.trim();
  if (!value) {
    els.trMeasureMsg.className = 'msg is-bad';
    els.trMeasureMsg.textContent = t('admin.measurements.valueRequired', adminLang);
    return;
  }
  els.trMeasureSave.disabled = true;
  els.trMeasureMsg.className = 'msg is-ok';
  els.trMeasureMsg.textContent = t('admin.products.saving', adminLang);
  try {
    const data = await postOrQueue(
      `/api/admin/products/${tr.id}/measurements`,
      {
        id: state.trMeasureEditing || 0,
        testType: els.trMeasureType.value,
        paramKey: els.trMeasureParam.value,
        value,
        unit: els.trMeasureUnit.value.trim(),
        specMin: els.trMeasureMin.value.trim(),
        specMax: els.trMeasureMax.value.trim(),
        measuredAt: els.trMeasureDate.value,
        measuredBy: els.trMeasureBy.value.trim(),
        note: els.trMeasureNote.value.trim(),
        deviceId: state.trMeasureDevice || 0
      },
      { headers: deviceHeader(), label: 'Ölçüm' }
    );
    if (data.queued) {
      els.trMeasureSheet.close();
      toast(t('admin.measurements.queued', adminLang));
      els.trMeasureSave.disabled = false;
      return;
    }
    state.product = data.product;
    els.trMeasureSheet.close();
    renderProduct();
    loadProducts();
    toast(t('admin.measurements.saved', adminLang));
  } catch (err) {
    els.trMeasureMsg.className = 'msg is-bad';
    els.trMeasureMsg.textContent = err.message;
    els.trMeasureSave.disabled = false;
  }
}

async function deleteMeasure(id) {
  if (!confirm(t('admin.measurements.deleteConfirm', adminLang))) return;
  try {
    const data = await api(`/api/admin/measurements/${id}`, { method: 'DELETE' });
    state.product = data.product;
    renderProduct();
    loadProducts();
    toast(t('admin.measurements.deleted', adminLang));
  } catch (err) {
    toast(err.message);
  }
}

async function measureNc(id) {
  try {
    const data = await api(`/api/admin/measurements/${id}/nc`, { method: 'POST' });
    if (data.product) state.product = data.product;
    renderProduct();
    loadProducts();
    toast(
      t('admin.measurements.ncCreated', adminLang, { ref: data.refNo || '—' })
    );
  } catch (err) {
    toast(err.message);
  }
}

async function downloadMeasureCsv() {
  try {
    const res = await fetch(
      `/api/admin/measurements.csv?lang=${encodeURIComponent(adminLang)}`,
      { credentials: 'same-origin', headers: deviceHeader() }
    );
    if (!res.ok) {
      throw new Error(t(res.status === 401 ? 'admin.err.session' : 'admin.err.server', adminLang));
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `profesor-measurements-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  } catch (err) {
    toast(err.message);
  }
}

function spcChart(data) {
  const points = data.points || [];
  if (!points.length) return '';
  const width = 660;
  const height = 250;
  const pad = { l: 58, r: 18, t: 18, b: 34 };
  const values = points.map((item) => Number(item.value));
  const marks = values.slice();
  ['ucl', 'lcl', 'center'].forEach((key) => {
    if (data.spc[key] !== null && data.spc[key] !== undefined) {
      marks.push(Number(data.spc[key]));
    }
  });
  let min = Math.min(...marks);
  let max = Math.max(...marks);
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const span = max - min;
  min -= span * 0.08;
  max += span * 0.08;
  const plotW = width - pad.l - pad.r;
  const plotH = height - pad.t - pad.b;
  const xAt = (index) =>
    pad.l + (points.length === 1 ? plotW / 2 : (index * plotW) / (points.length - 1));
  const yAt = (value) => pad.t + ((max - value) / (max - min)) * plotH;
  const limitRows = [
    ['ucl', 'is-ucl', 'UCL'],
    ['center', 'is-center', 'CL'],
    ['lcl', 'is-lcl', 'LCL']
  ].filter(([key]) => data.spc[key] !== null && data.spc[key] !== undefined);
  const limits = limitRows
    .map(
      ([key, cls]) => `<line class="spc-line ${cls}" x1="${pad.l}" y1="${yAt(
        Number(data.spc[key])
      ).toFixed(1)}" x2="${width - pad.r}" y2="${yAt(Number(data.spc[key])).toFixed(1)}" />`
    )
    .join('');
  const legendX = pad.l + 8;
  const legendY = pad.t + 6;
  const legend = limitRows.length
    ? `<g class="spc-legend">
        <rect x="${legendX}" y="${legendY}" width="136" height="${
        14 + limitRows.length * 16
      }" rx="8" />
        ${limitRows
          .map(
            ([key, cls, label], i) => `<line class="spc-line ${cls}" x1="${
              legendX + 10
            }" x2="${legendX + 30}" y1="${legendY + 14 + i * 16}" y2="${
              legendY + 14 + i * 16
            }" />
          <text class="spc-tick" x="${legendX + 36}" y="${
              legendY + 18 + i * 16
            }">${label} ${esc(trNum(data.spc[key], 4))}</text>`
          )
          .join('')}
      </g>`
    : '';
  const path = points
    .map((item, index) => `${xAt(index).toFixed(1)},${yAt(Number(item.value)).toFixed(1)}`)
    .join(' ');
  const dots = points
    .map((item, index) => {
      const cls = item.outOfControl ? 'is-out' : `is-${item.status}`;
      const title = `${item.serialNo || ''} · ${trNum(item.value, 4)} ${item.unit || ''} · ${fmtDate(
        item.measuredAt
      )}`;
      return `<circle class="spc-dot ${cls}" cx="${xAt(index).toFixed(1)}" cy="${yAt(
        Number(item.value)
      ).toFixed(1)}" r="4"><title>${esc(title)}</title></circle>`;
    })
    .join('');
  const axis = `<line class="spc-axis" x1="${pad.l}" y1="${height - pad.b}" x2="${
    width - pad.r
  }" y2="${height - pad.b}" />
    <text class="spc-tick" x="${pad.l}" y="${height - pad.b + 20}" text-anchor="start">${esc(
    points[0].serialNo || ''
  )} · ${esc(fmtDate(points[0].measuredAt))}</text>
    <text class="spc-tick" x="${width - pad.r}" y="${
    height - pad.b + 20
  }" text-anchor="end">${esc(points[points.length - 1].serialNo || '')} · ${esc(
    fmtDate(points[points.length - 1].measuredAt)
  )}</text>`;
  return `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="SPC">
    ${axis}
    ${limits}
    <polyline class="spc-path" points="${path}" />
    ${dots}
    ${legend}
  </svg>`;
}

function renderSpc(data) {
  const points = data.points || [];
  const spc = data.spc || {};
  els.trSpcEmpty.hidden = points.length > 0;
  els.trSpcChart.innerHTML = points.length ? spcChart(data) : '';
  els.trSpcFacts.innerHTML = [
    trFact(t('admin.measurements.spcPoints', adminLang), String(spc.n || 0)),
    trFact(t('admin.measurements.spcMean', adminLang), trNum(spc.mean, 4)),
    trFact(t('admin.measurements.spcCenter', adminLang), trNum(spc.center, 4)),
    trFact(t('admin.measurements.spcSigma', adminLang), trNum(spc.sigma, 4)),
    trFact('UCL', spc.ucl === null || spc.ucl === undefined ? '—' : trNum(spc.ucl, 4)),
    trFact('LCL', spc.lcl === null || spc.lcl === undefined ? '—' : trNum(spc.lcl, 4)),
    trFact(t('admin.measurements.spcOut', adminLang), String(spc.outCount || 0))
  ].join('');
  els.trSpcMsg.className = 'msg';
  els.trSpcMsg.textContent =
    spc.ucl === null || spc.ucl === undefined
      ? t('admin.measurements.spcNeed', adminLang, { n: data.minPoints || 5 })
      : '';
}

async function openSpc(testType, paramKey) {
  const tr = state.product;
  if (!tr) return;
  if (!tr.designNo) {
    toast(t('admin.measurements.spcNeedDesign', adminLang));
    return;
  }
  els.trSpcTitle.textContent = `${trParamLabel(paramKey)} · SPC`;
  els.trSpcSub.textContent = [tr.designNo, trTestLabel(testType)].filter(Boolean).join(' · ');
  els.trSpcFacts.innerHTML = '';
  els.trSpcChart.innerHTML = '';
  els.trSpcEmpty.hidden = true;
  els.trSpcMsg.className = 'msg';
  els.trSpcMsg.textContent = '';
  if (!els.trSpcSheet.open) els.trSpcSheet.showModal();
  try {
    const qs = new URLSearchParams({
      designNo: tr.designNo,
      testType,
      paramKey
    }).toString();
    renderSpc(await api(`/api/admin/measurements/spc?${qs}`));
  } catch (err) {
    els.trSpcMsg.className = 'msg is-bad';
    els.trSpcMsg.textContent = err.message;
  }
}

/* ---------------- tedarikçi skorkartı ---------------- */

function supIsoDay(offsetDays) {
  return isoDay(Math.floor((Date.now() - offsetDays * 86400000) / 1000));
}

function supRange(days) {
  return `from=${supIsoDay(Number(days) || 180)}&to=${supIsoDay(0)}`;
}

function supDay(ts) {
  if (!ts) return '—';
  return new Date(ts * 1000).toLocaleDateString(localeFor(adminLang), {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

function supStatusLabel(status) {
  const key = `admin.reports.${status}`;
  const label = t(key, adminLang);
  return label === key ? status : label;
}

function supScoreBadge(score, band, minRecords) {
  if (score === null || score === undefined) {
    return `<span class="sup-badge sup-badge--na" title="${esc(
      t('admin.suppliers.needRecords', adminLang, { n: minRecords })
    )}">—</span>`;
  }
  return `<span class="sup-badge sup-badge--${esc(
    String(band || 'd').toLowerCase()
  )}"><b>${esc(band || '')}</b>${score}</span>`;
}

async function loadSuppliers() {
  if (!els.supBody) return;
  try {
    const q = state.supQuery ? `&q=${encodeURIComponent(state.supQuery)}` : '';
    const data = await api(`/api/admin/suppliers?${supRange(state.supDays)}${q}`);
    state.suppliers = data.suppliers || [];
    state.supMinRecords = data.minRecords || 3;
    state.supTotals = data.totals || {};
    renderSuppliers(data);
  } catch (err) {
    toast(err.message);
  }
}

function setSupStat(kind) {
  state.supStat = kind === 'total' || state.supStat === kind ? '' : kind;
  renderSuppliers({
    suppliers: state.suppliers,
    totals: state.supTotals || {},
    minRecords: state.supMinRecords
  });
}

function renderSuppliers(data) {
  const rows = (data.suppliers || []).filter(
    (row) => state.supStat !== 'risk' || ['C', 'D'].includes(row.band)
  );
  const totals = data.totals || {};
  if (els.supplierCount) els.supplierCount.textContent = String(totals.measured || 0);
  els.supMeasured.textContent = String(totals.measured || 0);
  els.supAvg.textContent = totals.scored ? String(totals.avgScore || 0) : '—';
  els.supRisk.textContent = String(totals.atRisk || 0);
  els.supMin.textContent = String(data.minRecords || 3);
  const active = markStatButtons(els.supStats, '[data-sup-stat]', 'supStat', state.supStat);
  setStatBar(els.supStats, active, rows.length, () => setSupStat(state.supStat));
  els.supMsg.className = 'msg';
  els.supMsg.textContent = '';
  els.supEmpty.hidden = rows.length > 0;
  els.supBody.innerHTML = rows
    .map((row) => {
      const off = row.active
        ? ''
        : ` <span class="sup-off">${esc(t('admin.suppliers.inactive', adminLang))}</span>`;
      const overdue = row.overdue
        ? `<span class="gate-chip is-fail">${row.overdue}</span>`
        : '0';
      return `<tr${row.active ? '' : ' class="is-muted"'}>
        <td><button class="link-btn" type="button" data-sup-open="${row.id}">${esc(
        row.name
      )}</button>${off}</td>
        <td>${supScoreBadge(row.score, row.band, data.minRecords)}</td>
        <td class="mono">${row.records}</td>
        <td>${row.open}</td>
        <td>${overdue}</td>
        <td class="mono">${row.closureRate}%</td>
        <td class="mono">${row.repeatRate}%</td>
        <td class="mono">${row.avgRpn || '—'}</td>
        <td class="mono">${esc(supDay(row.lastAt))}</td>
      </tr>`;
    })
    .join('');
}

async function openSupplier(id) {
  try {
    const data = await api(
      `/api/admin/suppliers/${encodeURIComponent(id)}?${supRange(state.supDays)}`
    );
    state.supplier = data.supplier;
    renderSupplier(data);
    if (!els.supSheet.open) els.supSheet.showModal();
  } catch (err) {
    toast(err.message);
  }
}

function supBars(monthly) {
  const items = monthly || [];
  if (!items.length) return '';
  const max = Math.max(1, ...items.map((item) => item.count || 0));
  return `<p class="sup-bars__title">${esc(
    t('admin.suppliers.monthly', adminLang)
  )}</p><div class="sup-bars__row">${items
    .map((item) => {
      const pct = item.count ? Math.max(6, Math.round((item.count / max) * 100)) : 0;
      return `<div class="sup-bar" title="${esc(item.month)} · ${item.count}">
        <span class="sup-bar__value">${item.count || ''}</span>
        <div class="sup-bar__track"><span class="sup-bar__fill" style="height:${pct}%"></span></div>
        <span class="sup-bar__label">${esc(item.month.slice(5))}</span>
      </div>`;
    })
    .join('')}</div>`;
}

function supComponentLabel(code) {
  const key = `app.nc.comp.${code}`;
  const label = t(key, adminLang);
  return label === key ? code : label;
}

function renderSupComponents(sup) {
  const items = sup.components || [];
  if (!els.supComponents) return;
  if (!items.length) {
    els.supComponents.innerHTML = '';
    return;
  }
  const max = Math.max(1, ...items.map((item) => item.records || 0));
  els.supComponents.innerHTML = `<p class="sup-bars__title">${esc(
    t('admin.suppliers.components.title', adminLang)
  )}</p>
    <div class="sup-comp">${items
      .map((item) => {
        const pct = Math.max(4, Math.round(((item.records || 0) / max) * 100));
        const open = item.open
          ? ` · ${t('admin.suppliers.components.open', adminLang, { n: item.open })}`
          : '';
        return `<div class="sup-comp__row">
          <span class="sup-comp__label">${esc(supComponentLabel(item.code))}</span>
          <div class="sup-comp__track"><span class="sup-comp__fill" style="width:${pct}%"></span></div>
          <span class="sup-comp__value">${item.records} · ${item.share}%${esc(open)}</span>
        </div>`;
      })
      .join('')}</div>`;
}

function renderSupplier(data) {
  const sup = data.supplier;
  if (!sup) return;
  els.supTitle.textContent = sup.name;
  els.supSub.textContent = [
    t(sup.active ? 'admin.suppliers.active' : 'admin.suppliers.inactive', adminLang),
    data.range ? `${data.range.from} → ${data.range.to}` : '',
    t('admin.suppliers.lifetime', adminLang, { n: data.lifetime || 0 })
  ]
    .filter(Boolean)
    .join(' · ');

  const b = sup.breakdown || {};
  const scoreText =
    sup.score === null || sup.score === undefined ? '—' : `${sup.score} · ${sup.band}`;
  els.supFacts.innerHTML = [
    trFact(t('admin.suppliers.colScore', adminLang), scoreText),
    trFact(t('admin.suppliers.colRecords', adminLang), String(sup.records)),
    trFact(t('admin.suppliers.colOpen', adminLang), String(sup.open)),
    trFact(t('admin.suppliers.colOverdue', adminLang), String(sup.overdue)),
    trFact(t('admin.suppliers.colClosure', adminLang), `${sup.closureRate}%`),
    trFact(t('admin.suppliers.sla', adminLang), `${sup.slaLateRate}%`),
    trFact(t('admin.suppliers.colRepeat', adminLang), `${sup.repeatRate}% (${sup.repeatCount})`),
    trFact(t('admin.suppliers.colRpn', adminLang), String(sup.avgRpn || 0)),
    trFact(t('admin.suppliers.avgClose', adminLang), String(sup.avgCloseDays || 0)),
    trFact(t('admin.suppliers.colLast', adminLang), supDay(sup.lastAt)),
    `<div class="sup-note">${esc(
      t('admin.suppliers.formula', adminLang, {
        closure: b.closure || 0,
        sla: b.sla || 0,
        repeat: b.repeat || 0,
        rpn: b.rpn || 0
      })
    )}</div>`
  ].join('');

  renderSupComponents(sup);
  els.supBars.innerHTML = supBars(sup.monthly);

  const records = data.records || [];
  els.supRecordsEmpty.hidden = records.length > 0;
  els.supRecords.innerHTML = records
    .map(
      (rec) => `<tr>
        <td class="mono">${esc(rec.refNo || '—')}</td>
        <td class="mono">${esc(supDay(rec.createdAt))}</td>
        <td>${esc(categoryLabel(rec.category))}</td>
        <td>${esc(supStatusLabel(rec.status))}</td>
        <td class="mono">${rec.rpn || '—'}</td>
        <td class="mono">${esc(
          [
            rec.componentCode ? supComponentLabel(rec.componentCode) : '',
            rec.componentLot,
            rec.designNo,
            rec.lot
          ]
            .filter(Boolean)
            .join(' · ') || '—'
        )}</td>
      </tr>`
    )
    .join('');

  els.supDetailMsg.className = 'msg';
  els.supDetailMsg.textContent = '';
  els.supToggle.textContent = t(
    sup.active ? 'admin.suppliers.toggle.off' : 'admin.suppliers.toggle.on',
    adminLang
  );
}

function supRename() {
  const sup = state.supplier;
  if (!sup) return;
  els.supFormName.value = sup.name;
  els.supFormMsg.className = 'msg';
  els.supFormMsg.textContent = '';
  if (!els.supForm.open) els.supForm.showModal();
  els.supFormName.focus();
}

async function supSaveName() {
  const sup = state.supplier;
  if (!sup) return;
  const name = els.supFormName.value.trim();
  if (name.length < 2) {
    els.supFormMsg.className = 'msg is-bad';
    els.supFormMsg.textContent = t('admin.suppliers.nameShort', adminLang);
    return;
  }
  els.supFormSave.disabled = true;
  try {
    const data = await api(`/api/admin/suppliers/${sup.id}`, {
      method: 'POST',
      body: JSON.stringify({ name })
    });
    els.supForm.close();
    toast(
      data.merged
        ? t('admin.suppliers.merged', adminLang, { name: data.name })
        : t('admin.suppliers.saved', adminLang)
    );
    await loadSuppliers();
    await openSupplier(data.id || sup.id);
  } catch (err) {
    els.supFormMsg.className = 'msg is-bad';
    els.supFormMsg.textContent = err.message;
  } finally {
    els.supFormSave.disabled = false;
  }
}

async function supToggleActive() {
  const sup = state.supplier;
  if (!sup) return;
  els.supToggle.disabled = true;
  try {
    const data = await api(`/api/admin/suppliers/${sup.id}`, {
      method: 'POST',
      body: JSON.stringify({ active: !sup.active })
    });
    toast(t('admin.suppliers.saved', adminLang));
    await loadSuppliers();
    await openSupplier(data.id || sup.id);
  } catch (err) {
    toast(err.message);
  } finally {
    els.supToggle.disabled = false;
  }
}

async function downloadSupplierCsv() {
  try {
    const res = await fetch(
      `/api/admin/suppliers.csv?lang=${encodeURIComponent(adminLang)}`,
      { credentials: 'same-origin', headers: deviceHeader() }
    );
    if (!res.ok) {
      throw new Error(
        t(res.status === 401 ? 'admin.err.session' : 'admin.err.server', adminLang)
      );
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `profesor-suppliers-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  } catch (err) {
    toast(err.message);
  }
}

/* ---------------- 8D / CAPA ---------------- */

function capaStatusLabel(status) {
  const key = `admin.capa.st.${status}`;
  const label = t(key, adminLang);
  return label === key ? status : label;
}

function capaStatusChip(status) {
  return `<span class="capa-chip is-${esc(status)}">${esc(
    capaStatusLabel(status)
  )}</span>`;
}

async function loadCapas() {
  if (!els.capaBody) return;
  try {
    const q = state.capaQuery ? `&q=${encodeURIComponent(state.capaQuery)}` : '';
    const data = await api(
      `/api/admin/capa?status=${encodeURIComponent(state.capaFilter)}${q}`
    );
    state.capas = data.capas || [];
    state.capaNcOptions = data.ncOptions || [];
    renderCapas(data);
  } catch (err) {
    toast(err.message);
  }
}

function capaActiveStat() {
  if (state.capaQuick) return state.capaQuick;
  return ['open', 'verification', 'closed'].includes(state.capaFilter)
    ? state.capaFilter
    : '';
}

async function setCapaStat(kind) {
  const clearing = capaActiveStat() === kind;
  state.capaQuick = !clearing && ['overdue', 'repeat'].includes(kind) ? kind : '';
  state.capaFilter =
    !clearing && ['open', 'verification', 'closed'].includes(kind) ? kind : '';
  els.capaFilter.value = state.capaFilter;
  await loadCapas();
}

function renderCapas(data) {
  const rows = (data.capas || []).filter((row) => {
    if (state.capaQuick === 'overdue') return Boolean(row.overdue);
    if (state.capaQuick === 'repeat') {
      return row.status === 'closed' && Boolean(row.repeatCount);
    }
    return true;
  });
  const totals = data.totals || {};
  if (els.capaCount) els.capaCount.textContent = String(totals.open || 0);
  els.statCapaOpen.textContent = String(totals.open || 0);
  els.statCapaVerify.textContent = String(totals.verification || 0);
  els.statCapaClosed.textContent = String(totals.closed || 0);
  els.statCapaOverdue.textContent = String(totals.overdue || 0);
  els.statCapaRepeat.textContent = String(totals.repeat || 0);
  const active = markStatButtons(
    els.capaStats,
    '[data-capa-stat]',
    'capaStat',
    capaActiveStat()
  );
  setStatBar(els.capaStats, active, rows.length, () => setCapaStat(capaActiveStat()));
  els.capaMsg.className = 'msg';
  els.capaMsg.textContent = '';
  els.capaEmpty.hidden = rows.length > 0;
  els.capaBody.innerHTML = rows
    .map((row) => {
      const target = row.targetAt
        ? row.overdue
          ? `<span class="gate-chip is-fail">${esc(fmtDate(row.targetAt))}</span>`
          : esc(fmtDate(row.targetAt))
        : '—';
      const repeat = row.repeatCount
        ? `<span class="gate-chip is-fail">${row.repeatCount}</span>`
        : '—';
      return `<tr${row.status === 'cancelled' ? ' class="is-muted"' : ''}>
        <td class="mono"><button class="link-btn" type="button" data-capa-open="${
          row.id
        }">${esc(row.refNo || '#' + row.id)}</button></td>
        <td><span class="mono">${esc(row.nc.refNo || '—')}</span> ${esc(
        row.nc.title
      )}</td>
        <td>${capaStatusChip(row.status)}</td>
        <td>${esc(row.champion || '—')}</td>
        <td>${esc(row.leader || '—')}</td>
        <td>${esc(row.team || '—')}</td>
        <td class="mono">${row.done}/7</td>
        <td>${target}</td>
        <td>${repeat}</td>
        <td class="mono">${row.closedAt ? esc(fmtDate(row.closedAt)) : '—'}</td>
      </tr>`;
    })
    .join('');
}

async function ensureCapaStaff(force = false) {
  if (!force && Array.isArray(state.capaStaff)) return state.capaStaff;
  try {
    const data = await api('/api/admin/staff');
    state.capaStaff = Array.isArray(data.staff) ? data.staff : [];
  } catch {
    state.capaStaff = [];
  }
  return state.capaStaff;
}

function capaStaffByDept() {
  const map = new Map();
  (state.capaStaff || []).forEach((person) => {
    const dept = person.department || '';
    if (!map.has(dept)) map.set(dept, []);
    map.get(dept).push(person.name);
  });
  map.forEach((names) => names.sort((a, b) => a.localeCompare(b, 'tr')));
  const order = DEPARTMENTS.slice();
  return [...map.entries()].sort(
    (a, b) =>
      (order.indexOf(a[0]) === -1 ? 999 : order.indexOf(a[0])) -
        (order.indexOf(b[0]) === -1 ? 999 : order.indexOf(b[0])) ||
      a[0].localeCompare(b[0], 'tr')
  );
}

function fillCapaLeaderSelect(select, current) {
  const groups = capaStaffByDept();
  const value = String(current || '').trim();
  const known = groups.some(([, names]) => names.includes(value));
  const parts = [
    `<option value="">${esc(t('admin.capa.leaderNone', adminLang))}</option>`
  ];
  if (value && !known) {
    parts.push(
      `<option value="${esc(value)}" selected>${esc(value)} · ${esc(
        t('admin.capa.leaderLegacy', adminLang)
      )}</option>`
    );
  }
  groups.forEach(([dept, names]) => {
    parts.push(`<optgroup label="${esc(deptLabel(dept, adminLang) || dept)}">`);
    names.forEach((name) => {
      parts.push(
        `<option value="${esc(name)}"${name === value ? ' selected' : ''}>${esc(
          name
        )}</option>`
      );
    });
    parts.push('</optgroup>');
  });
  select.innerHTML = parts.join('');
  select.value = value;
}

function splitCapaNames(value) {
  return String(value || '')
    .split(/[,;\n]+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function createCapaTeamPicker(config) {
  const { depts, chips, text, hint, box } = config;
  const selected = new Set();
  const expanded = new Set();
  let silent = false;
  let locked = false;
  let painted = false;

  const staffDeptOf = (name) => {
    const person = (state.capaStaff || []).find((item) => item.name === name);
    return person ? person.department || '' : '';
  };
  const staffKnown = (name) =>
    (state.capaStaff || []).some((item) => item.name === name);
  const orderedNames = () => {
    const list = [];
    const seen = new Set();
    capaStaffByDept().forEach(([, names]) =>
      names.forEach((name) => {
        if (selected.has(name)) {
          list.push(name);
          seen.add(name);
        }
      })
    );
    selected.forEach((name) => {
      if (!seen.has(name)) list.push(name);
    });
    return list;
  };
  const writeText = () => {
    silent = true;
    text.value = orderedNames().join(', ');
    silent = false;
  };
  const readText = () => {
    selected.clear();
    splitCapaNames(text.value).forEach((name) => selected.add(name));
  };
  const toggleName = (name) => {
    if (locked) return;
    if (selected.has(name)) selected.delete(name);
    else selected.add(name);
    writeText();
    render();
  };

  function render() {
    painted = true;
    const groups = capaStaffByDept();
    if (!groups.length) {
      depts.innerHTML = `<p class="capa-team__empty">${esc(
        t('admin.capa.noActiveStaff', adminLang)
      )}</p>`;
    } else {
      depts.innerHTML = groups
        .map(([dept, names]) => {
          const all = names.every((name) => selected.has(name));
          const open = expanded.has(dept);
          const label = deptLabel(dept, adminLang) || dept;
          const people = names
            .map(
              (name) =>
                `<button type="button" class="capa-person${
                  selected.has(name) ? ' is-on' : ''
                }" data-person="${esc(name)}" aria-pressed="${
                  selected.has(name) ? 'true' : 'false'
                }"${locked ? ' disabled' : ''}>${
                  selected.has(name) ? '✓ ' : ''
                }${esc(name)}</button>`
            )
            .join('');
          return `<div class="capa-dept${open ? ' is-open' : ''}" data-dept="${esc(
            dept
          )}">
            <div class="capa-dept__head">
              <span class="capa-dept__name">${esc(label)} <em>${
                names.length
              }</em></span>
              <label class="capa-check"><input type="checkbox" data-dept-all="${esc(
                dept
              )}"${all ? ' checked' : ''}${
                locked ? ' disabled' : ''
              } /> <span>${esc(t('admin.capa.teamDeptAll', adminLang))}</span></label>
              <button class="capa-dept__toggle" type="button" data-dept-toggle="${esc(
                dept
              )}" aria-expanded="${open ? 'true' : 'false'}" aria-label="${esc(
                label
              )}"${locked ? ' disabled' : ''}>${open ? '−' : '+'}</button>
            </div>
            <div class="capa-dept__people"${open ? '' : ' hidden'}>${people}</div>
          </div>`;
        })
        .join('');
    }

    const list = orderedNames();
    chips.hidden = list.length === 0;
    chips.innerHTML =
      list
        .map((name) => {
          const dept = staffDeptOf(name);
          const legacy = !staffKnown(name);
          return `<span class="capa-chip-sel${legacy ? ' is-legacy' : ''}">${esc(
            name
          )}${dept ? `<em>${esc(deptLabel(dept, adminLang) || dept)}</em>` : ''}${
            locked
              ? ''
              : `<button type="button" data-chip-remove="${esc(
                  name
                )}" aria-label="${esc(t('common.delete', adminLang))}">×</button>`
          }</span>`;
        })
        .join('') +
      (locked || !list.length
        ? ''
        : `<button class="link-btn capa-team__clear" type="button" data-team-clear>${esc(
            t('admin.capa.teamClear', adminLang)
          )}</button>`);

    const deptCount = new Set(list.map(staffDeptOf).filter(Boolean)).size;
    let hintText = list.length
      ? t('admin.capa.teamCount', adminLang, {
          people: list.length,
          depts: deptCount
        })
      : t('admin.capa.teamPickHint', adminLang);
    if (text.value.length > 540) {
      hintText += ' ' + t('admin.capa.teamLimit', adminLang, { count: text.value.length });
    }
    hint.textContent = hintText;
    text.disabled = locked;
    box.classList.toggle('is-locked', locked);
  }

  depts.addEventListener('click', (event) => {
    const toggle = event.target.closest('[data-dept-toggle]');
    if (toggle) {
      const dept = toggle.dataset.deptToggle;
      if (expanded.has(dept)) expanded.delete(dept);
      else expanded.add(dept);
      render();
      return;
    }
    const person = event.target.closest('[data-person]');
    if (person) toggleName(person.dataset.person);
  });

  depts.addEventListener('change', (event) => {
    const all = event.target.closest('[data-dept-all]');
    if (!all || locked) return;
    const group = capaStaffByDept().find(([dept]) => dept === all.dataset.deptAll);
    const names = group ? group[1] : [];
    if (all.checked) names.forEach((name) => selected.add(name));
    else names.forEach((name) => selected.delete(name));
    writeText();
    render();
  });

  chips.addEventListener('click', (event) => {
    const remove = event.target.closest('[data-chip-remove]');
    if (remove) {
      selected.delete(remove.dataset.chipRemove);
      writeText();
      render();
      return;
    }
    if (event.target.closest('[data-team-clear]')) {
      selected.clear();
      writeText();
      render();
    }
  });

  text.addEventListener('input', () => {
    if (silent) return;
    readText();
    render();
  });

  return {
    refresh() {
      if (painted) render();
    },
    setFromText(value, isLocked) {
      locked = Boolean(isLocked);
      selected.clear();
      splitCapaNames(value).forEach((name) => selected.add(name));
      expanded.clear();
      silent = true;
      text.value = orderedNames().join(', ');
      silent = false;
      render();
    }
  };
}

const capaTeamDetail = createCapaTeamPicker({
  depts: els.capaTeamDepts,
  chips: els.capaTeamChips,
  text: els.capaTeam,
  hint: els.capaTeamHint,
  box: els.capaTeam.closest('.capa-team')
});

const capaTeamForm = createCapaTeamPicker({
  depts: els.capaFormTeamDepts,
  chips: els.capaFormTeamChips,
  text: els.capaFormTeam,
  hint: els.capaFormTeamHint,
  box: els.capaFormTeam.closest('.capa-team')
});

async function openCapa(id) {
  try {
    const data = await api(`/api/admin/capa/${encodeURIComponent(id)}`);
    await ensureCapaStaff();
    state.capa = data.capa;
    state.capaSteps = data.steps || [];
    renderCapa(data);
    if (!els.capaSheet.open) els.capaSheet.showModal();
  } catch (err) {
    toast(err.message);
  }
}

function capaStepCard(step, capa, earlierPending = false) {
  const locked = capa.status === 'closed' || capa.status === 'cancelled';
  const done = Boolean(step.doneAt);
  const title = t(`admin.capa.step${step.step}`, adminLang);
  const chip = done
    ? `<span class="capa-chip is-closed">${esc(t('admin.capa.done', adminLang))}</span>`
    : `<span class="capa-chip">${esc(t('admin.capa.pending', adminLang))}</span>`;
  if (step.step === 8) {
    return `<article class="capa-step${done ? ' is-done' : ''}" data-step="8">
      <header><b>D8</b><span>${esc(title)}</span>${chip}</header>
      <p class="capa-step__hint">${esc(t('admin.capa.step8Hint', adminLang))}</p>
      ${
        done
          ? `<p class="capa-step__done">${esc(
              t('admin.capa.doneAt', adminLang, { date: fmtDateTime(step.doneAt) })
            )}</p>`
          : ''
      }
    </article>`;
  }
  return `<article class="capa-step${done ? ' is-done' : ''}" data-step="${step.step}">
    <header><b>D${step.step}</b><span>${esc(title)}</span>${chip}</header>
    <label class="field"><span>${esc(
      t('admin.capa.stepText', adminLang)
    )}</span><textarea data-step-text rows="3" maxlength="4000" ${
    locked ? 'disabled' : ''
  }>${esc(step.text)}</textarea></label>
    <div class="capa-step__row">
      <label class="field"><span>${esc(
        t('admin.capa.owner', adminLang)
      )}</span><input data-step-owner maxlength="120" autocomplete="off" value="${esc(
    step.owner
  )}" ${locked ? 'disabled' : ''} /></label>
      <label class="field"><span>${esc(
        t('admin.capa.due', adminLang)
      )}</span><input type="date" data-step-due value="${dateValue(
    step.dueAt
  )}" ${locked ? 'disabled' : ''} /></label>
    </div>
    <div class="capa-step__actions">
      <button class="btn btn--ghost" type="button" data-step-save ${
        locked ? 'disabled' : ''
      }>${esc(t('admin.capa.stepSave', adminLang))}</button>
      ${
        done
          ? `<button class="btn btn--ghost" type="button" data-step-undo ${
              locked ? 'disabled' : ''
            }>${esc(t('admin.capa.stepUndo', adminLang))}</button>`
          : `<button class="btn btn--primary" type="button" data-step-done ${
              locked || earlierPending ? 'disabled' : ''
            }>${esc(t('admin.capa.stepDone', adminLang))}</button>`
      }
    </div>
    ${
      done
        ? `<p class="capa-step__done">${esc(
            t('admin.capa.doneAt', adminLang, { date: fmtDateTime(step.doneAt) })
          )}</p>`
        : ''
    }
  </article>`;
}

function renderCapa(data) {
  const capa = data.capa;
  if (!capa) return;
  const nc = data.nc;
  const locked = capa.status === 'closed' || capa.status === 'cancelled';
  els.capaTitle.textContent = capa.refNo || `#${capa.id}`;
  els.capaSub.textContent = [
    capaStatusLabel(capa.status),
    `${capa.done}/7`,
    capa.startedAt ? fmtDate(capa.startedAt) : '',
    capa.overdue ? t('admin.capa.overdue', adminLang) : '',
    capa.cancelReason ? capa.cancelReason : ''
  ]
    .filter(Boolean)
    .join(' · ');

  const resultText = capa.verifyResult
    ? t(
        `admin.capa.result.${capa.verifyResult}`,
        adminLang
      )
    : '—';
  els.capaFacts.innerHTML = [
    trFact(t('admin.capa.champion', adminLang), capa.champion),
    trFact(t('admin.capa.leader', adminLang), capa.leader),
    trFact(t('admin.capa.team', adminLang), capa.team),
    trFact(t('admin.capa.colSteps', adminLang), `${capa.done}/7`),
    trFact(t('admin.capa.target', adminLang), capa.targetAt ? fmtDate(capa.targetAt) : '—'),
    trFact(t('admin.capa.verifyDue', adminLang), capa.verifyDue ? fmtDate(capa.verifyDue) : '—'),
    trFact(t('admin.capa.resultLabel', adminLang), resultText),
    trFact(t('admin.capa.colRepeat', adminLang), String(capa.repeatCount || 0)),
    trFact(
      t('admin.capa.started', adminLang),
      capa.startedAt ? fmtDateTime(capa.startedAt) : '—'
    )
  ].join('');

  els.capaNc.innerHTML = nc
    ? `<div class="capa-nc__head"><strong>${esc(nc.refNo || '')}</strong> ${esc(
        supStatusLabel(nc.status)
      )}</div>
      <p>${esc(nc.title || '')}</p>
      <p class="capa-nc__meta">${esc(
        [categoryLabel(nc.category), nc.supplier, nc.designNo, nc.serialNo]
          .filter(Boolean)
          .join(' · ') || '—'
      )}</p>`
    : '';
  els.capaNcOpen.disabled = !nc;

  els.capaChampion.value = capa.champion || '';
  els.capaTarget.value = dateValue(capa.targetAt);
  fillCapaLeaderSelect(els.capaLeader, capa.leader || '');
  capaTeamDetail.setFromText(capa.team || '', locked);
  els.capaChampion.disabled = locked;
  els.capaLeader.disabled = locked;
  els.capaTarget.disabled = locked;
  els.capaHeaderSave.disabled = locked;

  let earlierPending = false;
  els.capaSteps.innerHTML = (data.steps || [])
    .map((step) => {
      const card = capaStepCard(step, capa, earlierPending);
      if (!step.doneAt) earlierPending = true;
      return card;
    })
    .join('');

  els.capaMethod.value = capa.method || '';
  els.capaVerifyDue.value = dateValue(capa.verifyDue);
  els.capaVerifyNote.value = capa.verifyNote || '';
  els.capaRepeatCheck.checked = Boolean(capa.repeatCheckedAt);
  els.capaMethod.disabled = locked;
  els.capaVerifyDue.disabled = locked;
  els.capaVerifyNote.disabled = locked;
  els.capaVerifySave.disabled = locked;
  els.capaRepeatCheck.disabled = locked;
  els.capaPass.disabled = locked || capa.done < 7 || !capa.repeatCheckedAt;
  els.capaFail.disabled = locked || capa.done < 7;
  els.capaCancel.disabled = locked;
  els.capaRepeatCheck.dataset.locked = locked ? '1' : '0';

  const repeats = data.repeats || [];
  els.capaRepeats.innerHTML = repeats.length
    ? `<p class="capa-repeats__title">${esc(
        t('admin.capa.repeats', adminLang, { n: repeats.length })
      )}</p><ul class="capa-repeats__list">${repeats
        .map(
          (item) =>
            `<li><span class="mono">${esc(item.refNo || '—')}</span> ${esc(
              item.title
            )} <span class="capa-repeats__meta">${esc(
              [item.designNo, item.serialNo, item.supplier]
                .filter(Boolean)
                .join(' · ')
            )}</span></li>`
        )
        .join('')}</ul>`
    : `<p class="capa-repeats__title">${esc(
        t('admin.capa.repeatsNone', adminLang)
      )}</p>`;

  const history = data.history || [];
  els.capaHistory.innerHTML = history
    .map(
      (entry) => `<li>
        <span class="capa-history__time">${esc(fmtDateTime(entry.createdAt))}</span>
        <span class="capa-history__actor">${esc(entry.actorName || '—')}</span>
        <span>${esc(entry.summary)}</span>
      </li>`
    )
    .join('');

  els.capaDetailMsg.className = 'msg';
  els.capaDetailMsg.textContent = '';
}

async function refreshCapa() {
  if (!state.capa) return;
  await openCapa(state.capa.id);
  await loadCapas();
}

async function capaSaveHeader() {
  if (!state.capa) return;
  els.capaHeaderSave.disabled = true;
  try {
    await api(`/api/admin/capa/${state.capa.id}`, {
      method: 'POST',
      body: JSON.stringify({
        champion: els.capaChampion.value.trim(),
        leader: els.capaLeader.value.trim(),
        team: els.capaTeam.value.trim(),
        targetDate: els.capaTarget.value
      })
    });
    await refreshCapa();
    toast(t('admin.capa.saved', adminLang));
  } catch (err) {
    els.capaDetailMsg.className = 'msg is-bad';
    els.capaDetailMsg.textContent = err.message;
  } finally {
    els.capaHeaderSave.disabled = false;
  }
}

async function capaStepAction(stepNo, mode) {
  if (!state.capa) return;
  const card = els.capaSteps.querySelector(`[data-step="${stepNo}"]`);
  if (!card) return;
  const payload = {
    text: card.querySelector('[data-step-text]').value,
    owner: card.querySelector('[data-step-owner]').value.trim(),
    dueDate: card.querySelector('[data-step-due]').value
  };
  if (mode === 'done') payload.done = true;
  if (mode === 'undo') payload.done = false;
  try {
    await api(`/api/admin/capa/${state.capa.id}/steps/${stepNo}`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    await refreshCapa();
  } catch (err) {
    els.capaDetailMsg.className = 'msg is-bad';
    els.capaDetailMsg.textContent = err.message;
  }
}

async function capaSaveVerifyPlan() {
  if (!state.capa) return;
  const method = els.capaMethod.value.trim();
  if (method.length < 5) {
    els.capaDetailMsg.className = 'msg is-bad';
    els.capaDetailMsg.textContent = t('admin.capa.methodShort', adminLang);
    return;
  }
  els.capaVerifySave.disabled = true;
  try {
    await api(`/api/admin/capa/${state.capa.id}/verify`, {
      method: 'POST',
      body: JSON.stringify({
        method,
        dueDate: els.capaVerifyDue.value
      })
    });
    await refreshCapa();
    toast(t('admin.capa.verifySaved', adminLang));
  } catch (err) {
    els.capaDetailMsg.className = 'msg is-bad';
    els.capaDetailMsg.textContent = err.message;
  } finally {
    els.capaVerifySave.disabled = false;
  }
}

async function capaSubmitResult(result) {
  if (!state.capa) return;
  const note = els.capaVerifyNote.value.trim();
  if (note.length < 5) {
    els.capaDetailMsg.className = 'msg is-bad';
    els.capaDetailMsg.textContent = t('admin.capa.noteShort', adminLang);
    return;
  }
  els.capaPass.disabled = true;
  els.capaFail.disabled = true;
  try {
    const method = els.capaMethod.value.trim();
    if (method.length >= 5 && method !== (state.capa.method || '').trim()) {
      await api(`/api/admin/capa/${state.capa.id}/verify`, {
        method: 'POST',
        body: JSON.stringify({ method, dueDate: els.capaVerifyDue.value })
      });
    }
    await api(`/api/admin/capa/${state.capa.id}/result`, {
      method: 'POST',
      body: JSON.stringify({
        result,
        note,
        repeatChecked: els.capaRepeatCheck.checked
      })
    });
    await refreshCapa();
    toast(
      t(
        result === 'pass' ? 'admin.capa.closedToast' : 'admin.capa.failedToast',
        adminLang
      )
    );
  } catch (err) {
    els.capaDetailMsg.className = 'msg is-bad';
    els.capaDetailMsg.textContent = err.message;
  } finally {
    const locked =
      !state.capa || state.capa.status === 'closed' || state.capa.status === 'cancelled';
    els.capaPass.disabled = locked || !els.capaRepeatCheck.checked;
    els.capaFail.disabled = locked;
  }
}

async function openCapaForm() {
  await loadCapas();
  const options = state.capaNcOptions || [];
  els.capaFormNc.innerHTML = options.length
    ? options
        .map(
          (item) =>
            `<option value="${item.id}">${esc(item.refNo || '#' + item.id)} · ${esc(
              item.title || ''
            )}</option>`
        )
        .join('')
    : `<option value="">${esc(t('admin.capa.noOptions', adminLang))}</option>`;
  await ensureCapaStaff();
  fillCapaLeaderSelect(els.capaFormLeader, '');
  capaTeamForm.setFromText('', false);
  els.capaFormChampion.value = '';
  els.capaFormTarget.value = '';
  els.capaFormMsg.className = 'msg';
  els.capaFormMsg.textContent = options.length
    ? ''
    : t('admin.capa.noOptions', adminLang);
  els.capaFormSave.disabled = options.length === 0;
  if (!els.capaForm.open) els.capaForm.showModal();
}

async function capaCreate() {
  const ncId = Number(els.capaFormNc.value) || 0;
  if (!ncId) {
    els.capaFormMsg.className = 'msg is-bad';
    els.capaFormMsg.textContent = t('admin.capa.ncRequired', adminLang);
    return;
  }
  els.capaFormSave.disabled = true;
  try {
    const data = await api('/api/admin/capa', {
      method: 'POST',
      body: JSON.stringify({
        ncId,
        champion: els.capaFormChampion.value.trim(),
        leader: els.capaFormLeader.value.trim(),
        team: els.capaFormTeam.value.trim(),
        targetDate: els.capaFormTarget.value
      })
    });
    els.capaForm.close();
    toast(t('admin.capa.created', adminLang, { ref: data.refNo }));
    await loadCapas();
    await openCapa(data.id);
  } catch (err) {
    els.capaFormMsg.className = 'msg is-bad';
    els.capaFormMsg.textContent = err.message;
  } finally {
    els.capaFormSave.disabled = false;
  }
}

function openCapaCancelForm() {
  if (!state.capa) return;
  els.capaCancelReason.value = '';
  els.capaCancelMsg.className = 'msg';
  els.capaCancelMsg.textContent = '';
  if (!els.capaCancelForm.open) els.capaCancelForm.showModal();
  els.capaCancelReason.focus();
}

async function capaCancelSubmit() {
  if (!state.capa) return;
  const reason = els.capaCancelReason.value.trim();
  if (reason.length < 5) {
    els.capaCancelMsg.className = 'msg is-bad';
    els.capaCancelMsg.textContent = t('admin.capa.cancelShort', adminLang);
    return;
  }
  els.capaCancelSave.disabled = true;
  try {
    await api(`/api/admin/capa/${state.capa.id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason })
    });
    els.capaCancelForm.close();
    toast(t('admin.capa.cancelled', adminLang));
    await refreshCapa();
  } catch (err) {
    els.capaCancelMsg.className = 'msg is-bad';
    els.capaCancelMsg.textContent = err.message;
  } finally {
    els.capaCancelSave.disabled = false;
  }
}

async function downloadCapaCsv() {
  try {
    const res = await fetch(
      `/api/admin/capa.csv?lang=${encodeURIComponent(adminLang)}`,
      { credentials: 'same-origin', headers: deviceHeader() }
    );
    if (!res.ok) {
      throw new Error(
        t(res.status === 401 ? 'admin.err.session' : 'admin.err.server', adminLang)
      );
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `profesor-8d-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  } catch (err) {
    toast(err.message);
  }
}

/* ---------------- sekmeler / olaylar ---------------- */

/* ---------------- kalibrasyon sicili ---------------- */

function calStateLabel(state) {
  const key = `admin.calibration.st.${state}`;
  const label = t(key, adminLang);
  return label === key ? state : label;
}

function calStateChip(state) {
  const cls =
    state === 'valid'
      ? 'is-pass'
      : state === 'due'
        ? 'is-waived'
        : state === 'retired'
          ? 'is-unverified'
          : 'is-fail';
  return `<span class="gate-chip ${cls}">${esc(calStateLabel(state))}</span>`;
}

function calCategoryLabel(category) {
  if (!category || category === 'general') {
    return t('admin.calibration.category.general', adminLang);
  }
  return trTestLabel(category);
}

function fillCalCategoryOptions(select) {
  if (!select) return;
  const options = [{ value: 'general', label: calCategoryLabel('general') }];
  const types = [];
  state.trMeasureParams.forEach((item) => {
    if (!types.includes(item.testType)) types.push(item.testType);
  });
  types.forEach((type) => options.push({ value: type, label: trTestLabel(type) }));
  select.innerHTML = options
    .map((item) => `<option value="${esc(item.value)}">${esc(item.label)}</option>`)
    .join('');
}

/* ---------------- İSG çalışma alanı ---------------- */

const ISG_TYPE_TOKEN = {
  near_miss: 'near',
  unsafe_act: 'act',
  unsafe_condition: 'cond',
  property_damage: 'damage'
};

function isgTypeLabel(value) {
  return t(`app.near.t.${ISG_TYPE_TOKEN[value] || 'near'}`, adminLang);
}

function isgEnergyLabel(value) {
  if (!value) return t('app.near.e.none', adminLang);
  if (value === 'none') return t('app.near.e.noEnergy', adminLang);
  return t(`app.near.e.${value}`, adminLang);
}

function isgConsequenceLabel(value) {
  if (!value) return t('app.near.c.none', adminLang);
  if (value === 'none') return t('app.near.c.noImpact', adminLang);
  return t(`app.near.c.${value}`, adminLang);
}

function isgPpeLabel(value) {
  return t(`app.near.ppe.${value || 'unknown'}`, adminLang);
}

function isgBandOf(row) {
  if (row.riskBand) return row.riskBand;
  const score = Number(row.riskScore) || 0;
  if (!score) return '';
  if (score >= 20) return 'extreme';
  if (score >= 12) return 'high';
  if (score >= 5) return 'medium';
  return 'low';
}

function isgIsHighRisk(row) {
  const band = isgBandOf(row);
  const level = String(row.riskLevel || '').toLowerCase();
  return band === 'high' || band === 'extreme' || level === 'high' || level === 'critical';
}

function isgBandLabel(band) {
  return t(`app.near.band.${band || 'none'}`, adminLang);
}

function isgRiskChip(row) {
  const band = isgBandOf(row);
  const score = Number(row.riskScore) || 0;
  if (!band) {
    return `<span class="chip">${esc(t('admin.isg.noScore', adminLang))}</span>`;
  }
  const modifier =
    band === 'extreme' || band === 'high'
      ? band === 'extreme'
        ? 'chip--hot'
        : 'chip--warn'
      : band === 'medium'
        ? ''
        : 'chip--ok';
  return `<span class="chip ${modifier}">${esc(isgBandLabel(band))}${
    score ? ` · ${score}` : ''
  }</span>`;
}

function isgStatusChip(status) {
  const modifier =
    status === 'closed' ? 'chip--ok' : status === 'review' ? 'chip--warn' : 'chip--unit';
  return `<span class="chip ${modifier}">${esc(t(`admin.reports.${status}`, adminLang))}</span>`;
}

function isgDateValue(ts) {
  if (!ts) return '';
  return dateValue(ts);
}

function isgLocalStamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function isgMergedRows(data) {
  const seen = new Set();
  const rows = [];
  [...(data.openQueue || []), ...(data.nearMisses || [])].forEach((row) => {
    if (seen.has(row.id)) return;
    seen.add(row.id);
    rows.push(row);
  });
  return rows.sort((a, b) => (b.eventAt || b.createdAt) - (a.eventAt || a.createdAt));
}

function isgFilterRows(rows) {
  const query = state.isgQuery.trim().toLowerCase();
  return rows.filter((row) => {
    if (state.isgFilter === 'open' && row.status === 'closed') return false;
    if (state.isgFilter === 'closed' && row.status !== 'closed') return false;
    if (state.isgFilter === 'overdue' && !row.overdue) return false;
    if (state.isgFilter === 'high' && !isgIsHighRisk(row)) return false;
    if (!query) return true;
    return [row.refNo, row.title, row.area, row.location, row.staffName, row.ownerName, row.equipment]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()
      .includes(query);
  });
}

async function loadIsg() {
  if (!els.isgBody) return;
  try {
    const days = els.isgDays ? Number(els.isgDays.value) : 90;
    const data = await api(`/api/admin/isg?days=${Number.isFinite(days) ? days : 90}`);
    state.isg = data;
    state.isgLoaded = true;
    renderIsg();
  } catch (err) {
    if (els.isgMsg) {
      els.isgMsg.className = 'msg is-bad';
      els.isgMsg.textContent = err.message;
    }
  }
}

function setIsgStat(filter) {
  state.isgFilter = state.isgFilter === filter ? '' : filter;
  if (els.isgFilter) els.isgFilter.value = state.isgFilter;
  renderIsg();
}

function renderIsg() {
  const data = state.isg;
  if (!data) return;
  const summary = data.summary || {};
  if (els.isgCount) els.isgCount.textContent = String(summary.open || 0);
  if (els.statIsgOpen) els.statIsgOpen.textContent = String(summary.open || 0);
  if (els.statIsgOverdue) els.statIsgOverdue.textContent = String(summary.overdue || 0);
  if (els.statIsgHigh) els.statIsgHigh.textContent = String(summary.highRisk || 0);
  if (els.statIsgClosed) els.statIsgClosed.textContent = String(summary.closed || 0);
  if (els.statIsgMonth) els.statIsgMonth.textContent = String(summary.month || 0);
  if (els.statIsgAvg) els.statIsgAvg.textContent = String(summary.avgCloseDays || 0);
  els.isgStats?.querySelectorAll('[data-isg-filter]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.isgFilter === state.isgFilter));
  });

  renderIsgMatrix(summary.matrix || []);
  renderIsgBars(els.isgHazards, summary.hazards || {}, (key) => hazardLabel(key));
  renderIsgBars(els.isgTypes, summary.eventTypes || {}, (key) => isgTypeLabel(key));
  renderIsgBars(els.isgConsequences, summary.consequences || {}, (key) =>
    isgConsequenceLabel(key)
  );
  renderIsgTrend(summary.trend || []);

  const rows = isgFilterRows(isgMergedRows(data));
  els.isgBody.innerHTML = rows
    .map((row) => {
      const overdue = row.overdue
        ? ` <span class="chip chip--hot">${esc(t('admin.isg.overdue', adminLang))}</span>`
        : '';
      return `<tr>
        <td class="mono"><button class="link-btn" type="button" data-isg-open="${row.id}">${esc(
          row.refNo || '#' + row.id
        )}</button></td>
        <td class="mono">${esc(fmtDate(row.eventAt || row.createdAt))}</td>
        <td>${esc(row.area || row.location || '—')}</td>
        <td>${esc(isgTypeLabel(row.eventType))}</td>
        <td>${esc(row.hazard ? hazardLabel(row.hazard) : '—')}</td>
        <td>${isgRiskChip(row)}</td>
        <td>${isgStatusChip(row.status)}${overdue}</td>
        <td class="mono">${row.dueAt ? esc(dateValue(row.dueAt)) : '—'}</td>
        <td><button class="btn btn--ghost btn--sm" type="button" data-isg-open="${row.id}">${esc(
          t('admin.isg.review', adminLang)
        )}</button></td>
      </tr>`;
    })
    .join('');
  els.isgEmpty.hidden = rows.length > 0;
}

function renderIsgMatrix(matrix) {
  const counts = new Map();
  matrix.forEach((cell) => {
    counts.set(`${cell.severity}:${cell.likelihood}`, Number(cell.count) || 0);
  });
  const max = Math.max(1, ...counts.values());
  let html = '<div class="isg-matrix__head isg-matrix__corner">S / O</div>';
  for (let likelihood = 1; likelihood <= 5; likelihood += 1) {
    html += `<div class="isg-matrix__head">${likelihood}</div>`;
  }
  for (let severity = 5; severity >= 1; severity -= 1) {
    html += `<div class="isg-matrix__head">${severity}</div>`;
    for (let likelihood = 1; likelihood <= 5; likelihood += 1) {
      const count = counts.get(`${severity}:${likelihood}`) || 0;
      const score = severity * likelihood;
      const band = score >= 20 ? 'extreme' : score >= 12 ? 'high' : score >= 5 ? 'medium' : 'low';
      const alpha = count ? (0.18 + (count / max) * 0.62).toFixed(2) : 0;
      html += `<div class="isg-matrix__cell" data-band="${band}"${
        count ? ` style="--fill:${alpha}"` : ''
      } title="S${severity} × O${likelihood} = ${score}">${count || ''}</div>`;
    }
  }
  els.isgMatrix.innerHTML = `<div class="isg-matrix__grid">${html}</div>`;
}

function renderIsgBars(target, values, labeler) {
  if (!target) return;
  const entries = Object.entries(values)
    .filter(([, count]) => Number(count) > 0)
    .sort((a, b) => b[1] - a[1]);
  if (!entries.length) {
    target.innerHTML = `<p class="empty">${esc(t('admin.isg.noData', adminLang))}</p>`;
    return;
  }
  const max = Math.max(...entries.map(([, count]) => Number(count)));
  target.innerHTML = entries
    .map(
      ([key, count]) => `<div class="isg-bar">
        <span class="isg-bar__label">${esc(labeler(key))}</span>
        <span class="isg-bar__track"><i style="width:${Math.max(
          6,
          Math.round((Number(count) / max) * 100)
        )}%"></i></span>
        <span class="isg-bar__value">${Number(count)}</span>
      </div>`
    )
    .join('');
}

function renderIsgTrend(trend) {
  if (!els.isgTrend) return;
  const max = Math.max(1, ...trend.map((item) => Number(item.total) || 0));
  els.isgTrend.innerHTML = trend
    .map((item) => {
      const total = Number(item.total) || 0;
      const high = Number(item.high) || 0;
      const totalPct = Math.round((total / max) * 100);
      const highPct = total ? Math.round((high / total) * 100) : 0;
      const [year, month] = String(item.month || '').split('-');
      return `<div class="isg-trend__item">
        <span class="isg-trend__value">${total}</span>
        <span class="isg-trend__bar"><i style="height:${Math.max(
          3,
          totalPct
        )}%"><b style="height:${highPct}%"></b></i></span>
        <span class="isg-trend__label">${esc(month || '')}/${esc((year || '').slice(2))}</span>
      </div>`;
    })
    .join('');
  if (els.isgTrendNote) {
    els.isgTrendNote.textContent = t('admin.isg.trend.legend', adminLang);
  }
}

async function openIsgSheet(id) {
  try {
    const data = await api(`/api/admin/reports/nearmisses/${encodeURIComponent(id)}`);
    state.isgSelected = data.report;
    renderIsgSheet(data.report);
    if (!els.isgSheet.open) els.isgSheet.showModal();
  } catch (err) {
    toast(err.message);
  }
}

function renderIsgSheet(row) {
  if (!row) return;
  els.isgSheetTitle.textContent = `${row.refNo || '#' + row.id} · ${row.title || ''}`;
  els.isgSheetMeta.textContent = [
    isgTypeLabel(row.eventType),
    hazardLabel(row.hazard),
    t(`admin.reports.${row.status}`, adminLang),
  ]
    .filter(Boolean)
    .join(' · ');

  els.isgSheetPhotoWrap.hidden = !row.photo;
  if (row.photo) {
    els.isgSheetPhoto.src = `/api/photo/${encodeURIComponent(row.photo)}?v=${Date.now()}`;
    els.isgSheetPhotoMeta.textContent = [
      fmtBytes(row.photoSize),
      row.photoW && row.photoH ? `${row.photoW} × ${row.photoH} px` : '',
      row.photo,
    ]
      .filter(Boolean)
      .join(' · ');
  } else {
    els.isgSheetPhoto.removeAttribute('src');
    els.isgSheetPhotoMeta.textContent = '';
  }

  els.isgSheetDesc.textContent = row.description || '';

  const facts = [
    [t('app.near.eventAt', adminLang), fmtDateTime(row.eventAt || row.createdAt)],
    [t('admin.isg.colArea', adminLang), row.area || '—'],
    [t('app.near.location', adminLang), row.location || '—'],
    [t('app.near.activity', adminLang), row.activity || '—'],
    [t('app.near.energy', adminLang), isgEnergyLabel(row.energy)],
    [t('app.near.equipment', adminLang), row.equipment || '—'],
    [t('app.near.persons', adminLang), String(row.personsAtRisk || 0)],
    [t('app.near.ppe', adminLang), isgPpeLabel(row.ppe)],
    [t('app.near.consequence', adminLang), row.consequence ? isgConsequenceLabel(row.consequence) : '—'],
    [
      t('admin.isg.colRisk', adminLang),
      row.riskScore
        ? `${row.severity}×${row.likelihood}=${row.riskScore} · ${isgBandLabel(
            isgBandOf(row)
          )}${
            row.riskSource === 'manual'
              ? ' · ' + t('admin.isg.riskManual', adminLang)
              : ''
          }`
        : '—',
    ],
    [
      t('admin.reports.who', adminLang),
      row.anonymous
        ? t('admin.reports.anonymous', adminLang)
        : `${row.staffName || '—'}${row.department ? ' · ' + deptLabel(row.department, adminLang) : ''}`,
    ],
    [t('app.near.witnesses', adminLang), row.witnesses || '—'],
    [t('app.task.meta.created', adminLang), fmtDateTime(row.createdAt)],
    [t('admin.reports.due', adminLang), row.dueAt ? dateValue(row.dueAt) : '—'],
  ];
  els.isgSheetFacts.innerHTML = factList(facts.map(([label, value]) => [label, esc(value)]));

  const narrative = [];
  if (row.immediateAction) {
    narrative.push(
      `<div class="isg-note"><span>${esc(t('app.near.immediate', adminLang))}</span><p>${esc(
        row.immediateAction
      )}</p></div>`
    );
  }
  if (row.suggestion) {
    narrative.push(
      `<div class="isg-note"><span>${esc(t('app.near.suggestion', adminLang))}</span><p>${esc(
        row.suggestion
      )}</p></div>`
    );
  }
  els.isgSheetNarrative.innerHTML = narrative.join('');

  const review = [];
  if (row.riskLevel) {
    review.push([t('app.task.near.risk', adminLang), esc(t(`app.task.risk.${row.riskLevel}`, adminLang))]);
  }
  if (row.riskNote) review.push([t('app.task.near.riskNote', adminLang), esc(row.riskNote)]);
  if (row.correctiveAction) {
    review.push([t('app.task.near.corrective', adminLang), esc(row.correctiveAction)]);
  }
  if (row.actionDue) {
    review.push([t('app.task.near.actionDue', adminLang), esc(dateValue(row.actionDue))]);
  }
  els.isgSheetReview.innerHTML = review.length
    ? factList(review.map(([label, value]) => [label, value]))
    : '';
  els.isgSheetReviewEmpty.hidden = review.length > 0;

  const history = row.history || [];
  els.isgSheetHistory.innerHTML = history
    .map(
      (entry) => `<li>
        <strong>${esc(tOr(`admin.reports.hist.${entry.action}`, entry.action))}</strong>
        ${esc(entry.summary)}
        <small>${esc(entry.actorName || entry.actorRole || '—')} · ${esc(
          fmtDateTime(entry.createdAt)
        )}</small>
      </li>`
    )
    .join('');

  els.isgSeverity.value = String(row.severity || row.autoSeverity || 3);
  els.isgLikelihood.value = String(row.likelihood || row.autoLikelihood || 3);
  paintIsgSheetRisk();
  els.isgRisk.value = row.riskLevel || '';
  els.isgRiskNote.value = row.riskNote || '';
  els.isgCorrective.value = row.correctiveAction || '';
  els.isgActionDue.value = isgDateValue(row.actionDue);
  els.isgEvidence.value = '';
  els.isgClose.checked = false;
  els.isgSheetMsg.className = 'msg';
  els.isgSheetMsg.textContent = '';
  els.isgSave.disabled = row.status === 'closed';
}

async function saveIsgReview() {
  const row = state.isgSelected;
  if (!row || els.isgSave.disabled) return;
  const auto = isgAutoScores(row.hazard, row.consequence, row.ppe);
  const severity = Number(els.isgSeverity.value) || 0;
  const likelihood = Number(els.isgLikelihood.value) || 0;
  const payload = {
    riskLevel: els.isgRisk.value,
    riskNote: els.isgRiskNote.value.trim(),
    correctiveAction: els.isgCorrective.value.trim(),
    actionDue: els.isgActionDue.value,
    evidence: els.isgEvidence.value.trim(),
    close: els.isgClose.checked,
    severity,
    likelihood,
    riskAuto: severity === auto.severity && likelihood === auto.likelihood,
  };
  els.isgSave.disabled = true;
  els.isgSheetMsg.className = 'msg';
  els.isgSheetMsg.textContent = '';
  try {
    await api(`/api/admin/reports/nearmisses/${row.id}/isg`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    toast(t('admin.isg.saved', adminLang));
    els.isgSheet.close();
    await loadIsg();
  } catch (err) {
    els.isgSheetMsg.className = 'msg is-bad';
    els.isgSheetMsg.textContent = err.message;
  } finally {
    els.isgSave.disabled = false;
  }
}

function resetIsgCaseForm() {
  state.isgCaseType = 'near_miss';
  state.isgCasePhoto = null;
  els.isgCaseType.querySelectorAll('button').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.value === 'near_miss');
  });
  els.isgCaseAt.value = isgLocalStamp();
  els.isgCaseTitle.value = '';
  els.isgCaseArea.value = '';
  els.isgCaseLocation.value = '';
  els.isgCaseActivity.value = '';
  els.isgCaseHazard.value = 'slip';
  els.isgCaseEnergy.value = '';
  els.isgCaseEquipment.value = '';
  els.isgCasePersons.value = '1';
  els.isgCasePpe.value = '';
  els.isgCaseConsequence.value = '';
  const auto = isgAutoScores(
    els.isgCaseHazard.value,
    els.isgCaseConsequence.value,
    els.isgCasePpe.value
  );
  els.isgCaseSeverity.value = String(auto.severity);
  els.isgCaseLikelihood.value = String(auto.likelihood);
  els.isgCaseImmediate.value = '';
  els.isgCaseDesc.value = '';
  els.isgCaseSuggestion.value = '';
  els.isgCaseWitnesses.value = '';
  els.isgCasePhoto.value = '';
  els.isgCasePhotoState.className = 'photo-pick__meta';
  els.isgCasePhotoState.textContent = t('app.near.photoHint', adminLang);
  els.isgCaseMsg.className = 'msg';
  els.isgCaseMsg.textContent = '';
  paintIsgCaseRisk();
}

const ISG_AUTO_SEVERITY = {
  fatality: 5,
  lost_time: 4,
  medical: 3,
  environment: 3,
  first_aid: 2,
  property: 2,
};
const ISG_HAZARD_SEVERITY = {
  electric: 4,
  fire: 4,
  fall: 4,
  chemical: 3,
  machine: 3,
  traffic: 3,
  ergonomic: 2,
  slip: 2,
  other: 2,
};
const ISG_HAZARD_LIKELIHOOD = {
  slip: 4,
  fall: 4,
  electric: 4,
  fire: 4,
  chemical: 3,
  machine: 3,
  ergonomic: 4,
  traffic: 3,
  other: 3,
};
const ISG_PPE_LIKELIHOOD = { full: -1, partial: 0, none: 1, unknown: 0 };

function isgAutoScores(hazard, consequence, ppe) {
  const safeHazard = hazard || 'other';
  const severity =
    ISG_AUTO_SEVERITY[consequence] || ISG_HAZARD_SEVERITY[safeHazard] || 2;
  let likelihood = (ISG_HAZARD_LIKELIHOOD[safeHazard] || 3) + (ISG_PPE_LIKELIHOOD[ppe] || 0);
  likelihood = Math.max(1, Math.min(5, likelihood));
  if (consequence === 'fatality' || consequence === 'lost_time') likelihood = Math.max(likelihood, 3);
  return { severity, likelihood };
}

function isgScoreParts(severity, likelihood) {
  const score = severity * likelihood;
  const band = !score
    ? 'none'
    : score >= 20
      ? 'extreme'
      : score >= 12
        ? 'high'
        : score >= 5
          ? 'medium'
          : 'low';
  return { severity, likelihood, score, band };
}

function isgScoreText(parts) {
  return `${parts.severity}×${parts.likelihood}=${parts.score} (${isgBandLabel(parts.band)})`;
}

function paintIsgSheetRisk() {
  const row = state.isgSelected;
  if (!row || !els.isgRiskHint) return;
  const auto = isgAutoScores(row.hazard, row.consequence, row.ppe);
  const autoText = isgScoreText(isgScoreParts(auto.severity, auto.likelihood));
  const severity = Number(els.isgSeverity.value) || 0;
  const likelihood = Number(els.isgLikelihood.value) || 0;
  els.isgRiskHint.textContent =
    severity === auto.severity && likelihood === auto.likelihood
      ? t('admin.isg.riskAutoHint', adminLang, { auto: autoText })
      : t('admin.isg.riskManualHint', adminLang, {
          manual: isgScoreText(isgScoreParts(severity, likelihood)),
          auto: autoText,
        });
}

function applyIsgSheetAuto() {
  const row = state.isgSelected;
  if (!row) return;
  const auto = isgAutoScores(row.hazard, row.consequence, row.ppe);
  els.isgSeverity.value = String(auto.severity);
  els.isgLikelihood.value = String(auto.likelihood);
  paintIsgSheetRisk();
}

function paintIsgCaseRisk() {
  const severity = Number(els.isgCaseSeverity.value) || 0;
  const likelihood = Number(els.isgCaseLikelihood.value) || 0;
  const parts = isgScoreParts(severity, likelihood);
  els.isgCaseRisk.dataset.band = parts.band;
  els.isgCaseRisk.querySelector('.isg-risk__score').textContent = String(parts.score);
  els.isgCaseRisk.querySelector('.isg-risk__label').textContent = isgBandLabel(parts.band);
  const auto = isgAutoScores(
    els.isgCaseHazard.value,
    els.isgCaseConsequence.value,
    els.isgCasePpe.value
  );
  els.isgCaseRiskHint.textContent =
    severity === auto.severity && likelihood === auto.likelihood
      ? t('admin.isg.riskAutoHint', adminLang, {
          auto: isgScoreText(isgScoreParts(auto.severity, auto.likelihood)),
        })
      : t('admin.isg.riskManualHint', adminLang, {
          manual: isgScoreText(parts),
          auto: isgScoreText(isgScoreParts(auto.severity, auto.likelihood)),
        });
}

function applyIsgCaseAuto() {
  const auto = isgAutoScores(
    els.isgCaseHazard.value,
    els.isgCaseConsequence.value,
    els.isgCasePpe.value
  );
  els.isgCaseSeverity.value = String(auto.severity);
  els.isgCaseLikelihood.value = String(auto.likelihood);
  paintIsgCaseRisk();
}

function openIsgCase() {
  const staff = (state.isg?.staff || []).slice().sort((a, b) =>
    String(a.name).localeCompare(String(b.name), 'tr')
  );
  els.isgCaseStaff.innerHTML =
    `<option value="">${esc(t('admin.isg.case.unit', adminLang))}</option>` +
    staff
      .map(
        (person) =>
          `<option value="${esc(person.id)}">${esc(person.name)} · ${esc(
            deptLabel(person.department, adminLang)
          )}</option>`
      )
      .join('');
  resetIsgCaseForm();
  if (!els.isgCaseSheet.open) els.isgCaseSheet.showModal();
}

async function uploadIsgCasePhoto(file) {
  if (!file) return;
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
    throw new Error(t('admin.isg.case.photoType', adminLang));
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error(t('admin.isg.case.photoSize', adminLang));
  }
  els.isgCasePhotoState.className = 'photo-pick__meta is-warn';
  els.isgCasePhotoState.textContent = t('app.near.photoUploading', adminLang);
  const res = await fetch('/api/admin/isg/photo', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': file.type, ...deviceHeader() },
    body: file,
  });
  let data = null;
  try {
    data = await res.json();
  } catch {}
  if (!res.ok) {
    throw new Error(data?.error || t('app.near.photoFail', adminLang));
  }
  state.isgCasePhoto = data;
  els.isgCasePhotoState.className = 'photo-pick__meta is-good';
  els.isgCasePhotoState.textContent = t('app.near.photoSaved', adminLang, {
    size: fmtBytes(data.bytes || file.size),
    dimensions: `${data.width || '?'} × ${data.height || '?'}`,
  });
}

async function submitIsgCase() {
  const description = els.isgCaseDesc.value.trim();
  if (description.length < 5) {
    els.isgCaseMsg.className = 'msg is-bad';
    els.isgCaseMsg.textContent = t('app.work.fill', adminLang);
    return;
  }
  const payload = {
    staffId: els.isgCaseStaff.value,
    eventType: state.isgCaseType,
    eventAt: els.isgCaseAt.value,
    title: els.isgCaseTitle.value.trim(),
    area: els.isgCaseArea.value.trim(),
    location: els.isgCaseLocation.value.trim(),
    activity: els.isgCaseActivity.value.trim(),
    hazard: els.isgCaseHazard.value,
    energy: els.isgCaseEnergy.value,
    equipment: els.isgCaseEquipment.value.trim(),
    personsAtRisk: Number(els.isgCasePersons.value) || 0,
    ppe: els.isgCasePpe.value,
    consequence: els.isgCaseConsequence.value,
    severity: Number(els.isgCaseSeverity.value) || 0,
    likelihood: Number(els.isgCaseLikelihood.value) || 0,
    immediateAction: els.isgCaseImmediate.value.trim(),
    description,
    suggestion: els.isgCaseSuggestion.value.trim(),
    witnesses: els.isgCaseWitnesses.value.trim(),
    photo: state.isgCasePhoto?.photo || '',
  };
  els.isgCaseSave.disabled = true;
  els.isgCaseMsg.className = 'msg';
  els.isgCaseMsg.textContent = '';
  try {
    const out = await api('/api/admin/isg/cases', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    toast(`${t('admin.isg.case.created', adminLang)} · ${out.report?.refNo || ''}`);
    els.isgCaseSheet.close();
    await loadIsg();
  } catch (err) {
    els.isgCaseMsg.className = 'msg is-bad';
    els.isgCaseMsg.textContent = err.message;
  } finally {
    els.isgCaseSave.disabled = false;
  }
}

async function loadCalibrations() {
  if (!els.calBody) return;
  try {
    const q = state.calQuery ? `&q=${encodeURIComponent(state.calQuery)}` : '';
    const data = await api(
      `/api/admin/calibration?status=${encodeURIComponent(state.calFilter)}${q}`
    );
    state.calibrations = data.devices || [];
    renderCalibrations(data);
  } catch (err) {
    toast(err.message);
  }
}

function calActiveStat() {
  return ['valid', 'due', 'overdue', 'failed', 'untested'].includes(state.calFilter)
    ? state.calFilter
    : '';
}

async function setCalStat(kind) {
  state.calFilter = calActiveStat() === kind ? '' : kind;
  els.calFilter.value = state.calFilter;
  await loadCalibrations();
}

function renderCalibrations(data) {
  const rows = data.devices || [];
  const totals = data.totals || {};
  if (els.calCount) els.calCount.textContent = String(totals.all || 0);
  els.statCalValid.textContent = String(totals.valid || 0);
  els.statCalDue.textContent = String(totals.due || 0);
  els.statCalOverdue.textContent = String(totals.overdue || 0);
  els.statCalFailed.textContent = String(totals.failed || 0);
  els.statCalUntested.textContent = String(totals.untested || 0);
  const active = markStatButtons(els.calStats, '[data-cal-stat]', 'calStat', calActiveStat());
  setStatBar(els.calStats, active, rows.length, () => setCalStat(calActiveStat()));
  els.calMsg.className = 'msg';
  els.calMsg.textContent = '';
  els.calEmpty.hidden = rows.length > 0;
  els.calBody.innerHTML = rows
    .map((row) => {
      const due = row.dueAt
        ? row.state === 'overdue'
          ? `<span class="gate-chip is-fail">${esc(fmtDate(row.dueAt))}</span>`
          : esc(fmtDate(row.dueAt))
        : '—';
      const last = row.lastCalibratedAt
        ? `${esc(fmtDate(row.lastCalibratedAt))}${
            row.lastResult === 'fail'
              ? ` <span class="gate-chip is-fail">${esc(
                  t('admin.calibration.result.fail', adminLang)
                )}</span>`
              : ''
          }`
        : '—';
      return `<tr${row.status === 'retired' ? ' class="is-muted"' : ''}>
        <td class="mono">${
          row.code
            ? `<button class="link-btn" type="button" data-cal-open="${row.id}">${esc(
                row.code
              )}</button>`
            : `<button class="link-btn" type="button" data-cal-open="${row.id}">#${row.id}</button>`
        }</td>
        <td>${esc(row.name)}</td>
        <td>${esc(row.department || '—')}</td>
        <td>${esc(calCategoryLabel(row.category))}</td>
        <td class="mono">${esc(
          t('admin.calibration.months', adminLang, { count: row.intervalMonths })
        )}</td>
        <td class="mono">${last}</td>
        <td class="mono">${due}</td>
        <td>${calStateChip(row.state)}</td>
        <td class="mono">${row.records}</td>
      </tr>`;
    })
    .join('');
}

async function openCalibration(id) {
  try {
    const data = await api(`/api/admin/calibration/${encodeURIComponent(id)}`);
    state.calibration = data.device;
    state.calRecords = data.records || [];
    renderCalibration(data);
    if (!els.calSheet.open) els.calSheet.showModal();
  } catch (err) {
    toast(err.message);
  }
}

function renderCalibration(data) {
  const device = data.device;
  if (!device) return;
  const retired = device.status === 'retired';
  els.calTitle.textContent = device.code || device.name;
  els.calSub.textContent = [device.name, calCategoryLabel(device.category)]
    .filter(Boolean)
    .join(' · ');
  els.calFacts.innerHTML = [
    trFact(t('admin.calibration.colState', adminLang), calStateLabel(device.state)),
    trFact(
      t('admin.calibration.colDue', adminLang),
      device.dueAt ? fmtDate(device.dueAt) : '—'
    ),
    trFact(
      t('admin.calibration.colInterval', adminLang),
      t('admin.calibration.months', adminLang, { count: device.intervalMonths })
    ),
    trFact(t('admin.calibration.department', adminLang), device.department || '—'),
    trFact(
      t('admin.calibration.colLast', adminLang),
      device.lastCalibratedAt ? fmtDate(device.lastCalibratedAt) : '—'
    ),
    trFact(t('admin.calibration.colRecords', adminLang), String(device.records || 0)),
    trFact(t('admin.calibration.colDevice', adminLang), device.location || '—')
  ].join('');
  els.calCode.value = device.code || '';
  els.calName.value = device.name || '';
  fillCalCategoryOptions(els.calCategory);
  els.calCategory.value = device.category || 'general';
  els.calInterval.value = String(device.intervalMonths || 12);
  renderCalibrationDepartmentOptions(els.calDepartment, device.department || '');
  els.calSerial.value = device.serialNo || '';
  els.calManufacturer.value = device.manufacturer || '';
  els.calLocation.value = device.location || '';
  els.calNote.value = device.note || '';
  els.calRecordDate.value = isoDay();
  els.calRecordResult.value = 'pass';
  els.calRecordCert.value = '';
  els.calRecordLab.value = '';
  els.calRecordNote.value = '';
  els.calRecordForm.hidden = retired;
  [els.calHeaderSave, els.calCode, els.calName, els.calCategory, els.calInterval,
    els.calDepartment,
    els.calSerial, els.calManufacturer, els.calLocation, els.calNote].forEach((el) => {
    el.disabled = retired;
  });
  els.calRetire.hidden = retired;
  els.calReactivate.hidden = !retired;

  const records = data.records || [];
  els.calRecords.innerHTML = records.length
    ? records
        .map(
          (item) => `<li>
            <strong>${esc(
              t(
                item.result === 'fail'
                  ? 'admin.calibration.result.fail'
                  : 'admin.calibration.result.pass',
                adminLang
              )
            )} · ${esc(fmtDate(item.calibratedAt))}</strong>
            ${esc(
              [item.lab, item.certificateNo].filter(Boolean).join(' · ') || '—'
            )}
            ${item.note ? `<small>${esc(item.note)}</small>` : ''}
            <small>${esc(
              [
                item.by,
                t('admin.calibration.validUntil', adminLang, { date: fmtDate(item.dueAt) })
              ]
                .filter(Boolean)
                .join(' · ')
            )}</small>
          </li>`
        )
        .join('')
    : `<li class="capa-history__empty">${esc(
        t('admin.calibration.noRecords', adminLang)
      )}</li>`;
  els.calDetailMsg.className = 'msg';
  els.calDetailMsg.textContent = '';
}

async function saveCalHeader() {
  if (!state.calibration) return;
  els.calHeaderSave.disabled = true;
  els.calDetailMsg.className = 'msg is-ok';
  els.calDetailMsg.textContent = t('admin.products.saving', adminLang);
  try {
    const data = await api(`/api/admin/calibration/${state.calibration.id}`, {
      method: 'POST',
      body: JSON.stringify({
        code: els.calCode.value.trim(),
        name: els.calName.value.trim(),
        category: els.calCategory.value,
        intervalMonths: Number(els.calInterval.value) || 0,
        department: els.calDepartment.value.trim(),
        serialNo: els.calSerial.value.trim(),
        manufacturer: els.calManufacturer.value.trim(),
        location: els.calLocation.value.trim(),
        note: els.calNote.value.trim()
      })
    });
    state.calibration = data.device;
    els.calDetailMsg.className = 'msg is-ok';
    els.calDetailMsg.textContent = t('admin.calibration.saved', adminLang);
    await refreshCalibration();
    loadCalibrations();
    toast(t('admin.calibration.saved', adminLang));
  } catch (err) {
    els.calDetailMsg.className = 'msg is-bad';
    els.calDetailMsg.textContent = err.message;
  } finally {
    els.calHeaderSave.disabled = state.calibration?.status === 'retired';
  }
}

async function saveCalRecord() {
  if (!state.calibration) return;
  els.calRecordSave.disabled = true;
  els.calDetailMsg.className = 'msg is-ok';
  els.calDetailMsg.textContent = t('admin.products.saving', adminLang);
  try {
    await api(`/api/admin/calibration/${state.calibration.id}/record`, {
      method: 'POST',
      body: JSON.stringify({
        calibratedAt: els.calRecordDate.value,
        result: els.calRecordResult.value,
        certificateNo: els.calRecordCert.value.trim(),
        lab: els.calRecordLab.value.trim(),
        note: els.calRecordNote.value.trim()
      })
    });
    await refreshCalibration();
    loadCalibrations();
    toast(t('admin.calibration.recordAdded', adminLang));
  } catch (err) {
    els.calDetailMsg.className = 'msg is-bad';
    els.calDetailMsg.textContent = err.message;
  } finally {
    els.calRecordSave.disabled = false;
  }
}

async function refreshCalibration() {
  if (!state.calibration) return;
  const data = await api(`/api/admin/calibration/${state.calibration.id}`);
  state.calibration = data.device;
  state.calRecords = data.records || [];
  renderCalibration(data);
}

async function toggleCalRetired(retire) {
  if (!state.calibration) return;
  const device = state.calibration;
  const question = t(
    retire ? 'admin.calibration.retireConfirm' : 'admin.calibration.reactivateConfirm',
    adminLang,
    { name: device.name }
  );
  if (!confirm(question)) return;
  try {
    await api(
      `/api/admin/calibration/${device.id}/${retire ? 'retire' : 'reactivate'}`,
      { method: 'POST', body: '{}' }
    );
    await refreshCalibration();
    loadCalibrations();
    toast(
      t(
        retire ? 'admin.calibration.retiredToast' : 'admin.calibration.reactivatedToast',
        adminLang
      )
    );
  } catch (err) {
    toast(err.message);
  }
}

async function openCalForm() {
  let params;
  try {
    params = await loadTrParams();
  } catch (err) {
    toast(err.message);
    return;
  }
  state.trMeasureParams = params;
  fillCalCategoryOptions(els.calFormCategory);
  els.calFormCode.value = '';
  els.calFormName.value = '';
  els.calFormCategory.value = 'general';
  els.calFormInterval.value = '12';
  renderCalibrationDepartmentOptions(els.calFormDepartment);
  els.calFormDepartment.value = '';
  els.calFormSerial.value = '';
  els.calFormManufacturer.value = '';
  els.calFormLocation.value = '';
  els.calFormNote.value = '';
  els.calFormMsg.className = 'msg';
  els.calFormMsg.textContent = '';
  els.calFormSave.disabled = false;
  if (!els.calForm.open) els.calForm.showModal();
  setTimeout(() => els.calFormName.focus(), 60);
}

async function saveCalForm() {
  els.calFormSave.disabled = true;
  els.calFormMsg.className = 'msg is-ok';
  els.calFormMsg.textContent = t('admin.products.saving', adminLang);
  try {
    const data = await api('/api/admin/calibration', {
      method: 'POST',
      body: JSON.stringify({
        code: els.calFormCode.value.trim(),
        name: els.calFormName.value.trim(),
        category: els.calFormCategory.value,
        intervalMonths: Number(els.calFormInterval.value) || 0,
        department: els.calFormDepartment.value.trim(),
        serialNo: els.calFormSerial.value.trim(),
        manufacturer: els.calFormManufacturer.value.trim(),
        location: els.calFormLocation.value.trim(),
        note: els.calFormNote.value.trim()
      })
    });
    els.calForm.close();
    toast(t('admin.calibration.created', adminLang));
    await loadCalibrations();
    await openCalibration(data.id);
  } catch (err) {
    els.calFormMsg.className = 'msg is-bad';
    els.calFormMsg.textContent = err.message;
  } finally {
    els.calFormSave.disabled = false;
  }
}

async function downloadCalCsv() {
  try {
    const res = await fetch(
      `/api/admin/calibration.csv?lang=${encodeURIComponent(adminLang)}`,
      { credentials: 'same-origin', headers: deviceHeader() }
    );
    if (!res.ok) {
      throw new Error(
        t(res.status === 401 ? 'admin.err.session' : 'admin.err.server', adminLang)
      );
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `profesor-kalibrasyon-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  } catch (err) {
    toast(err.message);
  }
}

/* ---------------- süreç FMEA'sı ---------------- */

function fmeaStatusLabel(status) {
  const key = `admin.fmea.st.${status}`;
  const label = t(key, adminLang);
  return label === key ? status : label;
}

function fmeaStatusChip(status) {
  const cls =
    status === 'active' ? 'is-pass' : status === 'archived' ? 'is-unverified' : 'is-waived';
  return `<span class="gate-chip ${cls}">${esc(fmeaStatusLabel(status))}</span>`;
}

function fmeaBandLabel(band) {
  const key = `admin.fmea.band.${band}`;
  const label = t(key, adminLang);
  return label === key ? band : label;
}

function fmeaBandChip(band, rpn) {
  if (!rpn) return '—';
  const cls =
    band === 'critical'
      ? 'is-fail'
      : band === 'high'
        ? 'is-waived'
        : band === 'medium'
          ? 'is-stale'
          : 'is-pass';
  return `<span class="gate-chip ${cls}">${rpn} · ${esc(fmeaBandLabel(band))}</span>`;
}

function fmeaActionLabel(status) {
  const key = `admin.fmea.action.${status}`;
  const label = t(key, adminLang);
  return label === key ? status : label;
}

function fmeaActionChip(row) {
  const overdue =
    row.actionStatus !== 'closed' &&
    row.actionDue &&
    row.actionDue < Math.floor(new Date().setHours(0, 0, 0, 0) / 1000);
  if (overdue) {
    return `<span class="gate-chip is-fail">${esc(t('admin.fmea.action.overdue', adminLang))}</span>`;
  }
  const cls =
    row.actionStatus === 'closed'
      ? 'is-pass'
      : row.actionStatus === 'in_progress'
        ? 'is-waived'
        : 'is-unverified';
  return `<span class="gate-chip ${cls}">${esc(fmeaActionLabel(row.actionStatus))}</span>`;
}

function renderFmeaDepartments(select, selected = '') {
  if (!select) return;
  renderDeptOptions(select, {
    placeholder: t('admin.fmea.deptNone', adminLang),
    lang: adminLang
  });
  if (selected && !DEPARTMENTS.includes(selected)) {
    const option = document.createElement('option');
    option.value = selected;
    option.textContent = selected;
    select.append(option);
  }
  select.value = selected;
}

function fillFmeaStaff(select, selected = '') {
  if (!select) return;
  const list = state.fmeaStaff || [];
  select.innerHTML =
    `<option value="">${esc(t('admin.fmea.ownerNone', adminLang))}</option>` +
    list
      .map(
        (staff) =>
          `<option value="${esc(staff.id)}">${esc(staff.name)}${
            staff.department ? ` · ${esc(staff.department)}` : ''
          }</option>`
      )
      .join('');
  select.value = selected;
  if (select.value !== selected) select.value = '';
}

async function ensureFmeaStaff() {
  if (state.fmeaStaff) return state.fmeaStaff;
  const data = await api('/api/admin/staff');
  state.fmeaStaff = data.staff || [];
  return state.fmeaStaff;
}

async function loadFmea() {
  if (!els.fmeaBody) return;
  try {
    const q = state.fmeaQuery ? `&q=${encodeURIComponent(state.fmeaQuery)}` : '';
    const data = await api(
      `/api/admin/fmea?status=${encodeURIComponent(state.fmeaFilter)}${q}`
    );
    state.fmeas = data.studies || [];
    renderFmeas(data);
  } catch (err) {
    toast(err.message);
  }
}

function fmeaActiveStat() {
  return ['draft', 'active', 'critical', 'actions', 'overdue'].includes(state.fmeaFilter)
    ? state.fmeaFilter
    : '';
}

async function setFmeaStat(kind) {
  state.fmeaFilter = fmeaActiveStat() === kind ? '' : kind;
  els.fmeaFilter.value = ['draft', 'active', 'archived'].includes(state.fmeaFilter)
    ? state.fmeaFilter
    : '';
  await loadFmea();
}

function renderFmeas(data) {
  const rows = data.studies || [];
  const totals = data.totals || {};
  if (els.fmeaCount) els.fmeaCount.textContent = String(totals.active || 0);
  els.statFmeaDraft.textContent = String(totals.draft || 0);
  els.statFmeaActive.textContent = String(totals.active || 0);
  els.statFmeaCritical.textContent = String(totals.critical || 0);
  els.statFmeaActions.textContent = String(totals.actions || 0);
  els.statFmeaOverdue.textContent = String(totals.overdue || 0);
  const active = markStatButtons(
    els.fmeaStats,
    '[data-fmea-stat]',
    'fmeaStat',
    fmeaActiveStat()
  );
  setStatBar(els.fmeaStats, active, rows.length, () => setFmeaStat(fmeaActiveStat()));
  els.fmeaMsg.className = 'msg';
  els.fmeaMsg.textContent = '';
  els.fmeaEmpty.hidden = rows.length > 0;
  els.fmeaBody.innerHTML = rows
    .map(
      (row) => `<tr${row.status === 'archived' ? ' class="is-muted"' : ''}>
        <td class="mono">${
          row.refNo
            ? `<button class="link-btn" type="button" data-fmea-open="${row.id}">${esc(
                row.refNo
              )}</button>`
            : `<button class="link-btn" type="button" data-fmea-open="${row.id}">#${row.id}</button>`
        }</td>
        <td>${esc(row.title)}</td>
        <td>${esc(row.process)}</td>
        <td>${esc(row.department || '—')}</td>
        <td class="mono">${
          row.revision ? esc(t('admin.fmea.rev', adminLang, { revision: row.revision })) : '—'
        }</td>
        <td>${fmeaStatusChip(row.status)}</td>
        <td class="mono">${row.rows}</td>
        <td class="mono">${fmeaBandChip(row.band, row.maxRpn)}</td>
        <td class="mono">${row.openActions}${
          row.overdueActions
            ? ` <span class="gate-chip is-fail">${row.overdueActions}</span>`
            : ''
        }</td>
        <td class="mono">${row.updatedAt ? esc(fmtDate(row.updatedAt)) : '—'}</td>
      </tr>`
    )
    .join('');
}

async function openFmea(id) {
  try {
    const [data] = await Promise.all([
      api(`/api/admin/fmea/${encodeURIComponent(id)}`),
      ensureFmeaStaff()
    ]);
    state.fmea = data.study;
    state.fmeaRows = data.rows || [];
    state.fmeaLibrary = data.library || {};
    state.fmeaEditingRow = 0;
    renderFmea(data);
    resetFmeaRowForm();
    if (!els.fmeaSheet.open) els.fmeaSheet.showModal();
  } catch (err) {
    toast(err.message);
  }
}

function renderFmea(data) {
  const study = data.study;
  if (!study) return;
  const draft = study.status === 'draft';
  const archived = study.status === 'archived';
  els.fmeaHeading.textContent = study.refNo || study.title;
  els.fmeaSub.textContent = [study.title, study.process, study.department]
    .filter(Boolean)
    .join(' · ');
  els.fmeaFacts.innerHTML = [
    trFact(t('admin.fmea.colStatus', adminLang), fmeaStatusLabel(study.status)),
    trFact(
      t('admin.fmea.colRevision', adminLang),
      study.revision ? String(study.revision) : '—'
    ),
    trFact(t('admin.fmea.owner', adminLang), study.ownerName || '—'),
    trFact(
      t('admin.fmea.approval', adminLang),
      study.approvedByName
        ? `${study.approvedByName} · ${fmtDate(study.approvedAt)}`
        : '—'
    ),
    trFact(t('admin.fmea.colRows', adminLang), String(study.rows || 0)),
    trFact(t('admin.fmea.maxRpn', adminLang), study.maxRpn ? String(study.maxRpn) : '—'),
    trFact(
      t('admin.fmea.colActions', adminLang),
      `${study.openActions || 0}${
        study.overdueActions ? ` · ${study.overdueActions} ${t('admin.fmea.action.overdue', adminLang)}` : ''
      }`
    )
  ].join('');
  els.fmeaStudyTitle.value = study.title || '';
  els.fmeaProcess.value = study.process || '';
  renderFmeaDepartments(els.fmeaDepartment, study.department || '');
  fillFmeaStaff(els.fmeaOwner, study.ownerId || '');
  els.fmeaNote.value = study.note || '';
  [els.fmeaStudyTitle, els.fmeaProcess, els.fmeaDepartment, els.fmeaOwner, els.fmeaNote].forEach(
    (el) => {
      el.disabled = !draft;
    }
  );
  els.fmeaHeaderSave.disabled = !draft;
  els.fmeaRowForm.hidden = !draft;
  els.fmeaApprove.hidden = !draft;
  els.fmeaApprove.disabled = !(study.rows > 0);
  els.fmeaArchive.hidden = archived;
  els.fmeaRestore.hidden = !archived;
  els.fmeaRevision.hidden = study.status !== 'active';
  els.fmeaDelete.hidden = !draft;
  els.fmeaDetailMsg.className = 'msg';
  els.fmeaDetailMsg.textContent = archived
    ? t('admin.fmea.lockedArchived', adminLang)
    : study.status === 'active'
      ? t('admin.fmea.lockedActive', adminLang)
      : '';
  els.fmeaRowsEmpty.hidden = (data.rows || []).length > 0;
  els.fmeaRows.innerHTML = (data.rows || [])
    .map(
      (row) => `<tr>
        <td class="mono">${row.stepNo || '—'}</td>
        <td>${esc(row.processStep)}</td>
        <td>${esc(row.failureMode)}</td>
        <td class="fmea-cell--text">${esc(row.effect)}</td>
        <td class="fmea-cell--text">${esc(row.cause || '—')}</td>
        <td class="mono">${row.severity}</td>
        <td class="mono">${row.occurrence}</td>
        <td class="mono">${row.detection}</td>
        <td>${fmeaBandChip(row.band, row.rpn)}</td>
        <td class="fmea-cell--text">${esc(row.recommendedAction || '—')}</td>
        <td>${esc(row.actionOwnerName || '—')}</td>
        <td class="mono">${row.actionDue ? esc(fmtDate(row.actionDue)) : '—'}</td>
        <td>${fmeaActionChip(row)}</td>
        <td class="fmea-row-actions">${
          draft
            ? `<button class="link-btn" type="button" data-fmea-edit="${row.id}">${esc(
                t('admin.fmea.rowEdit', adminLang)
              )}</button>
               <button class="link-btn link-btn--danger" type="button" data-fmea-row-del="${
                 row.id
               }">${esc(t('admin.fmea.rowDelete', adminLang))}</button>`
            : ''
        }</td>
      </tr>`
    )
    .join('');
  const library = data.library || {};
  const fillList = (list, values) => {
    if (!list) return;
    list.innerHTML = (values || [])
      .map((value) => `<option value="${esc(value)}"></option>`)
      .join('');
  };
  fillList(els.fmeaProcessList, library.processSteps);
  fillList(els.fmeaModeList, library.failureModes);
  fillList(els.fmeaEffectList, library.effects);
  fillList(els.fmeaCauseList, library.causes);
}

function updateFmeaRpn() {
  const s = Number(els.fmeaRowS.value);
  const o = Number(els.fmeaRowO.value);
  const d = Number(els.fmeaRowD.value);
  const valid = [s, o, d].every((value) => Number.isInteger(value) && value >= 1 && value <= 10);
  if (!valid) {
    els.fmeaRowRpn.value = '—';
    return;
  }
  const rpn = s * o * d;
  const band = rpn >= 200 ? 'critical' : rpn >= 100 ? 'high' : rpn >= 40 ? 'medium' : 'low';
  els.fmeaRowRpn.value = `${rpn} · ${fmeaBandLabel(band)}`;
}

function resetFmeaRowForm() {
  state.fmeaEditingRow = 0;
  els.fmeaRowFormTitle.textContent = t('admin.fmea.rowNew', adminLang);
  els.fmeaRowSave.textContent = t('admin.fmea.rowSave', adminLang);
  const next = (state.fmeaRows || []).reduce(
    (max, row) => Math.max(max, Number(row.stepNo) || 0),
    0
  );
  els.fmeaRowStep.value = next ? String(next + 10) : '10';
  els.fmeaRowProcess.value = '';
  els.fmeaRowMode.value = '';
  els.fmeaRowEffect.value = '';
  els.fmeaRowCause.value = '';
  els.fmeaRowS.value = '';
  els.fmeaRowO.value = '';
  els.fmeaRowD.value = '';
  els.fmeaRowControl.value = '';
  els.fmeaRowAction.value = '';
  fillFmeaStaff(els.fmeaRowOwner);
  els.fmeaRowDue.value = '';
  els.fmeaRowStatus.value = 'open';
  els.fmeaRowMsg.className = 'msg';
  els.fmeaRowMsg.textContent = '';
  updateFmeaRpn();
}

function editFmeaRow(id) {
  const row = state.fmeaRows.find((item) => item.id === id);
  if (!row) return;
  state.fmeaEditingRow = id;
  els.fmeaRowFormTitle.textContent = t('admin.fmea.rowEditTitle', adminLang);
  els.fmeaRowSave.textContent = t('admin.fmea.rowUpdate', adminLang);
  els.fmeaRowStep.value = String(row.stepNo || 0);
  els.fmeaRowProcess.value = row.processStep || '';
  els.fmeaRowMode.value = row.failureMode || '';
  els.fmeaRowEffect.value = row.effect || '';
  els.fmeaRowCause.value = row.cause || '';
  els.fmeaRowS.value = String(row.severity || '');
  els.fmeaRowO.value = String(row.occurrence || '');
  els.fmeaRowD.value = String(row.detection || '');
  els.fmeaRowControl.value = row.existingControl || '';
  els.fmeaRowAction.value = row.recommendedAction || '';
  fillFmeaStaff(els.fmeaRowOwner, row.actionOwnerId || '');
  els.fmeaRowDue.value = row.actionDue ? isoDay(row.actionDue) : '';
  els.fmeaRowStatus.value = row.actionStatus || 'open';
  els.fmeaRowMsg.className = 'msg';
  els.fmeaRowMsg.textContent = '';
  updateFmeaRpn();
  els.fmeaRowForm.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function saveFmeaRow() {
  const study = state.fmea;
  if (!study) return;
  els.fmeaRowSave.disabled = true;
  els.fmeaRowMsg.className = 'msg is-ok';
  els.fmeaRowMsg.textContent = t('admin.products.saving', adminLang);
  const path = state.fmeaEditingRow
    ? `/api/admin/fmea/${study.id}/rows/${state.fmeaEditingRow}`
    : `/api/admin/fmea/${study.id}/rows`;
  try {
    const data = await api(path, {
      method: 'POST',
      body: JSON.stringify({
        stepNo: Number(els.fmeaRowStep.value) || 0,
        processStep: els.fmeaRowProcess.value.trim(),
        failureMode: els.fmeaRowMode.value.trim(),
        effect: els.fmeaRowEffect.value.trim(),
        cause: els.fmeaRowCause.value.trim(),
        severity: Number(els.fmeaRowS.value) || 0,
        occurrence: Number(els.fmeaRowO.value) || 0,
        detection: Number(els.fmeaRowD.value) || 0,
        existingControl: els.fmeaRowControl.value.trim(),
        recommendedAction: els.fmeaRowAction.value.trim(),
        actionOwnerId: els.fmeaRowOwner.value,
        actionDue: els.fmeaRowDue.value,
        actionStatus: els.fmeaRowStatus.value
      })
    });
    state.fmea = data.study;
    state.fmeaRows = data.rows || [];
    state.fmeaLibrary = data.library || {};
    renderFmea(data);
    resetFmeaRowForm();
    toast(t('admin.fmea.rowSaved', adminLang));
    loadFmea();
  } catch (err) {
    els.fmeaRowMsg.className = 'msg is-bad';
    els.fmeaRowMsg.textContent = err.message;
  } finally {
    els.fmeaRowSave.disabled = false;
  }
}

async function deleteFmeaRow(id) {
  const study = state.fmea;
  if (!study) return;
  if (!confirm(t('admin.fmea.rowDeleteConfirm', adminLang))) return;
  try {
    const data = await api(`/api/admin/fmea/${study.id}/rows/${id}/delete`, {
      method: 'POST',
      body: JSON.stringify({})
    });
    state.fmea = data.study;
    state.fmeaRows = data.rows || [];
    state.fmeaLibrary = data.library || {};
    renderFmea(data);
    resetFmeaRowForm();
    toast(t('admin.fmea.rowDeleted', adminLang));
    loadFmea();
  } catch (err) {
    toast(err.message);
  }
}

async function saveFmeaHeader() {
  const study = state.fmea;
  if (!study) return;
  els.fmeaHeaderSave.disabled = true;
  try {
    const data = await api(`/api/admin/fmea/${study.id}/header`, {
      method: 'POST',
      body: JSON.stringify({
        title: els.fmeaStudyTitle.value.trim(),
        process: els.fmeaProcess.value.trim(),
        department: els.fmeaDepartment.value.trim(),
        ownerId: els.fmeaOwner.value,
        note: els.fmeaNote.value.trim()
      })
    });
    state.fmea = data.study;
    state.fmeaRows = data.rows || [];
    state.fmeaLibrary = data.library || {};
    renderFmea(data);
    toast(t('admin.fmea.headerSaved', adminLang));
    loadFmea();
  } catch (err) {
    toast(err.message);
  } finally {
    els.fmeaHeaderSave.disabled = state.fmea?.status !== 'draft';
  }
}

async function fmeaAction(action, confirmKey, toastKey) {
  const study = state.fmea;
  if (!study) return;
  if (confirmKey && !confirm(t(confirmKey, adminLang, { revision: (study.revision || 0) + 1 }))) {
    return;
  }
  try {
    const data = await api(`/api/admin/fmea/${study.id}/${action}`, {
      method: 'POST',
      body: JSON.stringify({})
    });
    if (action === 'delete') {
      els.fmeaSheet.close();
      state.fmea = null;
      state.fmeaRows = [];
      toast(t('admin.fmea.deleted', adminLang));
      await loadFmea();
      return;
    }
    state.fmea = data.study;
    state.fmeaRows = data.rows || [];
    state.fmeaLibrary = data.library || {};
    renderFmea(data);
    resetFmeaRowForm();
    if (toastKey) toast(t(toastKey, adminLang, { revision: data.revision }));
    loadFmea();
  } catch (err) {
    toast(err.message);
  }
}

async function openFmeaForm() {
  try {
    await ensureFmeaStaff();
  } catch (err) {
    toast(err.message);
    return;
  }
  els.fmeaFormTitle.value = '';
  els.fmeaFormProcess.value = '';
  renderFmeaDepartments(els.fmeaFormDepartment);
  fillFmeaStaff(els.fmeaFormOwner);
  els.fmeaFormNote.value = '';
  els.fmeaFormMsg.className = 'msg';
  els.fmeaFormMsg.textContent = '';
  els.fmeaFormSave.disabled = false;
  if (!els.fmeaForm.open) els.fmeaForm.showModal();
  setTimeout(() => els.fmeaFormTitle.focus(), 60);
}

async function saveFmeaForm() {
  els.fmeaFormSave.disabled = true;
  els.fmeaFormMsg.className = 'msg is-ok';
  els.fmeaFormMsg.textContent = t('admin.products.saving', adminLang);
  try {
    const data = await api('/api/admin/fmea', {
      method: 'POST',
      body: JSON.stringify({
        title: els.fmeaFormTitle.value.trim(),
        process: els.fmeaFormProcess.value.trim(),
        department: els.fmeaFormDepartment.value.trim(),
        ownerId: els.fmeaFormOwner.value,
        note: els.fmeaFormNote.value.trim()
      })
    });
    els.fmeaForm.close();
    toast(t('admin.fmea.created', adminLang));
    await loadFmea();
    await openFmea(data.id);
  } catch (err) {
    els.fmeaFormMsg.className = 'msg is-bad';
    els.fmeaFormMsg.textContent = err.message;
  } finally {
    els.fmeaFormSave.disabled = false;
  }
}

async function downloadFmeaCsv() {
  try {
    const res = await fetch(
      `/api/admin/fmea.csv?lang=${encodeURIComponent(adminLang)}`,
      { credentials: 'same-origin', headers: deviceHeader() }
    );
    if (!res.ok) {
      throw new Error(
        t(res.status === 401 ? 'admin.err.session' : 'admin.err.server', adminLang)
      );
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `profesor-fmea-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  } catch (err) {
    toast(err.message);
  }
}

/* ---------------- yetkinlik matrisi ---------------- */

const COMP_CATEGORIES = ['technical', 'personal'];
const COMP_LEVELS = [1, 2, 3, 4, 5];
const COMP_CELL_GLYPH = {
  valid: '✓',
  expiring: '!',
  assigned: '•',
  overdue: '!',
  expired: '✗',
  missing: '—'
};

function compStateChip(name) {
  return `<span class="comp-chip comp-chip--${esc(name)}">${esc(
    t(`comp.state.${name}`, adminLang)
  )}</span>`;
}

function compCategoryLabel(category) {
  return t(`cert.cat.${category === 'personal' ? 'personal' : 'technical'}`, adminLang);
}

function compTitleById(id, pool) {
  const comp = (pool || []).find((item) => item.id === id);
  return comp ? comp.title : id;
}

async function loadCompetency() {
  if (state.mode === 'unit') return;
  els.compMsg.className = 'msg';
  els.compMsg.textContent = '';
  try {
    const query = state.compUnit ? `?unit=${encodeURIComponent(state.compUnit)}` : '';
    state.competency = await api(`/api/admin/competency${query}`);
    state.competencyLoaded = true;
    fillCompUnitFilters();
    renderCompetency();
  } catch (err) {
    els.compMsg.className = 'msg is-bad';
    els.compMsg.textContent = err.message;
  }
}

function fillCompUnitFilters() {
  const data = state.competency;
  if (!data) return;
  const units = data.units || [];
  const filter = els.compUnitFilter;
  filter.innerHTML =
    `<option value="">${esc(t('admin.comp.allUnits', adminLang))}</option>` +
    units
      .map((unit) => `<option value="${esc(unit.key)}">${esc(unit.label)}</option>`)
      .join('');
  if (state.compUnit && !units.some((unit) => unit.key === state.compUnit)) {
    state.compUnit = '';
  }
  filter.value = state.compUnit;
  const req = els.compReqUnit;
  const keep = state.compReqUnit;
  req.innerHTML = units
    .map((unit) => `<option value="${esc(unit.key)}">${esc(unit.label)}</option>`)
    .join('');
  state.compReqUnit = units.some((unit) => unit.key === keep)
    ? keep
    : units[0]?.key || '';
  req.value = state.compReqUnit;
}

function renderCompetency() {
  const data = state.competency;
  if (!data) return;
  renderCompStats();
  renderCompMatrix();
  renderCompGaps();
  renderCompDefs();
  renderCompRequirements();
  renderCompCerts();
}

function renderCompStats() {
  const stats = state.competency?.matrix?.stats || {};
  els.compStatStaff.textContent = String(stats.staff || 0);
  els.compStatValid.textContent = String(stats.valid || 0);
  els.compStatMissing.textContent = String((stats.missing || 0) + (stats.expired || 0));
  els.compStatOverdue.textContent = String(stats.overdue || 0);
  const gaps = (state.competency?.matrix?.gaps || []).length;
  els.compGapCount.textContent = String(gaps);
  els.compGapCount.classList.toggle('is-hot', gaps > 0);
}

function compMatrixTable(matrix, { withUnit = true, scope = 'admin' } = {}) {
  const staff = matrix?.staff || [];
  const comps = matrix?.competencies || [];
  if (!staff.length || !comps.length) return '';
  const head = [
    `<th>${esc(t('admin.comp.col.staff', adminLang))}</th>`,
    withUnit ? `<th>${esc(t('admin.comp.col.unit', adminLang))}</th>` : '',
    `<th>${esc(t('admin.comp.col.gaps', adminLang))}</th>`,
    ...comps.map(
      (comp) =>
        `<th class="comp-matrix__comp" title="${esc(
          `${compCategoryLabel(comp.category)} · ${t('cert.levelValue', adminLang, { level: comp.level })}`
        )}">${esc(comp.title)}</th>`
    )
  ].join('');
  const rows = staff
    .map((person) => {
      let gaps = 0;
      const cells = comps
        .map((comp) => {
          const cell = person.items?.[comp.id];
          if (!cell) return '<td class="comp-matrix__cell">—</td>';
          if (['missing', 'expired', 'overdue', 'expiring'].includes(cell.state)) gaps += 1;
          return `<td class="comp-matrix__cell"><button class="cell-dot cell-dot--${esc(
            cell.state
          )}" type="button" title="${esc(t(`comp.state.${cell.state}`, adminLang))}" data-comp-cell="${esc(
            person.id
          )}:${esc(comp.id)}">${esc(COMP_CELL_GLYPH[cell.state] || '—')}</button></td>`;
        })
        .join('');
      return `<tr>
        <td><strong>${esc(person.name)}</strong></td>
        ${withUnit ? `<td>${esc(person.department || '—')}</td>` : ''}
        <td>${gaps ? `<span class="overdue-chip">${gaps}</span>` : '0'}</td>
        ${cells}
      </tr>`;
    })
    .join('');
  return `<table class="comp-matrix comp-matrix--${esc(scope)}"><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table>`;
}

function renderCompMatrix() {
  const matrix = state.competency?.matrix;
  const html = compMatrixTable(matrix);
  els.compMatrixWrap.innerHTML = html;
  els.compMatrixEmpty.hidden = Boolean(html);
}

function compGapListHtml(gaps, pool) {
  if (!gaps?.length) return '';
  return gaps
    .map((gap) => {
      const line = (ids, kind) =>
        ids?.length
          ? `<div class="comp-gap__line"><span class="comp-chip comp-chip--${kind}">${esc(
              t(`comp.state.${kind}`, adminLang)
            )}</span><span>${ids
              .map((id) => esc(compTitleById(id, pool)))
              .join(' · ')}</span></div>`
          : '';
      return `<article class="comp-gap">
        <div class="comp-gap__head">
          <strong>${esc(gap.name)}</strong>
          <small>${esc(gap.department || '—')}</small>
        </div>
        ${line(gap.missing, 'missing')}
        ${line(gap.overdue, 'overdue')}
        ${line(gap.expiring, 'expiring')}
      </article>`;
    })
    .join('');
}

function renderCompGaps() {
  const matrix = state.competency?.matrix;
  const html = compGapListHtml(matrix?.gaps, matrix?.competencies);
  els.compGapList.innerHTML = html;
  els.compGapEmpty.hidden = Boolean(html);
}

function renderCompDefs() {
  const defs = state.competency?.definitions || [];
  els.compDefsBody.innerHTML = defs
    .map(
      (comp) => `<tr>
        <td>${esc(comp.code || '—')}</td>
        <td><strong>${esc(comp.title)}</strong></td>
        <td>${esc(compCategoryLabel(comp.category))}</td>
        <td>${comp.level}</td>
        <td>${comp.validityMonths}</td>
        <td>${esc(comp.moduleTitle || t('admin.comp.form.moduleNone', adminLang))}</td>
        <td>${comp.certificate ? '✓' : '—'}</td>
        <td><button class="btn btn--ghost btn--sm" type="button" data-comp-edit="${esc(
          comp.id
        )}">${esc(t('admin.train.edit', adminLang))}</button></td>
      </tr>`
    )
    .join('');
  els.compDefsEmpty.hidden = defs.length > 0;
}

function renderCompRequirements() {
  const data = state.competency;
  if (!data) return;
  const defs = data.definitions || [];
  const required = data.requirements?.[state.compReqUnit] || [];
  els.compReqList.innerHTML = defs
    .map(
      (comp) => `<label class="comp-req">
        <input type="checkbox" value="${esc(comp.id)}"${
          required.includes(comp.id) ? ' checked' : ''
        } />
        <span class="comp-req__title">${esc(comp.title)}</span>
        <small>${esc(compCategoryLabel(comp.category))} · ${t('cert.levelValue', adminLang, {
          level: comp.level
        })} · ${comp.validityMonths}</small>
      </label>`
    )
    .join('');
  els.compReqEmpty.hidden = defs.length > 0;
}

function certRows(certs, { scope = 'admin' } = {}) {
  return (certs || [])
    .map(
      (cert) => `<tr>
        <td><code>${esc(cert.serial)}</code></td>
        <td><strong>${esc(cert.staffName)}</strong></td>
        <td>${esc(cert.title)}</td>
        <td>${esc(fmtDate(cert.issuedAt))}</td>
        <td>${esc(fmtDate(cert.expiresAt))}</td>
        <td>${
          cert.printedAt
            ? `<span class="chip chip--ok">${esc(t('admin.comp.printed', adminLang))}</span>`
            : `<span class="chip">${esc(t('admin.comp.notPrinted', adminLang))}</span>`
        }</td>
        <td><div class="status-stack">
          <button class="btn btn--ghost btn--sm" type="button" data-cert-open="${cert.id}" data-cert-scope="${esc(
            scope
          )}">${esc(t('admin.comp.print', adminLang))}</button>
        </div></td>
      </tr>`
    )
    .join('');
}

function renderCompCerts() {
  const certs = state.competency?.certificates || [];
  els.compCertsBody.innerHTML = certRows(certs);
  els.compCertsEmpty.hidden = certs.length > 0;
}

function newCompetency() {
  openCompEditor(null);
}

function openCompEditor(id) {
  const data = state.competency;
  const comp = id ? (data?.definitions || []).find((item) => item.id === id) : null;
  els.compFormPanel.hidden = false;
  els.compFormTitle.textContent = t(
    comp ? 'admin.comp.form.editTitle' : 'admin.comp.form.newTitle',
    adminLang
  );
  els.compId.value = comp?.id || '';
  els.compCode.value = comp?.code || '';
  els.compTitle.value = comp?.title || '';
  els.compCategory.innerHTML = COMP_CATEGORIES.map(
    (key) => `<option value="${key}">${esc(t(`cert.cat.${key}`, adminLang))}</option>`
  ).join('');
  els.compCategory.value = comp?.category || 'technical';
  els.compLevel.innerHTML = COMP_LEVELS.map(
    (level) => `<option value="${level}">${level}</option>`
  ).join('');
  els.compLevel.value = String(comp?.level || 1);
  els.compValidity.value = String(comp?.validityMonths || 12);
  const modules = data?.modules || [];
  els.compModule.innerHTML =
    `<option value="">${esc(t('admin.comp.form.moduleNone', adminLang))}</option>` +
    modules
      .map(
        (mod) =>
          `<option value="${esc(mod.id)}">${esc(`${mod.title} · v${mod.version}`)}</option>`
      )
      .join('');
  els.compModule.value = comp?.moduleUid || '';
  els.compCertificate.checked = Boolean(comp?.certificate);
  els.compDesc.value = comp?.description || '';
  els.compFormMsg.textContent = '';
  els.compFormMsg.className = 'msg';
  els.compArchive.hidden = !comp;
  els.compFormPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  els.compTitle.focus({ preventScroll: true });
}

async function saveCompetency(event) {
  event.preventDefault();
  const title = els.compTitle.value.trim();
  if (title.length < 2) {
    els.compFormMsg.className = 'msg is-bad';
    els.compFormMsg.textContent = t('admin.comp.form.title', adminLang);
    els.compTitle.focus();
    return;
  }
  const payload = {
    id: els.compId.value || '',
    code: els.compCode.value.trim(),
    title,
    category: els.compCategory.value,
    level: Number(els.compLevel.value) || 1,
    validityMonths: Number(els.compValidity.value) || 12,
    moduleUid: els.compModule.value,
    certificate: els.compCertificate.checked,
    description: els.compDesc.value.trim()
  };
  try {
    await api('/api/admin/competency', { method: 'POST', body: JSON.stringify(payload) });
    toast(t('admin.comp.saved', adminLang));
    els.compFormPanel.hidden = true;
    await loadCompetency();
  } catch (err) {
    els.compFormMsg.className = 'msg is-bad';
    els.compFormMsg.textContent = err.message;
  }
}

async function archiveCompetency() {
  const id = els.compId.value;
  if (!id) return;
  if (!window.confirm(t('admin.comp.form.archiveConfirm', adminLang))) return;
  try {
    await api(`/api/admin/competency/${encodeURIComponent(id)}`, { method: 'DELETE' });
    toast(t('admin.comp.archiveDone', adminLang));
    els.compFormPanel.hidden = true;
    await loadCompetency();
  } catch (err) {
    els.compFormMsg.className = 'msg is-bad';
    els.compFormMsg.textContent = err.message;
  }
}

async function saveCompRequirements() {
  if (!state.compReqUnit) {
    els.compMsg.className = 'msg is-bad';
    els.compMsg.textContent = t('admin.comp.req.unit', adminLang);
    return;
  }
  const ids = $$('#compReqList input[type="checkbox"]')
    .filter((box) => box.checked)
    .map((box) => box.value);
  try {
    await api('/api/admin/competency/requirements', {
      method: 'POST',
      body: JSON.stringify({ unit: state.compReqUnit, competencyIds: ids })
    });
    toast(t('admin.comp.reqSaved', adminLang));
    await loadCompetency();
  } catch (err) {
    els.compMsg.className = 'msg is-bad';
    els.compMsg.textContent = err.message;
  }
}

function openCompCell(staffId, compId, scope) {
  const matrix = scope === 'unit' ? state.unitComp?.matrix : state.competency?.matrix;
  const person = (matrix?.staff || []).find((row) => row.id === staffId);
  const pool =
    scope === 'unit' ? state.unitComp?.definitions : state.competency?.definitions;
  const comp = (pool || []).find((row) => row.id === compId) ||
    (matrix?.competencies || []).find((row) => row.id === compId);
  const cell = person?.items?.[compId];
  if (!person || !comp || !cell) return;
  state.compCell = { staffId, compId, scope, person, comp, cell };
  els.compCellTitle.textContent = comp.title;
  els.compCellSub.textContent = `${person.name} · ${person.department || '—'}`;
  els.compCellMeta.innerHTML = [
    compStateChip(cell.state),
    compCategoryLabel(comp.category),
    t('cert.levelValue', adminLang, { level: comp.level }),
    cell.expiresAt
      ? t('app.comp.validUntil', adminLang, { date: fmtDate(cell.expiresAt) })
      : cell.dueAt
        ? t('app.comp.dueOn', adminLang, { date: fmtDate(cell.dueAt) })
        : cell.completedAt
          ? t('app.comp.doneOn', adminLang, { date: fmtDate(cell.completedAt) })
          : ''
  ]
    .filter(Boolean)
    .join('');
  els.compCellDate.value = new Date().toISOString().slice(0, 10);
  els.compCellMsg.textContent = '';
  els.compCellMsg.className = 'form-note';
  const canRecord =
    cell.state !== 'valid' &&
    (scope === 'admin' || (cell.manualAllowed && !comp.assignable));
  els.compCellSave.hidden = !canRecord;
  els.compCellCert.hidden = !cell.certificateId;
  els.compCell.showModal();
}

async function completeCompCell() {
  const target = state.compCell;
  if (!target) return;
  const date = els.compCellDate.value;
  const path =
    target.scope === 'unit'
      ? '/api/unit/competency/complete'
      : '/api/admin/competency/complete';
  els.compCellSave.disabled = true;
  try {
    const res = await api(path, {
      method: 'POST',
      body: JSON.stringify({
        staffId: target.staffId,
        competencyId: target.compId,
        completedDate: date
      })
    });
    toast(t('admin.comp.completed', adminLang));
    els.compCell.close();
    state.compCell = null;
    if (target.scope === 'unit') {
      await loadUnitCompetency();
    } else {
      await loadCompetency();
    }
    if (res?.certificate) openAdminCert(res.certificate, target.scope);
  } catch (err) {
    els.compCellMsg.className = 'form-note is-bad';
    els.compCellMsg.textContent = err.message;
  } finally {
    els.compCellSave.disabled = false;
  }
}

function openAdminCert(cert, scope = 'admin') {
  if (!cert) return;
  state.adminCert = { ...cert, scope };
  renderCertificate(els.adminCertView, cert, adminLang);
  els.adminCertMeta.textContent = `${cert.serial} · ${fmtDate(cert.issuedAt)} · ${cert.staffName}`;
  els.adminCertMsg.textContent = '';
  els.adminCertMsg.className = 'form-note';
  if (typeof els.compCell?.close === 'function' && els.compCell.open) els.compCell.close();
  els.adminCert.showModal();
}

async function printAdminCert() {
  const cert = state.adminCert;
  if (!cert) return;
  printCertificate(cert, adminLang);
  const path =
    cert.scope === 'unit'
      ? `/api/unit/certificate/${cert.id}/printed`
      : `/api/admin/certificate/${cert.id}/printed`;
  try {
    await api(path, { method: 'POST', body: '{}' });
    cert.printedAt = Math.floor(Date.now() / 1000);
    const list =
      cert.scope === 'unit' ? state.unitComp?.certificates : state.competency?.certificates;
    const source = (list || []).find((row) => row.id === cert.id);
    if (source) source.printedAt = cert.printedAt;
    const programCert = (state.certProg?.certificates || []).find(
      (row) => row.id === cert.id
    );
    if (programCert) programCert.printedAt = cert.printedAt;
    toast(t('admin.comp.printedMarked', adminLang));
    if (state.competencyLoaded) renderCompCerts();
    if (state.unitCompLoaded) renderUnitCompetency();
    if (state.certProgLoaded) renderCertProgCerts();
  } catch (err) {
    els.adminCertMsg.className = 'form-note is-bad';
    els.adminCertMsg.textContent = err.message;
  }
}

async function loadUnitCompetency() {
  if (state.mode !== 'unit') return;
  state.unitCompError = false;
  try {
    state.unitComp = await api('/api/unit/competency');
    state.unitCompLoaded = true;
    state.unitCompError = false;
    renderUnitCompetency();
    if (state.unitPerson) renderUnitStaffDetail();
  } catch (err) {
    state.unitCompError = true;
    els.unitMsg.className = 'msg is-bad';
    els.unitMsg.textContent = err.message;
    if (state.unitPerson) renderUnitStaffDetail();
  }
}

function renderUnitCompetency() {
  const data = state.unitComp;
  if (!data) return;
  const html = compMatrixTable(data.matrix, { withUnit: false, scope: 'unit' });
  els.unitCompMatrix.innerHTML = html;
  els.unitCompEmpty.hidden = Boolean(html);
  const gapHtml = compGapListHtml(data.matrix?.gaps, data.definitions);
  els.unitCompGaps.innerHTML = gapHtml;
  els.unitCompGapEmpty.hidden = Boolean(gapHtml);
  const certs = data.certificates || [];
  els.unitCompCerts.innerHTML = certRows(certs, { scope: 'unit' });
  els.unitCompCertsEmpty.hidden = certs.length > 0;
}

function bindCompetency() {
  els.compUnitFilter.addEventListener('change', () => {
    state.compUnit = els.compUnitFilter.value;
    loadCompetency();
  });
  els.compNew.addEventListener('click', newCompetency);
  els.compForm.addEventListener('submit', saveCompetency);
  els.compArchive.addEventListener('click', archiveCompetency);
  els.compReqUnit.addEventListener('change', () => {
    state.compReqUnit = els.compReqUnit.value;
    renderCompRequirements();
  });
  els.compReqSave.addEventListener('click', saveCompRequirements);
  els.compDefsBody.addEventListener('click', (event) => {
    const edit = event.target.closest('[data-comp-edit]');
    if (edit) openCompEditor(edit.dataset.compEdit);
  });
  const handleCell = (event) => {
    const btn = event.target.closest('[data-comp-cell]');
    if (!btn) return;
    const [staffId, compId] = btn.dataset.compCell.split(':');
    openCompCell(staffId, compId, btn.closest('#unitCompMatrix') ? 'unit' : 'admin');
  };
  els.compMatrixWrap.addEventListener('click', handleCell);
  els.unitCompMatrix.addEventListener('click', handleCell);
  const handleCert = (event) => {
    const btn = event.target.closest('[data-cert-open]');
    if (!btn) return;
    const scope = btn.dataset.certScope === 'unit' ? 'unit' : 'admin';
    const list =
      scope === 'unit' ? state.unitComp?.certificates || [] : state.competency?.certificates || [];
    const cert = list.find((row) => row.id === Number(btn.dataset.certOpen));
    if (cert) openAdminCert(cert, scope);
  };
  els.compCertsBody.addEventListener('click', handleCert);
  els.unitCompCerts.addEventListener('click', handleCert);
  els.compCellClose.addEventListener('click', () => els.compCell.close());
  els.compCellCancel.addEventListener('click', () => els.compCell.close());
  els.compCellSave.addEventListener('click', completeCompCell);
  els.compCellCert.addEventListener('click', () => {
    const target = state.compCell;
    if (!target?.cell?.certificateId) return;
    const scope = target.scope;
    const list =
      scope === 'unit' ? state.unitComp?.certificates || [] : state.competency?.certificates || [];
    const cert = list.find((row) => row.id === target.cell.certificateId);
    if (cert) openAdminCert(cert, scope);
  });
  els.adminCertClose.addEventListener('click', () => els.adminCert.close());
  els.adminCertDone.addEventListener('click', () => els.adminCert.close());
  els.adminCertPrint.addEventListener('click', printAdminCert);
  els.adminCert.addEventListener('close', () => {
    state.adminCert = null;
  });
}

/* ---------------- sertifika programı (yetkinliklerden bağımsız) ---------------- */

const CERT_PROG_CATEGORIES_FALLBACK = ['product', 'quality', 'personal', 'other'];

function certProgCategoryLabel(key) {
  const safe = CERT_PROG_CATEGORIES_FALLBACK.includes(key) ? key : 'other';
  return t(`cert.cat.${safe}`, adminLang);
}

function certProgTrackById(id) {
  return (state.certProg?.tracks || []).find((row) => row.id === id) || null;
}

async function loadCertProgram() {
  if (state.mode === 'unit') return;
  els.cpMsg.className = 'msg';
  els.cpMsg.textContent = '';
  try {
    state.certProg = await api('/api/admin/certificate-program');
    state.certProgLoaded = true;
    renderCertProg();
  } catch (err) {
    els.cpMsg.className = 'msg is-bad';
    els.cpMsg.textContent = err.message;
  }
}

function renderCertProg() {
  const data = state.certProg;
  if (!data) return;
  const stats = data.stats || {};
  els.cpStatActive.textContent = String(stats.tracks || 0);
  els.cpStatReady.textContent = String(stats.ready || 0);
  els.cpStatEnrolled.textContent = String(stats.enrolled || 0);
  els.cpStatCompleted.textContent = String(stats.certificates || 0);
  renderCertProgTracks();
  renderCertProgParticipants();
  renderCertProgCerts();
  if (state.cpTrack) renderCertProgQuestions();
}

function renderCertProgTracks() {
  const tracks = state.certProg?.tracks || [];
  const minBank = state.certProg?.minBank || 20;
  els.cpTrackBody.innerHTML = tracks
    .map((track) => {
      const status = !track.active
        ? `<span class="status-pill status-pill--blocked">${esc(
            t('admin.certprog.status.archived', adminLang)
          )}</span>`
        : track.ready
          ? `<span class="status-pill status-pill--active">${esc(
              t('admin.certprog.status.published', adminLang)
            )}</span>`
          : `<span class="status-pill status-pill--pending">${esc(
              t('admin.certprog.status.draft', adminLang)
            )}</span>`;
      const actions = [
        `<button class="btn btn--ghost btn--sm" type="button" data-cp-questions="${esc(
          track.id
        )}">${esc(t('admin.certprog.questions.open', adminLang))}</button>`,
        `<button class="btn btn--ghost btn--sm" type="button" data-cp-edit="${esc(
          track.id
        )}">${esc(t('admin.train.edit', adminLang))}</button>`,
        track.active
          ? `<button class="btn btn--danger btn--sm" type="button" data-cp-archive="${esc(
              track.id
            )}">${esc(t('admin.certprog.archive', adminLang))}</button>`
          : `<button class="btn btn--ghost btn--sm" type="button" data-cp-restore="${esc(
              track.id
            )}">${esc(t('admin.certprog.restore', adminLang))}</button>`
      ].join('');
      return `<tr>
        <td><strong>${esc(track.title)}</strong>${
          track.description ? `<br><small>${esc(track.description)}</small>` : ''
        }</td>
        <td>${esc(certProgCategoryLabel(track.category))}</td>
        <td>${esc(track.moduleTitle || '—')}${
          track.moduleVersion ? ` <small>v${track.moduleVersion}</small>` : ''
        }</td>
        <td>${track.questionCount} / ${minBank}</td>
        <td>${status}</td>
        <td>${track.enrolled} / ${track.completed}</td>
        <td><div class="status-stack">${actions}</div></td>
      </tr>`;
    })
    .join('');
  els.cpTrackEmpty.hidden = tracks.length > 0;
}

function renderCertProgParticipants() {
  const rows = state.certProg?.participants || [];
  const tracks = state.certProg?.tracks || [];
  els.cpParticipantBody.innerHTML = rows
    .map((row) => {
      const track = tracks.find((item) => item.id === row.trackId);
      const done = row.status === 'completed';
      const stamp = done ? row.completedAt : row.enrolledAt;
      return `<tr>
        <td><strong>${esc(row.staffName)}</strong></td>
        <td>${esc(track?.title || row.trackId)}</td>
        <td>${esc(row.department || '—')}</td>
        <td>${
          done
            ? `<span class="chip chip--ok">${esc(
                t('admin.certprog.participants.completed', adminLang)
              )}</span>`
            : `<span class="chip">${esc(
                t('admin.certprog.participants.active', adminLang)
              )}</span>`
        }</td>
        <td>${row.score ? row.score : '—'}</td>
        <td>${esc(stamp ? fmtDate(stamp) : '—')}</td>
      </tr>`;
    })
    .join('');
  els.cpParticipantEmpty.hidden = rows.length > 0;
}

function renderCertProgCerts() {
  const certs = state.certProg?.certificates || [];
  els.cpCertBody.innerHTML = certs
    .map(
      (cert) => `<tr>
        <td><code>${esc(cert.serial)}</code></td>
        <td><strong>${esc(cert.staffName)}</strong></td>
        <td>${esc(cert.title)}</td>
        <td>${esc(fmtDate(cert.issuedAt))}</td>
        <td>${
          cert.printedAt
            ? `<span class="chip chip--ok">${esc(t('admin.comp.printed', adminLang))}</span>`
            : `<span class="chip">${esc(t('admin.comp.notPrinted', adminLang))}</span>`
        }</td>
        <td><button class="btn btn--ghost btn--sm" type="button" data-cp-cert="${
          cert.id
        }">${esc(t('admin.comp.print', adminLang))}</button></td>
      </tr>`
    )
    .join('');
  els.cpCertEmpty.hidden = certs.length > 0;
}

function openCertProgEditor(id, { scroll = true, focus = true } = {}) {
  const data = state.certProg;
  const track = id ? certProgTrackById(id) : null;
  state.cpCurrent = track;
  els.cpFormPanel.hidden = false;
  els.cpFormTitle.textContent = t(
    track ? 'admin.certprog.form.editTitle' : 'admin.certprog.form.newTitle',
    adminLang
  );
  els.cpId.value = track?.id || '';
  els.cpTitle.value = track?.title || '';
  const categories = data?.categories?.length
    ? data.categories
    : CERT_PROG_CATEGORIES_FALLBACK;
  els.cpCategory.innerHTML = categories
    .map((key) => `<option value="${esc(key)}">${esc(certProgCategoryLabel(key))}</option>`)
    .join('');
  els.cpCategory.value = track?.category || 'product';
  const modules = data?.modules || [];
  els.cpModule.innerHTML =
    `<option value="">${esc(t('admin.certprog.form.moduleNone', adminLang))}</option>` +
    modules
      .map(
        (mod) =>
          `<option value="${esc(mod.id)}">${esc(
            `${mod.title} · v${mod.version}${mod.published ? ' ✓' : ''}`
          )}</option>`
      )
      .join('');
  els.cpModule.value = track?.moduleUid || '';
  els.cpDesc.value = track?.description || '';
  els.cpFormMsg.textContent = '';
  els.cpFormMsg.className = 'msg';
  if (scroll) els.cpFormPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  if (focus) els.cpTitle.focus({ preventScroll: true });
}

async function saveCertProgram(event) {
  event.preventDefault();
  const title = els.cpTitle.value.trim();
  if (title.length < 2) {
    els.cpFormMsg.className = 'msg is-bad';
    els.cpFormMsg.textContent = t('admin.certprog.form.title', adminLang);
    els.cpTitle.focus();
    return;
  }
  const payload = {
    id: els.cpId.value || '',
    title,
    category: els.cpCategory.value,
    moduleUid: els.cpModule.value,
    description: els.cpDesc.value.trim()
  };
  try {
    await api('/api/admin/certificate-program', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    toast(t('admin.certprog.saved', adminLang));
    els.cpFormPanel.hidden = true;
    await loadCertProgram();
  } catch (err) {
    els.cpFormMsg.className = 'msg is-bad';
    els.cpFormMsg.textContent = err.message;
  }
}

async function setCertProgActive(id, active) {
  const track = certProgTrackById(id);
  if (!track) return;
  if (!active && !window.confirm(t('admin.certprog.archiveConfirm', adminLang))) return;
  try {
    await api('/api/admin/certificate-program', {
      method: 'POST',
      body: JSON.stringify({ action: active ? 'restore' : 'archive', id })
    });
    toast(t(active ? 'admin.certprog.restored' : 'admin.certprog.archived', adminLang));
    await loadCertProgram();
  } catch (err) {
    els.cpMsg.className = 'msg is-bad';
    els.cpMsg.textContent = err.message;
  }
}

async function openCertProgQuestions(trackId) {
  const track = certProgTrackById(trackId);
  if (!track?.moduleUid) {
    els.cpQMsg.className = 'msg is-bad';
    els.cpQMsg.textContent = t('admin.certprog.questions.noModule', adminLang);
    return;
  }
  try {
    const data = await api(
      `/api/admin/training-modules/${encodeURIComponent(track.moduleUid)}`
    );
    state.cpModule = data.module;
    state.cpTrack = track;
    els.cpQuestionsPanel.hidden = false;
    renderCertProgQuestions();
    els.cpQuestionsPanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch (err) {
    toast(err.message);
  }
}

function renderCertProgQuestions() {
  const module = state.cpModule;
  if (!module) return;
  const questions = module.questions || [];
  const minBank = state.certProg?.minBank || 20;
  els.cpQuestionsTitle.textContent = `${module.title} · v${module.version}`;
  els.cpQuestionsMeta.textContent = t('admin.certprog.questions.meta', adminLang, {
    count: questions.length,
    min: minBank,
    size: state.certProg?.examSize || 10,
    pass: state.certProg?.passScore || 80
  });
  els.cpQuestionList.innerHTML = questions
    .map(
      (question, index) => `<li class="cp-question">
        <div class="cp-question__head">
          <span class="cp-question__num">${index + 1}</span>
          <span class="cp-question__text">${esc(question.question)}</span>
        </div>
        <ol class="cp-question__options">${(question.options || [])
          .map(
            (option, optIndex) =>
              `<li class="cp-question__option${
                optIndex === question.correctIndex ? ' is-correct' : ''
              }">${esc(option)}</li>`
          )
          .join('')}</ol>
        ${
          question.explanation
            ? `<p class="cp-question__why">${esc(question.explanation)}</p>`
            : ''
        }
      </li>`
    )
    .join('');
  els.cpQuestionEmpty.hidden = questions.length > 0;
  const published = Boolean(module.published);
  els.cpQPublish.disabled = published || questions.length < minBank;
  els.cpQPublish.textContent = t(
    published ? 'admin.certprog.questions.published' : 'admin.certprog.questions.publish',
    adminLang
  );
}

async function publishCertProgModule() {
  const module = state.cpModule;
  if (!module?.id || !state.cpTrack) return;
  const trackId = state.cpTrack.id;
  els.cpQPublish.disabled = true;
  try {
    await api(
      `/api/admin/training-modules/${encodeURIComponent(module.id)}/publish`,
      { method: 'POST', body: JSON.stringify({}) }
    );
    toast(t('admin.certprog.questions.publishedToast', adminLang));
    await loadCertProgram();
    await openCertProgQuestions(trackId);
  } catch (err) {
    els.cpQMsg.className = 'msg is-bad';
    els.cpQMsg.textContent = err.message;
    els.cpQPublish.disabled = false;
  }
}

function bindCertProgram() {
  els.cpNew.addEventListener('click', () => openCertProgEditor(null));
  els.cpForm.addEventListener('submit', saveCertProgram);
  els.cpFormClose.addEventListener('click', () => {
    els.cpFormPanel.hidden = true;
  });
  els.cpQClose.addEventListener('click', () => {
    els.cpQuestionsPanel.hidden = true;
    state.cpTrack = null;
    state.cpModule = null;
  });
  els.cpQPublish.addEventListener('click', publishCertProgModule);
  els.cpTrackBody.addEventListener('click', (event) => {
    const edit = event.target.closest('[data-cp-edit]');
    if (edit) {
      openCertProgEditor(edit.dataset.cpEdit);
      return;
    }
    const questions = event.target.closest('[data-cp-questions]');
    if (questions) {
      openCertProgQuestions(questions.dataset.cpQuestions);
      return;
    }
    const archive = event.target.closest('[data-cp-archive]');
    if (archive) {
      setCertProgActive(archive.dataset.cpArchive, false);
      return;
    }
    const restore = event.target.closest('[data-cp-restore]');
    if (restore) setCertProgActive(restore.dataset.cpRestore, true);
  });
  els.cpCertBody.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-cp-cert]');
    if (!btn) return;
    const cert = (state.certProg?.certificates || []).find(
      (row) => row.id === Number(btn.dataset.cpCert)
    );
    if (cert) openAdminCert(cert, 'admin');
  });
}

function watchNavBadges() {
  if (!els.adminTabs) return;
  const apply = () => {
    $$('#adminTabs .count').forEach((badge) => {
      const zero = Number(badge.textContent.trim()) === 0;
      if (badge.hidden !== zero) badge.hidden = zero;
    });
  };
  apply();
  if (typeof MutationObserver !== 'function') return;
  new MutationObserver(apply).observe(els.adminTabs, {
    subtree: true,
    childList: true,
    characterData: true
  });
}

function reportNavPreset(filter) {
  if (!filter) return '';
  if (filter.startsWith('nc')) return 'ncAll';
  if (filter.startsWith('near')) return 'nearAll';
  if (filter.startsWith('idea')) return 'ideaAll';
  return '';
}

const TRAINING_TABS = new Set(['trainings', 'content', 'training', 'certprog']);
const NAV_PARENT = { training: 'trainings', content: 'trainings', certprog: 'trainings' };

function markTrainingSubtab(name) {
  if (!els.trainingSubnav) return;
  const inWorkspace = TRAINING_TABS.has(name);
  els.trainingSubnav.hidden = !inWorkspace;
  if (!inWorkspace) return;
  $$('#trainingSubnav [data-subtab]').forEach((btn) => {
    btn.setAttribute('aria-selected', String(btn.dataset.subtab === name));
  });
}

function setNavGroupOpen(group, open) {
  if (!group) return;
  group.classList.toggle('is-open', open);
  group.querySelector('.nav-group__toggle')?.setAttribute('aria-expanded', String(open));
}

function syncNavGroups() {
  if (!els.adminTabs) return;
  $$('.nav-group', els.adminTabs).forEach((group) => {
    const hasTabs = $$('[data-tab]', group).some((btn) => !btn.hidden);
    group.classList.toggle('is-empty', !hasTabs);
    if (!hasTabs) setNavGroupOpen(group, false);
  });
  const active = els.adminTabs.querySelector('[data-tab].is-active');
  const activeGroup = active?.closest('.nav-group');
  if (activeGroup && !activeGroup.classList.contains('is-open')) {
    setNavGroupOpen(activeGroup, true);
  }
}

function markActiveNav(name) {
  const navName = NAV_PARENT[name] || name;
  const preset = navName === 'reports' ? reportNavPreset(state.reportsFilter) : null;
  $$('#adminTabs [data-tab]').forEach((btn) => {
    let active = btn.dataset.tab === navName;
    if (active && preset !== null && btn.dataset.reportPreset !== undefined) {
      active = btn.dataset.reportPreset === preset;
    }
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-selected', String(active));
  });
  syncNavGroups();
}

function openReportPreset(preset) {
  state.reportsFilter = preset || '';
  switchTab('reports');
  if (state.reports) {
    renderReports();
    if (preset) revealReportPanel();
  }
}

/* ---------------- kurumsal hafıza ---------------- */

function memorySourceLabel(source) {
  return t(
    source === 'nc' ? 'admin.memory.sourceNc' : 'admin.memory.sourceRmk',
    adminLang
  );
}

function memoryVerifiedSourceLabel(refType) {
  if (refType === 'capa') return t('admin.memory.verified.src.capa', adminLang);
  if (refType === 'near_miss') return t('admin.memory.verified.src.near', adminLang);
  if (refType === 'nonconformity') return t('admin.memory.verified.src.lesson', adminLang);
  return t('admin.memory.verified.src.fmea', adminLang);
}

function memoryFilteredPatterns() {
  const data = state.memory;
  if (!data) return [];
  const q = state.memoryQuery.trim().toLowerCase();
  return data.patterns.filter((item) => {
    if (state.memorySource && item.source !== state.memorySource) return false;
    if (state.memoryStat === 'repeats' && item.repeats < 2) return false;
    if (state.memoryStat === 'open' && item.openCount < 1) return false;
    if (state.memoryStat === 'verified' && item.verifiedCount < 1) return false;
    if (state.memoryStat === 'nc' && item.source !== 'nc') return false;
    if (state.memoryStat === 'rmk' && item.source !== 'rmk') return false;
    if (!q) return true;
    const haystack = [
      item.category,
      item.testType,
      item.lastRef,
      item.key,
      item.solution,
      ...(item.refs || []).map((ref) => `${ref.refNo} ${ref.title}`)
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

function memoryFilteredVerified() {
  const data = state.memory;
  if (!data) return [];
  const q = state.memoryQuery.trim().toLowerCase();
  return data.verified.filter((item) => {
    if (
      state.memorySource === 'nc' &&
      item.refType !== 'capa' &&
      item.refType !== 'nonconformity'
    )
      return false;
    if (state.memorySource === 'rmk' && item.refType !== 'near_miss') return false;
    if (!q) return true;
    return [item.refNo, item.title, item.summary, item.refType]
      .join(' ')
      .toLowerCase()
      .includes(q);
  });
}

function syncMemoryStats() {
  els.memoryStats
    ?.querySelectorAll('[data-memory-stat]')
    .forEach((btn) => {
      btn.setAttribute(
        'aria-pressed',
        btn.dataset.memoryStat === state.memoryStat ? 'true' : 'false'
      );
    });
}

function fillMemoryYears(years) {
  const list = Array.isArray(years) && years.length ? years : [new Date().getFullYear()];
  els.memoryYear.innerHTML =
    `<option value="">${esc(t('admin.memory.allYears', adminLang))}</option>` +
    list
      .map((year) => `<option value="${year}">${year}</option>`)
      .join('');
  els.memoryYear.value = state.memoryYear ? String(state.memoryYear) : '';
}

async function loadMemory() {
  els.memoryMsg.textContent = '';
  const year = state.memoryYear || '';
  try {
    const data = await api(
      `/api/admin/memory${year ? `?year=${encodeURIComponent(year)}` : ''}`
    );
    state.memory = data;
    state.memoryLoaded = true;
    fillMemoryYears(data.years);
    renderMemory();
  } catch (err) {
    els.memoryMsg.textContent = err.message;
  }
}

function renderMemory() {
  const data = state.memory;
  if (!data) return;
  const stats = data.stats || {};
  els.statMemPatterns.textContent = stats.patterns ?? 0;
  els.statMemRepeats.textContent = stats.repeats ?? 0;
  els.statMemOpen.textContent = stats.openRepeats ?? 0;
  els.statMemVerified.textContent = stats.verified ?? 0;
  els.statMemNc.textContent = stats.ncPatterns ?? 0;
  els.statMemRmk.textContent = stats.rmkPatterns ?? 0;
  if (els.memoryCount) els.memoryCount.textContent = stats.patterns ?? 0;
  syncMemoryStats();

  const yearQuery = state.memoryYear ? `?year=${state.memoryYear}` : '';
  els.memoryJson.href = `/api/admin/memory/export.json${yearQuery}`;
  els.memoryCsv.href = `/api/admin/memory/export.csv${yearQuery}`;

  const patterns = memoryFilteredPatterns();
  els.memoryBody.innerHTML = patterns
    .map(
      (item) => `<tr class="is-clickable" data-memory-key="${esc(item.key)}">
        <td><strong>${esc(item.category || '—')}</strong><span class="memory-detail__hint">${esc(
          item.testType || ''
        )}</span></td>
        <td>${esc(memorySourceLabel(item.source))}</td>
        <td><span class="count${item.repeats > 1 ? ' is-hot' : ''}">${item.repeats}</span></td>
        <td>${item.openCount} / ${item.closedCount}</td>
        <td>${item.verifiedCount ? esc(t('admin.memory.yes', adminLang)) : '—'}</td>
        <td>${
          item.lastRef
            ? `<button class="link" type="button" data-memory-ref-source="${esc(
                item.source
              )}" data-memory-ref-id="${item.refs?.[0]?.id || ''}">${esc(item.lastRef)}</button>`
            : '—'
        }</td>
        <td>${esc(fmtDate(item.lastAt))}</td>
      </tr>`
    )
    .join('');
  els.memoryEmpty.hidden = patterns.length > 0;

  const verified = memoryFilteredVerified();
  els.memoryVerifiedBody.innerHTML = verified
    .map(
      (item) => `<tr>
        <td>${esc(memoryVerifiedSourceLabel(item.refType))}</td>
        <td><strong>${esc(item.refNo || '—')}</strong><span class="memory-detail__hint">${esc(
          item.title || ''
        )}</span></td>
        <td class="memory-detail__summary">${esc(item.summary || '')}</td>
        <td>${esc(fmtDate(item.createdAt))}</td>
        <td class="memory-detail__actions">
          <button class="btn btn--ghost btn--mini" type="button" data-memory-open="${esc(
            item.refType
          )}" data-memory-open-id="${item.refId}">${esc(
            t('admin.memory.openRecord', adminLang)
          )}</button>
          <button class="btn btn--ghost btn--mini" type="button" data-memory-sop="${item.id}">${esc(
            t('admin.memory.draftSop', adminLang)
          )}</button>
          <button class="btn btn--ghost btn--mini" type="button" data-memory-question="${
            item.id
          }">${esc(t('admin.memory.draftQuestion', adminLang))}</button>
        </td>
      </tr>`
    )
    .join('');
  els.memoryVerifiedEmpty.hidden = verified.length > 0;

  if (state.memoryDetailKey) {
    renderMemoryDetail(state.memoryDetailKey);
  }
}

function renderMemoryDetail(key) {
  const group = state.memory?.patterns?.find((item) => item.key === key);
  if (!group) {
    state.memoryDetailKey = '';
    els.memoryDetail.hidden = true;
    return;
  }
  state.memoryDetailKey = key;
  els.memoryDetail.hidden = false;
  els.memoryDetailTitle.textContent =
    `${group.category || '—'}${group.testType ? ` · ${group.testType}` : ''}`;
  els.memoryDetailSub.textContent = t('admin.memory.detailSub', adminLang, {
    source: memorySourceLabel(group.source),
    repeats: group.repeats,
    open: group.openCount,
    closed: group.closedCount,
    first: fmtDate(group.firstAt),
    last: fmtDate(group.lastAt)
  });
  els.memoryDetailSolution.textContent = group.solution
    ? `${t('admin.memory.solution', adminLang)}: ${group.solution}`
    : t('admin.memory.noSolution', adminLang);
  els.memoryDetailRefs.innerHTML = (group.refs || [])
    .map(
      (ref) => `<li>
        <button class="link" type="button" data-memory-ref-source="${esc(
          group.source
        )}" data-memory-ref-id="${ref.id}">${esc(ref.refNo || `#${ref.id}`)}</button>
        <span>${esc(ref.title || '')}</span>
        <span class="memory-detail__meta">${esc(fmtDate(ref.createdAt))}${
          ref.verified ? ` · ${esc(t('admin.memory.verifiedShort', adminLang))}` : ''
        }</span>
      </li>`
    )
    .join('');
}

async function openMemoryRecord(source, id) {
  const numeric = Number(id);
  if (!numeric) return;
  if (source === 'nc' || source === 'nonconformity') {
    openReportSheet('nonconformities', numeric);
    return;
  }
  if (source === 'rmk') {
    openReportSheet('nearmisses', numeric);
    return;
  }
  if (source === 'capa') {
    switchTab('capa');
    await openCapa(numeric);
    return;
  }
  if (source === 'fmea') {
    switchTab('fmea');
    await openFmea(numeric);
  }
}

async function draftMemory(kind, eventId, btn) {
  if (btn) btn.disabled = true;
  try {
    const data = await api(
      `/api/admin/memory/${eventId}/draft-${kind === 'sop' ? 'sop' : 'question'}`,
      { method: 'POST', body: '{}' }
    );
    const message =
      kind === 'sop'
        ? t('admin.memory.draftSopOk', adminLang, { code: data.code, title: data.title })
        : t('admin.memory.draftQuestionOk', adminLang, { module: data.moduleTitle });
    els.memoryMsg.textContent = message;
    toast(message);
  } catch (err) {
    toast(err.message);
  } finally {
    if (btn) btn.disabled = false;
  }
}

function renderMemoryReport() {
  const data = state.memory;
  if (!data) return;
  const yearLabel = state.memoryYear
    ? String(state.memoryYear)
    : t('admin.memory.allYears', adminLang);
  els.memoryReportTitle.textContent = t('admin.memory.reportTitle', adminLang, {
    year: yearLabel
  });
  els.memoryReportSub.textContent = t('admin.memory.reportSub', adminLang, {
    date: fmtDateTime(data.generatedAt)
  });
  const stats = data.stats || {};
  const top = [...(data.patterns || [])].slice(0, 10);
  const open = data.openRepeats || [];
  const verified = data.verified || [];
  const parts = [];
  parts.push(
    `<div class="memory-report__stats">
      <div><strong>${stats.patterns ?? 0}</strong><span>${esc(
        t('admin.memory.stat.patterns', adminLang)
      )}</span></div>
      <div><strong>${stats.repeats ?? 0}</strong><span>${esc(
        t('admin.memory.stat.repeats', adminLang)
      )}</span></div>
      <div><strong>${stats.openRepeats ?? 0}</strong><span>${esc(
        t('admin.memory.stat.open', adminLang)
      )}</span></div>
      <div><strong>${stats.verified ?? 0}</strong><span>${esc(
        t('admin.memory.stat.verified', adminLang)
      )}</span></div>
    </div>`
  );
  parts.push(`<h3>${esc(t('admin.memory.report.top', adminLang))}</h3>`);
  parts.push(
    top.length
      ? `<table class="memory-report__table"><thead><tr>
          <th>${esc(t('admin.memory.colPattern', adminLang))}</th>
          <th>${esc(t('admin.memory.colSource', adminLang))}</th>
          <th>${esc(t('admin.memory.colRepeats', adminLang))}</th>
          <th>${esc(t('admin.memory.colStatus', adminLang))}</th>
          <th>${esc(t('admin.memory.colLastRef', adminLang))}</th>
        </tr></thead><tbody>${top
          .map(
            (item) => `<tr>
              <td>${esc(item.category || '—')}${item.testType ? ` · ${esc(item.testType)}` : ''}</td>
              <td>${esc(memorySourceLabel(item.source))}</td>
              <td>${item.repeats}</td>
              <td>${item.openCount} / ${item.closedCount}</td>
              <td>${esc(item.lastRef || '—')}</td>
            </tr>`
          )
          .join('')}</tbody></table>`
      : `<p class="empty">${esc(t('admin.memory.report.none', adminLang))}</p>`
  );
  parts.push(`<h3>${esc(t('admin.memory.report.open', adminLang))}</h3>`);
  parts.push(
    open.length
      ? `<ul class="memory-report__list">${open
          .map(
            (item) =>
              `<li><strong>${esc(item.category || '—')}${
                item.testType ? ` · ${esc(item.testType)}` : ''
              }</strong> — ${esc(
                t('admin.memory.report.openLine', adminLang, {
                  source: memorySourceLabel(item.source),
                  repeats: item.repeats,
                  open: item.openCount,
                  ref: item.lastRef || '—'
                })
              )}</li>`
          )
          .join('')}</ul>`
      : `<p class="empty">${esc(t('admin.memory.report.none', adminLang))}</p>`
  );
  parts.push(`<h3>${esc(t('admin.memory.report.verified', adminLang))}</h3>`);
  parts.push(
    verified.length
      ? `<ul class="memory-report__list">${verified
          .map(
            (item) =>
              `<li><strong>${esc(item.refNo || '—')}</strong> · ${esc(
                memoryVerifiedSourceLabel(item.refType)
              )} — ${esc(item.summary || '')}</li>`
          )
          .join('')}</ul>`
      : `<p class="empty">${esc(t('admin.memory.report.none', adminLang))}</p>`
  );
  const thresholdLine = t('admin.memory.report.threshold', adminLang, {
    threshold: data.defaultThreshold ?? 3
  });
  const custom = (data.thresholds || [])
    .map(
      (row) =>
        `${row.category || '—'}${row.testType ? ' · ' + row.testType : ''}: ${row.threshold}`
    )
    .join(' · ');
  parts.push(`<h3>${esc(t('admin.memory.report.lessons', adminLang))}</h3>`);
  parts.push(`<p>${esc(thresholdLine)}</p>`);
  parts.push(
    `<p>${esc(
      custom
        ? t('admin.memory.report.customThresholds', adminLang, { list: custom })
        : t('admin.memory.report.customNone', adminLang)
    )}</p>`
  );
  els.memoryReportBody.innerHTML = parts.join('');
  els.memoryReportView.hidden = false;
  els.memoryReportView.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function printMemoryReport() {
  if (!state.memory) return;
  if (els.memoryReportView.hidden) renderMemoryReport();
  document.body.classList.add('print-memory');
  window.print();
}

function clearMemoryFilters() {
  state.memoryYear = 0;
  state.memorySource = '';
  state.memoryQuery = '';
  state.memoryStat = '';
  els.memorySearch.value = '';
  els.memorySource.value = '';
  els.memoryFilterClear.hidden = true;
  loadMemory();
}

function bindMemory() {
  if (!els.memoryApply) return;
  els.memoryApply.addEventListener('click', () => {
    state.memoryYear = Number(els.memoryYear.value) || 0;
    state.memorySource = els.memorySource.value || '';
    state.memoryQuery = els.memorySearch.value || '';
    state.memoryStat = '';
    els.memoryFilterClear.hidden = !(
      state.memoryYear ||
      state.memorySource ||
      state.memoryQuery.trim()
    );
    syncMemoryStats();
    loadMemory();
  });
  els.memoryFilterClear.addEventListener('click', clearMemoryFilters);
  els.memoryStats.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-memory-stat]');
    if (!btn || !state.memory) return;
    const key = btn.dataset.memoryStat;
    state.memoryStat = state.memoryStat === key || key === 'patterns' ? '' : key;
    syncMemoryStats();
    renderMemory();
    els.memoryFilterClear.hidden = !(
      state.memoryYear ||
      state.memorySource ||
      state.memoryQuery.trim() ||
      state.memoryStat
    );
  });
  els.memoryBody.addEventListener('click', (event) => {
    const ref = event.target.closest('[data-memory-ref-source]');
    if (ref) {
      openMemoryRecord(ref.dataset.memoryRefSource, ref.dataset.memoryRefId);
      return;
    }
    const row = event.target.closest('[data-memory-key]');
    if (row) renderMemoryDetail(row.dataset.memoryKey);
  });
  els.memoryDetailRefs.addEventListener('click', (event) => {
    const ref = event.target.closest('[data-memory-ref-source]');
    if (ref) openMemoryRecord(ref.dataset.memoryRefSource, ref.dataset.memoryRefId);
  });
  els.memoryDetailClose.addEventListener('click', () => {
    state.memoryDetailKey = '';
    els.memoryDetail.hidden = true;
  });
  els.memoryVerifiedBody.addEventListener('click', (event) => {
    const open = event.target.closest('[data-memory-open]');
    if (open) {
      openMemoryRecord(open.dataset.memoryOpen, open.dataset.memoryOpenId);
      return;
    }
    const sop = event.target.closest('[data-memory-sop]');
    if (sop) {
      draftMemory('sop', sop.dataset.memorySop, sop);
      return;
    }
    const question = event.target.closest('[data-memory-question]');
    if (question) draftMemory('question', question.dataset.memoryQuestion, question);
  });
  els.memoryReport.addEventListener('click', renderMemoryReport);
  els.memoryReportClose.addEventListener('click', () => {
    els.memoryReportView.hidden = true;
  });
  els.memoryPrint.addEventListener('click', printMemoryReport);
  window.addEventListener('afterprint', () => {
    document.body.classList.remove('print-memory');
  });
}

function switchTab(name) {
  if (state.mode === 'unit' && name !== 'unit') return;
  state.currentTab = name;
  if (name === 'audit' && state.mode !== 'unit') {
    state.auditRequested = true;
    const auditTab = $('#adminTabs [data-tab="audit"]');
    if (auditTab) auditTab.hidden = false;
  }
  markActiveNav(name);
  markTrainingSubtab(name);
  syncAdminNavLabel();
  els.adminNav.classList.remove('is-open');
  els.adminNavToggle.setAttribute('aria-expanded', 'false');
  ['home', 'training', 'requests', 'trainings', 'competency', 'certprog', 'content', 'reports', 'analytics', 'products', 'karne', 'workorders', 'partstock', 'suppliers', 'capa', 'fmea', 'calibration', 'isg', 'memory', 'specs', 'countries', 'sops', 'news', 'quotes', 'sales', 'tenders', 'future', 'ops', 'staff', 'units', 'audit', 'unit'].forEach((tab) => {
    $(`#tab-${tab}`).hidden = tab !== name;
  });
  if (name === 'home') {
    loadQualityOverview();
    loadHomeDurations();
    if (state.owner) loadHealth();
  }
  if (name === 'training' && state.overview) renderOverview();
  if (name === 'requests' || name === 'staff') loadOverview();
  if (name === 'trainings') loadTrainingModules().then(loadTrainings);
  if (name === 'competency') loadCompetency();
  if (name === 'certprog') loadCertProgram();
  if (name === 'content') {
    loadTrainingModules();
    if (!state.modulesLoaded) loadModules();
  }
  if (name === 'reports') loadReports();
  if (name === 'analytics') {
    loadAnalytics();
    loadQualityOverview();
  }
  if (name === 'products') loadProducts();
  if (name === 'karne') loadKarne();
  if (name === 'workorders') loadWorkOrders();
  if (name === 'partstock') loadPartStock();
  if (name === 'suppliers') loadSuppliers();
  if (name === 'capa') loadCapas();
  if (name === 'fmea') loadFmea();
  if (name === 'memory') loadMemory();
  if (name === 'calibration') loadCalibrations();
  if (name === 'isg') loadIsg();
  if (name === 'specs') loadSpecsAdmin();
  if (name === 'countries') renderCountries();
  if (name === 'sops') loadSops();
  if (name === 'units') loadUnits();
  if (name === 'news') loadNewsAdmin();
  if (name === 'quotes') loadQuotes();
  if (name === 'sales') loadSalesAdmin();
  if (name === 'tenders') loadTenders();
  if (name === 'future') loadFuture();
  if (name === 'ops') {
    loadOpsSettings();
    loadOpsDurations();
  }
  if (name === 'audit') loadAudit();
  if (name === 'unit') loadUnitAll();
}

function syncAdminNavLabel() {
  const activeTab = $('#adminTabs [data-tab].is-active');
  let label = activeTab?.querySelector('[data-i18n]')?.textContent.trim();
  if (label && TRAINING_TABS.has(state.currentTab)) {
    const sub = $(`#trainingSubnav [data-subtab="${state.currentTab}"]`);
    if (sub) label = `${label} · ${sub.textContent.trim()}`;
  }
  if (label) els.activeTabLabel.textContent = label;
}

function bind() {
  els.loginForm.addEventListener('submit', login);
  els.logout.addEventListener('click', logout);
  els.range.addEventListener('change', () => {
    state.reportsFilter = '';
    loadOverview();
    if (state.reportsLoaded) loadReports();
    if (state.currentTab === 'home') loadHomeDurations();
  });
  els.reportStats.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-report-filter]');
    if (!btn) return;
    const key = btn.dataset.reportFilter;
    state.reportsFilter = state.reportsFilter === key ? '' : key;
    if (!state.reports) return;
    renderReports();
    if (state.reportsFilter) revealReportPanel();
  });
  els.reportFilterClear.addEventListener('click', () => {
    state.reportsFilter = '';
    if (state.reports) renderReports();
  });
  els.qualityStats?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-quality-jump]');
    if (!btn) return;
    const key = btn.dataset.qualityJump;
    if (key === 'openNc') jumpToReportFilter('ncOpen');
    else if (key === 'overdueNc') jumpToReportFilter('ncOverdue');
    else if (key === 'openCapa') jumpToCapaStat('open');
    else if (key === 'overdueCapa') jumpToCapaStat('overdue');
    else if (key === 'repeat') flashQualityRepeat();
    else if (key === 'calDue') jumpToCalStat('due');
    else if (key === 'calOverdue') jumpToCalStat('overdue');
  });
  els.anTotals?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-report-jump]');
    if (btn) jumpToReportFilter(btn.dataset.reportJump);
  });
  els.exportCsv.addEventListener('click', exportCsv);

  els.trainingForm.addEventListener('submit', saveTraining);
  els.tDept.addEventListener('change', () => {
    if (els.tDept.value) els.tStaff.value = '';
  });
  els.tStaff.addEventListener('change', () => {
    if (els.tStaff.value) els.tDept.value = '';
  });
  els.trainingBody.addEventListener('click', (event) => {
    const del = event.target.closest('[data-train-del]');
    const edit = event.target.closest('[data-train-edit]');
    if (del) deleteTraining(Number(del.dataset.trainDel));
    else if (edit) editTraining(Number(edit.dataset.trainEdit));
  });
  els.tCancel.addEventListener('click', cancelTrainingEdit);
  els.tmNew.addEventListener('click', newTrainingModule);
  els.tmClose.addEventListener('click', () => {
    els.tmEditor.hidden = true;
    state.tmCurrent = null;
  });
  els.tmBody.addEventListener('click', (event) => {
    const open = event.target.closest('[data-tm-open]');
    if (open) openTrainingModule(open.dataset.tmOpen);
  });
  els.tmAddBlock.addEventListener('click', () => addBlockRow());
  els.tmBlocks.addEventListener('click', (event) => {
    const del = event.target.closest('[data-tm-del-block]');
    if (!del) return;
    const row = del.closest('.tm-block');
    if (row) row.remove();
  });
  els.tmSave.addEventListener('click', saveTrainingModule);
  els.tmPublish.addEventListener('click', publishTrainingModule);
  els.tmQForm.addEventListener('submit', saveQuestion);
  els.tmQCancel.addEventListener('click', resetQuestionForm);
  els.tmQuestions.addEventListener('click', (event) => {
    const edit = event.target.closest('[data-tm-edit-q]');
    const del = event.target.closest('[data-tm-del-q]');
    if (edit) editQuestion(edit.dataset.tmEditQ);
    else if (del) deleteQuestion(del.dataset.tmDelQ);
  });
  $('#tab-reports').addEventListener('click', (event) => {
    const csv = event.target.closest('[data-report-csv]');
    if (csv) {
      exportReportCsv(csv.dataset.reportCsv);
      return;
    }
    const save = event.target.closest('[data-note-save]');
    if (save) {
      saveIdeaNote(Number(save.dataset.noteSave), save);
      return;
    }
    const open = event.target.closest('[data-report-open]');
    if (open) {
      const [kind, id] = open.dataset.reportOpen.split(':');
      openReportSheet(kind, Number(id));
      return;
    }
    const approve = event.target.closest('[data-nc-approve]');
    if (approve) {
      approveNc(Number(approve.dataset.ncApprove));
      return;
    }
    const closeNc = event.target.closest('[data-nc-close]');
    if (closeNc) {
      const row = findNc(Number(closeNc.dataset.ncClose));
      if (row) openClosureWizard(row);
      return;
    }
    const thumb = event.target.closest('[data-photo-src]');
    if (thumb) openAdminPhoto(thumb.dataset.photoSrc);
  });
  $('#tab-reports').addEventListener('change', (event) => {
    const select = event.target.closest('[data-report-status]');
    if (select) {
      updateReportStatus(select.dataset.reportStatus, Number(select.dataset.id), select);
      return;
    }
    const owner = event.target.closest('[data-report-owner]');
    if (owner) {
      updateReportFields(owner.dataset.reportOwner, Number(owner.dataset.id), {
        ownerId: owner.value
      });
      return;
    }
    const due = event.target.closest('[data-report-due]');
    if (due) {
      updateReportFields(due.dataset.reportDue, Number(due.dataset.id), { dueDate: due.value });
    }
  });

  els.isgDays?.addEventListener('change', () => {
    state.isgFilter = '';
    if (els.isgFilter) els.isgFilter.value = '';
    loadIsg();
  });
  els.isgNew?.addEventListener('click', openIsgCase);
  els.isgStats?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-isg-filter]');
    if (btn) setIsgStat(btn.dataset.isgFilter);
  });
  els.isgFilter?.addEventListener('change', () => {
    state.isgFilter = els.isgFilter.value;
    renderIsg();
  });
  els.isgSearch?.addEventListener('input', () => {
    state.isgQuery = els.isgSearch.value.trim();
    renderIsg();
  });
  els.isgFilterClear?.addEventListener('click', () => {
    state.isgFilter = '';
    state.isgQuery = '';
    if (els.isgFilter) els.isgFilter.value = '';
    if (els.isgSearch) els.isgSearch.value = '';
    renderIsg();
  });
  els.isgBody?.addEventListener('click', (event) => {
    const open = event.target.closest('[data-isg-open]');
    if (open) openIsgSheet(Number(open.dataset.isgOpen));
  });
  els.isgSheetClose.addEventListener('click', () => els.isgSheet.close());
  els.isgSheet.addEventListener('click', (event) => {
    if (event.target === els.isgSheet) els.isgSheet.close();
  });
  els.isgSheetPhotoOpen.addEventListener('click', () => {
    const src = els.isgSheetPhoto.getAttribute('src');
    if (src) openAdminPhoto(src);
  });
  els.isgSave.addEventListener('click', saveIsgReview);
  els.isgCaseClose.addEventListener('click', () => els.isgCaseSheet.close());
  els.isgCaseSheet.addEventListener('click', (event) => {
    if (event.target === els.isgCaseSheet) els.isgCaseSheet.close();
  });
  els.isgCaseType.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-value]');
    if (!btn) return;
    state.isgCaseType = btn.dataset.value;
    els.isgCaseType.querySelectorAll('button').forEach((item) => {
      item.classList.toggle('is-active', item === btn);
    });
  });
  [
    els.isgCaseSeverity,
    els.isgCaseLikelihood,
    els.isgCaseHazard,
    els.isgCaseConsequence,
    els.isgCasePpe,
  ].forEach((select) => {
    select.addEventListener('change', paintIsgCaseRisk);
  });
  els.isgCaseRiskReset.addEventListener('click', applyIsgCaseAuto);
  els.isgRiskReset.addEventListener('click', applyIsgSheetAuto);
  [els.isgSeverity, els.isgLikelihood].forEach((select) => {
    select.addEventListener('change', paintIsgSheetRisk);
  });
  els.isgCasePhoto.addEventListener('change', async () => {
    const file = els.isgCasePhoto.files?.[0];
    els.isgCasePhoto.value = '';
    if (!file) return;
    try {
      await uploadIsgCasePhoto(file);
    } catch (err) {
      els.isgCasePhotoState.className = 'photo-pick__meta is-warn';
      els.isgCasePhotoState.textContent = err.message;
    }
  });
  els.isgCaseSave.addEventListener('click', submitIsgCase);

  els.unitRange.addEventListener('change', () => {
    state.unitDays = Number(els.unitRange.value) || 0;
    loadUnitLists();
  });
  els.unitStats?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-unit-stat]');
    if (btn) setUnitStat(btn.dataset.unitStat);
  });
  els.unitCsv.addEventListener('click', downloadUnitCsv);
  els.unitCalRefresh?.addEventListener('click', loadUnitCalibration);
  $('#tab-unit').addEventListener('click', (event) => {
    const sub = event.target.closest('[data-unit-tab]');
    if (sub) {
      if (sub.dataset.unitTab === 'cal') {
        state.unitCalState = '';
        updateUnitStatBar();
      }
      setUnitTab(sub.dataset.unitTab);
      return;
    }
    const calStat = event.target.closest('[data-unit-cal-stat]');
    if (calStat) {
      setUnitCalStat(calStat.dataset.unitCalStat);
      return;
    }
    const person = event.target.closest('[data-unit-person]');
    if (person) {
      state.unitPerson = person.dataset.unitPerson;
      renderUnitStaff();
      renderUnitStaffDetail();
      return;
    }
    if (event.target.closest('[data-unit-person-close]')) {
      state.unitPerson = '';
      renderUnitStaff();
      renderUnitStaffDetail();
      return;
    }
    const compCell = event.target.closest('#unitStaffDetail [data-comp-cell]');
    if (compCell) {
      const [staffId, compId] = compCell.dataset.compCell.split(':');
      openCompCell(staffId, compId, 'unit');
      return;
    }
    const open = event.target.closest('[data-unit-open]');
    if (open) {
      const [kind, id] = open.dataset.unitOpen.split(':');
      openUnitReport(kind, Number(id));
      return;
    }
    const close = event.target.closest('[data-unit-close]');
    if (close) {
      openUnitClose(Number(close.dataset.unitClose));
      return;
    }
    const thumb = event.target.closest('[data-photo-src]');
    if (thumb) openAdminPhoto(thumb.dataset.photoSrc);
  });
  els.ursClose.addEventListener('click', () => els.unitReportSheet.close());
  els.ursDone.addEventListener('click', () => els.unitReportSheet.close());
  els.unitReportSheet.addEventListener('click', (event) => {
    if (event.target === els.unitReportSheet) els.unitReportSheet.close();
  });
  els.ursCloseRecord.addEventListener('click', () => {
    const row = state.unitDetail;
    if (!row) return;
    els.unitReportSheet.close();
    if (row.kind === 'nonconformities') openClosureWizard(row);
  });
  els.ursBody.addEventListener('click', (event) => {
    const thumb = event.target.closest('[data-photo-src]');
    if (thumb) openAdminPhoto(thumb.dataset.photoSrc);
  });
  els.closureClose.addEventListener('click', () => els.closureSheet.close());
  els.closureCancel.addEventListener('click', () => els.closureSheet.close());
  els.closureSheet.addEventListener('click', (event) => {
    if (event.target === els.closureSheet) els.closureSheet.close();
  });
  els.closureForm.addEventListener('submit', submitClosure);
  els.clChainAdd.addEventListener('click', () => addChainRow());
  els.clChain.addEventListener('click', (event) => {
    const del = event.target.closest('[data-chain-del]');
    if (!del) return;
    if (els.clChain.children.length <= 3) {
      toast(t('admin.unit.closure.chainMin', adminLang));
      return;
    }
    del.closest('.cl-chain__row')?.remove();
    renumberChain();
  });
  [els.clRpnS, els.clRpnO, els.clRpnD].forEach((input) => {
    input.addEventListener('input', updateClosureHint);
  });
  if (!els.tDue.value) {
    const d = new Date(Date.now() + 14 * 86400000);
    els.tDue.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  }
  if (els.anFrom && !els.anFrom.value) {
    const now = new Date();
    els.anFrom.value = `${now.getFullYear()}-01-01`;
    els.anTo.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
  }
  els.adminLang.addEventListener('change', () => {
    if (state.owner) applyLanguage(els.adminLang.value, { persist: true });
  });

  els.adminTabs.addEventListener('click', (event) => {
    const groupToggle = event.target.closest('.nav-group__toggle');
    if (groupToggle) {
      const group = groupToggle.closest('.nav-group');
      setNavGroupOpen(group, !group.classList.contains('is-open'));
      return;
    }
    const btn = event.target.closest('[data-tab]');
    if (!btn) return;
    if (btn.dataset.reportPreset !== undefined) openReportPreset(btn.dataset.reportPreset);
    else switchTab(btn.dataset.tab);
  });
  els.trainingSubnav?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-subtab]');
    if (btn) switchTab(btn.dataset.subtab);
  });
  watchNavBadges();
  els.adminNavToggle.addEventListener('click', () => {
    const expanded = els.adminNav.classList.toggle('is-open');
    els.adminNavToggle.setAttribute('aria-expanded', String(expanded));
  });
  els.home.addEventListener('click', (event) => {
    const jump = event.target.closest('[data-home-jump]');
    if (jump) {
      const key = jump.dataset.homeJump;
      if (key === 'staff') jumpToStaffStat('active');
      else if (key === 'pending') switchTab('requests');
      else if (key === 'openNc') jumpToReportFilter('ncOpen');
      else if (key === 'openCapa') jumpToCapaStat('open');
      else if (key === 'calibration') jumpToCalStat('due');
      return;
    }
    const button = event.target.closest('[data-home-tab]');
    if (!button) return;
    if (button.dataset.homePreset !== undefined) openReportPreset(button.dataset.homePreset);
    else switchTab(button.dataset.homeTab);
  });

  els.topics.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-draft]');
    if (!btn) return;
    const topic = findTopic(btn.dataset.draft);
    if (topic) openEditor(topic);
  });

  els.requests.addEventListener('click', (event) => {
    const approve = event.target.closest('[data-approve]');
    const reject = event.target.closest('[data-reject]');
    if (approve) staffAction(approve.dataset.approve, 'approve');
    else if (reject) {
      if (confirm(t('admin.confirm.reject', adminLang))) {
        staffAction(reject.dataset.reject, 'reject');
      }
    }
  });

  els.staffFilter.addEventListener('change', () => {
    state.staffFilter = els.staffFilter.value;
    if (state.overview) renderStaff(state.overview.staff);
  });

  els.staffBody.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-staff-action]');
    if (!btn) return;
    const action = btn.dataset.staffAction;
    const id = btn.dataset.id;
    const person = state.overview?.staff.find((s) => s.id === id);
    if (action === 'set-credentials') {
      if (person) openCredentials(person);
      return;
    }
    if (action === 'reset-password') {
      if (person) resetPassword(person);
      return;
    }
    if (action === 'delete') {
      const name = person?.name || t('admin.role.staff', adminLang);
      if (!confirm(t('admin.confirm.delete', adminLang, { name }))) return;
    }
    staffAction(id, action);
  });

  els.credForm.addEventListener('submit', saveCredentials);
  els.specNew.addEventListener('click', () => openSpecEditor(null));
  els.specForm.addEventListener('submit', saveSpec);
  els.specClose.addEventListener('click', () => els.specEditor.close());
  els.specCancel.addEventListener('click', () => els.specEditor.close());
  els.specImport.addEventListener('click', () => els.specFile.click());
  els.specFile.addEventListener('change', importSpecFile);
  $('#tab-specs').addEventListener('click', (event) => {
    const edit = event.target.closest('[data-spec-edit]');
    if (edit) {
      editSpec(edit.dataset.specEdit);
      return;
    }
    const def = event.target.closest('[data-spec-default]');
    if (def) {
      const spec = state.specs.find((s) => s.id === def.dataset.specDefault);
      if (spec) makeSpecDefault(spec);
      return;
    }
    const del = event.target.closest('[data-spec-del]');
    if (del) {
      const spec = state.specs.find((s) => s.id === del.dataset.specDel);
      if (spec) deleteSpec(spec);
      return;
    }
    const impact = event.target.closest('[data-spec-impact]');
    if (impact) openSpecImpact(impact.dataset.specImpact);
  });

  els.sopNew.addEventListener('click', () => openSopEditor(null));
  els.sopForm.addEventListener('submit', saveSop);
  els.sopCancel.addEventListener('click', closeSopEditor);
  els.sopAddStep.addEventListener('click', () => {
    renderSopSteps([...collectSopSteps(), { title: '', text: '', warning: '' }]);
    const rows = $$('[data-sop-step]', els.sopSteps);
    rows[rows.length - 1]?.querySelector('.sop-step__title')?.focus();
  });
  els.sopSteps.addEventListener('click', (event) => {
    const remove = event.target.closest('[data-sop-step-remove]');
    if (!remove) return;
    const row = remove.closest('[data-sop-step]');
    const index = $$('[data-sop-step]', els.sopSteps).indexOf(row);
    const steps = collectSopSteps();
    steps.splice(index, 1);
    renderSopSteps(steps.length ? steps : [{ title: '', text: '', warning: '' }]);
  });
  els.sopUnitFilter.addEventListener('change', renderSops);
  els.sopSearch.addEventListener('input', renderSops);
  els.sopStats?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-sop-stat]');
    if (btn) setSopStat(btn.dataset.sopStat);
  });
  els.sopBody.addEventListener('click', (event) => {
    const edit = event.target.closest('[data-sop-edit]');
    if (edit) {
      openSopEditor(edit.dataset.sopEdit);
      return;
    }
    const del = event.target.closest('[data-sop-delete]');
    if (del) deleteSop(del.dataset.sopDelete);
  });

  els.deptForm.addEventListener('submit', addUnit);
  els.deptSearch.addEventListener('input', renderUnits);
  els.deptStats?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-dept-stat]');
    if (btn) setDeptStat(btn.dataset.deptStat);
  });
  els.deptBody.addEventListener('click', (event) => {
    const del = event.target.closest('[data-dept-remove]');
    if (del && !del.disabled) removeUnit(del.dataset.deptRemove);
  });

  els.newsNew.addEventListener('click', () => openNewsEditor(null));
  els.newsForm.addEventListener('submit', saveNews);
  els.newsCancel.addEventListener('click', closeNewsEditor);
  els.newsCategoryFilter.addEventListener('change', renderNewsAdmin);
  els.newsSearch.addEventListener('input', renderNewsAdmin);
  els.newsStats?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-news-stat]');
    if (btn) setNewsStat(btn.dataset.newsStat);
  });
  els.newsFetch.addEventListener('click', fetchNewsNow);
  els.newsBody.addEventListener('click', (event) => {
    const edit = event.target.closest('[data-news-edit]');
    if (edit) {
      openNewsEditor(edit.dataset.newsEdit);
      return;
    }
    const toggle = event.target.closest('[data-news-toggle]');
    if (toggle) {
      toggleNewsPublish(toggle.dataset.newsToggle);
      return;
    }
    const del = event.target.closest('[data-news-delete]');
    if (del) deleteNews(del.dataset.newsDelete);
  });
  els.newsFeedNew.addEventListener('click', () => openNewsFeedEditor(null));
  els.newsFeedForm.addEventListener('submit', saveNewsFeed);
  els.newsFeedCancel.addEventListener('click', closeNewsFeedEditor);
  els.newsFeedBody.addEventListener('click', (event) => {
    const edit = event.target.closest('[data-feed-edit]');
    if (edit) {
      openNewsFeedEditor(edit.dataset.feedEdit);
      return;
    }
    const del = event.target.closest('[data-feed-delete]');
    if (del) deleteNewsFeed(del.dataset.feedDelete);
  });

  els.salesNew.addEventListener('click', () => openSalesEditor(null));
  els.salesForm.addEventListener('submit', saveSales);
  els.salesCancel.addEventListener('click', closeSalesEditor);
  els.salesStageFilter.addEventListener('change', () => {
    state.salesStat = '';
    renderSalesAdmin();
  });
  els.salesChannelFilter.addEventListener('change', renderSalesAdmin);
  els.salesOwnerFilter.addEventListener('change', renderSalesAdmin);
  els.salesSearch.addEventListener('input', renderSalesAdmin);
  els.salesStats?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-sales-stat]');
    if (btn) setSalesStat(btn.dataset.salesStat);
  });
  els.salesBody.addEventListener('change', (event) => {
    const select = event.target.closest('[data-sales-stage]');
    if (select) updateSalesStage(select.dataset.salesStage, select);
  });
  els.salesBody.addEventListener('click', (event) => {
    const edit = event.target.closest('[data-sales-edit]');
    if (edit) {
      openSalesEditor(edit.dataset.salesEdit);
      return;
    }
    const del = event.target.closest('[data-sales-delete]');
    if (del) deleteSales(del.dataset.salesDelete);
  });

  els.quoteNew.addEventListener('click', () => openQuoteEditor(null));
  els.quoteClose.addEventListener('click', closeQuoteEditor);
  els.quoteForm.addEventListener('submit', saveQuote);
  els.quoteSubmitBtn.addEventListener('click', () => quoteAction('submit'));
  els.quoteApproveBtn.addEventListener('click', () => quoteAction('approve'));
  els.quoteRejectBtn.addEventListener('click', () => quoteAction('reject'));
  els.quoteSentBtn.addEventListener('click', () => quoteAction('sent'));
  els.quoteWonBtn.addEventListener('click', () => quoteAction('won'));
  els.quoteLostBtn.addEventListener('click', () => quoteAction('lost'));
  els.quoteReviseBtn.addEventListener('click', () => quoteAction('revise'));
  els.quotePrintBtn.addEventListener('click', printQuote);
  els.quoteWorkOrderBtn?.addEventListener('click', () =>
    openWorkOrderCreate(state.quoteDraft?.id || '')
  );
  els.quoteWorkOrderOpenBtn?.addEventListener('click', () => {
    const linked = state.quoteDraft?.workOrder;
    if (linked) openWorkOrder(linked.id);
  });
  els.quoteStatusFilter.addEventListener('change', () => {
    state.quoteStat = '';
    renderQuotes();
  });
  els.quoteSearch.addEventListener('input', renderQuotes);
  els.quoteStats?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-quote-stat]');
    if (btn) setQuoteStat(btn.dataset.quoteStat);
  });
  els.quoteBody.addEventListener('click', (event) => {
    const open = event.target.closest('[data-quote-open]');
    if (open) {
      openQuoteEditor(open.dataset.quoteOpen);
      return;
    }
    const del = event.target.closest('[data-quote-delete]');
    if (del) deleteQuote(del.dataset.quoteDelete);
  });
  els.quoteItemAdd.addEventListener('click', addQuoteCatalogItem);
  els.quoteItemCustom.addEventListener('click', addQuoteCustomItem);
  const syncQuoteItem = (event) => {
    const input = event.target.closest('[data-item-field]');
    if (!input || !state.quoteDraft) return;
    const row = input.closest('[data-quote-row]');
    const item = state.quoteDraft.items[Number(row.dataset.quoteRow)];
    if (!item) return;
    const field = input.dataset.itemField;
    if (field === 'quantity' || field === 'unitPrice') {
      item[field] = Math.max(0, Number(input.value) || 0);
      item.amount =
        Math.round(item.quantity * item.unitPrice * 100) / 100;
      row.querySelector('.quote-amount').textContent = quoteMoney(
        item.amount,
        state.quoteDraft.currency
      );
      renderQuoteTotals();
    } else {
      item[field] = input.value;
    }
  };
  els.quoteItemBody.addEventListener('input', syncQuoteItem);
  els.quoteItemBody.addEventListener('change', syncQuoteItem);
  els.quoteItemBody.addEventListener('click', (event) => {
    const remove = event.target.closest('[data-item-remove]');
    if (!remove || !state.quoteDraft) return;
    state.quoteDraft.items.splice(Number(remove.dataset.itemRemove), 1);
    renderQuoteItems();
    renderQuoteTotals();
  });
  const syncQuotePricing = () => {
    if (!state.quoteDraft) return;
    state.quoteDraft.overheadPct = Number(els.quoteOverheadPct.value) || 0;
    state.quoteDraft.profitPct = Number(els.quoteProfitPct.value) || 0;
    state.quoteDraft.discountPct = Number(els.quoteDiscountPct.value) || 0;
    state.quoteDraft.vatPct = Number(els.quoteVatPct.value) || 0;
    renderQuoteTotals();
  };
  [els.quoteOverheadPct, els.quoteProfitPct, els.quoteDiscountPct, els.quoteVatPct]
    .forEach((input) => input.addEventListener('input', syncQuotePricing));
  els.quoteCurrency.addEventListener('change', () => {
    collectQuoteDraft();
    renderQuoteItems();
    renderQuoteTotals();
  });
  els.quoteQuantity.addEventListener('input', () => {
    if (!state.quoteDraft) return;
    state.quoteDraft.quantity = Math.max(1, Number(els.quoteQuantity.value) || 1);
    renderQuoteTotals();
  });
  els.quoteCatalogToggle.addEventListener('click', () => toggleQuoteCatalog());
  els.quoteCatalogClose.addEventListener('click', () => toggleQuoteCatalog(false));
  els.quoteCatalogBody.addEventListener('click', (event) => {
    const save = event.target.closest('[data-catalog-save]');
    if (save) saveQuoteCatalogItem(save.dataset.catalogSave);
  });

  els.tenderNew.addEventListener('click', () => openTenderEditor(null));
  els.tenderForm.addEventListener('submit', saveTender);
  els.tenderPasteParse.addEventListener('click', parseTenderPaste);
  els.tenderPasteSaveAll.addEventListener('click', saveTenderPasteAll);
  els.tenderPasteResults.addEventListener('click', (event) => {
    const fill = event.target.closest('[data-paste-fill]');
    if (fill) fillTenderFromPaste(Number(fill.dataset.pasteFill));
  });
  els.tenderCancel.addEventListener('click', closeTenderEditor);
  els.tenderScan.addEventListener('click', scanTenders);
  els.tenderImportBtn.addEventListener('click', () => els.tenderImportFile.click());
  els.tenderImportFile.addEventListener('change', importTenderCsv);
  els.tenderSourceFilter.addEventListener('change', renderTenders);
  els.tenderStatusFilter.addEventListener('change', renderTenders);
  els.tenderCountryFilter?.addEventListener('change', renderTenders);
  els.tenderDateFilter?.addEventListener('change', renderTenders);
  els.tenderDeadlineFilter?.addEventListener('change', renderTenders);
  els.tenderSearch.addEventListener('input', renderTenders);
  els.tenderKeywordEdit?.addEventListener('click', () => toggleTenderKeywordForm());
  els.tenderKeywordCancel?.addEventListener('click', () => toggleTenderKeywordForm(false));
  els.tenderKeywordForm?.addEventListener('submit', saveTenderKeywords);
  els.tenderStats?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-tender-stat]');
    if (btn) setTenderStat(btn.dataset.tenderStat);
  });
  els.tenderTable?.querySelector('thead')?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-tender-sort]');
    if (btn) setTenderSort(btn.dataset.tenderSort);
  });
  els.tenderBody.addEventListener('click', (event) => {
    const assign = event.target.closest('[data-tender-assign]');
    if (assign) {
      openTenderAssign(assign.dataset.tenderAssign);
      return;
    }
    const convert = event.target.closest('[data-tender-convert]');
    if (convert) {
      openTenderAssign(convert.dataset.tenderConvert);
      return;
    }
    const status = event.target.closest('[data-tender-status]');
    if (status) {
      setTenderStatus(status.dataset.tenderStatus, status.dataset.tenderNext);
      return;
    }
    const edit = event.target.closest('[data-tender-edit]');
    if (edit) {
      openTenderEditor(edit.dataset.tenderEdit);
      return;
    }
    const del = event.target.closest('[data-tender-delete]');
    if (del) deleteTender(del.dataset.tenderDelete);
  });
  els.tenderAssignForm.addEventListener('submit', saveTenderAssign);
  els.tenderAssignClose.addEventListener('click', closeTenderAssign);
  els.tenderAssignCancel.addEventListener('click', closeTenderAssign);
  els.tenderAssign.addEventListener('close', () => {
    state.tenderAssign = null;
  });
  els.tenderSourceNew.addEventListener('click', () => openTenderSourceEditor(null));
  els.tenderSourceForm.addEventListener('submit', saveTenderSource);
  els.tenderSourceCancel.addEventListener('click', closeTenderSourceEditor);
  els.tenderSourceKind.addEventListener('change', syncTenderSourceFields);
  els.tenderSourceBody.addEventListener('click', (event) => {
    const edit = event.target.closest('[data-source-edit]');
    if (edit) {
      openTenderSourceEditor(edit.dataset.sourceEdit);
      return;
    }
    const del = event.target.closest('[data-source-delete]');
    if (del) deleteTenderSource(del.dataset.sourceDelete);
  });

  els.opsWeekSave?.addEventListener('click', saveOpsWeek);
  els.opsHolidayAdd?.addEventListener('click', addOpsHoliday);
  els.opsHolidayDay?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      addOpsHoliday();
    }
  });
  els.opsHolidayList?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-ops-holiday-remove]');
    if (btn) removeOpsHoliday(btn.dataset.opsHolidayRemove);
  });
  els.opsThresholdSave?.addEventListener('click', saveOpsThreshold);
  els.opsPartSave?.addEventListener('click', saveOpsPartTolerance);
  els.opsThresholdList?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-ops-threshold-remove]');
    if (btn) removeOpsThreshold(btn.dataset.opsThresholdRemove);
  });
  els.opsDurationSave?.addEventListener('click', saveDurationStandard);
  els.opsDurationHoursSave?.addEventListener('click', saveDurationHours);
  els.opsDurationBody?.addEventListener('click', (event) => {
    const toggle = event.target.closest('[data-duration-toggle]');
    if (toggle) {
      durationPost({ action: 'toggle', id: toggle.dataset.durationToggle })
        .then(() => opsSetMsg(els.opsDurationMsg, t('admin.ops.saved', adminLang), true))
        .catch((err) => opsSetMsg(els.opsDurationMsg, err.message, false));
      return;
    }
    const del = event.target.closest('[data-duration-delete]');
    if (del) {
      durationPost({ action: 'delete', id: del.dataset.durationDelete })
        .then(() => opsSetMsg(els.opsDurationMsg, t('admin.ops.saved', adminLang), true))
        .catch((err) => opsSetMsg(els.opsDurationMsg, err.message, false));
    }
  });
  els.homeDurationRefresh?.addEventListener('click', loadHomeDurations);
  els.homeDurationBody?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-home-dur-ack]');
    if (btn) ackHomeDuration(btn.dataset.homeDurAck, btn);
  });
  els.homeDurationKpis?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-duration-filter]');
    if (!btn) return;
    setHomeDurationFilter(btn.dataset.durationFilter);
  });
  els.homeDurationFilterClear?.addEventListener('click', () =>
    setHomeDurationFilter('all')
  );
  els.unitDurRefresh?.addEventListener('click', loadUnitDurations);
  els.unitDurAlerts?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-unit-dur-ack]');
    if (btn) ackUnitDuration(btn.dataset.unitDurAck, btn);
  });

  els.trNew.addEventListener('click', () => openProductForm(null));
  els.trCsv.addEventListener('click', exportProducts);
  els.trSearchBtn.addEventListener('click', () => {
    state.trQuery = els.trSearch.value.trim();
    loadProducts();
  });
  els.trSearch.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    state.trQuery = els.trSearch.value.trim();
    loadProducts();
  });
  els.trStats?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-tr-stat]');
    if (btn) setTrStat(btn.dataset.trStat);
  });
  els.trBody.addEventListener('click', (event) => {
    const design = event.target.closest('[data-tr-design-search]');
    if (design) {
      state.trQuery = design.dataset.trDesignSearch;
      els.trSearch.value = state.trQuery;
      loadProducts();
      return;
    }
    const open = event.target.closest('[data-tr-open]');
    if (open) openProduct(Number(open.dataset.trOpen));
  });
  els.trClose.addEventListener('click', () => els.trSheet.close());
  els.trGates.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-tr-gate]');
    if (btn) openGateDialog(btn.dataset.trGate, btn.dataset.trAction);
  });
  els.trGateClose.addEventListener('click', () => els.trGateSheet.close());
  els.trGateCancel.addEventListener('click', () => els.trGateSheet.close());
  els.trGateSave.addEventListener('click', saveGate);
  els.trEdit.addEventListener('click', () => {
    if (state.product) openProductForm(state.product);
  });
  els.trPrint.addEventListener('click', printProduct);
  els.trReportsBody.addEventListener('click', (event) => {
    const open = event.target.closest('[data-tr-report]');
    if (open) openReportSheet('nonconformities', Number(open.dataset.trReport));
  });
  els.trFormClose.addEventListener('click', () => els.trForm.close());
  els.trFormCancel.addEventListener('click', () => els.trForm.close());
  els.trFormSave.addEventListener('click', saveProduct);
  els.trMeasureAdd.addEventListener('click', () => openMeasureDialog(null));
  els.trMeasureCsv.addEventListener('click', downloadMeasureCsv);
  els.trMeasureSpc.addEventListener('click', () => {
    const groups = state.product?.measurementGroups || [];
    if (!groups.length) {
      toast(t('admin.measurements.empty', adminLang));
      return;
    }
    openSpc(groups[0].testType, groups[0].paramKey);
  });
  els.trMeasureBody.addEventListener('click', (event) => {
    const trend = event.target.closest('[data-tr-trend]');
    if (trend) {
      const [type, key] = trend.dataset.trTrend.split('|');
      openSpc(type, key);
      return;
    }
    const edit = event.target.closest('[data-tr-measure-edit]');
    if (edit) {
      const item = (state.product?.measurements || []).find(
        (row) => row.id === Number(edit.dataset.trMeasureEdit)
      );
      if (item) openMeasureDialog(item);
      return;
    }
    const del = event.target.closest('[data-tr-measure-del]');
    if (del) {
      deleteMeasure(Number(del.dataset.trMeasureDel));
      return;
    }
    const nc = event.target.closest('[data-tr-measure-nc]');
    if (nc) measureNc(Number(nc.dataset.trMeasureNc));
  });
  els.trMeasureType.addEventListener('change', () => {
    trFillMeasureParams(els.trMeasureType.value, '');
    state.trMeasureDevice = 0;
    fillMeasureDevices();
  });
  els.trMeasureParam.addEventListener('change', () => {
    const param = state.trMeasureParams.find(
      (row) => row.paramKey === els.trMeasureParam.value
    );
    if (param) els.trMeasureUnit.value = param.unit || '';
  });
  els.trMeasureClose.addEventListener('click', () => els.trMeasureSheet.close());
  els.trMeasureCancel.addEventListener('click', () => els.trMeasureSheet.close());
  els.trMeasureSave.addEventListener('click', saveMeasure);
  els.trSpcClose.addEventListener('click', () => els.trSpcSheet.close());
  els.trSpcDone.addEventListener('click', () => els.trSpcSheet.close());

  els.karneSearchBtn.addEventListener('click', applyKarneFilters);
  els.karneSearch.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    applyKarneFilters();
  });
  els.karneStatus.addEventListener('change', applyKarneFilters);
  els.karneScope.addEventListener('change', applyKarneFilters);
  els.karneRefresh.addEventListener('click', loadKarne);
  els.karneSeed.addEventListener('click', seedKarneDemo);
  els.karneClear.addEventListener('click', clearKarneDemo);
  els.karneStats.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-karne-stat]');
    if (btn) setKarneStat(btn.dataset.karneStat);
  });
  els.karneBody.addEventListener('click', (event) => {
    const open = event.target.closest('[data-karne-open]');
    if (open) openKarne(open.dataset.karneOpen);
  });
  els.karneDetail.addEventListener('click', (event) => {
    if (event.target.closest('[data-karne-close]')) {
      closeKarneDetail();
      return;
    }
    if (event.target.closest('[data-karne-pdf]')) {
      openKarneReport();
      return;
    }
    const nc = event.target.closest('[data-karne-nc]');
    if (nc) {
      openReportSheet('nonconformities', Number(nc.dataset.karneNc));
      return;
    }
    const capa = event.target.closest('[data-karne-capa]');
    if (capa) openCapa(Number(capa.dataset.karneCapa));
  });
  els.karneReportClose?.addEventListener('click', closeKarneReport);
  els.karneReportPdf?.addEventListener('click', printKarneReport);
  els.karneReportFrame?.addEventListener('load', () => {
    if (els.karneReportFrame.srcdoc) els.karneReportPdf.disabled = false;
  });
  els.karneReport?.addEventListener('close', () => {
    els.karneReportFrame.srcdoc = '';
    els.karneReportPdf.disabled = true;
  });

  els.woNew.addEventListener('click', () => openWorkOrderCreate());
  els.woRefresh.addEventListener('click', loadWorkOrders);
  els.woSearch.addEventListener('input', () => {
    state.woQuery = els.woSearch.value.trim();
    renderWorkOrders();
  });
  els.woSearchBtn.addEventListener('click', () => {
    state.woQuery = els.woSearch.value.trim();
    renderWorkOrders();
  });
  els.woStats?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-wo-stat]');
    if (btn) setWoStat(btn.dataset.woStat);
  });
  els.woBody.addEventListener('click', (event) => {
    const open = event.target.closest('[data-wo-open]');
    if (open) openWorkOrder(open.dataset.woOpen);
  });
  els.woClose.addEventListener('click', () => els.woSheet.close());
  els.woQuoteBtn.addEventListener('click', () => {
    const quoteId = state.workOrder?.quoteId;
    if (!quoteId) return;
    els.woSheet.close();
    switchTab('quotes');
    openQuoteEditor(quoteId);
  });
  els.woUnitBody.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-wo-unit-action]');
    if (!btn) return;
    const action = btn.dataset.woUnitAction;
    const unitId = btn.dataset.woUnitId;
    if (action === 'pre-reset' || action === 'final-reset' || action === 'release') {
      woQuickAction(action, unitId);
      return;
    }
    const unit = (state.workOrder?.units || []).find((row) => row.id === unitId);
    if (!unit) return;
    if (action === 'parts') {
      openWoPartsDialog(unit);
      return;
    }
    if (action === 'replace') {
      openWoReplaceDialog(unit);
      return;
    }
    openWoUnitDialog(action, unit);
  });
  els.woUnitClose.addEventListener('click', () => els.woUnitSheet.close());
  els.woUnitCancel.addEventListener('click', () => els.woUnitSheet.close());
  els.woUnitSave.addEventListener('click', saveWoUnit);
  els.woPartsClose?.addEventListener('click', () => els.woPartsSheet.close());
  els.woPartsCancel?.addEventListener('click', () => els.woPartsSheet.close());
  els.woPartsSave?.addEventListener('click', submitWoParts);
  els.woPartsClear?.addEventListener('click', clearWoParts);
  els.woPartsSlots?.addEventListener('change', renderWoPartsResult);
  els.woPlanClose?.addEventListener('click', () => els.woPlanSheet.close());
  els.woPlanCloseBtn?.addEventListener('click', () => els.woPlanSheet.close());
  els.woPlanReload?.addEventListener('click', loadWoPlan);
  els.woPlanApply?.addEventListener('click', applyWoPlan);
  els.woReplaceClose?.addEventListener('click', () => els.woReplaceSheet.close());
  els.woReplaceCancel?.addEventListener('click', () =>
    els.woReplaceSheet.close()
  );
  els.woReplaceSlot?.addEventListener('change', () => {
    if (!state.woReplace) return;
    state.woReplace.slot = Number(els.woReplaceSlot.value) || 1;
    loadWoReplace();
  });
  els.woReplaceApply?.addEventListener('click', applyWoReplace);
  els.woCreateClose.addEventListener('click', () => els.woCreateSheet.close());
  els.woCreateCancel.addEventListener('click', () => els.woCreateSheet.close());
  els.woCreateForm.addEventListener('submit', saveWorkOrderCreate);
  els.woCreateQuote.addEventListener('change', fillWoCreateFromQuote);

  els.partNew.addEventListener('click', () => openPartDialog(null));
  els.partPlan?.addEventListener('click', openWoPlanDialog);
  els.partProject?.addEventListener('click', openDesignSubassemblies);
  els.partRefresh.addEventListener('click', () =>
    loadParts(state.partDesign || state.workOrder?.designNo || '')
  );
  els.partBody.addEventListener('click', (event) => {
    const labelBtn = event.target.closest('[data-part-label]');
    if (labelBtn) {
      const part = partById(labelBtn.dataset.partLabel);
      if (part) openPartLabel(part);
      return;
    }
    const editBtn = event.target.closest('[data-part-edit]');
    if (editBtn) {
      const part = partById(editBtn.dataset.partEdit);
      if (part) openPartDialog(part);
    }
  });
  els.stockRefresh?.addEventListener('click', loadPartStock);
  els.stockApply?.addEventListener('click', applyStockFilters);
  els.stockSearch?.addEventListener('input', applyStockFilters);
  els.stockSearch?.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    applyStockFilters();
  });
  els.stockDesignInput?.addEventListener('input', applyStockFilters);
  els.stockDesignInput?.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    applyStockFilters();
  });
  els.stockStats?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-stock-stat]');
    if (btn) setStockStat(btn.dataset.stockStat);
  });
  els.stockBody?.addEventListener('click', (event) => {
    const reserve = event.target.closest('[data-stock-reserve]');
    if (reserve) {
      openStockReserve(reserve.dataset.stockReserve);
      return;
    }
    const release = event.target.closest('[data-stock-release]');
    if (release) {
      releaseStockPart(release.dataset.stockRelease);
      return;
    }
    const location = event.target.closest('[data-stock-location]');
    if (location) {
      openStockLocation(location.dataset.stockLocation);
      return;
    }
    const disposition = event.target.closest('[data-stock-disposition]');
    if (disposition) {
      openStockDisposition(disposition.dataset.stockDisposition);
    }
  });
  els.stockReserveClose?.addEventListener('click', () =>
    els.stockReserveSheet.close()
  );
  els.stockReserveCancel?.addEventListener('click', () =>
    els.stockReserveSheet.close()
  );
  els.stockReserveApply?.addEventListener('click', applyStockReserve);
  els.stockLocationClose?.addEventListener('click', () =>
    els.stockLocationSheet.close()
  );
  els.stockLocationCancel?.addEventListener('click', () =>
    els.stockLocationSheet.close()
  );
  els.stockLocationApply?.addEventListener('click', applyStockLocation);
  els.stockLocationInput?.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    applyStockLocation();
  });
  els.stockDispositionClose?.addEventListener('click', () =>
    els.stockDispositionSheet.close()
  );
  els.stockDispositionCancel?.addEventListener('click', () =>
    els.stockDispositionSheet.close()
  );
  els.stockDispositionApply?.addEventListener('click', applyStockDisposition);

  els.partClose.addEventListener('click', () => els.partSheet.close());
  els.partCancel.addEventListener('click', () => els.partSheet.close());
  els.partForm.addEventListener('submit', savePart);
  els.partSubassemblies?.addEventListener('input', (event) => {
    const row = event.target.closest('[data-subassembly-row]');
    if (row) refreshSubassemblyRow(row);
  });
  els.partSubassemblies?.addEventListener('change', (event) => {
    const row = event.target.closest('[data-subassembly-row]');
    if (row) refreshSubassemblyRow(row);
  });
  [els.partMaterial, els.partTemp].forEach((field) => {
    field?.addEventListener('input', () => {
      $$('#partSubassemblies [data-subassembly-row]').forEach(refreshSubassemblyRow);
    });
  });
  els.partMaterial?.addEventListener('change', () => {
    $$('#partSubassemblies [data-subassembly-row]').forEach(refreshSubassemblyRow);
  });
  els.designSubassembliesClose?.addEventListener('click', () =>
    els.designSubassembliesSheet.close()
  );
  els.designSubassembliesCancel?.addEventListener('click', () =>
    els.designSubassembliesSheet.close()
  );
  els.designSubassembliesSave?.addEventListener('click', saveDesignSubassemblies);
  els.designSubassemblyAdd?.addEventListener('click', addDesignSubassemblyRow);
  els.designSubassemblyBody?.addEventListener('input', () => {
    els.designSubassembliesNote.textContent = '';
  });
  els.designSubassemblyBody?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-design-remove]');
    if (btn) removeDesignSubassemblyRow(Number(btn.dataset.designRemove));
  });
  els.partLabelClose.addEventListener('click', () => els.partLabelSheet.close());
  els.partLabelDone.addEventListener('click', () => els.partLabelSheet.close());
  els.partLabelPrint.addEventListener('click', () => {
    if (state.partLabel) printLabel(state.partLabel, adminLang);
  });
  const openNcFromList = (event) => {
    const list = event.target.closest('#woPartsResult')
      ? state.woPartsOffers
      : state.woUnitOffers;
    const rejectBtn = event.target.closest('[data-part-reject]');
    if (rejectBtn) {
      const offer = (list || [])[Number(rejectBtn.dataset.partReject)];
      if (offer) openPartReject(offer);
      return;
    }
    const btn = event.target.closest('[data-nc-open]');
    if (!btn) return;
    const offer = (list || [])[Number(btn.dataset.ncOpen)];
    if (offer) openNonconformity(offer);
  };
  els.woPartsResult?.addEventListener('click', openNcFromList);
  els.woUnitBlockers?.addEventListener('click', openNcFromList);
  els.ncClose?.addEventListener('click', () => els.ncSheet.close());
  els.ncCancel?.addEventListener('click', () => els.ncSheet.close());
  els.ncSave?.addEventListener('click', saveNonconformity);
  els.partRejectClose?.addEventListener('click', () => {
    state.partReject = null;
    els.partRejectSheet.close();
  });
  els.partRejectCancel?.addEventListener('click', () => {
    state.partReject = null;
    els.partRejectSheet.close();
  });
  els.partRejectApply?.addEventListener('click', applyPartReject);

  els.supApply.addEventListener('click', () => {
    state.supQuery = els.supSearch.value.trim();
    state.supDays = Number(els.supPeriod.value) || 180;
    loadSuppliers();
  });
  els.supSearch.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      els.supApply.click();
    }
  });
  els.supPeriod.addEventListener('change', () => els.supApply.click());
  els.supStats?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-sup-stat]');
    if (btn) setSupStat(btn.dataset.supStat);
  });
  els.supBody.addEventListener('click', (event) => {
    const open = event.target.closest('[data-sup-open]');
    if (open) openSupplier(Number(open.dataset.supOpen));
  });
  els.supCsv.addEventListener('click', downloadSupplierCsv);
  els.supClose.addEventListener('click', () => els.supSheet.close());
  els.supDone.addEventListener('click', () => els.supSheet.close());
  els.supToggle.addEventListener('click', supToggleActive);
  els.supRenameBtn.addEventListener('click', supRename);
  els.supFormSave.addEventListener('click', supSaveName);
  els.supFormCancel.addEventListener('click', () => els.supForm.close());
  els.supFormClose.addEventListener('click', () => els.supForm.close());

  els.capaNew.addEventListener('click', openCapaForm);
  els.capaCsv.addEventListener('click', downloadCapaCsv);
  els.capaApply.addEventListener('click', () => {
    state.capaQuery = els.capaSearch.value.trim();
    state.capaFilter = els.capaFilter.value;
    state.capaQuick = '';
    loadCapas();
  });
  els.capaStats?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-capa-stat]');
    if (btn) setCapaStat(btn.dataset.capaStat);
  });
  els.capaSearch.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      els.capaApply.click();
    }
  });
  els.capaFilter.addEventListener('change', () => els.capaApply.click());
  els.capaBody.addEventListener('click', (event) => {
    const open = event.target.closest('[data-capa-open]');
    if (open) openCapa(Number(open.dataset.capaOpen));
  });
  els.capaClose.addEventListener('click', () => els.capaSheet.close());
  els.capaDone.addEventListener('click', () => els.capaSheet.close());
  els.capaHeaderSave.addEventListener('click', capaSaveHeader);
  els.capaSteps.addEventListener('click', (event) => {
    const save = event.target.closest('[data-step-save]');
    const done = event.target.closest('[data-step-done]');
    const undo = event.target.closest('[data-step-undo]');
    const card = event.target.closest('.capa-step');
    if (!card) return;
    const stepNo = Number(card.dataset.step);
    if (save) capaStepAction(stepNo, 'save');
    else if (done) capaStepAction(stepNo, 'done');
    else if (undo) capaStepAction(stepNo, 'undo');
  });
  els.capaVerifySave.addEventListener('click', capaSaveVerifyPlan);
  els.capaPass.addEventListener('click', () => capaSubmitResult('pass'));
  els.capaFail.addEventListener('click', () => capaSubmitResult('fail'));
  els.capaRepeatCheck.addEventListener('change', () => {
    els.capaPass.disabled =
      els.capaRepeatCheck.dataset.locked === '1' || !els.capaRepeatCheck.checked;
  });
  els.capaNcOpen.addEventListener('click', () => {
    if (!state.capa) return;
    els.capaSheet.close();
    openReportSheet('nonconformities', state.capa.ncId);
  });
  els.capaCancel.addEventListener('click', openCapaCancelForm);
  els.capaFormSave.addEventListener('click', capaCreate);
  els.capaFormCancel.addEventListener('click', () => els.capaForm.close());
  els.capaFormClose.addEventListener('click', () => els.capaForm.close());
  els.capaCancelClose.addEventListener('click', () => els.capaCancelForm.close());
  els.capaCancelAbort.addEventListener('click', () => els.capaCancelForm.close());
  els.capaCancelSave.addEventListener('click', capaCancelSubmit);

  els.calNew.addEventListener('click', openCalForm);
  els.calCsv.addEventListener('click', downloadCalCsv);
  els.calApply.addEventListener('click', () => {
    state.calQuery = els.calSearch.value.trim();
    state.calFilter = els.calFilter.value;
    loadCalibrations();
  });
  els.calSearch.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      els.calApply.click();
    }
  });
  els.calFilter.addEventListener('change', () => els.calApply.click());
  els.calStats?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-cal-stat]');
    if (btn) setCalStat(btn.dataset.calStat);
  });
  els.calBody.addEventListener('click', (event) => {
    const open = event.target.closest('[data-cal-open]');
    if (open) openCalibration(Number(open.dataset.calOpen));
  });
  els.calClose.addEventListener('click', () => els.calSheet.close());
  els.calDone.addEventListener('click', () => els.calSheet.close());
  els.calHeaderSave.addEventListener('click', saveCalHeader);
  els.calRecordSave.addEventListener('click', saveCalRecord);
  els.calRetire.addEventListener('click', () => toggleCalRetired(true));
  els.calReactivate.addEventListener('click', () => toggleCalRetired(false));
  els.calFormSave.addEventListener('click', saveCalForm);
  els.calFormCancel.addEventListener('click', () => els.calForm.close());
  els.calFormClose.addEventListener('click', () => els.calForm.close());

  els.fmeaNew.addEventListener('click', openFmeaForm);
  els.fmeaCsv.addEventListener('click', downloadFmeaCsv);
  els.fmeaApply.addEventListener('click', () => {
    state.fmeaQuery = els.fmeaSearch.value.trim();
    state.fmeaFilter = els.fmeaFilter.value;
    loadFmea();
  });
  els.fmeaSearch.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault();
      els.fmeaApply.click();
    }
  });
  els.fmeaFilter.addEventListener('change', () => els.fmeaApply.click());
  els.fmeaStats?.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-fmea-stat]');
    if (btn) setFmeaStat(btn.dataset.fmeaStat);
  });
  els.fmeaBody.addEventListener('click', (event) => {
    const open = event.target.closest('[data-fmea-open]');
    if (open) openFmea(Number(open.dataset.fmeaOpen));
  });
  els.fmeaRows.addEventListener('click', (event) => {
    const edit = event.target.closest('[data-fmea-edit]');
    if (edit) {
      editFmeaRow(Number(edit.dataset.fmeaEdit));
      return;
    }
    const del = event.target.closest('[data-fmea-row-del]');
    if (del) deleteFmeaRow(Number(del.dataset.fmeaRowDel));
  });
  [els.fmeaRowS, els.fmeaRowO, els.fmeaRowD].forEach((input) => {
    input.addEventListener('input', updateFmeaRpn);
  });
  els.fmeaRowSave.addEventListener('click', saveFmeaRow);
  els.fmeaRowCancel.addEventListener('click', resetFmeaRowForm);
  els.fmeaHeaderSave.addEventListener('click', saveFmeaHeader);
  els.fmeaApprove.addEventListener('click', () =>
    fmeaAction('approve', 'admin.fmea.approveConfirm', 'admin.fmea.approved')
  );
  els.fmeaArchive.addEventListener('click', () =>
    fmeaAction('archive', 'admin.fmea.archiveConfirm', 'admin.fmea.archived')
  );
  els.fmeaRestore.addEventListener('click', () =>
    fmeaAction('restore', '', 'admin.fmea.restored')
  );
  els.fmeaRevision.addEventListener('click', () =>
    fmeaAction('reopen', '', 'admin.fmea.revisionStarted')
  );
  els.fmeaDelete.addEventListener('click', () =>
    fmeaAction('delete', 'admin.fmea.deleteConfirm', '')
  );
  els.fmeaClose.addEventListener('click', () => els.fmeaSheet.close());
  els.fmeaDone.addEventListener('click', () => els.fmeaSheet.close());
  els.fmeaFormSave.addEventListener('click', saveFmeaForm);
  els.fmeaFormCancel.addEventListener('click', () => els.fmeaForm.close());
  els.fmeaFormClose.addEventListener('click', () => els.fmeaForm.close());
  els.trMeasureDevice.addEventListener('change', () => {
    state.trMeasureDevice = Number(els.trMeasureDevice.value) || 0;
    updateMeasureDeviceHint();
  });

  if (els.anApply) {
    els.anApply.addEventListener('click', loadAnalytics);
    els.qualityRefresh.addEventListener('click', loadQualityOverview);
    els.anCategory.addEventListener('change', loadAnalytics);
    els.anTest.addEventListener('change', loadAnalytics);
    els.anSupplier.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        loadAnalytics();
      }
    });
    els.anPresetYear.addEventListener('click', () => {
      els.anFrom.value = '2026-01-01';
      els.anTo.value = '2026-12-31';
      loadAnalytics();
    });
    els.anPresetNov.addEventListener('click', () => {
      els.anFrom.value = '2026-11-01';
      els.anTo.value = '2026-11-30';
      loadAnalytics();
    });
  }

  if (els.impactSheet) {
    els.impactClose.addEventListener('click', () => els.impactSheet.close());
    els.impactCloseBtn.addEventListener('click', () => els.impactSheet.close());
    els.impactSheet.addEventListener('click', (event) => {
      if (event.target === els.impactSheet) els.impactSheet.close();
    });
    els.impactRefresh.addEventListener('click', () => {
      if (!impactSpecId) return;
      els.impactRefresh.disabled = true;
      els.impactMsg.className = 'msg';
      els.impactMsg.textContent = t('admin.specs.impactChecking', adminLang);
      openSpecImpact(impactSpecId, true);
    });
    els.impactBody.addEventListener('click', (event) => {
      const open = event.target.closest('[data-impact-open]');
      if (!open) return;
      els.impactSheet.close();
      openReportSheet('nonconformities', Number(open.dataset.impactOpen));
    });
  }
  els.credClose.addEventListener('click', closeCredentials);
  els.credCancel.addEventListener('click', closeCredentials);
  els.tempClose.addEventListener('click', closeTemp);
  els.tempDone.addEventListener('click', closeTemp);
  els.tempCopy.addEventListener('click', async () => {
    const text = `${els.tempUser.textContent} / ${els.tempPass.textContent}`;
    try {
      await navigator.clipboard.writeText(text);
      toast(t('admin.temp.copied', adminLang));
    } catch {
      toast(t('admin.temp.copy', adminLang));
    }
  });

  $('#moduleForm').addEventListener('submit', saveModule);
  $('#editorClose').addEventListener('click', () => els.editor.close());
  $('#editorCancel').addEventListener('click', () => els.editor.close());

  els.healthPanel?.addEventListener('toggle', () => {
    if (els.healthPanel.open && state.owner) loadHealth();
  });
  els.healthRefresh?.addEventListener('click', loadHealth);

  els.modules.addEventListener('click', (event) => {
    const view = event.target.closest('[data-view]');
    const print = event.target.closest('[data-print]');
    const del = event.target.closest('[data-del]');
    const assign = event.target.closest('[data-assign]');
    if (assign) {
      const module = state.modules.find((m) => m.id === Number(assign.dataset.assign));
      if (module) prepareTrainingFromModule(module);
    } else if (view) {
      const module = state.modules.find((m) => m.id === Number(view.dataset.view));
      if (module) openViewer(module);
    } else if (print) {
      const module = state.modules.find((m) => m.id === Number(print.dataset.print));
      if (module) printModule(module);
    } else if (del) {
      deleteModule(Number(del.dataset.del));
    }
  });

  wireReportSheet();
  bindMemory();
  $('#viewerClose').addEventListener('click', () => els.viewer.close());
  $('#viewerPrint').addEventListener('click', () => {
    if (state.viewing) printModule(state.viewing);
  });

  setInterval(() => {
    if (document.hidden || els.app.hidden) return;
    if (state.mode === 'unit') {
      if (!$('#tab-unit').hidden) {
        loadUnitOverview();
        if (state.unitTab === 'cal' && !$('#unit-panel-cal').hidden) loadUnitCalibration();
      }
      return;
    }
    if (!$('#tab-requests').hidden) loadOverview();
    if (!$('#tab-reports').hidden) loadReports();
    if (!$('#tab-fmea').hidden) loadFmea();
    if (!$('#tab-calibration').hidden) loadCalibrations();
    if (state.owner && els.healthPanel?.open && !$('#tab-home').hidden) loadHealth();
  }, 20000);
}

renderDeptOptions(els.mDept, { lang: adminLang });
renderCalibrationDepartmentOptions(els.calDepartment);
renderCalibrationDepartmentOptions(els.calFormDepartment);
bindCompetency();
bindCertProgram();
initOfflineQueue({
  notify: (message) => toast(message),
  onFlush: () => {
    const tab = $('#tab-products');
    if (tab && !tab.hidden) loadProducts();
  }
});
bind();
boot();
