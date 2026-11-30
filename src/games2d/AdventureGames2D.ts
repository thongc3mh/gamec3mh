import { CanvasEngineState, Game2DEngine } from '../types/picker';
import { playBoing, playBounce, playPop, playTick, playWhoosh } from '../utils/sound';
import {
  ARENA_PALETTE,
  drawNamePill,
  pickDecoyIndex,
  roundRectPath,
  selectContenders,
  shortDisplayName,
} from './canvasHelpers';

// ============================================================================
// GAME 16: Mở Rương Kho Báu Hải Tặc (Pirate Treasure Chests + Fake Chest Twist)
// ============================================================================
export function createTreasureChestsEngine(): Game2DEngine {
  interface Chest {
    name: string;
    x: number;
    y: number;
    color: string;
    opened: boolean;
    isWinner: boolean;
    isDecoy: boolean;
    openAt: number;
  }

  let chests: Chest[] = [];
  let winnerName = '';
  let decoyName: string | null = null;
  let finished = false;
  let twistSoundPlayed = false;
  const duration = 15.0;

  return {
    init(students, fairWinnerIndex, width, height, twistEnabled = true) {
      const { contenders, winnerIdxInContenders } = selectContenders(students, fairWinnerIndex, 10);
      winnerName = contenders[winnerIdxInContenders];
      const decoyIdx = pickDecoyIndex(contenders.length, winnerIdxInContenders, twistEnabled);
      decoyName = decoyIdx !== null ? contenders[decoyIdx] : null;
      finished = false;
      twistSoundPlayed = false;

      const others = contenders
        .map((_, i) => i)
        .filter((i) => i !== winnerIdxInContenders && i !== decoyIdx)
        .sort(() => Math.random() - 0.5);

      const cols = Math.min(5, contenders.length);
      const rows = Math.ceil(contenders.length / cols);
      const cellW = (width - 90) / cols;
      const cellH = (height - 80) / Math.max(1, rows);

      chests = contenders.map((name, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const isWinner = i === winnerIdxInContenders;
        const isDecoy = decoyIdx !== null && i === decoyIdx;
        let openAt = duration - 0.25;
        if (isDecoy) {
          openAt = duration - 1.45;
        } else if (!isWinner) {
          const order = others.indexOf(i);
          openAt = 1.0 + ((order + 1) / Math.max(1, others.length)) * (duration - 3.6);
        }
        return {
          name,
          x: 45 + (col + 0.5) * cellW,
          y: 44 + (row + 0.5) * cellH,
          color: ARENA_PALETTE[i % ARENA_PALETTE.length],
          opened: false,
          isWinner,
          isDecoy,
          openAt,
        };
      });
    },

    update(_dt, elapsed, _w, _h, soundEnabled): CanvasEngineState {
      const isTwistWindow = decoyName !== null && elapsed >= duration - 1.45 && !finished;

      chests.forEach((c) => {
        if (!c.opened && elapsed >= c.openAt) {
          c.opened = true;
          if (c.isWinner) {
            playBounce(soundEnabled, 880);
          } else {
            playPop(soundEnabled);
          }
        }
      });

      if (isTwistWindow && !twistSoundPlayed) {
        twistSoundPlayed = true;
        playBoing(soundEnabled);
      }

      const winChest = chests.find((c) => c.isWinner);
      if (winChest?.opened && !finished) {
        finished = true;
      }

      const unopened = chests.filter((c) => !c.opened).length;
      const apparent = decoyName && elapsed >= 11.4 && elapsed < duration - 1.45 ? decoyName : undefined;

      return {
        statusText: finished
          ? decoyName
            ? `CÚ LỪA HẢI TẶC! Kho báu vàng nằm ở rương: ${winnerName}`
            : `Rương kho báu vàng thuộc về: ${winnerName}`
          : isTwistWindow
            ? `ỐI GIỜI ƠI! Rương của ${decoyName} chỉ có mạng nhện — Rương vàng là ${winnerName}!!`
            : apparent
              ? `Rương của ${apparent} đang phát sáng bần bật... Mở ra xem?!`
              : unopened <= 2
                ? 'Chỉ còn vài chiếc rương cuối — Rương nào chứa vàng?'
                : 'Đang mở khóa từng chiếc rương kho báu...',
        remainingText: `Rương chưa mở: ${unopened}/${chests.length}`,
        winner: finished ? winnerName : null,
        apparentPick: apparent,
        isTwistMoment: isTwistWindow,
      };
    },

    draw(ctx, width, height, elapsed) {
      ctx.fillStyle = '#FFFBEB';
      ctx.fillRect(0, 0, width, height);

      chests.forEach((c) => {
        const fakeGlow = decoyName !== null && c.isDecoy && !c.opened && elapsed >= 11.4;
        const shake = !c.opened && (c.openAt - elapsed < 0.7 || fakeGlow) ? Math.sin(elapsed * 42) * 3 : 0;
        ctx.save();
        ctx.translate(c.x + shake, c.y);

        if (!c.opened) {
          roundRectPath(ctx, -28, -18, 56, 36, 6);
          ctx.fillStyle = fakeGlow ? '#B45309' : '#92400E';
          ctx.fill();
          ctx.fillStyle = fakeGlow ? '#FEF08A' : '#F59E0B';
          ctx.fillRect(-28, -4, 56, 6);
          ctx.fillRect(-5, -8, 10, 14);
        } else if (c.isWinner) {
          roundRectPath(ctx, -30, -14, 60, 32, 6);
          ctx.fillStyle = '#F59E0B';
          ctx.fill();
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(-10, -18, 7, 0, Math.PI * 2);
          ctx.arc(0, -22, 8, 0, Math.PI * 2);
          ctx.arc(11, -17, 7, 0, Math.PI * 2);
          ctx.fill();
        } else {
          roundRectPath(ctx, -24, -10, 48, 24, 5);
          ctx.fillStyle = '#CBD5E1';
          ctx.fill();
        }
        ctx.restore();

        drawNamePill(
          ctx,
          c.name,
          c.x + shake,
          c.y + 32,
          c.opened && c.isWinner ? '#FEF3C7' : fakeGlow ? '#FEF3C7' : c.opened ? '#F1F5F9' : '#FFFFFF',
          c.opened && !c.isWinner ? '#94A3B8' : '#0F172A',
          10.5,
          c.opened && c.isWinner ? '#D97706' : fakeGlow ? '#F59E0B' : undefined
        );
      });
    },
  };
}

