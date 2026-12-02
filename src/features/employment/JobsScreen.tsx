import React, { useMemo, useState } from 'react';
import { JobListing } from '../../engine/types';
import { getJobsByCity } from '../../content/jobs';
import { CITIES } from '../../content/cities';
import {
  evaluateInterviewPerformance,
  evaluateResumeMatch,
  InterviewOutcome,
} from '../../engine/employment';
import { useGameStore } from '../../store/gameStore';

export const JobsScreen: React.FC = () => {
  const {
    game,
    acceptInterviewOffer,
    negotiateAndAcceptOffer,
    resignCurrentJob,
    fileLaborDispute,
    requestPromotion,
    startSoloStudio,
    setToast,
  } = useGameStore();

  const [tab, setTab] = useState<'market' | 'workplace'>('market');
  const [filterMode, setFilterMode] = useState<'all' | 'weekend2' | 'highpay'>('all');
  const [interviewJob, setInterviewJob] = useState<JobListing | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [outcome, setOutcome] = useState<InterviewOutcome | null>(null);
  const [requestedSalary, setRequestedSalary] = useState<number>(0);
  const [negotiationMsg, setNegotiationMsg] = useState<string>('');
  const [disputeMsg, setDisputeMsg] = useState<string>('');

  const city = CITIES[game.cityId];
  const jobs = useMemo(() => {
    const list = getJobsByCity(game.cityId);
    if (filterMode === 'weekend2') return list.filter((j) => j.scheduleType === '双休');
    if (filterMode === 'highpay') return [...list].sort((a, b) => b.salaryRange[1] - a.salaryRange[1]);
    return list;
  }, [game.cityId, filterMode]);

  const startApplication = (job: JobListing) => {
    const resume = evaluateResumeMatch(job, game.character, game.skills);
    if (!resume.passedScreening) {
      setToast(`投递「${job.title}」简历初筛未过（匹配度 ${resume.matchScore}）：${resume.reasons.join('；')}`);
      return;
    }
    setInterviewJob(job);
    setAnswers({});
    setOutcome(null);
    setNegotiationMsg('');
  };

  const submitInterview = () => {
    if (!interviewJob) return;
    const resume = evaluateResumeMatch(interviewJob, game.character, game.skills);
    const res = evaluateInterviewPerformance({
      job: interviewJob,
      selectedOptionIds: answers,
      resumeScore: resume.matchScore,
      skills: game.skills,
    });
    setOutcome(res);
    setRequestedSalary(res.offeredSalary + 500);
  };

  return (
    <div className="space-y-4 animate-pop-in">
      {/* Header & Tabs */}
      <div className="cream-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <img src="./assets/icons/job.png" alt="找工作" className="w-8 h-8 object-contain" />
            <div>
              <h2 className="text-xl font-black text-[#5A3E2B]">招聘通 · 职场系统</h2>
              <p className="text-xs text-[#8A6852]">{city.name}本地校招与社会招聘直通车</p>
            </div>
          </div>

          <div className="flex gap-1.5">
            <button
              onClick={() => setTab('market')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border-2 cursor-pointer ${
                tab === 'market'
                  ? 'bg-[#FF9494] border-[#5A3E2B] text-white'
                  : 'bg-[#FFF8EE] border-[#DFBF9F] text-[#7A5943]'
              }`}
            >
              找工作 ({jobs.length})
            </button>
            <button
              onClick={() => setTab('workplace')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border-2 cursor-pointer ${
                tab === 'workplace'
                  ? 'bg-[#FF9494] border-[#5A3E2B] text-white'
                  : 'bg-[#FFF8EE] border-[#DFBF9F] text-[#7A5943]'
              }`}
            >
              在职与劳动权益
            </button>
          </div>
        </div>

        {tab === 'market' ? (
          <>
            {/* Filter Pills matching mockup */}
            <div className="flex flex-wrap gap-2 mb-4">
              {[
                { k: 'all' as const, label: '推荐岗位' },
                { k: 'weekend2' as const, label: '只看双休' },
                { k: 'highpay' as const, label: '薪资从高到低' },
              ].map((f) => (
                <button
                  key={f.k}
                  onClick={() => setFilterMode(f.k)}
                  className={`px-3 py-1 rounded-full text-xs font-bold border cursor-pointer ${
                    filterMode === f.k
                      ? 'bg-[#FFE184] border-[#5A3E2B] text-[#5A3E2B]'
                      : 'bg-[#FFFDF9] border-[#D4B292] text-[#8A6852]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {jobs.map((job) => {
                const match = evaluateResumeMatch(job, game.character, game.skills);
                const isCurrent = game.job?.jobId === job.id;
                return (
                  <div
                    key={job.id}
                    className="cream-card-soft p-3.5 sm:p-4 flex flex-col gap-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-base font-black text-[#5A3E2B]">{job.title}</h3>
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#E5F6E8] border border-[#82C692] text-[#2F5938]">
                            简历匹配 {match.matchScore}%
                          </span>
                        </div>
                        <div className="text-xs text-[#7A5943] font-bold mt-0.5">
                          {job.companyName} · {job.industry} · {job.district} · {job.companySize}
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-black text-[#E97272] num-tabular">
                          {(job.salaryRange[0] / 1000).toFixed(1)}-{(job.salaryRange[1] / 1000).toFixed(1)}K ·{' '}
                          {job.scheduleType}
                        </div>
                        <div className="text-[11px] text-[#8A6852]">每月 {job.paydayOfMonth} 日发薪</div>
                      </div>
                    </div>

                    <p className="text-xs text-[#6E503C] leading-relaxed">{job.description}</p>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap gap-1.5">
                        {job.benefits.map((b) => (
                          <span
                            key={b}
                            className="px-2 py-0.5 rounded-full bg-[#FFFDF9] border border-[#DFBF9F] text-[11px] font-bold text-[#7A5943]"
                          >
                            {b}
                          </span>
                        ))}
                      </div>
                      {isCurrent ? (
                        <span className="px-3 py-1 rounded-full bg-[#94D3A2] border border-[#5A3E2B] text-xs font-black text-[#26412B]">
                          ✓ 当前在职
                        </span>
                      ) : (
                        <button
                          onClick={() => startApplication(job)}
                          className="cream-btn px-4 py-1.5 bg-[#FF9494] text-[#4C241E] text-xs font-black"
                        >
                          投递并参加面试 →
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          /* Workplace & Labor Rights Tab */
          <div className="space-y-4">
            {game.job ? (
              <>
                <div className="cream-card-soft p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-[#FFE184] border border-[#5A3E2B]">
                        在职中 · {game.job.scheduleType}
                      </span>
                      <h3 className="text-lg font-black text-[#5A3E2B] mt-1">
                        {game.job.companyName} · {game.job.title}
                      </h3>
                    </div>
                    <div className="text-right">
                      <div className="text-lg font-black text-[#4D9B5F] num-tabular">
                        ¥{game.job.monthlySalary.toLocaleString()}/月
                      </div>
                      <div className="text-[11px] text-[#8A6852]">
                        餐补 ¥{game.job.mealSubsidyMonthly} · 公积金 {Math.round(game.job.housingFundRate * 100)}%
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center text-xs pt-1">
                    <div className="bg-[#FFFDF9] p-2 rounded-xl border border-[#DFBF9F]">
                      <div className="text-[#8A6852]">当前绩效</div>
                      <div className="font-black text-[#5A3E2B] text-sm num-tabular">{game.job.performance}/100</div>
                    </div>
                    <div className="bg-[#FFFDF9] p-2 rounded-xl border border-[#DFBF9F]">
                      <div className="text-[#8A6852]">发薪日期</div>
                      <div className="font-black text-[#5A3E2B] text-sm num-tabular">每月 {game.job.paydayOfMonth} 号</div>
                    </div>
                    <div className="bg-[#FFFDF9] p-2 rounded-xl border border-[#DFBF9F]">
                      <div className="text-[#8A6852]">累计加班</div>
                      <div className="font-black text-[#E97272] text-sm num-tabular">{game.job.overtimeCount} 次</div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => requestPromotion()}
                        className="cream-btn px-3.5 py-1.5 bg-[#FFE184] text-[#5A3E2B] text-xs font-black"
                      >
                        📈 申请升职加薪（当前职级 Lv.{(game.job.promotionLevel ?? 0) + 1}）
                      </button>
                    </div>
                    <button
                      onClick={resignCurrentJob}
                      className="px-3 py-1 rounded-full bg-[#FFFDF9] border border-[#D4B292] text-xs font-bold text-[#8A6852] hover:text-[#E97272] cursor-pointer"
                    >
                      办理离职（重新求职）
                    </button>
                  </div>
                </div>

                {/* Solo Studio Entrepreneurship Milestone */}
                <div className="cream-card-soft p-4 space-y-2.5 border border-[#C8A17E]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-black text-[#5A3E2B]">
                        🎨 个人数字创意工作室（自由创业分红）
                      </h4>
                      <p className="text-[11px] text-[#7A5943]">
                        满足 <strong>粉丝 ≥ 600</strong> 或 <strong>外包交付 ≥ 5 单</strong>（创业启动金 ¥12,000）即可注册成立，每月 1 号自动分红！
                      </p>
                    </div>
                    {game.soloStudioActive ? (
                      <span className="px-3 py-1 rounded-full bg-[#94D3A2] border border-[#5A3E2B] text-xs font-black text-[#26412B]">
                        ✓ 工作室运营中（月分红收益）
                      </span>
                    ) : (
                      <button
                        onClick={() => {
                          const res = startSoloStudio();
                          if (!res.ok) setToast(res.message);
                        }}
                        className="cream-btn px-3.5 py-1.5 bg-[#94D3A2] text-[#26412B] text-xs font-black"
                      >
                        申请创办工作室 (-¥12,000)
                      </button>
                    )}
                  </div>
                  <div className="text-[11px] font-bold text-[#8A6852] num-tabular">
                    当前进度：自媒体粉丝 {game.sideHustle.followers}/600 · 外包交付 {game.sideHustle.freelanceDone}/5 单
                  </div>
                </div>

                {/* Labor Rights Evidence Panel */}
                <div className="cream-card-soft p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-black text-[#5A3E2B]">⚖️ 劳动权益证据夹</h4>
                    <span className="text-xs text-[#7A5943] font-bold">
                      已收集 {game.job.evidenceCollected.length}/5 项
                    </span>
                  </div>
                  <p className="text-xs text-[#7A5943]">
                    在「日程安排」的上班时段选择「整理考勤与工作留痕」，可收集打卡、加班审批与流水记录；若发生加班未补偿等争议，可凭证据维权。
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {game.job.evidenceCollected.map((ev) => (
                      <span
                        key={ev}
                        className="px-2.5 py-1 rounded-full bg-[#E5F6E8] border border-[#82C692] text-xs font-bold text-[#2F5938]"
                      >
                        ✓ {ev}
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {(['协商', '投诉', '仲裁'] as const).map((method) => (
                      <button
                        key={method}
                        onClick={() => setDisputeMsg(fileLaborDispute(method))}
                        className="cream-btn px-3.5 py-1.5 bg-[#FFFDF9] text-xs font-black text-[#5A3E2B]"
                      >
                        发起劳动{method}
                      </button>
                    ))}
                  </div>
                  {disputeMsg && (
                    <div className="p-3 rounded-xl bg-[#FFFDF9] border border-[#C8A17E] text-xs text-[#5A3E2B] font-semibold">
                      {disputeMsg}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="cream-card-soft p-6 text-center space-y-2">
                <img src="./assets/protagonist/normal.png" alt="待业" className="w-16 h-16 mx-auto object-contain" />
                <div className="text-sm font-black text-[#5A3E2B]">目前还没有正式入职哦</div>
                <p className="text-xs text-[#8A6852]">
                  去「找工作」列表投递简历并完成 HR 面试卡牌问答，就能拿到第一份 Offer 啦！
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* HR Interview Card Mini-Game Modal */}
      {interviewJob && (
        <div className="fixed inset-0 z-50 bg-[#3B2618]/45 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-lg cream-card p-5 max-h-[90vh] overflow-y-auto animate-pop-in space-y-4">
            <div className="flex items-center justify-between border-b border-[#EAD3BA] pb-3">
              <div className="flex items-center gap-3">
                <img
                  src="./assets/npcs/hr.png"
                  alt="HR小姐姐"
                  className="w-12 h-12 rounded-2xl bg-[#FFEED8] border-2 border-[#C8A17E] object-contain"
                />
                <div>
                  <div className="text-xs font-bold text-[#8A6852]">{interviewJob.companyName} · 正式面试</div>
                  <h3 className="text-base font-black text-[#5A3E2B]">{interviewJob.title}</h3>
                </div>
              </div>
              <button
                onClick={() => setInterviewJob(null)}
                className="px-2.5 py-1 rounded-full bg-[#FFF5E6] border border-[#C8A17E] text-xs font-bold cursor-pointer"
              >
                离开
              </button>
            </div>

            {!outcome ? (
              <div className="space-y-4">
                {interviewJob.interviewQuestions.map((q, qi) => (
                  <div key={q.id} className="cream-card-soft p-3.5 space-y-2">
                    <div className="text-xs font-black text-[#5A3E2B]">
                      Q{qi + 1}：{q.prompt}
                    </div>
                    <div className="space-y-1.5">
                      {q.options.map((opt) => {
                        const picked = answers[q.id] === opt.id;
                        return (
                          <button
                            key={opt.id}
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                            className={`w-full p-2.5 rounded-xl border-2 text-left text-xs transition cursor-pointer ${
                              picked
                                ? 'bg-[#FFE184] border-[#5A3E2B] font-bold'
                                : 'bg-[#FFFDF9] border-[#DFBF9F] hover:border-[#C8A17E]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span>{opt.label}</span>
                              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FFF2DF] border border-[#DFBF9F] shrink-0">
                                {opt.tag}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}

                <button
                  disabled={Object.keys(answers).length < interviewJob.interviewQuestions.length}
                  onClick={submitInterview}
                  className="cream-btn w-full py-3 bg-[#FF9494] text-[#4C241E] text-sm font-black"
                >
                  提交面试回答，等待 HR 评估
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-[#FFF6E9] border-2 border-[#C8A17E] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-black text-[#5A3E2B]">
                      {outcome.passed ? '🎉 恭喜拿到 Offer！' : '💭 本次遗憾未能录用'}
                    </span>
                    <span className="text-xs font-black px-2.5 py-0.5 rounded-full bg-[#FFE184] border border-[#5A3E2B] num-tabular">
                      面试评分 {outcome.score}
                    </span>
                  </div>
                  <p className="text-xs text-[#6E503C] leading-relaxed">{outcome.hrFeedback}</p>
                </div>

                {outcome.passed ? (
                  <div className="cream-card-soft p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span>HR 初步定薪：</span>
                      <span className="text-base font-black text-[#4D9B5F] num-tabular">
                        ¥{outcome.offeredSalary.toLocaleString()}/月
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs font-bold mb-1">
                        <span>尝试谈薪期望（当前能力上限参考）</span>
                        <span className="text-[#E97272] font-black num-tabular">
                          ¥{requestedSalary.toLocaleString()}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={outcome.offeredSalary}
                        max={interviewJob.salaryRange[1] + 500}
                        step={100}
                        value={requestedSalary}
                        onChange={(e) => setRequestedSalary(Number(e.target.value))}
                        className="w-full accent-[#FF9494]"
                      />
                    </div>

                    {negotiationMsg && (
                      <div className="p-2.5 rounded-xl bg-[#FFFDF9] border border-[#C8A17E] text-xs font-bold text-[#5A3E2B]">
                        {negotiationMsg}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        onClick={() => {
                          acceptInterviewOffer(interviewJob, outcome.offeredSalary);
                          setInterviewJob(null);
                        }}
                        className="cream-btn py-2.5 bg-[#94D3A2] text-[#28422E] text-xs font-black"
                      >
                        直接按 ¥{outcome.offeredSalary} 签约
                      </button>
                      <button
                        onClick={() => {
                          const neg = negotiateAndAcceptOffer(
                            interviewJob,
                            outcome.offeredSalary,
                            outcome.maxNegotiableSalary,
                            requestedSalary
                          );
                          setNegotiationMsg(neg.reply);
                          if (neg.accepted) {
                            setInterviewJob(null);
                          }
                        }}
                        className="cream-btn py-2.5 bg-[#FFE184] text-[#5A3E2B] text-xs font-black"
                      >
                        💬 谈薪争取 ¥{requestedSalary}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setInterviewJob(null)}
                    className="cream-btn w-full py-2.5 bg-[#FFF3E0] text-[#5A3E2B] text-xs font-black"
                  >
                    返回继续提升技能或投递其他岗位
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
