import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Box,
  FastForward,
  MessageCircle,
  Play,
  RotateCcw,
  Shuffle,
  Sparkles,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { createEngineById } from '../games2d/engineRegistry';
import { ARENA_PALETTE, shortDisplayName } from '../games2d/canvasHelpers';
import { Game2DEngine, Game2DMeta } from '../types/picker';
import { FUNNY_BUBBLES, getCommentaryLine, getWinnerQuip } from '../data/funnyCommentary';
import { playBoing, playClick, playFanfare, playHeartbeat, playStart } from '../utils/sound';
import { ThreeDStageCanvas } from './ThreeDStageCanvas';

interface CanvasGameRunnerProps {
  game: Game2DMeta;
  classNameLabel: string;
  availableStudents: string[];
  totalStudentsCount: number;
  noRepeat: boolean;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onWinnerConfirmed: (studentName: string) => void;
  onResetCalledRound: () => void;
  onOpenRoster: () => void;
  onBackToCatalog: () => void;
  onRandomGame: () => void;
}

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rot: number;
  vRot: number;
}

interface ActiveBubble {
  id: number;
  speaker: string;
  text: string;
  leftPct: number;
  topPct: number;
}

export const CanvasGameRunner: React.FC<CanvasGameRunnerProps> = ({
  game,
  classNameLabel,
  availableStudents,
  totalStudentsCount,
  noRepeat,
  soundEnabled,
  onToggleSound,
  onWinnerConfirmed,
  onResetCalledRound,
  onOpenRoster,
  onBackToCatalog,
  onRandomGame,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<Game2DEngine | null>(null);
  const rafRef = useRef<number | null>(null);
  const confettiRef = useRef<ConfettiPiece[]>([]);
  const phaseRef = useRef<'READY' | 'RUNNING' | 'WINNER'>('READY');

  const [phase, setPhase] = useState<'READY' | 'RUNNING' | 'WINNER'>('READY');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [progress, setProgress] = useState(0);
  const [statusText, setStatusText] = useState('Nhấn "Bắt đầu trò chơi" để khởi động màn chọn ngẫu nhiên!');
  const [remainingText, setRemainingText] = useState(`Sẵn sàng: ${availableStudents.length} học sinh`);
  const [winnerName, setWinnerName] = useState<string | null>(null);
  const [plannedWinner, setPlannedWinner] = useState<string | null>(null);

  const [is3D4D, setIs3D4D] = useState(true);
  const [twistEnabled, setTwistEnabled] = useState(true);
  const [apparentPick, setApparentPick] = useState<string | null>(null);
  const [isTwistMoment, setIsTwistMoment] = useState(false);
  const [roundSeed, setRoundSeed] = useState(0);
  const [commentaryText, setCommentaryText] = useState(
    'MC Sân Khấu: Sân khấu 3D/4D đã sẵn sàng! Ai sẽ là ngôi sao lên bảng hôm nay?'
  );
  const [activeBubble, setActiveBubble] = useState<ActiveBubble | null>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });

  const soundEnabledRef = useRef(soundEnabled);
  soundEnabledRef.current = soundEnabled;
  const is3D4DRef = useRef(is3D4D);
  is3D4DRef.current = is3D4D;

  // Prepare canvas size + initial idle frame when switching game or class
  useEffect(() => {
    phaseRef.current = 'READY';
    setPhase('READY');
    setElapsedSec(0);
    setProgress(0);
    setWinnerName(null);
    setPlannedWinner(null);
    setApparentPick(null);
    setIsTwistMoment(false);
    setActiveBubble(null);
    confettiRef.current = [];
    setStatusText('Nhấn "Bắt đầu trò chơi" để khởi động màn chọn ngẫu nhiên!');
    setRemainingText(`Đang tham gia: ${availableStudents.length} học sinh`);
    setCommentaryText(
      'MC Sân Khấu: Sân khấu 3D/4D đã bật đèn! Bấm "Bắt đầu trò chơi" để xem ai trúng số!'
    );

    const canvas = canvasRef.current;
    const box = containerRef.current;
    if (!canvas || !box) return;

    const width = Math.max(320, box.clientWidth);
    const height = Math.min(460, Math.max(340, Math.round(width * 0.52)));
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = '100%';
    canvas.style.height = 'auto';

    const engine = createEngineById(game.id);
    engineRef.current = engine;
    const pool = availableStudents.length > 0 ? availableStudents : ['Chưa có học sinh'];
    engine.init(pool, 0, width, height);

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.save();
      ctx.scale(dpr, dpr);
      engine.draw(ctx, width, height, 0);
      ctx.restore();
    }

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [game.id, classNameLabel]);

  const spawnConfetti = (width: number, height: number) => {
    const pieces: ConfettiPiece[] = [];
    for (let i = 0; i < 95; i++) {
      pieces.push({
        x: width / 2 + (Math.random() - 0.5) * 200,
        y: height * 0.35 + (Math.random() - 0.5) * 80,
        vx: (Math.random() - 0.5) * 480,
        vy: -170 - Math.random() * 270,
        size: 6 + Math.random() * 6,
        color: ARENA_PALETTE[i % ARENA_PALETTE.length],
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 11,
      });
    }
    confettiRef.current = pieces;
  };

  const startRound = () => {
    if (availableStudents.length === 0) {
      onOpenRoster();
      return;
    }

    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    const canvas = canvasRef.current;
    const box = containerRef.current;
    if (!canvas || !box) return;

    const width = Math.max(320, box.clientWidth);
    const height = Math.min(460, Math.max(340, Math.round(width * 0.52)));
    const dpr = window.devicePixelRatio || 1;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = '100%';
    canvas.style.height = 'auto';

    const fairIdx = Math.floor(Math.random() * availableStudents.length);
    const chosen = availableStudents[fairIdx];
    const seed = Math.floor(Math.random() * 100);
    setRoundSeed(seed);
    setPlannedWinner(chosen);
    setWinnerName(null);
    setApparentPick(null);
    setIsTwistMoment(false);
    setActiveBubble(null);
    setProgress(0);
    confettiRef.current = [];

    const engine = createEngineById(game.id);
    engineRef.current = engine;
    engine.init(availableStudents, fairIdx, width, height, twistEnabled);

    playStart(soundEnabled);
    phaseRef.current = 'RUNNING';
    setPhase('RUNNING');

    const startTime = performance.now();
    let prevTime = startTime;
    let revealed = false;
    let winnerAt: number | null = null;
    let nextBubbleAt = 1.6;
    let nextHeartbeatAt = 11.2;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - prevTime) / 1000);
      const elapsed = (now - startTime) / 1000;
      prevTime = now;

      setElapsedSec(Math.min(15, Math.floor(elapsed)));
      setProgress(Math.min(1, elapsed / 15));
      setCommentaryText(getCommentaryLine(elapsed, game.category, seed));

      // Pop funny classroom speech bubbles in 3D/4D mode
      if (is3D4DRef.current && !revealed && elapsed >= nextBubbleAt && elapsed < 13.8) {
        nextBubbleAt = elapsed + 2.7;
        const speakerRaw =
          availableStudents[Math.floor(Math.random() * availableStudents.length)] ?? 'Học sinh';
        const bubbleText = FUNNY_BUBBLES[Math.floor(Math.random() * FUNNY_BUBBLES.length)];
        setActiveBubble({
          id: Math.floor(elapsed * 100),
          speaker: shortDisplayName(speakerRaw, 14),
          text: bubbleText,
          leftPct: 16 + Math.random() * 64,
          topPct: 14 + Math.random() * 44,
        });
        playBoing(soundEnabledRef.current);
      }

      // 4D Climax Heartbeat in final 3.8 seconds
      if (is3D4DRef.current && !revealed && elapsed >= nextHeartbeatAt && elapsed < 14.9) {
        const intensity = Math.min(1, (elapsed - 11) / 3.8);
        playHeartbeat(soundEnabledRef.current, intensity);
        nextHeartbeatAt = elapsed + Math.max(0.42, 0.72 - intensity * 0.25);
      }

      const state = engine.update(dt, elapsed, width, height, soundEnabledRef.current);
      setStatusText(state.statusText);
      setRemainingText(state.remainingText);
      setApparentPick(state.apparentPick ?? null);
      setIsTwistMoment(Boolean(state.isTwistMoment));

      if (state.isTwistMoment) {
        setCommentaryText(
          'MC Sân Khấu: KHOAN ĐÃ!! CHƯA HẾT GIỜ MÀ — CÚ LẬT KÈO PHÚT CHÓT KHÔNG TƯỞNG!!'
        );
      } else if (state.apparentPick) {
        setCommentaryText(
          `MC Sân Khấu: Ôi giời ơi! Kết quả gần như gọi tên ${state.apparentPick} rồi... Khoan đã?!`
        );
      }

      if (state.winner && !revealed) {
        revealed = true;
        winnerAt = elapsed;
        phaseRef.current = 'WINNER';
        setPhase('WINNER');
        setProgress(1);
        setApparentPick(null);
        setIsTwistMoment(false);
        setActiveBubble(null);
        setWinnerName(state.winner);
        setCommentaryText(getWinnerQuip(state.winner, seed));
        spawnConfetti(width, height);
        playFanfare(soundEnabledRef.current);
        onWinnerConfirmed(state.winner);
      }

      if (confettiRef.current.length > 0) {
        confettiRef.current.forEach((c) => {
          c.vy += 420 * dt;
          c.x += c.vx * dt;
          c.y += c.vy * dt;
          c.rot += c.vRot * dt;
        });
      }

      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.scale(dpr, dpr);
        engine.draw(ctx, width, height, elapsed);

        confettiRef.current.forEach((c) => {
          if (c.y > height + 20) return;
          ctx.save();
          ctx.translate(c.x, c.y);
          ctx.rotate(c.rot);
          ctx.fillStyle = c.color;
          ctx.fillRect(-c.size / 2, -c.size / 4, c.size, c.size / 2);
          ctx.restore();
        });
        ctx.restore();
      }

      if (phaseRef.current === 'RUNNING' || (winnerAt !== null && elapsed - winnerAt < 4.2)) {
        rafRef.current = requestAnimationFrame(loop);
      }
    };

    rafRef.current = requestAnimationFrame(loop);
  };

  const handleSkipToResult = () => {
    if (phaseRef.current !== 'RUNNING' || !engineRef.current || !plannedWinner) return;
    const box = containerRef.current;
    const canvas = canvasRef.current;
    if (!box || !canvas) return;
    const width = Math.max(320, box.clientWidth);
    const height = Math.min(460, Math.max(340, Math.round(width * 0.52)));

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    const finalState = engineRef.current.update(0.05, 20, width, height, false);
    const finalName = finalState.winner ?? plannedWinner;

    phaseRef.current = 'WINNER';
    setPhase('WINNER');
    setProgress(1);
    setElapsedSec(15);
    setApparentPick(null);
    setIsTwistMoment(false);
    setActiveBubble(null);
    setWinnerName(finalName);
    setStatusText(`Kết quả: ${finalName}`);
    setCommentaryText(getWinnerQuip(finalName, roundSeed));
    spawnConfetti(width, height);
    playFanfare(soundEnabled);
    onWinnerConfirmed(finalName);

    const dpr = window.devicePixelRatio || 1;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.save();
      ctx.scale(dpr, dpr);
      engineRef.current.draw(ctx, width, height, 20);
      ctx.restore();
    }
  };

  const isClimax = phase === 'RUNNING' && progress >= 0.78;
  const shouldShake = is3D4D && isClimax;

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!is3D4D || isClimax) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const py = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({ rx: -py * 4.5, ry: px * 4.5 });
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Top Stage Navigation */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            if (rafRef.current) cancelAnimationFrame(rafRef.current);
            onBackToCatalog();
          }}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
        >
          <ArrowLeft className="h-4 w-4" /> Chọn trò chơi khác
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              playClick(soundEnabled);
              setIs3D4D((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
              is3D4D
                ? 'border-blue-600 bg-blue-600 text-white hover:bg-blue-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Box className="h-4 w-4" />
            <span>{is3D4D ? 'Sân khấu 3D / 4D: Bật' : 'Chế độ 2D nhẹ'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playClick(soundEnabled);
              setTwistEnabled((v) => !v);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
              twistEnabled
                ? 'border-amber-500 bg-amber-500 text-slate-950 hover:bg-amber-400'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Zap className="h-4 w-4" />
            <span>{twistEnabled ? 'Lật kèo phút chót: Bật' : 'Lật kèo: Tắt'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenRoster}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
          >
            <Users className="h-4 w-4 text-blue-600" />
            <span>
              {classNameLabel} ({availableStudents.length}/{totalStudentsCount})
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 text-blue-600" />
            ) : (
              <VolumeX className="h-4 w-4 text-slate-400" />
            )}
            <span>{soundEnabled ? 'Âm thanh: Bật' : 'Âm thanh: Tắt'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (rafRef.current) cancelAnimationFrame(rafRef.current);
              playClick(soundEnabled);
              onRandomGame();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap"
          >
            <Shuffle className="h-4 w-4" /> Đổi trò ngẫu nhiên
          </button>
        </div>
      </div>

      {/* Main 3D/4D Studio Frame */}
      <div
        onPointerMove={handleStagePointerMove}
        onPointerLeave={() => setTilt({ rx: 0, ry: 0 })}
        className={`relative overflow-hidden rounded-2xl border ${
          is3D4D ? 'border-slate-800 bg-slate-950 text-white shadow-2xl' : 'border-slate-200 bg-white text-slate-900'
        }`}
      >
        {/* Live Three.js WebGL 3D Studio Backdrop (when 3D/4D is active) */}
        {is3D4D && (
          <div className="pointer-events-none absolute inset-0 z-0 opacity-95">
            <ThreeDStageCanvas
              mode="arena"
              phase={phase}
              progress={progress}
              accentColor={game.accentColor}
              shakeIntensity={shouldShake ? 1 : 0}
              className="h-full w-full"
            />
          </div>
        )}

        {/* Arena Header & Live HUD (Solid rgba surface, NO backdrop-blur over WebGL) */}
        <div
          className={`relative z-10 flex flex-wrap items-center justify-between gap-4 border-b px-5 py-4 ${
            is3D4D
              ? 'border-slate-800/90 bg-slate-950/85 text-white'
              : 'border-slate-200 bg-white text-slate-900'
          }`}
        >
          <div>
            <div className={`flex items-center gap-2 text-xs ${is3D4D ? 'text-slate-300' : 'text-slate-500'}`}>
              <span>Trò số {String(game.index).padStart(2, '0')}</span>
              <span aria-hidden="true">·</span>
              <span>{game.categoryLabel}</span>
              <span aria-hidden="true">·</span>
              <span>{game.suspenseDuration}</span>
            </div>
            <h1 className="mt-1 font-display text-xl font-bold sm:text-2xl">{game.title}</h1>
          </div>

          <div className="text-right">
            <div className={`text-sm font-semibold ${isClimax ? 'text-amber-400' : ''}`}>
              {statusText}
            </div>
            <div
              className={`mt-0.5 font-mono text-xs tabular-nums ${
                is3D4D ? 'text-slate-300' : 'text-slate-500'
              }`}
            >
              {phase === 'RUNNING' ? `${String(elapsedSec).padStart(2, '0')}s / 15s · ` : ''}
              {remainingText}
            </div>
          </div>
        </div>

        {/* Central Perspective Stage Wrapper */}
        <div className={`relative z-10 ${is3D4D ? 'p-3 sm:p-5' : ''}`}>
          {/* Suspense Progress Bar */}
          {phase === 'RUNNING' && (
            <div className="mb-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800/70">
              <div
                className={`h-full transition-all duration-150 ${
                  isClimax ? 'bg-amber-400' : 'bg-blue-500'
                }`}
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
          )}

          {/* 3D-Tilted / 4D-Shaking Game Canvas Box */}
          <div
            ref={containerRef}
            style={
              is3D4D && !shouldShake
                ? {
                    transform: `perspective(1200px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg)`,
                    transition: 'transform 140ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }
                : undefined
            }
            className={`relative w-full overflow-hidden ${
              is3D4D
                ? `rounded-xl border-2 bg-slate-100 shadow-2xl ${
                    isClimax ? 'border-amber-400' : 'border-slate-700/80'
                  } ${shouldShake ? 'animate-arena-shake' : ''}`
                : 'bg-slate-100'
            }`}
          >
            <canvas ref={canvasRef} className="block w-full" />

            {/* 4D Climax Speed Vignette */}
            {shouldShake && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 border-4 border-amber-400/70 shadow-[inset_0_0_60px_rgba(245,158,11,0.42)]"
              />
            )}

            {/* Apparent Fake-Out vs Plot Twist Banner */}
            {phase === 'RUNNING' && isTwistMoment && (
              <div className="pointer-events-none absolute top-3 left-1/2 z-20 -translate-x-1/2 rounded-xl border-2 border-amber-300 bg-red-600 px-4 py-2 text-center text-white shadow-xl">
                <div className="font-display text-sm font-bold tracking-wide sm:text-base">
                  CÚ LẬT KÈO PHÚT CHÓT!! ĐỔI NGƯỜI RỒI!!
                </div>
              </div>
            )}
            {phase === 'RUNNING' && !isTwistMoment && apparentPick && (
              <div className="pointer-events-none absolute top-3 left-1/2 z-20 -translate-x-1/2 rounded-xl border-2 border-amber-400 bg-slate-950/90 px-4 py-2 text-center text-white shadow-lg">
                <div className="text-xs font-semibold text-amber-300">
                  Gần hết giờ — Đang chọn: <span className="font-bold text-white">{apparentPick}</span> ?!
                </div>
              </div>
            )}

            {/* Funny Floating Speech Bubble (3D/4D Comedy) */}
            {is3D4D && activeBubble && phase === 'RUNNING' && (
              <div
                key={activeBubble.id}
                style={{
                  left: `${activeBubble.leftPct}%`,
                  top: `${activeBubble.topPct}%`,
                  transform: 'translate(-50%, -50%)',
                }}
                className="animate-bubble-float pointer-events-none absolute z-20 max-w-[220px] rounded-xl border-2 border-slate-900 bg-white px-3 py-2 text-xs text-slate-900 shadow-lg"
              >
                <div className="font-bold text-blue-700">{activeBubble.speaker}:</div>
                <div className="font-medium leading-snug">"{activeBubble.text}"</div>
              </div>
            )}

            {/* Empty Pool Warning Overlay (Solid surface, no backdrop-blur) */}
            {phase !== 'WINNER' && availableStudents.length === 0 && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/90 p-6 text-center text-white">
                <h2 className="font-display text-2xl font-bold">
                  Tất cả học sinh trong lớp đã được gọi!
                </h2>
                <p className="mt-2 max-w-md text-sm text-slate-200">
                  Chế độ không lặp lại đang bật và toàn bộ {totalStudentsCount} học sinh đều đã có lượt. Hãy đặt lại vòng gọi hoặc chỉnh sửa danh sách lớp.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={onResetCalledRound}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    <RotateCcw className="h-4 w-4" /> Gọi lại từ đầu ({totalStudentsCount} bạn)
                  </button>
                  <button
                    type="button"
                    onClick={onOpenRoster}
                    className="rounded-lg border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/20"
                  >
                    Chỉnh sửa danh sách
                  </button>
                </div>
              </div>
            )}

            {/* Ready State Launch Overlay */}
            {phase === 'READY' && availableStudents.length > 0 && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/55 p-6 text-center">
                <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl">
                  <p className="text-xs font-semibold text-blue-700">
                    {classNameLabel} · {availableStudents.length} học sinh sẵn sàng
                  </p>
                  <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
                    {game.title}
                  </h2>
                  <p className="mt-2 text-sm text-slate-600">{game.shortDesc}</p>
                  <button
                    type="button"
                    onClick={startRound}
                    className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 py-3.5 text-base font-bold text-white transition-colors hover:bg-blue-700"
                  >
                    <Play className="h-5 w-5 fill-current" /> Bắt đầu trò chơi
                  </button>
                </div>
              </div>
            )}

            {/* Winner Reveal Modal Banner */}
            {phase === 'WINNER' && winnerName && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/65 p-5 text-center">
                <div className="w-full max-w-md rounded-2xl border-2 border-amber-400 bg-white p-6 text-slate-900 shadow-2xl">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                    <Sparkles className="h-6 w-6" />
                  </div>
                  <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-amber-700">
                    Xin chúc mừng học sinh được chọn
                  </p>
                  <div className="animate-winner-flash mt-3 inline-block rounded-xl border-2 px-6 py-3 font-display text-3xl font-bold text-slate-900 sm:text-4xl">
                    {winnerName}
                  </div>
                  <p className="mt-3 text-sm font-medium text-slate-700">
                    {getWinnerQuip(winnerName, roundSeed)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {noRepeat
                      ? `Đã đánh dấu hoàn thành lượt cho ${winnerName}.`
                      : 'Chế độ giữ nguyên danh sách đang bật.'}
                  </p>

                  <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={startRound}
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700"
                    >
                      <RotateCcw className="h-4 w-4" /> Chơi lượt tiếp theo
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playClick(soundEnabled);
                        onRandomGame();
                      }}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      <Shuffle className="h-4 w-4" /> Đổi trò khác
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Live Hilarious MC Commentator & Bottom Control Strip */}
        <div
          className={`relative z-10 flex flex-wrap items-center justify-between gap-3 border-t px-5 py-3.5 text-xs ${
            is3D4D
              ? 'border-slate-800/90 bg-slate-950/90 text-slate-200'
              : 'border-slate-200 bg-slate-50 text-slate-600'
          }`}
        >
          <div className="flex items-center gap-2 font-medium">
            <MessageCircle className={`h-4 w-4 shrink-0 ${isClimax ? 'text-amber-400' : 'text-blue-500'}`} />
            <span className={isClimax ? 'font-bold text-amber-300' : ''}>{commentaryText}</span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {phase === 'RUNNING' && (
              <button
                type="button"
                onClick={handleSkipToResult}
                className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-100"
              >
                <FastForward className="h-3.5 w-3.5" /> Xem nhanh kết quả
              </button>
            )}
            {phase === 'WINNER' && (
              <button
                type="button"
                onClick={startRound}
                className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-3 py-1.5 font-semibold text-white hover:bg-blue-700"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Chơi lại
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
