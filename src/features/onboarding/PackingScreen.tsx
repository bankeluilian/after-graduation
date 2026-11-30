import React, { useMemo, useState } from 'react';
import { LeftoverDecision, PackedPlacement } from '../../engine/types';
import { PACKING_CATALOG, PACKING_ITEMS } from '../../content/items';
import {
  autoPackRemaining,
  buildOccupancyGrid,
  calculatePackingSummary,
  canPlaceItem,
  getOrientedSize,
  placeOrMoveItem,
  SUITCASE_COLS,
  SUITCASE_ROWS,
} from '../../engine/packing';
import { useGameStore } from '../../store/gameStore';

const SHORT_LABELS: Record<string, string> = {
  laptop: '笔记本',
  thick_quilt: '厚被子',
  books: '专业书',
  preserved_meat: '腊肉罐',
  rice_cooker: '电饭煲',
  fan: '小风扇',
  toolbox: '工具箱',
  album: '相册',
  clothes_daily: '衣物',
  toiletries: '洗漱包',
};

const ITEM_COLORS: Record<string, string> = {
  laptop: '#C8E7FF',
  thick_quilt: '#FFD8D8',
  books: '#FFE6A7',
  preserved_meat: '#FBD2A6',
  rice_cooker: '#E2D4FF',
  fan: '#C6F0DF',
  toolbox: '#EBD3B8',
  album: '#FFE2EC',
  clothes_daily: '#FFEAD2',
  toiletries: '#D4F0F7',
};

