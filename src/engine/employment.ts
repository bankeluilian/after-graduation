import {
  ActiveJob,
  CharacterProfile,
  JobListing,
  SkillsState,
} from './types';

export interface ResumeEvaluation {
  matchScore: number; // 0..100
  passedScreening: boolean;
  reasons: string[];
}

export function evaluateResumeMatch(
  job: JobListing,
  character: CharacterProfile,
  skills: SkillsState
): ResumeEvaluation {
  let score = 55;
  const reasons: string[] = [];

  if (job.recommendedMajors.includes(character.major)) {
    score += 18;
    reasons.push('专业背景高度契合');
  } else {
    score += 5;
    reasons.push('跨专业投递，需靠面试表现弥补');
  }

  if (character.education === '硕士') {
    score += 10;
    reasons.push('学历加分');
  } else if (character.education === '大专') {
    score -= 4;
  }

  if (character.background === 'skilled') {
    score += 8;
    reasons.push('在校项目与实战经历丰富');
  } else if (character.background === 'fresh_zero') {
    score -= 5;
  }

  const reqSkill = job.requiredSkill ?? 'career';
  const reqLevel = job.requiredSkillLevel ?? 1;
  const actualLevel = skills[reqSkill]?.level ?? 1;
  if (actualLevel >= reqLevel) {
    score += 12 + (actualLevel - reqLevel) * 5;
    reasons.push('核心技能达到岗位要求');
  } else {
    score -= (reqLevel - actualLevel) * 10;
    reasons.push(`技能「${reqSkill}」略低于期望（当前 Lv.${actualLevel} / 需求 Lv.${reqLevel}）`);
  }

  score += (skills.career.level - 1) * 6;
  const clamped = Math.max(20, Math.min(99, score));
  return {
    matchScore: clamped,
    passedScreening: clamped >= 52,
    reasons,
  };
}

export interface InterviewOutcome {
  passed: boolean;
  score: number;
  offeredSalary: number;
  maxNegotiableSalary: number;
  hrFeedback: string;
  stressDelta: number;
}

export function evaluateInterviewPerformance(params: {
  job: JobListing;
  selectedOptionIds: Record<string, string>;
  resumeScore: number;
  skills: SkillsState;
}): InterviewOutcome {
  const { job, selectedOptionIds, resumeScore, skills } = params;
  let interviewScore = Math.round(resumeScore * 0.45) + 25;
  let salaryFlex = 0;
  let stressDelta = 4;

  for (const q of job.interviewQuestions) {
    const chosenId = selectedOptionIds[q.id];
    const opt = q.options.find((o) => o.id === chosenId) ?? q.options[0];
    if (opt) {
      interviewScore += opt.scoreDelta;
      salaryFlex += opt.salaryFlexDelta;
      stressDelta += opt.stressDelta;
    }
  }

  interviewScore += (skills.career.level - 1) * 5;
  const finalScore = Math.max(25, Math.min(100, interviewScore));
  const passed = finalScore >= 62;

  const [minSal, maxSal] = job.salaryRange;
  const span = maxSal - minSal;
  const baseRatio = Math.max(0.1, Math.min(0.85, (finalScore - 55) / 45 + salaryFlex * 0.08));
  const offeredSalary = Math.round((minSal + span * baseRatio) / 100) * 100;
  const maxNegotiableSalary = Math.min(
    maxSal + 500,
    Math.round((offeredSalary * (1.08 + (skills.career.level - 1) * 0.03)) / 100) * 100
  );

  const hrFeedback = passed
    ? finalScore >= 85
      ? 'HR小姐姐：你的逻辑和表达都非常亮眼，用人部门直接拍板发 Offer 啦！'
      : 'HR小姐姐：整体沟通很顺畅，综合评估后我们决定向你发出录用 Offer。'
    : 'HR小姐姐：非常感谢参加面试，现阶段岗位匹配度还差一点火候，欢迎提升技能后再投递！';

  return {
    passed,
    score: finalScore,
    offeredSalary,
    maxNegotiableSalary,
    hrFeedback,
    stressDelta,
  };
}

export function negotiateJobOffer(params: {
  offeredSalary: number;
  maxNegotiableSalary: number;
  requestedSalary: number;
}): {
  accepted: boolean;
  finalSalary: number;
  reply: string;
} {
  const { offeredSalary, maxNegotiableSalary, requestedSalary } = params;
  if (requestedSalary <= offeredSalary) {
    return {
      accepted: true,
      finalSalary: offeredSalary,
      reply: `HR小姐姐：按 ¥${offeredSalary}/月 确认薪资，欢迎加入我们！`,
    };
  }
  if (requestedSalary <= maxNegotiableSalary) {
    return {
      accepted: true,
      finalSalary: requestedSalary,
      reply: `HR小姐姐：我帮你在薪酬委员会争取到了 ¥${requestedSalary}/月，期待下个工作日入职！`,
    };
  }
  const counter = Math.round((offeredSalary + maxNegotiableSalary) / 200) * 100;
  return {
    accepted: false,
    finalSalary: counter,
    reply: `HR小姐姐：¥${requestedSalary} 超出当前职级预算了，公司最高能给到 ¥${counter}/月，你看可以接受吗？`,
  };
}

