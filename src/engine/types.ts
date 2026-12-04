export type CityId = 'beijing' | 'shanghai' | 'shenzhen' | 'hangzhou' | 'chengdu';

export type AccountType = 'cash' | 'savings' | 'credit' | 'housingFund' | 'assets';

export type ExpenseCategory =
  | 'rent'
  | 'deposit'
  | 'utilities'
  | 'food'
  | 'commute'
  | 'shopping'
  | 'medical'
  | 'repair'
  | 'social'
  | 'pet'
  | 'tax_insurance'
  | 'shipping'
  | 'interest'
  | 'investment'
  | 'asset_purchase'
  | 'travel'
  | 'loan'
  | 'other';

export type IncomeCategory =
  | 'salary'
  | 'part_time'
  | 'side_hustle'
  | 'resale'
  | 'allowance'
  | 'bonus'
  | 'tax_refund'
  | 'housing_fund_withdraw'
  | 'deposit_refund'
  | 'investment_return'
  | 'property_income'
  | 'interest';

export interface LedgerEntry {
  id: string;
  day: number;
  year: number;
  month: number;
  dayOfMonth: number;
  account: AccountType;
  type: 'income' | 'expense' | 'transfer';
  category: ExpenseCategory | IncomeCategory | 'transfer';
  amount: number;
  balanceAfter: number;
  title: string;
  note?: string;
}

export interface AccountsState {
  cash: number;
  savings: number;
  creditDebt: number;
  creditLimit: number;
  housingFund: number;
  housingDeposit: number;
  assetsValue: number;
}

export interface PlayerStats {
  health: number;
  energy: number;
  mood: number;
  stress: number;
  hunger: number;
  hygiene: number;
  sleepQuality: number;
}

export type SkillKey = 'cooking' | 'repair' | 'resilience' | 'career' | 'finance';

export interface SkillProgress {
  level: number;
  xp: number;
}

export type SkillsState = Record<SkillKey, SkillProgress>;

export type BackgroundId =
  | 'ordinary'
  | 'welloff'
  | 'independent'
  | 'family_support'
  | 'skilled'
  | 'fresh_zero';

export type MajorId = 'cs' | 'design' | 'media' | 'business' | 'literature' | 'medical';

export interface CharacterProfile {
  name: string;
  age: number;
  education: '本科' | '大专' | '硕士';
  major: MajorId;
  genderStyle: '女生' | '男生' | '自由';
  background: BackgroundId;
  personality: '务实稳健' | '乐观探索' | '内敛专注' | '社交达人';
  monthlyAllowance: number;
}

export type WeatherType =
  | '晴天'
  | '阴天'
  | '暴雨'
  | '台风'
  | '高温'
  | '寒潮'
  | '回南天'
  | '梅雨'
  | '大雾';

export type TimeSlot = 'morning' | 'afternoon' | 'evening' | 'lateNight';

export interface CityConfig {
  id: CityId;
  name: string;
  alias: string;
  tagline: string;
  description: string;
  rentRange: [number, number];
  salaryRange: [number, number];
  mealCostBase: number;
  commuteTicketBase: number;
  transitTicketFromDorm: number;
  socialInsuranceRate: {
    personal: number;
    housingFund: number;
    employerHousingFund: number;
  };
  climateByMonth: Record<number, Partial<Record<WeatherType, number>>>;
  specialties: string[];
  perks: string[];
  accentColor: string;
  thumb: string;
}

export interface PackingItemDef {
  id: string;
  name: string;
  icon: string;
  width: number;
  height: number;
  weight: number;
  utilityValue: number;
  sentimentalValue: number;
  resaleValue: number;
  shippingCost: number;
  description: string;
  perkSummary: string;
}

export interface PackedPlacement {
  itemId: string;
  x: number;
  y: number;
  rotated: boolean;
}

export type LeftoverDecision = 'ship' | 'sell' | 'home' | 'leave';

export interface HouseDefect {
  id: string;
  spot: '墙壁' | '窗户' | '水龙头' | '电表' | '家具' | '厨房' | '卫生间' | '门锁' | '网络信号' | '楼道';
  label: string;
  detail: string;
  rentDiscount: number;
  severity: 'minor' | 'medium' | 'major';
  impactDescription: string;
}