// ============================================================================
// GAME 17: Bắn Cung Hồng Tâm (Spinning Archery Target + Late Drift Twist)
// ============================================================================
export function createArcheryEngine(): Game2DEngine {
  let sectors: string[] = [];
  let winnerIdx = 0;
  let decoyIdx: number | null = null;
  let boardAngle = 0;
  let arrowProgress = 0;
  let decoyHitAngle = 0;
  let targetHitAngle = 0;
  let finished = false;
  let twistSoundPlayed = false;
  let lastTick = 0;
  const duration = 15.0;

  return {
    init(students, fairWinnerIndex, _w, _h, twistEnabled = true) {
      sectors = [...students];
      winnerIdx = fairWinnerIndex;
      decoyIdx = pickDecoyIndex(sectors.length, winnerIdx, twistEnabled);
      boardAngle = 0;
      arrowProgress = 0;
      finished = false;
      twistSoundPlayed = false;
      lastTick = 0;

      const arc = (Math.PI * 2) / sectors.length;
      targetHitAngle = Math.PI * 2 * 11 - (winnerIdx + 0.5) * arc;
      if (decoyIdx !== null) {
        let cand = Math.PI * 2 * 11 - (decoyIdx + 0.5) * arc;
        while (cand > targetHitAngle - arc * 0.7) cand -= Math.PI * 2;
        while (cand < targetHitAngle - Math.PI * 1.9) cand += Math.PI * 2;
        decoyHitAngle = cand;
      } else {
        decoyHitAngle = targetHitAngle;
      }
    },

    update(_dt, elapsed, _w, _h, soundEnabled): CanvasEngineState {
      const hitAt = 12.2;
      const isTwistWindow = decoyIdx !== null && elapsed >= 13.0 && elapsed < duration;

      if (decoyIdx !== null) {
        if (elapsed < hitAt) {
          const t = elapsed / hitAt;
          boardAngle = decoyHitAngle * (1 - Math.pow(1 - t, 3));
          arrowProgress = elapsed > 10.6 ? (elapsed - 10.6) / (hitAt - 10.6) : 0;
          if (elapsed - lastTick > 0.3) {
            lastTick = elapsed;
            playTick(soundEnabled, 520);
          }
        } else if (elapsed < 13.0) {
          boardAngle = decoyHitAngle;
          arrowProgress = 1;
        } else if (elapsed < duration) {
          if (!twistSoundPlayed) {
            twistSoundPlayed = true;
            playBoing(soundEnabled);
          }
          const k = (elapsed - 13.0) / (duration - 13.0);
          boardAngle = decoyHitAngle + (targetHitAngle - decoyHitAngle) * (k * k * (3 - 2 * k));
          arrowProgress = 1;
        } else {
          boardAngle = targetHitAngle;
          arrowProgress = 1;
          if (!finished) {
            finished = true;
            playBounce(soundEnabled, 820);
          }
        }
      } else {
        const impactTime = 14.5;
        const t = Math.min(1, elapsed / impactTime);
        boardAngle = targetHitAngle * (1 - Math.pow(1 - t, 3));
        if (elapsed < 12.2) {
          if (elapsed - lastTick > 0.3) {
            lastTick = elapsed;
            playTick(soundEnabled, 520);
          }
        } else if (elapsed < impactTime) {
          arrowProgress = (elapsed - 12.2) / (impactTime - 12.2);
        } else {
          arrowProgress = 1;
          if (!finished) {
            finished = true;
            playBounce(soundEnabled, 820);
          }
        }
      }

      const decoyName = decoyIdx !== null ? sectors[decoyIdx] : undefined;
      const apparent = decoyName && elapsed >= hitAt && elapsed < 13.0 ? decoyName : undefined;

      return {
        statusText: finished
          ? decoyName
            ? `BIA TRƯỢT PHÚT CHÓT! Mũi tên cắm ô: ${sectors[winnerIdx]}`
            : `Mũi tên cắm trúng hồng tâm: ${sectors[winnerIdx]}`
          : isTwistWindow
            ? `BIA XOAY THÊM MỘT NẤC!! Mũi tên trượt khỏi ${decoyName} sang ${sectors[winnerIdx]}!!`
            : apparent
              ? `Mũi tên găm thẳng vào ô ${apparent} rồi?!`
              : elapsed < 12.2
                ? 'Cung thủ đang kéo dây cung ngắm vào tấm bia xoay...'
                : 'Mũi tên đang bay thẳng tới hồng tâm!',
        remainingText: `Số ô trên bia: ${sectors.length}`,
        winner: finished ? sectors[winnerIdx] : null,
        apparentPick: apparent,
        isTwistMoment: isTwistWindow,
      };
    },

    draw(ctx, width, height) {
      ctx.fillStyle = '#ECFDF5';
      ctx.fillRect(0, 0, width, height);

      const boardX = width * 0.64;
      const boardY = height / 2;
      const r = Math.min(width, height) * 0.36;
      const arc = (Math.PI * 2) / sectors.length;

      sectors.forEach((name, i) => {
        const a0 = boardAngle + i * arc;
        const a1 = a0 + arc;
        ctx.beginPath();
        ctx.moveTo(boardX, boardY);
        ctx.arc(boardX, boardY, r, a0, a1);
        ctx.closePath();
        ctx.fillStyle = ARENA_PALETTE[i % ARENA_PALETTE.length];
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.save();
        ctx.translate(boardX, boardY);
        ctx.rotate(a0 + arc / 2);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `600 ${sectors.length > 18 ? 10 : 12}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(shortDisplayName(name, 14), r - 12, 0);
        ctx.restore();
      });

      const bowX = Math.max(60, width * 0.14);
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(bowX, boardY, 44, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();

      const hitX = boardX + r * 0.55;
      const arrowX = bowX + arrowProgress * (hitX - bowX);
      const arrowY = boardY - Math.sin(arrowProgress * Math.PI) * 32;

      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(arrowX - 34, arrowY);
      ctx.lineTo(arrowX, arrowY);
      ctx.stroke();

      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(arrowX + 8, arrowY);
      ctx.lineTo(arrowX - 4, arrowY - 5);
      ctx.lineTo(arrowX - 4, arrowY + 5);
      ctx.closePath();
      ctx.fill();
    },
  };
}

// ============================================================================
// GAME 18: Ếch Nhảy Lá Sen (Frog Hopping Lily Pads + Sneaky Final Hop Twist)
// ============================================================================
export function createFrogLilypadEngine(): Game2DEngine {
  interface Pad {
    name: string;
    x: number;
    y: number;
    isWinner: boolean;
  }

  let pads: Pad[] = [];
  let winnerIdx = 0;
  let decoyIdx: number | null = null;
  let hopSequence: number[] = [];
  let frogX = 0;
  let frogY = 0;
  let hopScale = 1;
  let finished = false;
  let twistSoundPlayed = false;
  let lastHopIdx = -1;
  const duration = 15.0;

  return {
    init(students, fairWinnerIndex, width, height, twistEnabled = true) {
      const { contenders, winnerIdxInContenders } = selectContenders(students, fairWinnerIndex, 10);
      winnerIdx = winnerIdxInContenders;
      decoyIdx = pickDecoyIndex(contenders.length, winnerIdx, twistEnabled);
      finished = false;
      twistSoundPlayed = false;
      lastHopIdx = -1;

      const cols = Math.min(5, contenders.length);
      const rows = Math.ceil(contenders.length / cols);
      const cellW = (width - 100) / cols;
      const cellH = (height - 90) / Math.max(1, rows);

      pads = contenders.map((name, i) => ({
        name,
        x: 50 + ((i % cols) + 0.5) * cellW,
        y: 45 + (Math.floor(i / cols) + 0.5) * cellH,
        isWinner: i === winnerIdxInContenders,
      }));

      hopSequence = [];
      for (let h = 0; h < 20; h++) {
        hopSequence.push(Math.floor(Math.random() * pads.length));
      }
      if (decoyIdx !== null) {
        hopSequence.push(decoyIdx);
      }
      hopSequence.push(winnerIdx);

      frogX = pads[hopSequence[0]].x;
      frogY = pads[hopSequence[0]].y;
    },

    update(_dt, elapsed, _w, _h, soundEnabled): CanvasEngineState {
      const totalHops = hopSequence.length - 1;
      const isTwistWindow = decoyIdx !== null && elapsed >= 13.3 && elapsed < duration;

      if (decoyIdx !== null) {
        if (elapsed < 12.0) {
          const t = elapsed / 12.0;
          const floatHop = t * (totalHops - 1);
          const step = Math.min(totalHops - 2, Math.floor(floatHop));
          const frac = floatHop - step;
          const fromPad = pads[hopSequence[step]];
          const toPad = pads[hopSequence[step + 1]];
          frogX = fromPad.x + (toPad.x - fromPad.x) * frac;
          frogY = fromPad.y + (toPad.y - fromPad.y) * frac - Math.sin(frac * Math.PI) * 32;
          hopScale = 1 + Math.sin(frac * Math.PI) * 0.35;
          if (step !== lastHopIdx) {
            lastHopIdx = step;
            playBounce(soundEnabled, 420 + step * 24);
          }
        } else if (elapsed < 13.3) {
          // Pause sitting on decoy's pad!
          frogX = pads[decoyIdx].x;
          frogY = pads[decoyIdx].y;
          hopScale = 1 + Math.sin(elapsed * 8) * 0.05;
        } else if (elapsed < duration) {
          if (!twistSoundPlayed) {
            twistSoundPlayed = true;
            playBoing(soundEnabled);
          }
          const frac = (elapsed - 13.3) / (duration - 13.3);
          const fromPad = pads[decoyIdx];
          const toPad = pads[winnerIdx];
          frogX = fromPad.x + (toPad.x - fromPad.x) * frac;
          frogY = fromPad.y + (toPad.y - fromPad.y) * frac - Math.sin(frac * Math.PI) * 52;
          hopScale = 1 + Math.sin(frac * Math.PI) * 0.45;
        } else {
          frogX = pads[winnerIdx].x;
          frogY = pads[winnerIdx].y;
          hopScale = 1;
          if (!finished) finished = true;
        }
      } else {
        const t = Math.min(1, elapsed / duration);
        const easedT = 1 - Math.pow(1 - t, 1.5);
        const floatHop = easedT * totalHops;
        const currentStep = Math.min(totalHops - 1, Math.floor(floatHop));
        const frac = floatHop - currentStep;
        const fromPad = pads[hopSequence[currentStep]];
        const toPad = pads[hopSequence[currentStep + 1]];
        frogX = fromPad.x + (toPad.x - fromPad.x) * frac;
        frogY = fromPad.y + (toPad.y - fromPad.y) * frac - Math.sin(frac * Math.PI) * 34;
        hopScale = 1 + Math.sin(frac * Math.PI) * 0.35;
        if (currentStep !== lastHopIdx) {
          lastHopIdx = currentStep;
          playBounce(soundEnabled, 420 + currentStep * 28);
        }
        if (t >= 1 && !finished) finished = true;
      }

      const decoyName = decoyIdx !== null ? pads[decoyIdx]?.name : undefined;
      const apparent = decoyName && elapsed >= 12.0 && elapsed < 13.3 ? decoyName : undefined;

      return {
        statusText: finished
          ? decoyName
            ? `CÚ NHẢY LÉN PHÚT CHÓT! Ếch chọn: ${pads[winnerIdx].name}`
            : `Chú ếch đậu trên bông sen của: ${pads[winnerIdx].name}`
          : isTwistWindow
            ? `ẾCH BẺ LÁI!! Đậu sang lá của ${decoyName} xong nhảy phốc sang ${pads[winnerIdx].name}!!`
            : apparent
              ? `Chú ếch ngồi im trên lá của ${apparent} rồi... Hết giờ chưa?!`
              : 'Chú ếch đang nhảy qua từng chiếc lá sen...',
        remainingText: `Vị trí hiện tại: ${apparent ?? pads[winnerIdx].name}`,
        winner: finished ? pads[winnerIdx].name : null,
        apparentPick: apparent,
        isTwistMoment: isTwistWindow,
      };
    },

    draw(ctx, width, height) {
      ctx.fillStyle = '#CCFBF1';
      ctx.fillRect(0, 0, width, height);

      pads.forEach((pad, idx) => {
        const isCurrentWin = finished && idx === winnerIdx;
        ctx.beginPath();
        ctx.arc(pad.x, pad.y, 34, 0.25, Math.PI * 2 - 0.25);
        ctx.lineTo(pad.x, pad.y);
        ctx.closePath();
        ctx.fillStyle = isCurrentWin ? '#FACC15' : '#22C55E';
        ctx.fill();
        ctx.strokeStyle = '#15803D';
        ctx.lineWidth = 2;
        ctx.stroke();

        drawNamePill(
          ctx,
          pad.name,
          pad.x,
          pad.y + 38,
          isCurrentWin ? '#FEF3C7' : 'rgba(255,255,255,0.94)',
          '#0F172A',
          10.5
        );
      });

      ctx.save();
      ctx.translate(frogX, frogY);
      ctx.scale(hopScale, hopScale);
      ctx.beginPath();
      ctx.ellipse(0, 0, 15, 12, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#166534';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(-6, -10, 4.5, 0, Math.PI * 2);
      ctx.arc(6, -10, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(-6, -10, 2, 0, Math.PI * 2);
      ctx.arc(6, -10, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    },
  };
}

// ============================================================================
// GAME 19: Bóng Bay Lên Trời (Sky Balloon Pop + Decoy Altitude Fake-Out Twist)
// ============================================================================
export function createBalloonPopEngine(): Game2DEngine {
  interface Balloon {
    name: string;
    x: number;
    y: number;
    color: string;
    popped: boolean;
    isWinner: boolean;
    isDecoy: boolean;
    popAt: number;
    swayOffset: number;
  }

  let balloons: Balloon[] = [];
  let winnerName = '';
  let decoyName: string | null = null;
  let finished = false;
  let twistSoundPlayed = false;
  const duration = 15.0;

  return {
    init(students, fairWinnerIndex, width, height, twistEnabled = true) {
      const { contenders, winnerIdxInContenders } = selectContenders(students, fairWinnerIndex, 10);
      winnerName = contenders[winnerIdxInContenders];
      const decoyIdx = pickDecoyIndex(contenders.length, winnerIdxInContenders, twistEnabled);
      decoyName = decoyIdx !== null ? contenders[decoyIdx] : null;
      finished = false;
      twistSoundPlayed = false;

      const others = contenders
        .map((_, i) => i)
        .filter((i) => i !== winnerIdxInContenders && i !== decoyIdx)
        .sort(() => Math.random() - 0.5);

      const spacing = (width - 120) / Math.max(1, contenders.length - 1);
      balloons = contenders.map((name, i) => {
        const isWinner = i === winnerIdxInContenders;
        const isDecoy = decoyIdx !== null && i === decoyIdx;
        let popAt = 999;
        if (isDecoy) {
          popAt = duration - 0.65;
        } else if (!isWinner) {
          const order = others.indexOf(i);
          popAt = 1.2 + ((order + 1) / Math.max(1, others.length)) * (duration - 3.9);
        }
        return {
          name,
          x: contenders.length === 1 ? width / 2 : 60 + i * spacing,
          y: height - 90 - (i % 2) * 35,
          color: ARENA_PALETTE[i % ARENA_PALETTE.length],
          popped: false,
          isWinner,
          isDecoy,
          popAt,
          swayOffset: Math.random() * Math.PI * 2,
        };
      });
    },

    update(dt, elapsed, _w, height, soundEnabled): CanvasEngineState {
      const t = Math.min(1, elapsed / duration);
      const isTwistWindow = decoyName !== null && elapsed >= duration - 1.3 && !finished;

      balloons.forEach((b) => {
        if (!b.popped) {
          const targetY =
            decoyName !== null && elapsed < duration - 1.0 && b.isDecoy
              ? height * 0.25
              : b.isWinner
                ? height * 0.34
                : height * 0.44;
          b.y += (targetY - b.y) * Math.min(1, dt * 0.85);
          if (!b.isWinner && elapsed >= b.popAt) {
            b.popped = true;
            playPop(soundEnabled);
          }
        }
      });

      if (isTwistWindow && !twistSoundPlayed) {
        twistSoundPlayed = true;
        playWhoosh(soundEnabled);
      }

      const remaining = balloons.filter((b) => !b.popped);
      if (remaining.length <= 1 && t >= 0.96 && !finished) {
        finished = true;
      }

      const apparent = decoyName && elapsed >= 11.4 && elapsed < duration - 1.3 ? decoyName : undefined;

      return {
        statusText: finished
          ? decoyName
            ? `NỔ BÙM PHÚT CHÓT! Quả bóng sống sót là: ${winnerName}`
            : `Quả bóng bay cao nhất gọi tên: ${winnerName}`
          : isTwistWindow
            ? `BÙM!! Quả bóng bay cao nhất của ${decoyName} vừa nổ tung!!`
            : apparent
              ? `Bóng của ${apparent} bay vút lên cao nhất rồi... Khoan!!`
              : 'Các quả bóng đang lần lượt nổ tung giữa bầu trời!',
        remainingText: `Bóng còn bay: ${remaining.length}/${balloons.length}`,
        winner: finished ? winnerName : null,
        apparentPick: apparent,
        isTwistMoment: isTwistWindow,
      };
    },

    draw(ctx, width, height, elapsed) {
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, '#38BDF8');
      grad.addColorStop(1, '#E0F2FE');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      [0.2, 0.55, 0.85].forEach((cxRatio, i) => {
        const cx = ((cxRatio * width + elapsed * (12 + i * 5)) % (width + 120)) - 60;
        const cy = 60 + i * 48;
        ctx.beginPath();
        ctx.arc(cx, cy, 24, 0, Math.PI * 2);
        ctx.arc(cx + 22, cy - 6, 20, 0, Math.PI * 2);
        ctx.arc(cx + 42, cy, 22, 0, Math.PI * 2);
        ctx.fill();
      });

      balloons.forEach((b) => {
        if (b.popped) return;
        const swayX = b.x + Math.sin(elapsed * 2.5 + b.swayOffset) * 8;

        ctx.strokeStyle = '#475569';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(swayX, b.y + 28);
        ctx.lineTo(swayX, b.y + 62);
        ctx.stroke();

        ctx.beginPath();
        ctx.ellipse(swayX, b.y, 24, 29, 0, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();

        drawNamePill(ctx, b.name, swayX, b.y + 72, 'rgba(255,255,255,0.95)', '#0F172A', 10.5);
      });
    },
  };
}

// ============================================================================
// GAME 20: Đập Hộp Ngôi Sao Pinata (Swinging Mystery Pinata + Surprise Tag Drop)
// ============================================================================
export function createMysteryPinataEngine(): Game2DEngine {
  interface Tag {
    name: string;
    color: string;
    active: boolean;
    isWinner: boolean;
    isDecoy: boolean;
    dropAt: number;
  }

  let tags: Tag[] = [];
  let winnerName = '';
  let decoyName: string | null = null;
  let swingAngle = 0;
  let hits = 0;
  let nextHitAt = 0.7;
  let burstParticles: { x: number; y: number; vx: number; vy: number; color: string }[] = [];
  let finished = false;
  let twistSoundPlayed = false;
  const duration = 15.0;

  return {
    init(students, fairWinnerIndex, _w, _h, twistEnabled = true) {
      const { contenders, winnerIdxInContenders } = selectContenders(students, fairWinnerIndex, 10);
      winnerName = contenders[winnerIdxInContenders];
      const decoyIdx = pickDecoyIndex(contenders.length, winnerIdxInContenders, twistEnabled);
      decoyName = decoyIdx !== null ? contenders[decoyIdx] : null;
      hits = 0;
      nextHitAt = 0.65;
      burstParticles = [];
      finished = false;
      twistSoundPlayed = false;

      const others = contenders
        .map((_, i) => i)
        .filter((i) => i !== winnerIdxInContenders && i !== decoyIdx)
        .sort(() => Math.random() - 0.5);

      tags = contenders.map((name, i) => {
        const isWinner = i === winnerIdxInContenders;
        const isDecoy = decoyIdx !== null && i === decoyIdx;
        let dropAt = 999;
        if (isDecoy) {
          dropAt = duration - 0.65;
        } else if (!isWinner) {
          dropAt = 0.9 + ((others.indexOf(i) + 1) / Math.max(1, others.length)) * (duration - 3.6);
        }
        return {
          name,
          color: ARENA_PALETTE[i % ARENA_PALETTE.length],
          active: true,
          isWinner,
          isDecoy,
          dropAt,
        };
      });
    },

    update(dt, elapsed, width, height, soundEnabled): CanvasEngineState {
      const t = Math.min(1, elapsed / duration);
      const isTwistWindow = decoyName !== null && elapsed >= duration - 1.3 && !finished;
      swingAngle = Math.sin(elapsed * 4.5) * 0.25;

      if (elapsed >= nextHitAt && !finished) {
        hits += 1;
        nextHitAt += 0.65;
        playBounce(soundEnabled, 400 + hits * 45);
        for (let k = 0; k < 8; k++) {
          burstParticles.push({
            x: width / 2,
            y: height * 0.36,
            vx: (Math.random() - 0.5) * 260,
            vy: (Math.random() - 0.8) * 220,
            color: ARENA_PALETTE[k % ARENA_PALETTE.length],
          });
        }
      }

      burstParticles.forEach((p) => {
        p.vy += 380 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      });
      burstParticles = burstParticles.filter((p) => p.y < height + 20);

      tags.forEach((tag) => {
        if (tag.active && !tag.isWinner && elapsed >= tag.dropAt) {
          tag.active = false;
          playPop(soundEnabled);
        }
      });

      if (isTwistWindow && !twistSoundPlayed) {
        twistSoundPlayed = true;
        playBoing(soundEnabled);
      }

      const activeTags = tags.filter((tag) => tag.active);
      if (activeTags.length <= 1 && t >= 0.96 && !finished) {
        finished = true;
      }

      const apparent = decoyName && elapsed >= 11.4 && elapsed < duration - 1.3 ? decoyName : undefined;

      return {
        statusText: finished
          ? decoyName
            ? `CÚ ĐẬP BẤT NGỜ! Tên cuối cùng còn lại: ${winnerName}`
            : `Pinata vỡ òa! Tên được gọi: ${winnerName}`
          : isTwistWindow
            ? `RƠI THẺ PHÚT CHÓT!! Thẻ vàng của ${decoyName} vừa rớt xuống đất!!`
            : apparent
              ? `Thẻ của ${apparent} đang tỏa sáng — Sắp thắng rồi?!`
              : 'Đang gõ hộp Pinata — Các thẻ tên rơi dần!',
        remainingText: `Thẻ tên còn lại: ${activeTags.length}/${tags.length}`,
        winner: finished ? winnerName : null,
        apparentPick: apparent,
        isTwistMoment: isTwistWindow,
      };
    },

    draw(ctx, width, height, elapsed) {
      ctx.fillStyle = '#FDF2F8';
      ctx.fillRect(0, 0, width, height);

      const pivotX = width / 2;
      const pivotY = 16;
      const ropeLen = height * 0.26;

      ctx.save();
      ctx.translate(pivotX, pivotY);
      ctx.rotate(swingAngle);

      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, ropeLen);
      ctx.stroke();

      ctx.translate(0, ropeLen + 26);
      if (!finished) {
        ctx.fillStyle = '#DB2777';
        ctx.beginPath();
        for (let p = 0; p < 10; p++) {
          const rad = p % 2 === 0 ? 40 : 19;
          const a = (p * Math.PI) / 5 - Math.PI / 2;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (p === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#FACC15';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.restore();

      burstParticles.forEach((p) => {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x - 4, p.y - 4, 8, 8);
      });

      const activeList = tags.filter((t) => t.active);
      const cols = Math.min(5, activeList.length);
      const startY = height * 0.68;
      activeList.forEach((tag, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const spacing = (width - 80) / Math.max(1, cols);
        const tx = 40 + (col + 0.5) * spacing;
        const ty = startY + row * 44;
        const isFakeGold = decoyName !== null && tag.isDecoy && elapsed >= 11.4 && elapsed < duration - 1.3;
        drawNamePill(
          ctx,
          tag.name,
          tx,
          ty,
          finished || isFakeGold ? '#FEF3C7' : '#FFFFFF',
          '#0F172A',
          11.5,
          finished || isFakeGold ? '#D97706' : tag.color
        );
      });
    },
  };
}