export function createActiveJob(
  job: JobListing,
  agreedSalary: number,
  hiredDay: number
): ActiveJob {
  return {
    jobId: job.id,
    companyName: job.companyName,
    title: job.title,
    industry: job.industry,
    monthlySalary: agreedSalary,
    scheduleType: job.scheduleType,
    mealSubsidyMonthly: job.mealSubsidyMonthly,
    housingFundRate: job.housingFundRate,
    hasSocialInsurance: job.hasSocialInsurance,
    paydayOfMonth: job.paydayOfMonth,
    hiredDay,
    performance: 70,
    workDaysTotal: 0,
    overtimeCount: 0,
    evidenceCollected: ['电子劳动合同'],
    promotionLevel: 0,
    lastRaiseDay: hiredDay,
  };
}

export interface PromotionResult {
  approved: boolean;
  reason: string;
  nextJob: ActiveJob;
  raiseAmount: number;
}

const PROMOTION_PREFIXES = ['', '资深·', '高级·', '团队负责·'];

export function evaluatePromotionRequest(
  job: ActiveJob,
  careerSkillLevel: number,
  currentDay: number
): PromotionResult {
  const curLv = job.promotionLevel ?? 0;
  if (curLv >= 3) {
    return {
      approved: false,
      reason: '你已是当前部门核心管理者（满级职级），继续冲业绩攒资历或考虑创办「一人工作室」吧！',
      nextJob: job,
      raiseAmount: 0,
    };
  }
  const daysSince = currentDay - (job.lastRaiseDay ?? job.hiredDay);
  if (daysSince < 12) {
    return {
      approved: false,
      reason: `距离入职/上次调薪刚过 ${daysSince} 天，至少踏实干满 12 天考核期后再找领导谈晋升（还需 ${12 - daysSince} 天）。`,
      nextJob: job,
      raiseAmount: 0,
    };
  }
  if (job.performance < 80) {
    return {
      approved: false,
      reason: `当前绩效评分 ${job.performance}/100，在日程里多选「专注工作」或「主动揽活」刷到 80 分以上再来谈加薪！`,
      nextJob: job,
      raiseAmount: 0,
    };
  }

  const nextLv = curLv + 1;
  const pct = 0.14 + Math.min(0.08, (careerSkillLevel - 1) * 0.02 + (job.performance - 80) * 0.002);
  const newSalary = Math.round((job.monthlySalary * (1 + pct)) / 100) * 100;
  const raiseAmount = Math.max(500, newSalary - job.monthlySalary);
  const cleanBaseTitle = job.title.replace(/^(资深·|高级·|团队负责·)/, '');
  const nextTitle = `${PROMOTION_PREFIXES[nextLv]}${cleanBaseTitle}`;

  return {
    approved: true,
    reason: `老板对你在项目上的交付（绩效 ${job.performance}）赞不绝口！正式晋升为「${nextTitle}」，月薪上涨 ¥${raiseAmount.toLocaleString()} → ¥${newSalary.toLocaleString()}/月！`,
    nextJob: {
      ...job,
      title: nextTitle,
      monthlySalary: newSalary,
      promotionLevel: nextLv,
      lastRaiseDay: currentDay,
      performance: Math.max(72, job.performance - 8),
    },
    raiseAmount,
  };
}

export interface LaborArbitrationResult {
  success: boolean;
  compensation: number;
  summary: string;
}

export function resolveLaborDispute(
  job: ActiveJob,
  method: '协商' | '投诉' | '仲裁'
): LaborArbitrationResult {
  const evidenceScore = job.evidenceCollected.length * 18 + (job.hasSocialInsurance ? 10 : 25);
  const unpaidOvertimeValue = job.overtimeCount * Math.round((job.monthlySalary / 21.75 / 4) * 1.5);

  if (method === '协商') {
    const comp = Math.round(unpaidOvertimeValue * 0.75);
    return {
      success: comp > 0,
      compensation: comp,
      summary:
        comp > 0
          ? `出示 ${job.evidenceCollected.join('、')} 后与HR平和协商，追回加班折算/补贴 ¥${comp}。`
          : '暂无明显可追讨的加班欠薪记录，但对方承诺后续严格按考勤排班。',
    };
  }

  if (method === '投诉') {
    const success = evidenceScore >= 40 && unpaidOvertimeValue > 0;
    const comp = success ? unpaidOvertimeValue : 0;
    return {
      success,
      compensation: comp,
      summary: success
        ? `向劳动监察部门提交「${job.evidenceCollected.join('、')}」后责令整改，获赔 ¥${comp}。`
        : '证据链仍不够充分（建议多保存考勤、工资流水和工作聊天记录），暂未立案赔付。',
    };
  }

  // 仲裁
  const success = job.evidenceCollected.length >= 3 && (unpaidOvertimeValue > 0 || !job.hasSocialInsurance);
  const comp = success
    ? unpaidOvertimeValue + (!job.hasSocialInsurance ? Math.round(job.monthlySalary * 0.8) : 300)
    : 0;
  return {
    success,
    compensation: comp,
    summary: success
      ? `劳动仲裁庭采信了你留存的 ${job.evidenceCollected.length} 项完整证据，裁决公司支付经济补偿与加班费共 ¥${comp}！`
      : '仲裁需要完整证据链（劳动合同+工资流水+考勤/加班聊天记录）及明确侵权事实，当前条件不足。',
  };
}