export interface HouseListing {
  id: string;
  cityId: CityId;
  district: string;
  title: string;
  houseType: '城中村单间' | '普通合租' | '青年公寓' | '老旧小区' | '独立一居' | '整租一居';
  baseRent: number;
  depositMonths: number;
  area: number;
  lightScore: number;
  soundScore: number;
  hygieneScore: number;
  elecRate: number;
  waterRate: number;
  commuteMinutes: number;
  petsAllowed: boolean;
  canCook: boolean;
  hasBalcony: boolean;
  hasPrivateBath: boolean;
  landlordId: string;
  landlordPatience: number;
  landlordMinRent: number;
  tags: string[];
  defects: HouseDefect[];
  sceneImage: string;
}

export interface ActiveLease {
  houseId: string;
  houseTitle: string;
  houseType: HouseListing['houseType'];
  district: string;
  monthlyRent: number;
  depositPaid: number;
  elecRate: number;
  waterRate: number;
  commuteMinutes: number;
  petsAllowed: boolean;
  canCook: boolean;
  startDay: number;
  daysUntilDue: number;
  discoveredDefectIds: string[];
  repairedDefectIds: string[];
  landlordId: string;
  comfortBonus: number;
  furnitureIds: string[];
}

export interface InterviewQuestion {
  id: string;
  prompt: string;
  options: {
    id: string;
    label: string;
    tag: string;
    scoreDelta: number;
    salaryFlexDelta: number;
    stressDelta: number;
    reply: string;
  }[];
}

export interface JobListing {
  id: string;
  cityId: CityId;
  companyName: string;
  title: string;
  industry: string;
  companySize: string;
  district: string;
  salaryRange: [number, number];
  scheduleType: '双休' | '大小周' | '单休';
  requiredSkill?: SkillKey;
  requiredSkillLevel?: number;
  recommendedMajors: MajorId[];
  benefits: string[];
  mealSubsidyMonthly: number;
  housingFundRate: number;
  hasSocialInsurance: boolean;
  paydayOfMonth: number;
  description: string;
  hrNpcId: string;
  interviewQuestions: InterviewQuestion[];
}

export interface ActiveJob {
  jobId: string;
  companyName: string;
  title: string;
  industry: string;
  monthlySalary: number;
  scheduleType: '双休' | '大小周' | '单休';
  mealSubsidyMonthly: number;
  housingFundRate: number;
  hasSocialInsurance: boolean;
  paydayOfMonth: number;
  hiredDay: number;
  performance: number;
  workDaysTotal: number;
  overtimeCount: number;
  evidenceCollected: string[];
  promotionLevel?: number;
  lastRaiseDay?: number;
}

export interface NpcProfile {
  id: string;
  name: string;
  role: string;
  avatar: string;
  personality: string;
  bio: string;
  canDate?: boolean;
  greetings: string[];
}

export interface NpcRelation {
  npcId: string;
  affinity: number;
  met: boolean;
  stage: '初识' | '熟络' | '挚友' | '心动' | '恋人';
  lastChatDay: number;
  notes: string[];
}

export interface ChatMessage {
  id: string;
  npcId: string;
  sender: 'npc' | 'player' | 'system';
  text: string;
  day: number;
  choices?: {
    id: string;
    label: string;
    affinityDelta: number;
    moodDelta?: number;
    stressDelta?: number;
    cashDelta?: number;
    replyText: string;
  }[];
  resolvedChoiceId?: string;
}

export interface PetState {
  adopted: boolean;
  name: string;
  species: 'cat' | 'dog';
  hunger: number;
  hygiene: number;
  health: number;
  mood: number;
  intimacy: number;
  daysOwned: number;
}

export interface SideHustleState {
  followers: number;
  postsPublished: number;
  freelanceDone: number;
  stallRuns: number;
  totalIncome: number;
}

export interface AlbumPhoto {
  id: string;
  day: number;
  dateLabel: string;
  title: string;
  caption: string;
  category: '毕业' | '职场' | '安居' | '生活' | '社交' | '宠物' | '置业' | '旅行';
  image: string;
}

export interface PropertyOwnership {
  id: string;
  cityId: CityId;
  title: string;
  tierName: string;
  area: number;
  totalPrice: number;
  downPaymentPaid: number;
  loanTotal: number;
  loanRemaining: number;
  monthlyMortgage: number;
  monthlyPropertyFee: number;
  purchasedDay: number;
  comfortBonus: number;
  marketValue: number;
  furnitureIds: string[];
  sceneImage: string;
}

export interface OwnedVehicle {
  id: string;
  name: string;
  tierName: string;
  price: number;
  marketValue: number;
  monthlyUpkeep: number;
  commuteDiscount: number;
  moodBonus: number;
  purchasedDay: number;
  description: string;
  sceneImage: string;
}

