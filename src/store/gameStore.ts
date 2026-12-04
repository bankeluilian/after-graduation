import { create } from 'zustand';
import {
  ActionExecutionLog,
  ActionId,
  ActiveJob,
  BackgroundId,
  BatchAdvanceSummary,
  CharacterProfile,
  CityId,
  DayPlan,
  GameEventChoice,
  GamePhase,
  GameState,
  HouseListing,
  InventoryItem,
  JobListing,
  LeftoverDecision,
  MajorId,
  PackedPlacement,
  TimeSlot,
} from '../engine/types';
import { CITIES } from '../content/cities';
import {
  FURNITURE_CATALOG,
  MALL_ITEMS,
  PACKING_CATALOG,
  PACKING_ITEMS,
} from '../content/items';
import {
  LIFESTYLE_UPGRADES,
  PROPERTY_CATALOG,
  TRAVEL_PACKAGES,
  VEHICLE_CATALOG,
} from '../content/wealth';
import { CAPSULE_PRIZES, CapsulePrizeDef, LIFE_QUESTS } from '../content/quests';
import { HOUSE_LISTINGS } from '../content/houses';
import { JOB_LISTINGS } from '../content/jobs';
import { createInitialChatMessages, createInitialNpcRelations, NPC_PROFILES } from '../content/npcs';
import {
  applyTransaction,
  repayCreditCard,
  roundMoney,
  transferBetweenCashAndSavings,
} from '../engine/economy';
import { calculatePackingSummary } from '../engine/packing';
import { repairLeasedDefect, signLeaseContract } from '../engine/housing';
import {
  createActiveJob,
  evaluatePromotionRequest,
  negotiateJobOffer,
  resolveLaborDispute,
} from '../engine/employment';
import { addSkillXp, applyStatsDelta, canScheduleActionInSlot, executeSlotAction } from '../engine/actions';
import { resolvePlanForDay, runBatchDays, settleEndOfDay } from '../engine/settlement';
import { resolveEventChoice } from '../engine/events';
import { nextInt } from '../engine/rng';
import {
  bookTravelPackage,
  buyInvestment,
  buyLifestyleUpgrade,
  prepayMortgage,
  purchaseProperty,
  purchaseVehicle,
  redeemInvestment,
} from '../engine/wealth';
import { formatDateLabel, getWeeklyCityTrend, isWorkday, rollCityWeather } from '../engine/clock';
import { playSfx } from '../engine/sound';
import {
  clearGameAuto,
  loadGameAuto,
  migrateSaveEnvelope,
  saveGameAuto,
  SAVE_VERSION,
} from '../storage/saveDb';

export function createInitialGameState(seed = 20260701): GameState {
  const defaultCity = CITIES.hangzhou;
  const w = rollCityWeather(seed, defaultCity, 7);

  return {
    version: SAVE_VERSION,
    phase: 'title',
    rngState: w.nextState,
    day: 1,
    year: 1,
    month: 7,
    dayOfMonth: 1,
    weekdayIndex: 0,
    weather: w.weather,
    temperature: w.temperature,
    character: {
      name: '林小夏',
      age: 22,
      education: '本科',
      major: 'media',
      genderStyle: '女生',
      background: 'ordinary',
      personality: '乐观探索',
      monthlyAllowance: 0,
    },
    cityId: 'hangzhou',
    accounts: {
      cash: 6000,
      savings: 0,
      creditDebt: 0,
      creditLimit: 5000,
      housingFund: 0,
      housingDeposit: 0,
      assetsValue: 0,
    },
    ledger: [
      {
        id: 'tx_init',
        day: 1,
        year: 1,
        month: 7,
        dayOfMonth: 1,
        account: 'cash',
        type: 'income',
        category: 'allowance',
        amount: 6000,
        balanceAfter: 6000,
        title: '毕业启动资金',
        note: '带着积蓄与期待离开校园',
      },
    ],
    stats: {
      health: 88,
      energy: 90,
      mood: 78,
      stress: 22,
      hunger: 80,
      hygiene: 85,
      sleepQuality: 80,
    },
    skills: {
      cooking: { level: 1, xp: 10 },
      repair: { level: 1, xp: 0 },
      resilience: { level: 1, xp: 10 },
      career: { level: 1, xp: 15 },
      finance: { level: 1, xp: 10 },
    },
    packedItems: ['laptop', 'clothes_daily', 'toiletries'],
    inventory: [],
    dormExaminedHotspots: [],
    lease: null,
    job: null,
    appliedJobIds: [],
    pendingOfferJobId: null,
    pendingOfferSalary: null,
    dayPlan: {
      morning: null,
      afternoon: null,
      evening: null,
      lateNight: null,
    },
    lastDayPlan: null,
    workdayTemplate: {
      morning: 'work_focus',
      afternoon: 'work_focus',
      evening: 'cook_meal',
      lateNight: 'sleep_early',
    },
    restdayTemplate: {
      morning: 'clean_room',
      afternoon: 'exercise',
      evening: 'cook_meal',
      lateNight: 'sleep_early',
    },
    autoApplyTemplate: true,
    completedSlots: [],
    dailyLogs: [],
    npcs: createInitialNpcRelations(),
    chatMessages: createInitialChatMessages(defaultCity.name),
    pet: {
      adopted: false,
      name: '年糕',
      species: 'cat',
      hunger: 85,
      hygiene: 90,
      health: 95,
      mood: 88,
      intimacy: 20,
      daysOwned: 0,
    },
    sideHustle: {
      followers: 24,
      postsPublished: 0,
      freelanceDone: 0,
      stallRuns: 0,
      totalIncome: 0,
    },
    album: [
      {
        id: 'photo_grad_day',
        day: 1,
        dateLabel: formatDateLabel(1, 7, 1, 0),
        title: '毕业离校这一天',
        caption: '拖着塞满行李箱的回忆，准备奔赴下一场山海。',
        category: '毕业',
        image: './assets/scenes/dorm_opening.png',
      },
    ],
    achievements: ['踏出校门'],
    tax: {
      year: 1,
      cumulativeGross: 0,
      cumulativeSocial: 0,
      cumulativeSpecialDeduction: 0,
      cumulativeTaxPaid: 0,
      settledYears: [],
      previousYearArchive: null,
    },
    monthlyBudget: 3500,
    pendingEvent: null,
    lastEventDay: {},
    preservedMeatMealsLeft: 0,
    ownedProperty: null,
    ownedVehicle: null,
    investments: {},
    marketIndex: 1000,
    purchasedLifestyleIds: [],
    travelCount: 0,
    claimedQuestIds: [],
    partnerNpcId: null,
    collectedCapsules: [],
    capsulePlaysToday: 0,
    capsuleLastDay: 1,
    soloStudioActive: false,
    petContestLastDay: 0,
  };
}

export type ActiveScreen =
  | 'home'
  | 'schedule'
  | 'phone'
  | 'map'
  | 'profile'
  | 'jobs'
  | 'housing'
  | 'finance'
  | 'skills'
  | 'social'
  | 'shop'
  | 'sidehustle'
  | 'pet'
  | 'album'
  | 'gov'
  | 'secondhand'
  | 'wealth';

interface GameStore {
  game: GameState;
  activeScreen: ActiveScreen;
  toast: string | null;
  hasSavedGame: boolean;
  savedPreviewLabel: string | null;
  lastSettlementNotices: string[];
  lastBatchSummary: BatchAdvanceSummary | null;
  setActiveScreen: (screen: ActiveScreen) => void;
  setToast: (msg: string | null) => void;
  clearSettlementNotices: () => void;
  clearBatchSummary: () => void;

  // Save / Init
  hydrateFromSave: () => Promise<void>;
  startNewGame: () => void;
  continueSavedGame: () => Promise<void>;
  resetAllAndRestart: () => Promise<void>;

  // Onboarding Flow
  setPhase: (phase: GamePhase) => void;
  examineDormHotspot: (hotspotId: string) => void;
  configureCharacter: (patch: Partial<CharacterProfile> & { initialFunds?: number }) => void;
  finishPacking: (
    placements: PackedPlacement[],
    leftoverDecisions: Record<string, LeftoverDecision>
  ) => void;
  chooseCityAndDepart: (cityId: CityId) => void;

  // Daily Loop & Schedule
  setSlotAction: (slot: TimeSlot, actionId: ActionId | null) => void;
  executeSingleSlot: (slot: TimeSlot) => void;
  executeFullDayAndAdvance: () => ActionExecutionLog[];
  copyYesterdayPlan: () => void;
  saveCurrentAsTemplate: (kind: 'workday' | 'restday') => void;
  applyRoutinePreset: (preset: 'balanced' | 'hustler' | 'sidehustle') => void;
  toggleAutoApplyTemplate: (enabled: boolean) => void;
  advanceMultipleDays: (daysCount: 7 | 30) => void;

  // Housing
  signLease: (
    house: HouseListing,
    agreedRent: number,
    discoveredDefectIds: string[],
    repairedDefectIds: string[]
  ) => { ok: boolean; reason?: string };
  buyFurniture: (furnitureId: string) => { ok: boolean; reason?: string };
  repairLeaseDefect: (defectId: string) => { ok: boolean; reason?: string };