export const PackingScreen: React.FC = () => {
  const { game, finishPacking, setPhase } = useGameStore();
  const [placements, setPlacements] = useState<PackedPlacement[]>([
    { itemId: 'laptop', x: 0, y: 0, rotated: false },
    { itemId: 'clothes_daily', x: 3, y: 0, rotated: false },
    { itemId: 'toiletries', x: 6, y: 0, rotated: false },
  ]);
  const [selectedItemId, setSelectedItemId] = useState<string | null>('rice_cooker');
  const [rotated, setRotated] = useState(false);
  const [hoverCell, setHoverCell] = useState<{ x: number; y: number } | null>(null);
  const [leftoverDecisions, setLeftoverDecisions] = useState<Record<string, LeftoverDecision>>({});
  const [feedback, setFeedback] = useState<string>('点击左侧物品后，点击右侧 6×8 行李箱格子即可放入！');

  const grid = useMemo(() => buildOccupancyGrid(placements, PACKING_CATALOG), [placements]);
  const packedSet = useMemo(() => new Set(placements.map((p) => p.itemId)), [placements]);
  const summary = useMemo(
    () => calculatePackingSummary(placements, leftoverDecisions, PACKING_ITEMS, PACKING_CATALOG),
    [placements, leftoverDecisions]
  );

  const handleCellClick = (cx: number, cy: number) => {
    const occupying = grid[cy][cx];
    // If clicking an already placed item while nothing else or clicking it directly, pick it up!
    if (occupying && occupying !== selectedItemId) {
      const existing = placements.find((p) => p.itemId === occupying);
      setPlacements((prev) => prev.filter((p) => p.itemId !== occupying));
      setSelectedItemId(occupying);
      setRotated(existing?.rotated ?? false);
      setFeedback(`已取出「${PACKING_CATALOG[occupying].name}」，可重新摆放或旋转。`);
      return;
    }

    if (!selectedItemId) {
      setFeedback('请先在左侧点选一件待打包物品～');
      return;
    }

    const res = placeOrMoveItem(placements, PACKING_CATALOG, selectedItemId, cx, cy, rotated);
    if (res.placed) {
      setPlacements(res.placements);
      const nextUnpacked = PACKING_ITEMS.find(
        (it) => it.id !== selectedItemId && !res.placements.some((p) => p.itemId === it.id)
      );
      setFeedback(`成功装入「${PACKING_CATALOG[selectedItemId].name}」！`);
      setSelectedItemId(nextUnpacked?.id ?? null);
      setRotated(false);
    } else {
      setFeedback('这里空间不够或与其他物品重叠了，试试旋转或换个角落！');
    }
  };

  const handleAutoPack = () => {
    const next = autoPackRemaining(placements, PACKING_ITEMS, PACKING_CATALOG);
    setPlacements(next);
    setSelectedItemId(null);
    setFeedback(`已为你智能塞入 ${next.length} 件最实用的毕业物品！剩下的可在下方选择寄送或出掉。`);
  };

  const handleClear = () => {
    setPlacements([]);
    setSelectedItemId('laptop');
    setFeedback('行李箱已清空，按你的心意重新搭配吧。');
  };

  const unpackedItems = PACKING_ITEMS.filter((it) => !packedSet.has(it.id));

  // Preview highlight calculation
  const previewOk =
    selectedItemId && hoverCell
      ? canPlaceItem(placements, PACKING_CATALOG, selectedItemId, hoverCell.x, hoverCell.y, rotated)
      : false;
  const previewSize = selectedItemId ? getOrientedSize(PACKING_CATALOG[selectedItemId], rotated) : null;

  return (
    <div className="min-h-screen p-3 sm:p-6 flex items-center justify-center">
      <div className="w-full max-w-5xl cream-card p-4 sm:p-6 animate-pop-in space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAD3BA] pb-3">
          <div>
            <button
              onClick={() => setPhase('dorm_opening')}
              className="text-xs font-bold text-[#8A6852] hover:text-[#5A3E2B] cursor-pointer"
            >
              ← 返回宿舍修改档案
            </button>
            <h2 className="text-xl sm:text-2xl font-black text-[#5A3E2B] mt-0.5">
              🧳 毕业打包小游戏（6×8 行李箱）
            </h2>
          </div>
          <div className="flex items-center gap-2 text-xs font-bold">
            <span className="cream-pill px-3 py-1.5 num-tabular">
              当前现金：¥{game.accounts.cash.toLocaleString()}
            </span>
            <span className="cream-pill px-3 py-1.5 bg-[#FFF1DE] num-tabular">
              已用空间：{summary.cellsUsed}/48 格
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Item list */}
          <div className="lg:col-span-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-sm font-extrabold text-[#5A3E2B]">宿舍物品清单</span>
              <div className="flex gap-1.5">
                <button
                  onClick={handleAutoPack}
                  className="px-3 py-1 rounded-full bg-[#FFE184] border-2 border-[#5A3E2B] text-xs font-extrabold cursor-pointer"
                >
                  ✨ 智能装满
                </button>
                <button
                  onClick={handleClear}
                  className="px-2.5 py-1 rounded-full bg-[#FFF5E6] border border-[#C8A17E] text-xs font-bold cursor-pointer"
                >
                  清空
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 max-h-[340px] overflow-y-auto pr-1">
              {PACKING_ITEMS.map((item) => {
                const isPacked = packedSet.has(item.id);
                const isSelected = selectedItemId === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      if (isPacked) {
                        setPlacements((prev) => prev.filter((p) => p.itemId !== item.id));
                      }
                      setSelectedItemId(item.id);
                      setRotated(false);
                    }}
                    className={`p-2 rounded-2xl border-2 text-left transition cursor-pointer flex items-center gap-2 ${
                      isSelected
                        ? 'bg-[#FFE184] border-[#5A3E2B] scale-[1.01]'
                        : isPacked
                        ? 'bg-[#E5F6E8] border-[#7DBE8B]'
                        : 'bg-[#FFFDF9] border-[#DFBF9F] hover:border-[#C8A17E]'
                    }`}
                  >
                    <img
                      src={item.icon}
                      alt={item.name}
                      className="w-9 h-9 object-contain shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#5A3E2B] truncate">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-[#7A5943] num-tabular">
                        {item.width}×{item.height} 格 · {isPacked ? '✓ 已装箱' : `实用 ${item.utilityValue}`}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedItemId && (
              <div className="cream-card-soft p-3 text-xs space-y-1">
                <div className="flex items-center justify-between font-extrabold text-[#5A3E2B]">
                  <span>正在拿取：{PACKING_CATALOG[selectedItemId].name}</span>
                  <button
                    onClick={() => setRotated((r) => !r)}
                    className="px-2.5 py-0.5 rounded-full bg-[#FF9494] text-white border border-[#5A3E2B] cursor-pointer"
                  >
                    ↻ 旋转（当前 {getOrientedSize(PACKING_CATALOG[selectedItemId], rotated).w}×
                    {getOrientedSize(PACKING_CATALOG[selectedItemId], rotated).h}）
                  </button>
                </div>
                <p className="text-[#7A5943]">{PACKING_CATALOG[selectedItemId].description}</p>
                <p className="text-[#457B52] font-bold">
                  ✦ 效果：{PACKING_CATALOG[selectedItemId].perkSummary}
                </p>
              </div>
            )}
          </div>

          {/* Right: 6x8 Interactive Suitcase Grid */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-3">
            <div className="cream-card-soft p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-[#7A5943]">{feedback}</span>
              </div>

              <div
                onMouseLeave={() => setHoverCell(null)}
                className="relative mx-auto w-full max-w-[440px] aspect-[8/6] bg-[#EAD0B3] p-2 rounded-2xl border-4 border-[#6B4B36] shadow-inner grid grid-cols-8 grid-rows-6 gap-1"
              >
                {Array.from({ length: SUITCASE_ROWS }).map((_, y) =>
                  Array.from({ length: SUITCASE_COLS }).map((__, x) => {
                    const occupantId = grid[y][x];
                    const inPreview =
                      hoverCell &&
                      previewSize &&
                      x >= hoverCell.x &&
                      x < hoverCell.x + previewSize.w &&
                      y >= hoverCell.y &&
                      y < hoverCell.y + previewSize.h;
                    return (
                      <button
                        key={`${x}-${y}`}
                        onMouseEnter={() => setHoverCell({ x, y })}
                        onClick={() => handleCellClick(x, y)}
                        style={{
                          backgroundColor: occupantId
                            ? ITEM_COLORS[occupantId] ?? '#FFE8CC'
                            : inPreview
                            ? previewOk
                              ? '#A3E4B0'
                              : '#FFA6A6'
                            : '#FFF8EE',
                        }}
                        className={`rounded-lg border transition-colors cursor-pointer relative ${
                          occupantId ? 'border-[#8A6852]/50' : 'border-[#DFC4A6]'
                        }`}
                      />
                    );
                  })
                )}

                {/* Render placed item sprites neatly overlaid over their cell footprints */}
                {placements.map((p) => {
                  const def = PACKING_CATALOG[p.itemId];
                  if (!def) return null;
                  const { w, h } = getOrientedSize(def, p.rotated);
                  return (
                    <div
                      key={p.itemId}
                      onClick={() => {
                        setPlacements((prev) => prev.filter((item) => item.itemId !== p.itemId));
                        setSelectedItemId(p.itemId);
                        setRotated(p.rotated);
                      }}
                      style={{
                        left: `calc(${(p.x / SUITCASE_COLS) * 100}% + 6px)`,
                        top: `calc(${(p.y / SUITCASE_ROWS) * 100}% + 6px)`,
                        width: `calc(${(w / SUITCASE_COLS) * 100}% - 12px)`,
                        height: `calc(${(h / SUITCASE_ROWS) * 100}% - 12px)`,
                      }}
                      className="absolute pointer-events-auto cursor-pointer rounded-xl border-2 border-[#5A3E2B] flex flex-col items-center justify-center p-1 shadow-xs hover:scale-[1.02] transition-transform"
                      title={`点击取出「${def.name}」`}
                    >
                      <img
                        src={def.icon}
                        alt={def.name}
                        className={`${w === 1 && h === 1 ? 'w-5 h-5' : 'w-8 h-8 sm:w-10 sm:h-10'} object-contain`}
                      />
                      {!(w === 1 && h === 1) && (
                        <span className="text-[10px] font-extrabold text-[#5A3E2B] leading-none truncate max-w-full">
                          {SHORT_LABELS[def.id] ?? def.name}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Unpacked Leftovers Handling */}
            {unpackedItems.length > 0 && (
              <div className="cream-card-soft p-3">
                <div className="text-xs font-extrabold text-[#5A3E2B] mb-2">
                  装不下的物品怎么处理？（{unpackedItems.length} 件）
                </div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                  {unpackedItems.map((it) => {
                    const dec = leftoverDecisions[it.id] ?? 'leave';
                    return (
                      <div
                        key={it.id}
                        className="flex flex-wrap items-center justify-between gap-2 bg-[#FFFDF9] px-2.5 py-1.5 rounded-xl border border-[#E5CCB2] text-xs"
                      >
                        <span className="font-bold text-[#5A3E2B]">{it.name}</span>
                        <div className="flex gap-1">
                          {(
                            [
                              { k: 'ship', label: `快递 -¥${it.shippingCost}` },
                              { k: 'sell', label: `卖二手 +¥${it.resaleValue}` },
                              { k: 'home', label: '寄回家' },
                              { k: 'leave', label: '留宿舍' },
                            ] as const
                          ).map((opt) => (
                            <button
                              key={opt.k}
                              onClick={() =>
                                setLeftoverDecisions((d) => ({ ...d, [it.id]: opt.k }))
                              }
                              className={`px-2 py-0.5 rounded-full border text-[11px] font-bold cursor-pointer ${
                                dec === opt.k
                                  ? 'bg-[#FFE184] border-[#5A3E2B] text-[#5A3E2B]'
                                  : 'bg-[#FFF8EE] border-[#DFBF9F] text-[#8A6852]'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Footer Checkout */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="text-xs text-[#7A5943] font-bold num-tabular">
                快递支出 <span className="text-[#E97272]">-¥{summary.shippingCost}</span> · 二手回血{' '}
                <span className="text-[#4D9B5F]">+¥{summary.resaleIncome}</span> · 实用度{' '}
                {summary.totalUtility}
              </div>
              <button
                onClick={() => finishPacking(placements, leftoverDecisions)}
                className="cream-btn px-6 py-2.5 bg-[#94D3A2] text-[#28422E] text-sm font-black"
              >
                打包完成，去选定城市 →
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