export interface InvestmentHolding {
  productId: string;
  name: string;
  risk: 'low' | 'medium' | 'high';
  principal: number;
  currentValue: number;
  cumulativeProfit: number;
  lastDailyPct: number;
}

export interface GameEventChoice {
  id: string;
  label: string;
  costHint?: string;
  cashDelta?: number;
  creditDelta?: number;
  statsDelta?: Partial<PlayerStats>;
  skillXp?: Partial<Record<SkillKey, number>>;
  outcomeText: string;
  albumTitle?: string;
  albumCaption?: string;
}

export interface ActiveEventModal {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: '突发' | '职场' | '租房' | '季节' | '情感' | '生活';
  choices: GameEventChoice[];
}

export type ActionId =
  | 'work_focus'
  | 'work_slack'
  | 'work_proactive'
  | 'work_evidence'
  | 'apply_jobs'
  | 'browse_houses'
  | 'cook_meal'
  | 'eat_takeout'
  | 'eat_convenience'
  | 'study_career'
  | 'study_cooking'
  | 'study_finance'
  | 'study_repair'
  | 'exercise'
  | 'meditate_rest'
  | 'parttime_delivery'
  | 'side_content'
  | 'side_freelance'
  | 'side_stall'
  | 'social_hangout'
  | 'pet_care'
  | 'clean_room'
  | 'sleep_early';

export type DayPlan = Record<TimeSlot, ActionId | null>;

export interface ActionExecutionLog {
  slot: TimeSlot;
  actionId: ActionId;
  title: string;
  summary: string;
  cashDelta: number;
}

export interface InventoryItem {
  id: string;
  name: string;
  icon: string;
  kind: 'tool' | 'food' | 'furniture' | 'gift' | 'evidence' | 'pet';
  quantity: number;
  resaleValue: number;
  description: string;
}

export interface TaxRecord {
  year: number;
  cumulativeGross: number;
  cumulativeSocial: number;
  cumulativeSpecialDeduction: number;
  cumulativeTaxPaid: number;
  settledYears: number[];
  previousYearArchive?: {
    year: number;
    monthsWorked: number;
    cumulativeGross: number;
    cumulativeSocial: number;
    cumulativeSpecialDeduction: number;
    cumulativeTaxPaid: number;
  } | null;
}

export type GamePhase =
  | 'title'
  | 'dorm_opening'
  | 'packing'
  | 'city_select'
  | 'playing';

export interface GameState {
  version: number;
  phase: GamePhase;
  rngState: number;
  day: number;
  year: number;
  month: number;
  dayOfMonth: number;
  weekdayIndex: number; // 0=Mon .. 6=Sun
  weather: WeatherType;
  temperature: number;
  character: CharacterProfile;
  cityId: CityId;
  accounts: AccountsState;
  ledger: LedgerEntry[];
  stats: PlayerStats;
  skills: SkillsState;
  packedItems: string[];
  inventory: InventoryItem[];
  dormExaminedHotspots: string[];
  lease: ActiveLease | null;
  job: ActiveJob | null;
  appliedJobIds: string[];
  pendingOfferJobId: string | null;
  pendingOfferSalary: number | null;
  dayPlan: DayPlan;
  lastDayPlan: DayPlan | null;
  workdayTemplate: DayPlan;
  restdayTemplate: DayPlan;
  autoApplyTemplate: boolean;
  completedSlots: TimeSlot[];
  dailyLogs: ActionExecutionLog[];
  npcs: Record<string, NpcRelation>;
  chatMessages: ChatMessage[];
  pet: PetState;
  sideHustle: SideHustleState;
  album: AlbumPhoto[];
  achievements: string[];
  tax: TaxRecord;
  monthlyBudget: number;
  pendingEvent: ActiveEventModal | null;
  lastEventDay: Record<string, number>;
  preservedMeatMealsLeft: number;
  ownedProperty: PropertyOwnership | null;
  ownedVehicle: OwnedVehicle | null;
  investments: Record<string, InvestmentHolding>;
  marketIndex: number;
  purchasedLifestyleIds: string[];
  travelCount: number;
  claimedQuestIds: string[];
  partnerNpcId: string | null;
  collectedCapsules: string[];
  capsulePlaysToday: number;
  capsuleLastDay: number;
  soloStudioActive: boolean;
  petContestLastDay?: number;
}

export interface BatchAdvanceSummary {
  daysSimulated: number;
  requestedDays: number;
  stoppedReason: 'completed' | 'event' | 'low_health' | 'low_funds';
  incomeTotal: number;
  expenseTotal: number;
  skillUps: string[];
  notices: string[];
}