  // Property, Vehicles, Finance Investments, Travel & Lifestyle
  buyProperty: (propertyId: string, mode: 'mortgage' | 'full') => { ok: boolean; reason?: string };
  prepayPropertyLoan: (amount: number) => { ok: boolean; reason?: string };
  buyVehicle: (vehicleId: string) => { ok: boolean; reason?: string };
  investInProduct: (productId: string, amount: number) => { ok: boolean; reason?: string };
  redeemInvestmentProduct: (productId: string, ratio: number) => { ok: boolean; reason?: string };
  bookTravel: (travelId: string) => { ok: boolean; reason?: string };
  buyLifestyleItem: (lifestyleId: string) => { ok: boolean; reason?: string };

  // Jobs & Labor Rights
  acceptInterviewOffer: (job: JobListing, salary: number) => void;
  negotiateAndAcceptOffer: (job: JobListing, baseOffer: number, maxOffer: number, requested: number) => {
    accepted: boolean;
    finalSalary: number;
    reply: string;
  };
  resignCurrentJob: () => void;
  fileLaborDispute: (method: '协商' | '投诉' | '仲裁') => string;
  requestPromotion: () => { ok: boolean; message: string };
  startSoloStudio: () => { ok: boolean; message: string };

  // Economy & Shopping
  transferSavings: (direction: 'to_savings' | 'to_cash', amount: number) => void;
  repayCredit: (amount: number) => void;
  setMonthlyBudget: (budget: number) => void;
  withdrawHousingFund: () => { ok: boolean; message: string };
  buyMallItem: (mallId: string) => { ok: boolean; message: string };
  sellPackedOrInventoryItem: (itemId: string) => void;
  playCapsuleMachine: () => { ok: boolean; message: string; prize?: CapsulePrizeDef };

  // Social & Pets
  replyToChat: (msgId: string, choiceId: string) => void;
  chatWithNpc: (npcId: string) => string;
  goOnDateOrHangout: (npcId: string) => { ok: boolean; message: string };
  sendNpcGift: (npcId: string, tier: 'snack' | 'luxury') => { ok: boolean; message: string };
  invitePartnerCoLive: (npcId: string) => { ok: boolean; message: string };
  adoptPet: (species: 'cat' | 'dog', name: string) => { ok: boolean; message: string };
  carePet: (kind: 'feed' | 'bath') => { ok: boolean; message: string };
  enterPetContest: () => { ok: boolean; message: string };

  // Quests, Relocation & Save Restore
  claimLifeQuest: (questId: string) => { ok: boolean; message: string };
  relocateToCity: (targetCityId: CityId) => { ok: boolean; message: string };
  importSaveState: (jsonText: string) => Promise<{ ok: boolean; message: string }>;

  // Events
  resolvePendingEvent: (choice: GameEventChoice) => string;
}

const persist = (state: GameState) => {
  if (state.phase !== 'title') {
    void saveGameAuto(state);
  }
};

export const useGameStore = create<GameStore>((set, get) => ({
  game: createInitialGameState(),
  activeScreen: 'home',
  toast: null,
  hasSavedGame: false,
  savedPreviewLabel: null,
  lastSettlementNotices: [],
  lastBatchSummary: null,

  setActiveScreen: (screen) => set({ activeScreen: screen }),
  setToast: (msg) => set({ toast: msg }),
  clearSettlementNotices: () => set({ lastSettlementNotices: [] }),
  clearBatchSummary: () => set({ lastBatchSummary: null }),

  hydrateFromSave: async () => {
    const env = await loadGameAuto();
    if (env && env.state) {
      const s = env.state;
      set({
        hasSavedGame: true,
        savedPreviewLabel: `${s.character.name} · ${CITIES[s.cityId]?.name ?? '杭城'} · 第${s.day}天`,
      });
    }
  },

  startNewGame: () => {
    const fresh = createInitialGameState(Date.now() & 0x7fffffff);
    fresh.phase = 'dorm_opening';
    set({ game: fresh, activeScreen: 'home', lastSettlementNotices: [] });
  },

  continueSavedGame: async () => {
    const env = await loadGameAuto();
    if (env && env.state) {
      set({ game: env.state, activeScreen: 'home', toast: '欢迎回来，继续经营你的小日子～' });
    }
  },

  resetAllAndRestart: async () => {
    await clearGameAuto();
    const fresh = createInitialGameState(Date.now() & 0x7fffffff);
    set({
      game: fresh,
      activeScreen: 'home',
      hasSavedGame: false,
      savedPreviewLabel: null,
      lastSettlementNotices: [],
    });
  },

  setPhase: (phase) =>
    set((s) => {
      const next = { ...s.game, phase };
      persist(next);
      return { game: next };
    }),

  examineDormHotspot: (hotspotId) =>
    set((s) => {
      if (s.game.dormExaminedHotspots.includes(hotspotId)) return s;
      const next = {
        ...s.game,
        dormExaminedHotspots: [...s.game.dormExaminedHotspots, hotspotId],
      };
      return { game: next };
    }),

  configureCharacter: (patch) =>
    set((s) => {
      const { initialFunds, ...charPatch } = patch;
      const nextChar: CharacterProfile = { ...s.game.character, ...charPatch };

      // Background effects
      let funds = initialFunds ?? s.game.accounts.cash;
      let nextSkills = { ...s.game.skills };
      let allowance = nextChar.monthlyAllowance;

      if (charPatch.background) {
        const bg: BackgroundId = charPatch.background;
        if (bg === 'welloff' && initialFunds === undefined) funds = 15000;
        if (bg === 'ordinary' && initialFunds === undefined) funds = 6000;
        if (bg === 'independent') {
          allowance = 0;
          nextSkills = addSkillXp(nextSkills, 'resilience', 40).skills;
        } else if (bg === 'family_support') {
          allowance = 1200;
        } else if (bg === 'skilled') {
          nextSkills = addSkillXp(nextSkills, 'career', 70).skills;
        } else if (bg === 'fresh_zero') {
          nextSkills = {
            cooking: { level: 1, xp: 0 },
            repair: { level: 1, xp: 0 },
            resilience: { level: 1, xp: 0 },
            career: { level: 1, xp: 0 },
            finance: { level: 1, xp: 0 },
          };
        }
      }

      if (charPatch.major) {
        const major: MajorId = charPatch.major;
        if (major === 'cs' || major === 'business') {
          nextSkills = addSkillXp(nextSkills, 'finance', 20).skills;
        }
      }

      nextChar.monthlyAllowance = allowance;

      const nextAccounts = {
        ...s.game.accounts,
        cash: roundMoney(funds),
      };
      const nextLedger = s.game.ledger.map((item, idx) =>
        idx === s.game.ledger.length - 1 && item.id === 'tx_init'
          ? { ...item, amount: roundMoney(funds), balanceAfter: roundMoney(funds) }
          : item
      );

      const next: GameState = {
        ...s.game,
        character: nextChar,
        accounts: nextAccounts,
        ledger: nextLedger,
        skills: nextSkills,
      };
      return { game: next };
    }),

  finishPacking: (placements, leftoverDecisions) =>
    set((s) => {
      const summary = calculatePackingSummary(
        placements,
        leftoverDecisions,
        PACKING_ITEMS,
        PACKING_CATALOG
      );
      const ownedSet = new Set([...summary.packedIds, ...summary.shippedIds]);
      const ctx = {
        day: s.game.day,
        year: s.game.year,
        month: s.game.month,
        dayOfMonth: s.game.dayOfMonth,
      };

      let nextAcc = { ...s.game.accounts };
      let nextLedger = [...s.game.ledger];

      if (summary.resaleIncome > 0) {
        const res = applyTransaction(nextAcc, nextLedger, ctx, {
          account: 'cash',
          type: 'income',
          category: 'resale',
          amount: summary.resaleIncome,
          title: '离校校园二手清仓收入',
          note: `出掉 ${summary.soldIds.length} 件闲置物品`,
        });
        nextAcc = res.accounts;
        nextLedger = res.ledger;
      }

      if (summary.shippingCost > 0) {
        const res = applyTransaction(nextAcc, nextLedger, ctx, {
          account: 'cash',
          type: 'expense',
          category: 'shipping',
          amount: summary.shippingCost,
          title: '跨城行李快递寄送费',
          note: `寄送 ${summary.shippedIds.length} 件大件行李`,
        });
        nextAcc = res.accounts;
        nextLedger = res.ledger;
      }

      let nextSkills = { ...s.game.skills };
      if (ownedSet.has('toolbox')) {
        nextSkills = addSkillXp(nextSkills, 'repair', 35).skills;
      }
      if (ownedSet.has('books')) {
        nextSkills = addSkillXp(nextSkills, 'career', 25).skills;
      }

      let nextStats = { ...s.game.stats };
      if (ownedSet.has('toiletries')) {
        nextStats = applyStatsDelta(nextStats, { hygiene: 10 });
      }
      if (ownedSet.has('album')) {
        nextStats = applyStatsDelta(nextStats, { mood: 6 });
      }

      const inventory: InventoryItem[] = Array.from(ownedSet).map((id) => {
        const def = PACKING_CATALOG[id];
        return {
          id: def.id,
          name: def.name,
          icon: def.icon,
          kind: id === 'preserved_meat' ? 'food' : 'tool',
          quantity: 1,
          resaleValue: def.resaleValue,
          description: def.perkSummary,
        };
      });

      const next: GameState = {
        ...s.game,
        phase: 'city_select',
        packedItems: Array.from(ownedSet),
        inventory,
        accounts: nextAcc,
        ledger: nextLedger,
        skills: nextSkills,
        stats: nextStats,
        preservedMeatMealsLeft: ownedSet.has('preserved_meat') ? 6 : 0,
      };
      return { game: next };
    }),

  chooseCityAndDepart: (cityId) =>
    set((s) => {
      const city = CITIES[cityId];
      const ctx = {
        day: s.game.day,
        year: s.game.year,
        month: s.game.month,
        dayOfMonth: s.game.dayOfMonth,
      };
      const ticketRes = applyTransaction(s.game.accounts, s.game.ledger, ctx, {
        account: 'cash',
        type: 'expense',
        category: 'commute',
        amount: city.transitTicketFromDorm,
        title: `前往${city.name}的单程车票`,
        note: '毕业出发！',
      });
      const w = rollCityWeather(s.game.rngState, city, s.game.month);
      const next: GameState = {
        ...s.game,
        phase: 'playing',
        cityId,
        weather: w.weather,
        temperature: w.temperature,
        rngState: w.nextState,
        accounts: ticketRes.accounts,
        ledger: ticketRes.ledger,
        chatMessages: createInitialChatMessages(city.name),
        album: [
          {
            id: `photo_arrive_${cityId}`,
            day: 1,
            dateLabel: formatDateLabel(s.game.year, s.game.month, s.game.dayOfMonth, s.game.weekdayIndex),
            title: `初抵${city.name}`,
            caption: `拖着行李箱走出${city.name}车站，风里都是自由又未知的新生活气息。`,
            category: '生活',
            image: city.thumb,
          },
          ...s.game.album,
        ],
      };
      persist(next);
      return {
        game: next,
        activeScreen: 'home',
        toast: `欢迎来到${city.name}！先去手机「安居家」找个落脚处，再去「招聘通」投递简历吧～`,
      };
    }),

  setSlotAction: (slot, actionId) =>
    set((s) => {
      if (actionId !== null) {
        const chk = canScheduleActionInSlot(s.game, slot, actionId);
        if (!chk.allowed) {
          return { toast: chk.reason ?? '此时段无法安排该行动' };
        }
      }
      const next: GameState = {
        ...s.game,
        dayPlan: {
          ...s.game.dayPlan,
          [slot]: actionId,
        },
      };
      persist(next);
      return { game: next };
    }),

  executeSingleSlot: (slot) =>
    set((s) => {
      const actionId = s.game.dayPlan[slot];
      if (!actionId) {
        return { toast: '请先为该时段选择一个行动' };
      }
      if (s.game.completedSlots.includes(slot)) {
        return { toast: '这个时段已经完成啦' };
      }
      const city = CITIES[s.game.cityId];
      const { state: next, log } = executeSlotAction(s.game, slot, actionId, city);
      persist(next);
      return { game: next, toast: log.summary };
    }),

  executeFullDayAndAdvance: () => {
    const s = get();
    const city = CITIES[s.game.cityId];
    let cur = { ...s.game };
    const logs: ActionExecutionLog[] = [];
    const slots: TimeSlot[] = ['morning', 'afternoon', 'evening', 'lateNight'];

    for (const slot of slots) {
      if (cur.completedSlots.includes(slot)) continue;
      const act = cur.dayPlan[slot];
      if (act) {
        const res = executeSlotAction(cur, slot, act, city);
        cur = res.state;
        logs.push(res.log);
      }
    }

    const settled = settleEndOfDay(cur, city);
    persist(settled.state);
    set({
      game: settled.state,
      lastSettlementNotices: settled.notices,
      toast: `已度过第 ${s.game.day} 天，迎来新的一天！`,
    });
    return logs;
  },

  copyYesterdayPlan: () =>
    set((s) => {
      if (!s.game.lastDayPlan) {
        return { toast: '还没有昨日的日程记录，先过完第一天或直接选用预设模板吧～' };
      }
      const nextPlan = resolvePlanForDay(s.game, s.game.lastDayPlan);
      // Preserve any already completed slots today
      for (const doneSlot of s.game.completedSlots) {
        nextPlan[doneSlot] = s.game.dayPlan[doneSlot];
      }
      const next = { ...s.game, dayPlan: nextPlan };
      persist(next);
      return { game: next, toast: '已一键复制昨日可复用时段安排！' };
    }),

  saveCurrentAsTemplate: (kind) =>
    set((s) => {
      const tpl: DayPlan = { ...s.game.dayPlan };
      const next: GameState =
        kind === 'workday'
          ? { ...s.game, workdayTemplate: tpl, autoApplyTemplate: true }
          : { ...s.game, restdayTemplate: tpl, autoApplyTemplate: true };
      persist(next);
      return {
        game: next,
        toast: `已设为${kind === 'workday' ? '工作日' : '休息日'}默认作息模板，并开启自动沿用！`,
      };
    }),

  applyRoutinePreset: (preset) =>
    set((s) => {
      const presets: Record<
        'balanced' | 'hustler' | 'sidehustle',
        { label: string; work: DayPlan; rest: DayPlan }
      > = {
        balanced: {
          label: '🌱 养生攒钱流',
          work: {
            morning: 'work_focus',
            afternoon: 'work_focus',
            evening: 'cook_meal',
            lateNight: 'sleep_early',
          },
          rest: {
            morning: 'clean_room',
            afternoon: 'exercise',
            evening: 'cook_meal',
            lateNight: 'sleep_early',
          },
        },
        hustler: {
          label: '💼 职场冲刺流',
          work: {
            morning: 'work_proactive',
            afternoon: 'work_focus',
            evening: 'study_career',
            lateNight: 'meditate_rest',
          },
          rest: {
            morning: 'apply_jobs',
            afternoon: 'study_career',
            evening: 'social_hangout',
            lateNight: 'sleep_early',
          },
        },
        sidehustle: {
          label: '🎬 副业创收流',
          work: {
            morning: 'work_focus',
            afternoon: 'work_focus',
            evening: 'side_content',
            lateNight: 'sleep_early',
          },
          rest: {
            morning: 'parttime_delivery',
            afternoon: 'side_content',
            evening: 'cook_meal',
            lateNight: 'sleep_early',
          },
        },
      };
      const chosen = presets[preset];
      const onWork = s.game.job !== null && isWorkday(s.game.weekdayIndex, s.game.job.scheduleType, s.game.day);
      const targetToday = resolvePlanForDay(s.game, onWork ? chosen.work : chosen.rest);
      for (const doneSlot of s.game.completedSlots) {
        targetToday[doneSlot] = s.game.dayPlan[doneSlot];
      }
      const next: GameState = {
        ...s.game,
        workdayTemplate: chosen.work,
        restdayTemplate: chosen.rest,
        autoApplyTemplate: true,
        dayPlan: targetToday,
      };
      persist(next);
      return {
        game: next,
        toast: `已启用「${chosen.label}」作息模板，并自动填好今日日程！`,
      };
    }),

  toggleAutoApplyTemplate: (enabled) =>
    set((s) => {
      const next = { ...s.game, autoApplyTemplate: enabled };
      persist(next);
      return {
        game: next,
        toast: enabled ? '已开启：跨天自动沿用工作日/休息日模板' : '已关闭：每天手动自由安排日程',
      };
    }),

  advanceMultipleDays: (daysCount) => {
    const s = get();
    const city = CITIES[s.game.cityId];
    const { state: next, summary } = runBatchDays(s.game, city, daysCount);
    persist(next);
    set({
      game: next,
      lastBatchSummary: summary,
      lastSettlementNotices: [],
      toast: `已按模板连续推进 ${summary.daysSimulated} 天！`,
    });
  },

  signLease: (house, agreedRent, discoveredDefectIds, repairedDefectIds) => {
    const s = get();
    if (s.game.ownedProperty && s.game.ownedProperty.cityId === s.game.cityId) {
      return {
        ok: false,
        reason: `你在本城已拥有「${s.game.ownedProperty.title}」，无需再租房；如需换大房子可去「置业·享乐」置换升级！`,
      };
    }
    const ctx = {
      day: s.game.day,
      year: s.game.year,
      month: s.game.month,
      dayOfMonth: s.game.dayOfMonth,
    };
    const res = signLeaseContract({
      house,
      agreedRent,
      discoveredDefectIds,
      repairedDefectIds,
      accounts: s.game.accounts,
      ledger: s.game.ledger,
      ctx,
      existingLease: s.game.lease,
    });
    if (!res.ok || !res.lease) {
      return { ok: false, reason: res.reason };
    }

    let nextAchievements = [...s.game.achievements];
    if (!nextAchievements.includes('安身之所')) {
      nextAchievements.push('安身之所');
    }
    const nextAlbum = !s.game.album.some((a) => a.id === 'milestone_first_house')
      ? [
          {
            id: 'milestone_first_house',
            day: s.game.day,
            dateLabel: formatDateLabel(s.game.year, s.game.month, s.game.dayOfMonth, s.game.weekdayIndex),
            title: `租下了自己的小窝：${house.title}`,
            caption: `虽然房间不大，但关上门的那一刻，在这座城市终于有了一个真正属于自己的落脚点。`,
            category: '安居' as const,
            image: house.sceneImage,
          },
          ...s.game.album,
        ]
      : s.game.album;

    const nextNpcs = { ...s.game.npcs };
    if (nextNpcs.landlady) {
      nextNpcs.landlady = {
        ...nextNpcs.landlady,
        met: true,
        affinity: Math.min(100, nextNpcs.landlady.affinity + 8),
      };
    }

    const next: GameState = {
      ...s.game,
      accounts: res.accounts,
      ledger: res.ledger,
      lease: res.lease,
      npcs: nextNpcs,
      stats: applyStatsDelta(s.game.stats, { mood: +14, stress: -10 }),
      achievements: nextAchievements,
      album: nextAlbum,
    };
    persist(next);
    set({
      game: next,
      toast: `签约成功！入住「${house.title}」，月租 ¥${agreedRent}！`,
    });
    return { ok: true };
  },

  buyFurniture: (furnitureId) => {
    const s = get();
    const activeHomeFurnIds = s.game.ownedProperty?.furnitureIds ?? s.game.lease?.furnitureIds;
    if (!s.game.lease && !s.game.ownedProperty) {
      return { ok: false, reason: '还没有稳定居所，买了家具没地方摆哦，先去租房或买房吧！' };
    }
    if (activeHomeFurnIds?.includes(furnitureId)) {
      return { ok: false, reason: '这件家具已经布置在家里啦～' };
    }
    const item = FURNITURE_CATALOG.find((f) => f.id === furnitureId);
    if (!item) return { ok: false, reason: '未找到家具信息' };
    const isDiscountWeek = getWeeklyCityTrend(s.game.day).id === 'discount';
    const finalPrice = isDiscountWeek ? Math.round(item.price * 0.85) : item.price;
    if (s.game.accounts.cash + s.game.accounts.savings < finalPrice) {
      return { ok: false, reason: `资金不足，购买「${item.name}」需要 ¥${finalPrice}` };
    }
    const ctx = {
      day: s.game.day,
      year: s.game.year,
      month: s.game.month,
      dayOfMonth: s.game.dayOfMonth,
    };
    const tx = applyTransaction(s.game.accounts, s.game.ledger, ctx, {
      account: 'cash',
      type: 'expense',
      category: 'shopping',
      amount: finalPrice,
      title: `添置家具：${item.name}${isDiscountWeek ? '（软装节85折）' : ''}`,
    });
    tx.accounts.assetsValue = roundMoney(tx.accounts.assetsValue + Math.round(finalPrice * 0.6));

    const next: GameState = {
      ...s.game,
      accounts: tx.accounts,
      ledger: tx.ledger,
      lease: s.game.lease
        ? {
            ...s.game.lease,
            comfortBonus: s.game.lease.comfortBonus + item.comfortBonus,
            furnitureIds: [...s.game.lease.furnitureIds, furnitureId],
          }
        : null,
      ownedProperty: s.game.ownedProperty
        ? {
            ...s.game.ownedProperty,
            comfortBonus: s.game.ownedProperty.comfortBonus + item.comfortBonus,
            furnitureIds: [...s.game.ownedProperty.furnitureIds, furnitureId],
          }
        : null,
      stats: applyStatsDelta(s.game.stats, { mood: +10, stress: -6 }),
      inventory: [
        ...s.game.inventory,
        {
          id: `furn_${item.id}`,
          name: item.name,
          icon: item.icon,
          kind: 'furniture',
          quantity: 1,
          resaleValue: Math.round(finalPrice * 0.55),
          description: `提升房间舒适度 +${item.comfortBonus}`,
        },
      ],
    };
    persist(next);
    playSfx('coin');
    set({
      game: next,
      toast: `已布置「${item.name}」${isDiscountWeek ? `（本周85折 ¥${finalPrice}）` : ''}，家里更温馨啦（舒适度 +${item.comfortBonus}）！`,
    });
    return { ok: true };
  },

  repairLeaseDefect: (defectId) => {
    const s = get();
    if (!s.game.lease) {
      return { ok: false, reason: '还没有签约租房，先挑选一套小窝入住吧～' };
    }
    const leasedHouse = HOUSE_LISTINGS.find((h) => h.id === s.game.lease!.houseId);
    const defect = leasedHouse?.defects.find((d) => d.id === defectId);
    if (!defect) {
      return { ok: false, reason: '未找到该房屋隐患记录。' };
    }
    const ctx = {
      day: s.game.day,
      year: s.game.year,
      month: s.game.month,
      dayOfMonth: s.game.dayOfMonth,
    };
    const res = repairLeasedDefect({
      lease: s.game.lease,
      defect,
      repairSkillLevel: s.game.skills.repair.level,
      accounts: s.game.accounts,
      ledger: s.game.ledger,
      ctx,
    });
    if (!res.ok) {
      return { ok: false, reason: res.reason };
    }
    const xpRes = addSkillXp(s.game.skills, 'repair', res.skillXpGain);
    const next: GameState = {
      ...s.game,
      accounts: res.accounts,
      ledger: res.ledger,
      lease: res.lease,
      skills: xpRes.skills,
      stats: applyStatsDelta(s.game.stats, { mood: +8, stress: -5 }),
    };
    persist(next);
    playSfx('success');
    const lvTip = xpRes.leveledUpTo ? `（家居维修升至 Lv.${xpRes.leveledUpTo}！）` : '';
    set({
      game: next,
      toast: `${res.diyDiscounted ? '🛠️ DIY 改造完成' : '🔧 修缮完成'}「${defect.label}」，舒适度 +${res.comfortGain}${lvTip}`,
    });
    return { ok: true };
  },

  buyProperty: (propertyId, mode) => {
    const s = get();
    const def = PROPERTY_CATALOG.find((p) => p.id === propertyId);
    if (!def) return { ok: false, reason: '未找到房产信息' };
    const res = purchaseProperty({ state: s.game, def, mode });
    if (!res.ok) return { ok: false, reason: res.reason };
    persist(res.state);
    playSfx('success');
    set({ game: res.state, toast: res.message ?? '置业成功！' });
    return { ok: true };
  },

  prepayPropertyLoan: (amount) => {
    const s = get();
    const res = prepayMortgage(s.game, amount);
    if (!res.ok) return { ok: false, reason: res.reason };
    persist(res.state);
    playSfx('coin');
    set({ game: res.state, toast: res.message ?? '提前还贷成功！' });
    return { ok: true };
  },

  buyVehicle: (vehicleId) => {
    const s = get();
    const def = VEHICLE_CATALOG.find((v) => v.id === vehicleId);
    if (!def) return { ok: false, reason: '未找到车辆信息' };
    const res = purchaseVehicle(s.game, def);
    if (!res.ok) return { ok: false, reason: res.reason };
    persist(res.state);
    playSfx('success');
    set({ game: res.state, toast: res.message ?? '提车大吉！' });
    return { ok: true };
  },

  investInProduct: (productId, amount) => {
    const s = get();
    const res = buyInvestment(s.game, productId, amount);
    if (!res.ok) return { ok: false, reason: res.reason };
    persist(res.state);
    playSfx('coin');
    set({ game: res.state, toast: res.message ?? '申购成功！' });
    return { ok: true };
  },

  redeemInvestmentProduct: (productId, ratio) => {
    const s = get();
    const res = redeemInvestment(s.game, productId, ratio);
    if (!res.ok) return { ok: false, reason: res.reason };
    persist(res.state);
    playSfx('coin');
    set({ game: res.state, toast: res.message ?? '赎回成功！' });
    return { ok: true };
  },

  bookTravel: (travelId) => {
    const s = get();
    const pkg = TRAVEL_PACKAGES.find((t) => t.id === travelId);
    if (!pkg) return { ok: false, reason: '未找到旅游线路' };
    const res = bookTravelPackage(s.game, pkg);
    if (!res.ok) return { ok: false, reason: res.reason };
    persist(res.state);
    set({ game: res.state, toast: res.message ?? '旅途愉快！' });
    return { ok: true };
  },

  buyLifestyleItem: (lifestyleId) => {
    const s = get();
    const item = LIFESTYLE_UPGRADES.find((l) => l.id === lifestyleId);
    if (!item) return { ok: false, reason: '未找到品质项目' };
    const res = buyLifestyleUpgrade(s.game, item);
    if (!res.ok) return { ok: false, reason: res.reason };
    persist(res.state);
    set({ game: res.state, toast: res.message ?? '升级成功！' });
    return { ok: true };
  },

  acceptInterviewOffer: (job, salary) =>
    set((s) => {
      const activeJob: ActiveJob = createActiveJob(job, salary, s.game.day);
      const onWorkday = isWorkday(s.game.weekdayIndex, activeJob.scheduleType, s.game.day);
      const nextNpcs = { ...s.game.npcs };
      if (nextNpcs.hr) nextNpcs.hr = { ...nextNpcs.hr, met: true, affinity: Math.min(100, nextNpcs.hr.affinity + 12) };
      if (nextNpcs.colleague) nextNpcs.colleague = { ...nextNpcs.colleague, met: true, affinity: Math.min(100, nextNpcs.colleague.affinity + 10) };

      const nextAlbum = !s.game.album.some((a) => a.id === 'milestone_first_job')
        ? [
            {
              id: 'milestone_first_job',
              day: s.game.day,
              dateLabel: formatDateLabel(s.game.year, s.game.month, s.game.dayOfMonth, s.game.weekdayIndex),
              title: `拿到 Offer 入职${job.companyName}`,
              caption: `月薪 ¥${salary} 的「${job.title}」，成为一名正式打工人！`,
              category: '职场' as const,
              image: './assets/scenes/street_thumb.png',
            },
            ...s.game.album,
          ]
        : s.game.album;

      const nextAchievements = s.game.achievements.includes('第一份Offer')
        ? s.game.achievements
        : [...s.game.achievements, '第一份Offer'];

      const next: GameState = {
        ...s.game,
        job: activeJob,
        appliedJobIds: s.game.appliedJobIds.includes(job.id)
          ? s.game.appliedJobIds
          : [...s.game.appliedJobIds, job.id],
        pendingOfferJobId: null,
        pendingOfferSalary: null,
        npcs: nextNpcs,
        dayPlan: {
          ...s.game.dayPlan,
          morning: onWorkday && !s.game.completedSlots.includes('morning') ? 'work_focus' : s.game.dayPlan.morning,
          afternoon: onWorkday && !s.game.completedSlots.includes('afternoon') ? 'work_focus' : s.game.dayPlan.afternoon,
        },
        stats: applyStatsDelta(s.game.stats, { mood: +16, stress: -8 }),
        album: nextAlbum,
        achievements: nextAchievements,
      };
      persist(next);
      return {
        game: next,
        toast: `恭喜入职「${job.companyName} · ${job.title}」，月薪 ¥${salary}（每月${job.paydayOfMonth}号发薪）！`,
      };
    }),

  negotiateAndAcceptOffer: (job, baseOffer, maxOffer, requested) => {
    const result = negotiateJobOffer({
      offeredSalary: baseOffer,
      maxNegotiableSalary: maxOffer,
      requestedSalary: requested,
    });
    if (result.accepted) {
      get().acceptInterviewOffer(job, result.finalSalary);
    }
    return result;
  },

  resignCurrentJob: () =>
    set((s) => {
      if (!s.game.job) return s;
      const oldCompany = s.game.job.companyName;
      const next: GameState = {
        ...s.game,
        job: null,
        dayPlan: {
          ...s.game.dayPlan,
          morning: s.game.completedSlots.includes('morning') ? s.game.dayPlan.morning : null,
          afternoon: s.game.completedSlots.includes('afternoon') ? s.game.dayPlan.afternoon : null,
        },
      };
      persist(next);
      return { game: next, toast: `已办理从「${oldCompany}」离职手续，可以重新筛选理想岗位了。` };
    }),

  fileLaborDispute: (method) => {
    const s = get();
    if (!s.game.job) return '当前没有在职劳动关系，可回顾保存的流水凭证。';
    const res = resolveLaborDispute(s.game.job, method);
    let next = { ...s.game };
    if (res.success && res.compensation > 0) {
      const ctx = { day: next.day, year: next.year, month: next.month, dayOfMonth: next.dayOfMonth };
      const tx = applyTransaction(next.accounts, next.ledger, ctx, {
        account: 'cash',
        type: 'income',
        category: 'bonus',
        amount: res.compensation,
        title: `劳动维权(${method})获赔`,
        note: res.summary,
      });
      next.accounts = tx.accounts;
      next.ledger = tx.ledger;
      next.job = { ...next.job!, overtimeCount: 0 };
    }
    persist(next);
    set({ game: next, toast: res.summary });
    return res.summary;
  },

  transferSavings: (direction, amount) =>
    set((s) => {
      const ctx = { day: s.game.day, year: s.game.year, month: s.game.month, dayOfMonth: s.game.dayOfMonth };
      const res = transferBetweenCashAndSavings(s.game.accounts, s.game.ledger, ctx, direction, amount);
      if (!res.ok) {
        return {
          toast:
            direction === 'to_savings'
              ? `现金账户余额不足 ¥${amount}（当前现金 ¥${s.game.accounts.cash.toLocaleString()}）`
              : `储蓄账户余额不足 ¥${amount}（当前储蓄 ¥${s.game.accounts.savings.toLocaleString()}）`,
        };
      }
      const next = { ...s.game, accounts: res.accounts, ledger: res.ledger };
      persist(next);
      return {
        game: next,
        toast: direction === 'to_savings' ? `已存入储蓄账户 ¥${amount}` : `已从储蓄取出 ¥${amount} 至现金`,
      };
    }),

  repayCredit: (amount) =>
    set((s) => {
      const ctx = { day: s.game.day, year: s.game.year, month: s.game.month, dayOfMonth: s.game.dayOfMonth };
      const res = repayCreditCard(s.game.accounts, s.game.ledger, ctx, amount);
      if (res.paid <= 0) return { toast: '无需还款或现金余额不足' };
      const next = { ...s.game, accounts: res.accounts, ledger: res.ledger };
      persist(next);
      return { game: next, toast: `已偿还信用账单 ¥${res.paid}` };
    }),

  setMonthlyBudget: (budget) =>
    set((s) => {
      const next = { ...s.game, monthlyBudget: Math.max(1000, Math.round(budget)) };
      persist(next);
      return { game: next, toast: `月度生活预算已设为 ¥${next.monthlyBudget}` };
    }),

  withdrawHousingFund: () => {
    const s = get();
    if (!s.game.lease) {
      return { ok: false, message: '需在当前城市有有效租房记录才可申请租房提取公积金。' };
    }
    if (s.game.accounts.housingFund < 200) {
      return { ok: false, message: '公积金账户余额不足 ¥200，等发薪缴存几期后再提取吧！' };
    }
    const amount = roundMoney(Math.min(s.game.accounts.housingFund, s.game.lease.monthlyRent));
    const ctx = { day: s.game.day, year: s.game.year, month: s.game.month, dayOfMonth: s.game.dayOfMonth };
    const nextAcc = {
      ...s.game.accounts,
      housingFund: roundMoney(s.game.accounts.housingFund - amount),
    };
    const res = applyTransaction(nextAcc, s.game.ledger, ctx, {
      account: 'cash',
      type: 'income',
      category: 'housing_fund_withdraw',
      amount,
      title: '政务服务：租房提取公积金',
      note: `依据「${s.game.lease.houseTitle}」租房合约核定`,
    });
    const next = { ...s.game, accounts: res.accounts, ledger: res.ledger };
    persist(next);
    set({ game: next, toast: `公积金提取审批秒批！¥${amount} 已转入现金账户。` });
    return { ok: true, message: `成功提取 ¥${amount}！` };
  },

  buyMallItem: (mallId) => {
    const s = get();
    const item = MALL_ITEMS.find((m) => m.id === mallId);
    if (!item) return { ok: false, message: '商品已下架' };
    // Evening discount applies if evening/lateNight slots are active or at least 2 slots completed!
    const isEveningDiscount =
      item.eveningDiscount &&
      (s.game.completedSlots.includes('afternoon') || s.game.completedSlots.includes('evening'));
    const finalPrice = isEveningDiscount ? Math.round(item.price * 0.7) : item.price;

    if (s.game.accounts.cash + s.game.accounts.savings < finalPrice) {
      return { ok: false, message: `余额不足 ¥${finalPrice}` };
    }
    if (item.applyEffect.petFood && !s.game.pet.adopted) {
      return { ok: false, message: '你还没有领养猫咪/狗狗哦，领养后就能买罐头啦！' };
    }

    const ctx = { day: s.game.day, year: s.game.year, month: s.game.month, dayOfMonth: s.game.dayOfMonth };
    const tx = applyTransaction(s.game.accounts, s.game.ledger, ctx, {
      account: 'cash',
      type: 'expense',
      category: item.applyEffect.petFood ? 'pet' : item.eveningDiscount ? 'food' : 'shopping',
      amount: finalPrice,
      title: `${isEveningDiscount ? '晚间7折特惠：' : '购买：'}${item.name}`,
    });

    let nextPet = { ...s.game.pet };
    if (item.applyEffect.petFood && nextPet.adopted) {
      nextPet = {
        ...nextPet,
        hunger: Math.min(100, nextPet.hunger + 45),
        mood: Math.min(100, nextPet.mood + 20),
        intimacy: Math.min(100, nextPet.intimacy + 15),
      };
    }

    const nextStats = applyStatsDelta(s.game.stats, {
      hunger: item.applyEffect.hunger,
      mood: item.applyEffect.mood,
      health: item.applyEffect.health,
      energy: item.applyEffect.energy,
      hygiene: item.applyEffect.hygiene,
      stress: item.applyEffect.stress,
    });

    const next: GameState = {
      ...s.game,
      accounts: tx.accounts,
      ledger: tx.ledger,
      stats: nextStats,
      pet: nextPet,
    };
    persist(next);
    const msg = `已购入「${item.name}」（¥${finalPrice}），${item.effectText}！`;
    set({ game: next, toast: msg });
    return { ok: true, message: msg };
  },

  sellPackedOrInventoryItem: (itemId) =>
    set((s) => {
      const target = s.game.inventory.find((i) => i.id === itemId);
      if (!target || target.resaleValue <= 0) {
        return { toast: '这件物品带有珍贵回忆，或者暂无法二手转让' };
      }
      const ctx = { day: s.game.day, year: s.game.year, month: s.game.month, dayOfMonth: s.game.dayOfMonth };
      const tx = applyTransaction(s.game.accounts, s.game.ledger, ctx, {
        account: 'cash',
        type: 'income',
        category: 'resale',
        amount: target.resaleValue,
        title: `二手集市出掉：${target.name}`,
      });
      const rawPackedId = itemId.startsWith('furn_') ? itemId.slice(5) : itemId;
      const next: GameState = {
        ...s.game,
        accounts: tx.accounts,
        ledger: tx.ledger,
        inventory: s.game.inventory.filter((i) => i.id !== itemId),
        packedItems: s.game.packedItems.filter((p) => p !== rawPackedId),
      };
      persist(next);
      return { game: next, toast: `在二手集市成功出掉「${target.name}」，回血 ¥${target.resaleValue}！` };
    }),

  replyToChat: (msgId, choiceId) =>
    set((s) => {
      const target = s.game.chatMessages.find((m) => m.id === msgId);
      if (!target || !target.choices || target.resolvedChoiceId) return s;
      const choice = target.choices.find((c) => c.id === choiceId);
      if (!choice) return s;

      const updatedMsgs = s.game.chatMessages.map((m) =>
        m.id === msgId ? { ...m, resolvedChoiceId: choiceId } : m
      );
      updatedMsgs.push(
        {
          id: `${msgId}_p`,
          npcId: target.npcId,
          sender: 'player',
          day: s.game.day,
          text: choice.label,
        },
        {
          id: `${msgId}_r`,
          npcId: target.npcId,
          sender: 'npc',
          day: s.game.day,
          text: choice.replyText,
        }
      );

      const rel = s.game.npcs[target.npcId];
      const nextAff = Math.min(100, (rel?.affinity ?? 20) + choice.affinityDelta);
      const nextStage =
        nextAff >= 80 ? '恋人' : nextAff >= 60 ? '挚友' : nextAff >= 32 ? '熟络' : '初识';

      const next: GameState = {
        ...s.game,
        chatMessages: updatedMsgs,
        npcs: {
          ...s.game.npcs,
          [target.npcId]: {
            ...rel,
            met: true,
            affinity: nextAff,
            stage: rel?.stage === '恋人' ? '恋人' : nextStage,
            lastChatDay: s.game.day,
          },
        },
        stats: applyStatsDelta(s.game.stats, {
          mood: choice.moodDelta,
          stress: choice.stressDelta,
        }),
      };
      persist(next);
      return { game: next };
    }),

  chatWithNpc: (npcId) => {
    const s = get();
    const rel = s.game.npcs[npcId];
    const nextAff = Math.min(100, (rel?.affinity ?? 15) + 4);
    const nextStage =
      rel?.stage === '恋人' ? '恋人' : nextAff >= 65 ? '挚友' : nextAff >= 32 ? '熟络' : '初识';
    const next: GameState = {
      ...s.game,
      npcs: {
        ...s.game.npcs,
        [npcId]: {
          ...rel,
          met: true,
          affinity: nextAff,
          stage: nextStage,
          lastChatDay: s.game.day,
        },
      },
      stats: applyStatsDelta(s.game.stats, { mood: +4, stress: -3 }),
    };
    persist(next);
    set({ game: next });
    return `好感度 +4（当前 ${nextAff}/100）`;
  },

  goOnDateOrHangout: (npcId) => {
    const s = get();
    const cost = 88;
    if (s.game.accounts.cash < cost) {
      return { ok: false, message: `出门咖啡/聚会需要约 ¥${cost} 现金` };
    }
    const ctx = { day: s.game.day, year: s.game.year, month: s.game.month, dayOfMonth: s.game.dayOfMonth };
    const tx = applyTransaction(s.game.accounts, s.game.ledger, ctx, {
      account: 'cash',
      type: 'expense',
      category: 'social',
      amount: cost,
      title: '双人约会/咖啡时光',
    });
    const rel = s.game.npcs[npcId];
    const nextAff = Math.min(100, (rel?.affinity ?? 20) + 14);
    const nextStage = nextAff >= 75 ? '恋人' : nextAff >= 55 ? '心动' : '挚友';

    const next: GameState = {
      ...s.game,
      accounts: tx.accounts,
      ledger: tx.ledger,
      npcs: {
        ...s.game.npcs,
        [npcId]: {
          ...rel,
          met: true,
          affinity: nextAff,
          stage: nextStage,
          lastChatDay: s.game.day,
        },
      },
      stats: applyStatsDelta(s.game.stats, { mood: +16, stress: -14 }),
    };
    persist(next);
    set({ game: next, toast: `度过了轻松愉快的一晚！好感度升至 ${nextAff}（${nextStage}）` });
    return { ok: true, message: `关系升温至「${nextStage}」！` };
  },

  adoptPet: (species, name) => {
    const s = get();
    if (!s.game.lease && !s.game.ownedProperty) {
      return { ok: false, message: '需要先租房或买房安家，才能接毛孩子回家哦！' };
    }
    if (!s.game.ownedProperty && s.game.lease && !s.game.lease.petsAllowed) {
      return { ok: false, message: `当前租住的「${s.game.lease.houseTitle}」房东不允许养宠物，可在「安居家」换一套宠物友好房源，或购买属于自己的房子。` };
    }
    if (s.game.pet.adopted) {
      return { ok: false, message: `你已经领养了「${s.game.pet.name}」啦！` };
    }
    const initCost = 220; // 疫苗+驱虫+猫砂盆起步套装
    if (s.game.accounts.cash + s.game.accounts.savings < initCost) {
      return { ok: false, message: `接毛孩子回家前需准备首套疫苗/猫砂用具费用 ¥${initCost}` };
    }
    const ctx = { day: s.game.day, year: s.game.year, month: s.game.month, dayOfMonth: s.game.dayOfMonth };
    const tx = applyTransaction(s.game.accounts, s.game.ledger, ctx, {
      account: 'cash',
      type: 'expense',
      category: 'pet',
      amount: initCost,
      title: `领养${species === 'cat' ? '小橘猫' : '小柴犬'}「${name}」（体检疫苗+用品）`,
    });
    const next: GameState = {
      ...s.game,
      accounts: tx.accounts,
      ledger: tx.ledger,
      pet: {
        adopted: true,
        name: name.trim() || '年糕',
        species,
        hunger: 90,
        hygiene: 95,
        health: 100,
        mood: 95,
        intimacy: 35,
        daysOwned: 1,
      },
      stats: applyStatsDelta(s.game.stats, { mood: +22, stress: -18 }),
      achievements: s.game.achievements.includes('有猫有狗人生赢家')
        ? s.game.achievements
        : [...s.game.achievements, '有猫有狗人生赢家'],
      album: [
        {
          id: `photo_pet_${s.game.day}`,
          day: s.game.day,
          dateLabel: formatDateLabel(s.game.year, s.game.month, s.game.dayOfMonth, s.game.weekdayIndex),
          title: `家里多了新成员「${name.trim() || '年糕'}」`,
          caption: '推开门就有小家伙摇尾巴/喵喵叫扑过来，一个人的房间彻底变成了家。',
          category: '宠物',
          image: './assets/stickers/cat_peek.png',
        },
        ...s.game.album,
      ],
    };
    persist(next);
    set({ game: next, toast: `领养成功！「${next.pet.name}」以后就在你的出租屋陪你啦～` });
    return { ok: true, message: '领养成功！' };
  },

  claimLifeQuest: (questId) => {
    const s = get();
    if (s.game.claimedQuestIds.includes(questId)) {
      return { ok: false, message: '这个人生阶段奖励已经领取过啦～' };
    }
    const q = LIFE_QUESTS.find((item) => item.id === questId);
    if (!q || !q.isCompleted(s.game)) {
      return { ok: false, message: '尚未达成该目标条件，继续加油！' };
    }
    const ctx = { day: s.game.day, year: s.game.year, month: s.game.month, dayOfMonth: s.game.dayOfMonth };
    const tx = applyTransaction(s.game.accounts, s.game.ledger, ctx, {
      account: 'cash',
      type: 'income',
      category: 'bonus',
      amount: q.rewardCash,
      title: `人生目标奖励：${q.title}`,
    });
    const next: GameState = {
      ...s.game,
      accounts: tx.accounts,
      ledger: tx.ledger,
      claimedQuestIds: [...s.game.claimedQuestIds, questId],
      stats: applyStatsDelta(s.game.stats, { mood: q.rewardMood }),
    };
    persist(next);
    playSfx('coin');
    const message = `目标「${q.title}」达成！领取 ${q.rewardText}！`;
    set({ game: next, toast: message });
    return { ok: true, message };
  },

  requestPromotion: () => {
    const s = get();
    if (!s.game.job) {
      return { ok: false, message: '需先正式入职才能申请加薪与晋升哦！' };
    }
    const res = evaluatePromotionRequest(s.game.job, s.game.skills.career.level, s.game.day);
    if (!res.approved) {
      playSfx('alert');
      set({ toast: res.reason });
      return { ok: false, message: res.reason };
    }
    const nextAchievements = s.game.achievements.includes('升职加薪')
      ? s.game.achievements
      : [...s.game.achievements, '升职加薪'];
    const next: GameState = {
      ...s.game,
      job: res.nextJob,
      stats: applyStatsDelta(s.game.stats, { mood: +18, stress: -10 }),
      achievements: nextAchievements,
    };
    persist(next);
    playSfx('success');
    set({ game: next, toast: res.reason });
    return { ok: true, message: res.reason };
  },

  startSoloStudio: () => {
    const s = get();
    if (s.game.soloStudioActive) {
      return { ok: false, message: '个人创意工作室已经红火营业中啦！' };
    }
    const qualified =
      s.game.sideHustle.followers >= 600 || s.game.sideHustle.freelanceDone >= 5;
    if (!qualified) {
      return {
        ok: false,
        message: '还需积累人气：自媒体粉丝达到 600 或自由职业完成 5 单即可申请注册工作室！',
      };
    }
    const startupCost = 12000;
    if (s.game.accounts.cash + s.game.accounts.savings < startupCost) {
      return { ok: false, message: `创办个人创意工作室需要起步设备与注册金 ¥${startupCost.toLocaleString()}` };
    }
    const ctx = { day: s.game.day, year: s.game.year, month: s.game.month, dayOfMonth: s.game.dayOfMonth };
    const tx = applyTransaction(s.game.accounts, s.game.ledger, ctx, {
      account: 'cash',
      type: 'expense',
      category: 'asset_purchase',
      amount: startupCost,
      title: '创办个人数字创意工作室',
      allowCreditFallback: false,
    });
    tx.accounts.assetsValue = roundMoney(tx.accounts.assetsValue + 10000);
    const nextAchievements = s.game.achievements.includes('主理人创业')
      ? s.game.achievements
      : [...s.game.achievements, '主理人创业'];
    const next: GameState = {
      ...s.game,
      accounts: tx.accounts,
      ledger: tx.ledger,
      soloStudioActive: true,
      stats: applyStatsDelta(s.game.stats, { mood: +22, stress: -12 }),
      achievements: nextAchievements,
      album: [
        {
          id: `studio_${s.game.day}`,
          day: s.game.day,
          dateLabel: formatDateLabel(s.game.year, s.game.month, s.game.dayOfMonth, s.game.weekdayIndex),
          title: '工作室挂牌开业大吉！',
          caption: '从一个人剪视频接单到拥有自己的创意品牌，每月都会有稳定项目分红啦！',
          category: '职场',
          image: './assets/scenes/city_thumb.png',
        },
        ...s.game.album,
      ],
    };
    persist(next);
    const msg = '恭喜成立「个人数字创意工作室」！每月 1 号将结算稳定项目分红！';
    set({ game: next, toast: msg });
    return { ok: true, message: msg };
  },

  sendNpcGift: (npcId, tier) => {
    const s = get();
    const profile = NPC_PROFILES[npcId];
    const rel = s.game.npcs[npcId];
    if (!profile || !rel) return { ok: false, message: '未找到该联系人' };
    const cost = tier === 'luxury' ? 188 : 58;
    const affGain = tier === 'luxury' ? 18 : 8;
    const moodGain = tier === 'luxury' ? 12 : 6;
    if (s.game.accounts.cash + s.game.accounts.savings < cost) {
      return { ok: false, message: `赠送礼物需要资金 ¥${cost}` };
    }
    const ctx = { day: s.game.day, year: s.game.year, month: s.game.month, dayOfMonth: s.game.dayOfMonth };
    const tx = applyTransaction(s.game.accounts, s.game.ledger, ctx, {
      account: 'cash',
      type: 'expense',
      category: 'social',
      amount: cost,
      title: `送礼物给${profile.name.split('（')[0]}（${tier === 'luxury' ? '鲜花香薰礼盒' : '暖心甜品奶茶'}）`,
    });
    const nextAff = Math.min(100, rel.affinity + affGain);
    const nextStage =
      nextAff >= 80 && profile.canDate
        ? '恋人'
        : nextAff >= 60
        ? '挚友'
        : nextAff >= 32
        ? '熟络'
        : '初识';
    const next: GameState = {
      ...s.game,
      accounts: tx.accounts,
      ledger: tx.ledger,
      npcs: {
        ...s.game.npcs,
        [npcId]: {
          ...rel,
          met: true,
          affinity: nextAff,
          stage: nextStage,
          lastChatDay: s.game.day,
        },
      },
      stats: applyStatsDelta(s.game.stats, { mood: moodGain, stress: -6 }),
    };
    persist(next);
    const msg = `${profile.name.split('（')[0]}收到礼物超开心！好感升至 ${nextAff}（${nextStage}）`;
    set({ game: next, toast: msg });
    return { ok: true, message: msg };
  },

  invitePartnerCoLive: (npcId) => {
    const s = get();
    const profile = NPC_PROFILES[npcId];
    const rel = s.game.npcs[npcId];
    if (!profile || !rel || !profile.canDate) {
      return { ok: false, message: '暂不支持向该朋友发起同居邀约' };
    }
    if (rel.affinity < 75) {
      return { ok: false, message: `需先将好感度培养至 75+（当前 ${rel.affinity}）再告白同居哦～` };
    }
    if (!s.game.lease && !s.game.ownedProperty) {
      return { ok: false, message: '需先租下一套稳定住房或购买房产再邀请同居哦！' };
    }
    if (s.game.partnerNpcId) {
      return { ok: false, message: '家里已经有恋人一起幸福生活啦～' };
    }
    const shortName = profile.name.split('（')[0];
    const nextAchievements = s.game.achievements.includes('浪漫双人行')
      ? s.game.achievements
      : [...s.game.achievements, '浪漫双人行'];
    const next: GameState = {
      ...s.game,
      partnerNpcId: npcId,
      npcs: {
        ...s.game.npcs,
        [npcId]: { ...rel, stage: '恋人', affinity: Math.max(85, rel.affinity) },
      },
      stats: applyStatsDelta(s.game.stats, { mood: +25, stress: -20 }),
      achievements: nextAchievements,
      album: [
        {
          id: `colive_${npcId}`,
          day: s.game.day,
          dateLabel: formatDateLabel(s.game.year, s.game.month, s.game.dayOfMonth, s.game.weekdayIndex),
          title: `和${shortName}开启二人世界`,
          caption: '牙刷摆成了一对，阳台上多了一排绿植，以后的下班回家都有热汤和晚安。',
          category: '社交',
          image: s.game.ownedProperty?.sceneImage ?? './assets/scenes/rental_cozy.png',
        },
        ...s.game.album,
      ],
    };
    persist(next);
    const msg = `${shortName}答应搬来和你一起住啦！今后帮你分担35%月租并每日陪伴回血！`;
    set({ game: next, toast: msg });
    return { ok: true, message: msg };
  },

  relocateToCity: (targetCityId) => {
    const s = get();
    if (s.game.cityId === targetCityId) {
      return { ok: false, message: '你当前就已经生活在这座城市啦！' };
    }
    const hasCar = Boolean(
      s.game.ownedVehicle && (s.game.ownedVehicle.id === 'veh_suv' || s.game.ownedVehicle.id === 'veh_coupe')
    );
    const ticketCost = hasCar ? 120 : 380;
    if (s.game.accounts.cash + s.game.accounts.savings < ticketCost) {
      return { ok: false, message: `跨城发展购票搬家需要 ¥${ticketCost}` };
    }
    const ctx = { day: s.game.day, year: s.game.year, month: s.game.month, dayOfMonth: s.game.dayOfMonth };
    let nextAcc = { ...s.game.accounts };
    let nextLedger = [...s.game.ledger];

    // Refund deposit of local rental if leaving
    if (s.game.lease && s.game.lease.depositPaid > 0) {
      const ref = s.game.lease.depositPaid;
      nextAcc.housingDeposit = Math.max(0, roundMoney(nextAcc.housingDeposit - ref));
      const refTx = applyTransaction(nextAcc, nextLedger, ctx, {
        account: 'cash',
        type: 'income',
        category: 'deposit_refund',
        amount: ref,
        title: `跨城退租退还押金（${s.game.lease.houseTitle}）`,
      });
      nextAcc = refTx.accounts;
      nextLedger = refTx.ledger;
    }

    const targetCity = CITIES[targetCityId];
    const tickTx = applyTransaction(nextAcc, nextLedger, ctx, {
      account: 'cash',
      type: 'expense',
      category: 'travel',
      amount: ticketCost,
      title: `跨城发展：${hasCar ? '高速自驾搬迁' : '高铁前往'}${targetCity.name}`,
      allowCreditFallback: false,
    });
    const w = rollCityWeather(s.game.rngState, targetCity, s.game.month);
    const next: GameState = {
      ...s.game,
      cityId: targetCityId,
      weather: w.weather,
      temperature: w.temperature,
      rngState: w.nextState,
      accounts: tickTx.accounts,
      ledger: tickTx.ledger,
      lease: null,
      job: null, // local office job concluded cleanly on city relocation
      stats: applyStatsDelta(s.game.stats, { mood: +14, energy: -10 }),
    };
    persist(next);
    const msg = `欢迎来到「${targetCity.name}」开启新篇章！原城市租约已结算，可在新城市看房求职。`;
    set({ game: next, activeScreen: 'home', toast: msg });
    return { ok: true, message: msg };
  },

  playCapsuleMachine: () => {
    const s = get();
    const playsToday = s.game.capsuleLastDay === s.game.day ? s.game.capsulePlaysToday : 0;
    if (playsToday >= 3) {
      return { ok: false, message: '周叔笑着说：「今日 3 次扭蛋机会用完啦，明天再来碰碰运气！」' };
    }
    const cost = 38;
    if (s.game.accounts.cash + s.game.accounts.savings < cost) {
      return { ok: false, message: `扭蛋机每次需要 ¥${cost}` };
    }
    const ctx = { day: s.game.day, year: s.game.year, month: s.game.month, dayOfMonth: s.game.dayOfMonth };
    const payTx = applyTransaction(s.game.accounts, s.game.ledger, ctx, {
      account: 'cash',
      type: 'expense',
      category: 'shopping',
      amount: cost,
      title: '街角奶油扭蛋机投币',
    });

    const { value: roll, nextState: s1 } = nextInt(s.game.rngState, 0, 99);
    let prize: CapsulePrizeDef;
    if (roll < 4) {
      prize = CAPSULE_PRIZES.find((p) => p.id === 'cap_koi_jackpot')!;
    } else {
      const regular = CAPSULE_PRIZES.filter((p) => p.id !== 'cap_koi_jackpot');
      prize = regular[roll % regular.length];
    }

    let nextAcc = payTx.accounts;
    let nextLedger = payTx.ledger;
    if (prize.cashReward > 0) {
      const winTx = applyTransaction(nextAcc, nextLedger, ctx, {
        account: 'cash',
        type: 'income',
        category: 'bonus',
        amount: prize.cashReward,
        title: `扭蛋惊喜回馈：${prize.name}`,
      });
      nextAcc = winTx.accounts;
      nextLedger = winTx.ledger;
    }
    if (prize.assetsDelta > 0) {
      nextAcc.assetsValue = roundMoney(nextAcc.assetsValue + prize.assetsDelta);
    }

    const nextCollected = s.game.collectedCapsules.includes(prize.id)
      ? s.game.collectedCapsules
      : [...s.game.collectedCapsules, prize.id];

    let nextAchievements = [...s.game.achievements];
    if (prize.id === 'cap_koi_jackpot' && !nextAchievements.includes('手气锦鲤')) {
      nextAchievements.push('手气锦鲤');
    }

    const next: GameState = {
      ...s.game,
      rngState: s1,
      accounts: nextAcc,
      ledger: nextLedger,
      collectedCapsules: nextCollected,
      capsulePlaysToday: playsToday + 1,
      capsuleLastDay: s.game.day,
      achievements: nextAchievements,
      stats: applyStatsDelta(s.game.stats, {
        mood: prize.moodDelta,
        stress: prize.stressDelta,
        hunger: prize.hungerDelta,
        energy: prize.energyDelta,
      }),
    };
    persist(next);
    playSfx('capsule');
    const msg = `${prize.emoji} 扭出了【${prize.rarity}】「${prize.name}」！${prize.description}`;
    set({ game: next, toast: msg });
    return { ok: true, message: msg, prize };
  },

  carePet: (kind) => {
    const s = get();
    if (!s.game.pet.adopted) {
      return { ok: false, message: '还没领养宠物哦～' };
    }
    const cost = kind === 'bath' ? 25 : 18;
    if (s.game.accounts.cash + s.game.accounts.savings < cost) {
      return { ok: false, message: `余额不足 ¥${cost}` };
    }
    const ctx = { day: s.game.day, year: s.game.year, month: s.game.month, dayOfMonth: s.game.dayOfMonth };
    const tx = applyTransaction(s.game.accounts, s.game.ledger, ctx, {
      account: 'cash',
      type: 'expense',
      category: 'pet',
      amount: cost,
      title: `宠爱「${s.game.pet.name}」：${kind === 'bath' ? '温水香波泡泡浴' : '鲜肉冻干加餐'}`,
    });
    const nextPet = {
      ...s.game.pet,
      hunger: Math.min(100, s.game.pet.hunger + (kind === 'feed' ? 32 : 4)),
      hygiene: Math.min(100, s.game.pet.hygiene + (kind === 'bath' ? 36 : 0)),
      mood: Math.min(100, s.game.pet.mood + 18),
      intimacy: Math.min(100, s.game.pet.intimacy + (kind === 'feed' ? 6 : 5)),
    };
    const next: GameState = {
      ...s.game,
      accounts: tx.accounts,
      ledger: tx.ledger,
      pet: nextPet,
      stats: applyStatsDelta(s.game.stats, { mood: +8, stress: -6 }),
    };
    persist(next);
    playSfx('coin');
    const msg =
      kind === 'feed'
        ? `「${nextPet.name}」吃光了鲜肉加餐，蹭蹭你的手心，亲密度升至 ${nextPet.intimacy}！`
        : `洗完香香泡泡浴的「${nextPet.name}」毛发蓬松软乎乎，亲密度升至 ${nextPet.intimacy}！`;
    set({ game: next, toast: msg });
    return { ok: true, message: msg };
  },

  enterPetContest: () => {
    const s = get();
    if (!s.game.pet.adopted) {
      return { ok: false, message: '需要先领养宠物才能报名参赛哦～' };
    }
    if ((s.game.petContestLastDay ?? 0) === s.game.day) {
      return { ok: false, message: '今天已经带毛孩子登过社区舞台啦，明天再来比拼吧！' };
    }
    const { value: roll, nextState: s1 } = nextInt(s.game.rngState, 0, 29);
    const score =
      s.game.pet.intimacy * 0.45 +
      s.game.pet.mood * 0.3 +
      s.game.pet.hygiene * 0.25 +
      roll;
    const isChamp = score >= 88;
    const isTop = score >= 68;
    const prizeMoney = isChamp ? 220 : isTop ? 98 : 28;
    const rankTitle = isChamp ? '🥇 全场萌宠之星冠军' : isTop ? '🥈 社区风采优胜奖' : '🎗️ 可爱参与鼓励奖';

    const ctx = { day: s.game.day, year: s.game.year, month: s.game.month, dayOfMonth: s.game.dayOfMonth };
    const tx = applyTransaction(s.game.accounts, s.game.ledger, ctx, {
      account: 'cash',
      type: 'income',
      category: 'bonus',
      amount: prizeMoney,
      title: `社区萌宠才艺赛（${s.game.pet.name} · ${rankTitle}）`,
    });

    const nextAchievements =
      isChamp && !s.game.achievements.includes('冠军萌宠')
        ? [...s.game.achievements, '冠军萌宠']
        : s.game.achievements;
    const nextAlbum =
      isChamp && !s.game.album.some((a) => a.id === 'pet_champ')
        ? [
            {
              id: 'pet_champ',
              day: s.game.day,
              dateLabel: formatDateLabel(s.game.year, s.game.month, s.game.dayOfMonth, s.game.weekdayIndex),
              title: `冠军毛孩子「${s.game.pet.name}」`,
              caption: `站在社区草坪领奖台上摇尾巴/踩奶的「${s.game.pet.name}」拿下了全场最高欢呼！`,
              category: '宠物' as const,
              image: './assets/stickers/cat_peek.png',
            },
            ...s.game.album,
          ]
        : s.game.album;

    const next: GameState = {
      ...s.game,
      rngState: s1,
      accounts: tx.accounts,
      ledger: tx.ledger,
      petContestLastDay: s.game.day,
      pet: {
        ...s.game.pet,
        intimacy: Math.min(100, s.game.pet.intimacy + 8),
        mood: Math.min(100, s.game.pet.mood + 10),
      },
      achievements: nextAchievements,
      album: nextAlbum,
      stats: applyStatsDelta(s.game.stats, { mood: +14, stress: -10 }),
    };
    persist(next);
    playSfx(isChamp ? 'success' : 'coin');
    const msg = `${rankTitle}！「${s.game.pet.name}」赢得罐头奖金 ¥${prizeMoney}，亲密度 +8！`;
    set({ game: next, toast: msg });
    return { ok: true, message: msg };
  },

  importSaveState: async (jsonText) => {
    try {
      const parsed = JSON.parse(jsonText) as GameState;
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        !parsed.character ||
        !parsed.accounts ||
        !parsed.stats
      ) {
        return { ok: false, message: 'JSON 存档格式无效，请确认是从本游戏导出的存档文件。' };
      }
      const migrated = migrateSaveEnvelope({
        version: SAVE_VERSION,
        savedAt: new Date().toISOString(),
        state: { ...parsed, phase: 'playing' },
      });
      await saveGameAuto(migrated.state);
      playSfx('success');
      set({
        game: migrated.state,
        hasSavedGame: true,
        activeScreen: 'home',
        lastSettlementNotices: [],
        lastBatchSummary: null,
        toast: `成功导入恢复存档：${migrated.state.character.name} · 第${migrated.state.day}天！`,
      });
      return { ok: true, message: '导入存档成功！' };
    } catch {
      return { ok: false, message: '读取 JSON 文件失败，请检查文件内容是否损坏。' };
    }
  },

  resolvePendingEvent: (choice) => {
    const s = get();
    const { state: next, message } = resolveEventChoice(s.game, choice);
    persist(next);
    playSfx('click');
    set({ game: next, toast: message });
    return message;
  },
}));

export function getCityHouses(cityId: CityId) {
  return HOUSE_LISTINGS.filter((h) => h.cityId === cityId);
}

export function getCityJobs(cityId: CityId) {
  return JOB_LISTINGS.filter((j) => j.cityId === cityId);
}
