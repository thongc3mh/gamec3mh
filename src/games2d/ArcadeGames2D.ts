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
// GAME 6: Vòng Quay May Mắn Khổng Lồ (Physics Spinning Wheel + Last-Tick Twist)
// ============================================================================
export function createPrizeWheelEngine(): Game2DEngine {
  let slices: string[] = [];
  let winnerIdx = 0;
  let decoyIdx: number | null = null;
  let decoyAngle = 0;
  let targetAngle = 0;
  let currentAngle = 0;
  let lastSliceIdx = -1;
  let finished = false;
  let twistSoundPlayed = false;
  const duration = 15.0;

  return {
    init(students, fairWinnerIndex, _w, _h, twistEnabled = true) {
      slices = [...students];
      winnerIdx = fairWinnerIndex;
      decoyIdx = pickDecoyIndex(slices.length, winnerIdx, twistEnabled);
      finished = false;
      twistSoundPlayed = false;
      const sliceArc = (Math.PI * 2) / slices.length;
      const extraSpins = Math.PI * 2 * (13 + Math.floor(Math.random() * 3));
      const winBase = -Math.PI / 2 - (winnerIdx + 0.5) * sliceArc + (Math.random() - 0.5) * sliceArc * 0.45;
      targetAngle = winBase + extraSpins;

      if (decoyIdx !== null) {
        // Angle at t = 0.85 points directly at decoy, then jumps across pegs to winner!
        const decoyBase = -Math.PI / 2 - (decoyIdx + 0.5) * sliceArc;
        // Align decoyBase near targetAngle (within 1-2 slices behind) so the final nudge looks uncanny!
        let candidate = decoyBase;
        while (candidate < targetAngle - Math.PI * 2) candidate += Math.PI * 2;
        while (candidate > targetAngle - sliceArc * 0.8) candidate -= Math.PI * 2;
        decoyAngle = candidate;
      } else {
        decoyAngle = targetAngle;
      }

      currentAngle = 0;
      lastSliceIdx = -1;
    },

    update(_dt, elapsed, _w, _h, soundEnabled): CanvasEngineState {
      const t = Math.min(1, elapsed / duration);
      const isTwistWindow = decoyIdx !== null && t >= 0.88 && t < 1;

      if (decoyIdx !== null) {
        if (t < 0.82) {
          const k = t / 0.82;
          const ease = 1 - Math.pow(1 - k, 3.8);
          currentAngle = decoyAngle * ease;
        } else if (t < 0.88) {
          // Heart-stopping pause right on decoy!
          currentAngle = decoyAngle + Math.sin((t - 0.82) * 45) * 0.015;
        } else {
          if (!twistSoundPlayed) {
            twistSoundPlayed = true;
            playBoing(soundEnabled);
          }
          const k = (t - 0.88) / 0.12;
          const nudgeEase = k * k * (3 - 2 * k);
          currentAngle = decoyAngle + (targetAngle - decoyAngle) * nudgeEase;
        }
      } else {
        const ease = 1 - Math.pow(1 - t, 4.2);
        currentAngle = targetAngle * ease;
      }

      const sliceArc = (Math.PI * 2) / slices.length;
      const normalized = (((-Math.PI / 2 - currentAngle) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const pointerSlice = Math.floor(normalized / sliceArc) % slices.length;

      if (pointerSlice !== lastSliceIdx && !finished) {
        lastSliceIdx = pointerSlice;
        playTick(soundEnabled, 550 + (1 - t) * 320);
      }

      if (t >= 1 && !finished) {
        finished = true;
      }

      const decoyName = decoyIdx !== null ? slices[decoyIdx] : undefined;
      const apparent = decoyName && t >= 0.78 && t < 0.88 ? decoyName : undefined;

      return {
        statusText: finished
          ? decoyName
            ? `LẬT KÈO! Kim nhảy phút cuối vào: ${slices[winnerIdx]}`
            : `Vòng quay dừng lại tại: ${slices[winnerIdx]}`
          : isTwistWindow
            ? `CÚ NHÍCH QUÁI ĐẢN!! Kim vừa trượt qua ${decoyName} rồi!!`
            : apparent
              ? `Kim sắp dừng ngay ô ${apparent} rồi?!`
              : t > 0.65
                ? 'Kim đang chậm dần... Hồi hộp quá!'
                : 'Vòng quay đang tăng tốc tối đa!',
        remainingText: `Đang chỉ: ${slices[pointerSlice] ?? ''}`,
        winner: finished ? slices[winnerIdx] : null,
        apparentPick: apparent,
        isTwistMoment: isTwistWindow,
      };
    },

    draw(ctx, width, height) {
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2 + 8;
      const radius = Math.min(width, height) * 0.41;
      const sliceArc = (Math.PI * 2) / slices.length;

      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 10, 0, Math.PI * 2);
      ctx.fillStyle = '#0F172A';
      ctx.fill();

      slices.forEach((name, i) => {
        const a0 = currentAngle + i * sliceArc;
        const a1 = a0 + sliceArc;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, radius, a0, a1);
        ctx.closePath();
        ctx.fillStyle = ARENA_PALETTE[i % ARENA_PALETTE.length];
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(a0 + sliceArc / 2);
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#FFFFFF';
        const fontSize = slices.length > 24 ? 10 : slices.length > 14 ? 11.5 : 13;
        ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText(shortDisplayName(name, slices.length > 20 ? 12 : 15), radius - 14, 0);
        ctx.restore();
      });

      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = '#0F172A';
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx, cy - radius + 14);
      ctx.lineTo(cx - 14, cy - radius - 18);
      ctx.lineTo(cx + 14, cy - radius - 18);
      ctx.closePath();
      ctx.fillStyle = '#FACC15';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#0F172A';
      ctx.stroke();

      ctx.restore();
    },
  };
}

// ============================================================================
// GAME 7: Bảng Đinh Plinko Rơi Bóng (2D Physics Pegboard + Rim Bounce Twist)
// ============================================================================
export function createPlinkoEngine(): Game2DEngine {
  let buckets: string[] = [];
  let winnerBucketIdx = 0;
  let decoyBucketIdx: number | null = null;
  let ball = { x: 0, y: 0, vx: 0, vy: 0 };
  let pegs: { x: number; y: number }[] = [];
  let trail: { x: number; y: number }[] = [];
  let finished = false;
  let twistSoundPlayed = false;
  let lastBounceAt = 0;
  let canvasW = 800;

  return {
    init(students, fairWinnerIndex, width, height, twistEnabled = true) {
      canvasW = width;
      const { contenders, winnerIdxInContenders } = selectContenders(students, fairWinnerIndex, 9);
      buckets = contenders;
      winnerBucketIdx = winnerIdxInContenders;
      decoyBucketIdx = pickDecoyIndex(buckets.length, winnerBucketIdx, twistEnabled);
      finished = false;
      twistSoundPlayed = false;
      trail = [];
      lastBounceAt = 0;

      pegs = [];
      const rows = 6;
      const topY = 70;
      const bottomY = height - 105;
      const rowStep = (bottomY - topY) / rows;
      const usableW = width - 120;
      const cols = Math.max(7, buckets.length);
      const colStep = usableW / cols;

      for (let r = 0; r < rows; r++) {
        const offset = r % 2 === 1 ? colStep * 0.5 : 0;
        const count = r % 2 === 1 ? cols : cols + 1;
        for (let c = 0; c < count; c++) {
          pegs.push({
            x: 60 + c * colStep + offset,
            y: topY + r * rowStep,
          });
        }
      }

      ball = {
        x: width / 2 + (Math.random() - 0.5) * 40,
        y: 26,
        vx: 0,
        vy: 30,
      };
    },

    update(dt, elapsed, width, height, soundEnabled): CanvasEngineState {
      canvasW = width;
      const bucketY = height - 70;
      const bucketW = (width - 40) / Math.max(1, buckets.length);
      const winX = 20 + (winnerBucketIdx + 0.5) * bucketW;
      const decoyX = decoyBucketIdx !== null ? 20 + (decoyBucketIdx + 0.5) * bucketW : winX;
      const isTwistWindow = decoyBucketIdx !== null && elapsed >= 12.8 && elapsed < 14.8;

      if (!finished) {
        if (elapsed < 3.4) {
          ball.x = width / 2 + Math.sin(elapsed * 3.4) * (width * 0.32);
          ball.y = 26;
          ball.vx = 0;
          ball.vy = 10;
          if (elapsed - lastBounceAt > 0.28) {
            lastBounceAt = elapsed;
            playTick(soundEnabled, 540);
          }
        } else if (decoyBucketIdx !== null && elapsed >= 12.8 && elapsed < 14.8) {
          // Twist! Ball bounces out of decoy rim and arcs straight into winner bucket!
          if (!twistSoundPlayed) {
            twistSoundPlayed = true;
            playBoing(soundEnabled);
          }
          const k = (elapsed - 12.8) / 2.0;
          ball.x = decoyX + (winX - decoyX) * (k * k * (3 - 2 * k));
          ball.y = bucketY - 14 - Math.sin(k * Math.PI) * 95;
          trail.push({ x: ball.x, y: ball.y });
          if (trail.length > 22) trail.shift();
        } else if (elapsed >= 14.8) {
          ball.x = winX;
          ball.y = bucketY - 10;
          finished = true;
          playPop(soundEnabled);
        } else {
          const aimX = decoyBucketIdx !== null ? decoyX : winX;
          ball.vy += 112 * dt;
          ball.vy = Math.min(ball.vy, 165);
          const progressY = Math.max(0, Math.min(1, ball.y / bucketY));
          const steerStrength = progressY > 0.4 ? (progressY - 0.4) * 5.6 : 0;
          ball.vx += (aimX - ball.x) * steerStrength * dt;

          ball.x += ball.vx * dt;
          ball.y += ball.vy * dt;

          if (ball.x < 28) {
            ball.x = 28;
            ball.vx = Math.abs(ball.vx) * 0.7;
          }
          if (ball.x > width - 28) {
            ball.x = width - 28;
            ball.vx = -Math.abs(ball.vx) * 0.7;
          }

          for (const p of pegs) {
            const dx = ball.x - p.x;
            const dy = ball.y - p.y;
            const dist = Math.hypot(dx, dy);
            const minDist = 14;
            if (dist < minDist && dist > 0.001) {
              const nx = dx / dist;
              const ny = dy / dist;
              ball.x = p.x + nx * minDist;
              ball.y = p.y + ny * minDist;
              const dot = ball.vx * nx + ball.vy * ny;
              ball.vx = (ball.vx - 2 * dot * nx) * 0.78 + (Math.random() - 0.5) * 45;
              ball.vy = Math.max(-55, (ball.vy - 2 * dot * ny) * 0.62);

              if (elapsed - lastBounceAt > 0.1) {
                lastBounceAt = elapsed;
                playBounce(soundEnabled, 480 + Math.random() * 220);
              }
            }
          }

          trail.push({ x: ball.x, y: ball.y });
          if (trail.length > 22) trail.shift();

          if (ball.y >= bucketY - 14) {
            ball.y = bucketY - 16;
            ball.vy = -85;
            ball.vx = (aimX - ball.x) * 2.5;
            if (elapsed - lastBounceAt > 0.14) {
              lastBounceAt = elapsed;
              playBounce(soundEnabled, 740);
            }
          }
        }
      }

      const activeBucket = Math.max(
        0,
        Math.min(buckets.length - 1, Math.floor(((ball.x - 20) / Math.max(1, canvasW - 40)) * buckets.length))
      );
      const decoyName = decoyBucketIdx !== null ? buckets[decoyBucketIdx] : undefined;
      const apparent = decoyName && elapsed >= 10.6 && elapsed < 12.8 ? decoyName : undefined;

      return {
        statusText: finished
          ? decoyName
            ? `BẬT TƯỜNG PHÚT CHÓT! Bóng rơi vào: ${buckets[winnerBucketIdx]}`
            : `Quả bóng rơi đúng ô: ${buckets[winnerBucketIdx]}`
          : isTwistWindow
            ? `ÔI TRỜI ƠI! Bóng nảy bật ra khỏi ô ${decoyName} sang ${buckets[winnerBucketIdx]}!!`
            : apparent
              ? `Bóng sắp lọt vào ô của ${apparent} rồi!!`
              : 'Quả bóng đang va chạm qua các chốt đinh...',
        remainingText: `Vùng hiện tại: ${buckets[activeBucket] ?? ''}`,
        winner: finished ? buckets[winnerBucketIdx] : null,
        apparentPick: apparent,
        isTwistMoment: isTwistWindow,
      };
    },

    draw(ctx, width, height) {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, width, height);

      pegs.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = '#94A3B8';
        ctx.fill();
      });

      const bucketY = height - 70;
      const bucketW = (width - 40) / Math.max(1, buckets.length);
      buckets.forEach((name, i) => {
        const bx = 20 + i * bucketW;
        const isWin = finished && i === winnerBucketIdx;
        roundRectPath(ctx, bx + 3, bucketY, bucketW - 6, 56, 8);
        ctx.fillStyle = isWin ? '#F59E0B' : ARENA_PALETTE[i % ARENA_PALETTE.length];
        ctx.fill();
        ctx.strokeStyle = isWin ? '#FEF08A' : 'rgba(255,255,255,0.4)';
        ctx.lineWidth = isWin ? 3 : 1;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(shortDisplayName(name, 12), bx + bucketW / 2, bucketY + 28);
      });

      trail.forEach((pt, idx) => {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, (idx / trail.length) * 8 + 2, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(250, 204, 21, ${(idx / trail.length) * 0.4})`;
        ctx.fill();
      });

      ctx.beginPath();
      ctx.arc(ball.x, ball.y, 11, 0, Math.PI * 2);
      ctx.fillStyle = '#FACC15';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();
    },
  };
}

// ============================================================================
// GAME 8: Máy Gắp Thú Lớp Học (Arcade Claw Machine + Dropped Decoy Twist)
// ============================================================================
export function createClawMachineEngine(): Game2DEngine {
  interface Capsule {
    name: string;
    x: number;
    y: number;
    homeY: number;
    color: string;
    isWinner: boolean;
    isDecoy: boolean;
  }

  let capsules: Capsule[] = [];
  let winnerName = '';
  let decoyName: string | null = null;
  let clawX = 120;
  let clawY = 70;
  let clawOpen = 1;
  let grabbedIdx = -1;
  let finished = false;
  let twistSoundPlayed = false;
  let lastTick = 0;
  const duration = 15.0;

  return {
    init(students, fairWinnerIndex, width, height, twistEnabled = true) {
      const { contenders, winnerIdxInContenders } = selectContenders(students, fairWinnerIndex, 10);
      winnerName = contenders[winnerIdxInContenders];
      const decoyIdx = pickDecoyIndex(contenders.length, winnerIdxInContenders, twistEnabled);
      decoyName = decoyIdx !== null ? contenders[decoyIdx] : null;
      finished = false;
      twistSoundPlayed = false;
      grabbedIdx = -1;
      lastTick = 0;
      clawX = width * 0.2;
      clawY = 66;
      clawOpen = 1;

      const spacing = (width - 140) / Math.max(1, contenders.length - 1);
      capsules = contenders.map((name, i) => {
        const hy = height - 68 - (i % 2) * 18;
        return {
          name,
          x: contenders.length === 1 ? width / 2 : 70 + i * spacing,
          y: hy,
          homeY: hy,
          color: ARENA_PALETTE[i % ARENA_PALETTE.length],
          isWinner: i === winnerIdxInContenders,
          isDecoy: decoyIdx !== null && i === decoyIdx,
        };
      });
    },

    update(dt, elapsed, width, _height, soundEnabled): CanvasEngineState {
      const t = Math.min(1, elapsed / duration);
      const winIdx = capsules.findIndex((c) => c.isWinner);
      const decoyIdx = capsules.findIndex((c) => c.isDecoy);
      const winCap = capsules[winIdx];
      const decoyCap = decoyIdx >= 0 ? capsules[decoyIdx] : null;
      const isTwistWindow = decoyCap !== null && t >= 0.65 && t < 0.96;

      if (decoyCap) {
        if (t < 0.22) {
          clawX = width / 2 + Math.sin(t * Math.PI * 6) * (width * 0.34);
          clawY = 66;
          if (elapsed - lastTick > 0.24) {
            lastTick = elapsed;
            playTick(soundEnabled, 520);
          }
        } else if (t < 0.34) {
          clawX += (decoyCap.x - clawX) * Math.min(1, dt * 10);
          clawY = 66;
        } else if (t < 0.48) {
          const k = (t - 0.34) / 0.14;
          clawX = decoyCap.x;
          clawY = 66 + k * (decoyCap.homeY - 92);
          clawOpen = 1 - Math.max(0, (k - 0.6) / 0.4);
        } else if (t < 0.65) {
          // Lift decoy partway up!
          grabbedIdx = decoyIdx;
          clawOpen = 0.15;
          const k = (t - 0.48) / 0.17;
          const liftY = decoyCap.homeY - 26;
          clawY = liftY - k * (liftY - 125);
          decoyCap.y = clawY + 26;
          if (elapsed - lastTick > 0.15) {
            lastTick = elapsed;
            playTick(soundEnabled, 740);
          }
        } else if (t < 0.78) {
          // SLIPS & DROPS DECOY! Claw darts to winner!
          if (!twistSoundPlayed) {
            twistSoundPlayed = true;
            playBoing(soundEnabled);
          }
          grabbedIdx = -1;
          clawOpen = 1;
          decoyCap.y = Math.min(decoyCap.homeY, decoyCap.y + dt * 420);
          clawX += (winCap.x - clawX) * Math.min(1, dt * 12);
          clawY += (66 - clawY) * Math.min(1, dt * 10);
        } else if (t < 0.88) {
          const k = (t - 0.78) / 0.1;
          decoyCap.y = decoyCap.homeY;
          clawX = winCap.x;
          clawY = 66 + k * (winCap.homeY - 92);
          clawOpen = 1 - k;
        } else if (t < 0.98) {
          grabbedIdx = winIdx;
          clawOpen = 0.12;
          const k = (t - 0.88) / 0.1;
          const liftY = winCap.homeY - 26;
          clawY = liftY - k * (liftY - 94);
          winCap.y = clawY + 26;
        } else if (!finished) {
          finished = true;
          playPop(soundEnabled);
        }
      } else {
        if (t < 0.35) {
          const scan = Math.sin(t * Math.PI * 4.5);
          clawX = width / 2 + scan * (width * 0.34);
          clawY = 66;
          if (elapsed - lastTick > 0.25) {
            lastTick = elapsed;
            playTick(soundEnabled, 520);
          }
        } else if (t < 0.52) {
          const k = (t - 0.35) / 0.17;
          clawX += (winCap.x - clawX) * Math.min(1, dt * 8);
          clawY = 66;
          if (k > 0.85) clawX = winCap.x;
        } else if (t < 0.72) {
          const k = (t - 0.52) / 0.2;
          clawX = winCap.x;
          clawY = 66 + k * (winCap.homeY - 92);
          clawOpen = 1 - Math.max(0, (k - 0.7) / 0.3);
        } else if (t < 0.96) {
          grabbedIdx = winIdx;
          clawOpen = 0.15;
          const k = (t - 0.72) / 0.24;
          const liftY = winCap.homeY - 26;
          clawY = liftY - k * (liftY - 96);
          winCap.y = clawY + 26;
          if (elapsed - lastTick > 0.16) {
            lastTick = elapsed;
            playTick(soundEnabled, 740);
          }
        } else if (!finished) {
          finished = true;
          playPop(soundEnabled);
        }
      }

      const apparent = decoyCap && t >= 0.48 && t < 0.65 ? decoyCap.name : undefined;

      return {
        statusText: finished
          ? decoyCap
            ? `TUỘT TAY PHÚT CHÓT! Viên nang được chọn là: ${winnerName}`
            : `Đã gắp thành công viên nang: ${winnerName}`
          : isTwistWindow
            ? `Ối! Rớt viên nang ${decoyCap?.name} rồi — Móc đang vồ lấy ${winnerName}!!`
            : apparent
              ? `Gắp trúng ${apparent} rồi... Khoan đã!!`
              : 'Cần gắp đang dò tìm mục tiêu...',
        remainingText: `Số viên nang trong tủ: ${capsules.length}`,
        winner: finished ? winnerName : null,
        apparentPick: apparent,
        isTwistMoment: isTwistWindow,
      };
    },

    draw(ctx, width, height) {
      ctx.fillStyle = '#FDF2F8';
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = '#BE185D';
      ctx.fillRect(0, 0, width, 34);
      ctx.fillStyle = '#334155';
      ctx.fillRect(24, 34, width - 48, 8);

      ctx.fillStyle = '#FCE7F3';
      ctx.fillRect(0, height - 108, width, 108);

      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(clawX, 42);
      ctx.lineTo(clawX, clawY);
      ctx.stroke();

      ctx.fillStyle = '#0F172A';
      roundRectPath(ctx, clawX - 14, clawY - 8, 28, 16, 4);
      ctx.fill();

      const spread = 10 + clawOpen * 14;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(clawX - 8, clawY + 8);
      ctx.lineTo(clawX - spread, clawY + 24);
      ctx.lineTo(clawX - 6, clawY + 34);
      ctx.moveTo(clawX + 8, clawY + 8);
      ctx.lineTo(clawX + spread, clawY + 24);
      ctx.lineTo(clawX + 6, clawY + 34);
      ctx.stroke();

      capsules.forEach((cap, idx) => {
        ctx.save();
        ctx.translate(cap.x, cap.y);
        ctx.beginPath();
        ctx.arc(0, 0, 22, 0, Math.PI * 2);
        ctx.fillStyle = cap.color;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, 22, Math.PI, Math.PI * 2);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fill();
        ctx.strokeStyle = idx === grabbedIdx ? '#FACC15' : '#FFFFFF';
        ctx.lineWidth = idx === grabbedIdx ? 3 : 2;
        ctx.stroke();
        ctx.restore();

        drawNamePill(ctx, cap.name, cap.x, cap.y + 30, 'rgba(255,255,255,0.95)', '#0F172A', 10.5);
      });
    },
  };
}

// ============================================================================
// GAME 9: Lồng Cầu Xổ Số Quay Tay (Lottery Cage + Chute Drop Twist)
// ============================================================================
export function createLotteryCageEngine(): Game2DEngine {
  interface CageBall {
    name: string;
    x: number;
    y: number;
    vx: number;
    vy: number;
    color: string;
    isWinner: boolean;
    isDecoy: boolean;
  }

  let balls: CageBall[] = [];
  let winnerName = '';
  let decoyName: string | null = null;
  let finished = false;
  let twistSoundPlayed = false;
  let lastTick = 0;
  const duration = 15.0;

  return {
    init(students, fairWinnerIndex, width, height, twistEnabled = true) {
      const { contenders, winnerIdxInContenders } = selectContenders(students, fairWinnerIndex, 12);
      winnerName = contenders[winnerIdxInContenders];
      const decoyIdx = pickDecoyIndex(contenders.length, winnerIdxInContenders, twistEnabled);
      decoyName = decoyIdx !== null ? contenders[decoyIdx] : null;
      finished = false;
      twistSoundPlayed = false;
      lastTick = 0;
      const cx = width / 2;
      const cy = height / 2 + 12;

      balls = contenders.map((name, i) => ({
        name,
        x: cx + (Math.random() - 0.5) * 120,
        y: cy + (Math.random() - 0.5) * 120,
        vx: (Math.random() - 0.5) * 320,
        vy: (Math.random() - 0.5) * 320,
        color: ARENA_PALETTE[i % ARENA_PALETTE.length],
        isWinner: i === winnerIdxInContenders,
        isDecoy: decoyIdx !== null && i === decoyIdx,
      }));
    },

    update(dt, elapsed, width, height, soundEnabled): CanvasEngineState {
      const cx = width / 2;
      const cy = height / 2 + 16;
      const cageR = Math.min(width, height) * 0.34;
      const t = Math.min(1, elapsed / duration);
      const isTwistWindow = decoyName !== null && t >= 0.83 && t < 1;

      if (elapsed - lastTick > 0.16 && !finished) {
        lastTick = elapsed;
        playTick(soundEnabled, 460 + Math.random() * 200);
      }

      if (isTwistWindow && !twistSoundPlayed) {
        twistSoundPlayed = true;
        playBoing(soundEnabled);
      }

      balls.forEach((b) => {
        if (decoyName !== null && b.isDecoy && t >= 0.62 && t < 0.83) {
          // Suck decoy ball up into top tube!
          b.x += (cx - b.x) * Math.min(1, dt * 10);
          b.y += (cy - cageR - 34 - b.y) * Math.min(1, dt * 7);
          return;
        }
        if (b.isWinner && ((decoyName === null && t > 0.72) || (decoyName !== null && t >= 0.83))) {
          b.x += (cx - b.x) * Math.min(1, dt * 12);
          b.y += (cy - cageR - 34 - b.y) * Math.min(1, dt * 9);
          return;
        }

        const swirl = t < 0.7 ? 240 : 80;
        b.vx += (-b.y + cy) * 0.8 * dt + (Math.random() - 0.5) * swirl * dt;
        b.vy += (b.x - cx) * 0.8 * dt + 280 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;

        const dx = b.x - cx;
        const dy = b.y - cy;
        const dist = Math.hypot(dx, dy);
        const maxDist = cageR - 20;
        if (dist > maxDist) {
          const nx = dx / dist;
          const ny = dy / dist;
          b.x = cx + nx * maxDist;
          b.y = cy + ny * maxDist;
          const dot = b.vx * nx + b.vy * ny;
          b.vx = (b.vx - 2 * dot * nx) * 0.88;
          b.vy = (b.vy - 2 * dot * ny) * 0.88;
        }
      });

      if (t >= 1 && !finished) {
        finished = true;
        playPop(soundEnabled);
      }

      const apparent = decoyName && t >= 0.68 && t < 0.83 ? decoyName : undefined;

      return {
        statusText: finished
          ? decoyName
            ? `RỚT BÓNG PHÚT CHÓT! Trái bóng cuối cùng là: ${winnerName}`
            : `Trái bóng được chọn: ${winnerName}`
          : isTwistWindow
            ? `Bóng của ${decoyName} vừa tụt xuống lại!! Ống đang hút ${winnerName}!!`
            : apparent
              ? `Ống hút kéo trúng bóng của ${apparent} rồi?!`
              : 'Lồng cầu đang đảo trộn tất cả học sinh!',
        remainingText: `Số bóng trong lồng: ${balls.length}`,
        winner: finished ? winnerName : null,
        apparentPick: apparent,
        isTwistMoment: isTwistWindow,
      };
    },

    draw(ctx, width, height, elapsed) {
      ctx.fillStyle = '#F0F9FF';
      ctx.fillRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2 + 16;
      const cageR = Math.min(width, height) * 0.34;

      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(cx - 28, cy - cageR - 64, 56, 72);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(cx - 22, cy - cageR - 64, 44, 72);

      ctx.beginPath();
      ctx.arc(cx, cy, cageR, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#0284C7';
      ctx.stroke();

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(elapsed * 2.5);
      ctx.strokeStyle = 'rgba(2, 132, 199, 0.16)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 4);
        ctx.beginPath();
        ctx.moveTo(-cageR, 0);
        ctx.lineTo(cageR, 0);
        ctx.stroke();
      }
      ctx.restore();

      balls.forEach((b) => {
        ctx.beginPath();
        ctx.arc(b.x, b.y, 18, 0, Math.PI * 2);
        ctx.fillStyle = b.color;
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 9px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(shortDisplayName(b.name, 7), b.x, b.y);
      });

      if (finished) {
        drawNamePill(ctx, winnerName, cx, cy - cageR - 34, '#FEF3C7', '#0F172A', 15, '#D97706');
      }
    },
  };
}

// ============================================================================
// GAME 10: Máy Quay Số Jackpot (3-Reel Slot Machine + Reel Override Twist)
// ============================================================================
export function createSlotMachineEngine(): Game2DEngine {
  let pool: string[] = [];
  let winnerName = '';
  let decoyName: string | null = null;
  let reelOffsets = [0, 0, 0];
  let lockedReels = [false, false, false];
  let lockedNames = ['', '', ''];
  let finished = false;
  let twistSoundPlayed = false;
  let lastTick = 0;
  const duration = 15.0;

  return {
    init(students, fairWinnerIndex, _w, _h, twistEnabled = true) {
      pool = [...students];
      winnerName = students[fairWinnerIndex];
      const decoyIdx = pickDecoyIndex(pool.length, fairWinnerIndex, twistEnabled);
      decoyName = decoyIdx !== null ? pool[decoyIdx] : null;
      reelOffsets = [0, 2, 4];
      lockedReels = [false, false, false];
      lockedNames = [winnerName, winnerName, winnerName];
      finished = false;
      twistSoundPlayed = false;
      lastTick = 0;
    },

    update(dt, elapsed, _w, _h, soundEnabled): CanvasEngineState {
      const t = Math.min(1, elapsed / duration);
      const isTwistWindow = decoyName !== null && t >= 0.86 && t < 1;

      if (decoyName !== null) {
        if (t < 0.86) {
          const preLockTimes = [0.38, 0.64, 0.82];
          preLockTimes.forEach((lt, rIdx) => {
            if (t >= lt && !lockedReels[rIdx]) {
              lockedReels[rIdx] = true;
              lockedNames[rIdx] = decoyName!;
              playPop(soundEnabled);
            }
            if (!lockedReels[rIdx]) {
              reelOffsets[rIdx] += dt * (rIdx === 2 && t > 0.64 ? 6 : 16);
            }
          });
        } else if (t < 0.99) {
          // GLITCH TWIST! Unlock all 3 reels briefly and snap to REAL winner!
          if (!twistSoundPlayed) {
            twistSoundPlayed = true;
            playWhoosh(soundEnabled);
            lockedReels = [false, false, false];
          }
          reelOffsets = reelOffsets.map((o) => o + dt * 26);
          if (t > 0.94) {
            lockedReels = [true, true, true];
            lockedNames = [winnerName, winnerName, winnerName];
          }
        }
      } else {
        const lockTimes = [0.42, 0.72, 0.96];
        lockTimes.forEach((lt, rIdx) => {
          if (t >= lt && !lockedReels[rIdx]) {
            lockedReels[rIdx] = true;
            lockedNames[rIdx] = winnerName;
            playPop(soundEnabled);
          }
          if (!lockedReels[rIdx]) {
            const speed = rIdx === 2 && t > 0.72 ? 5.5 : 16;
            reelOffsets[rIdx] += dt * speed;
          }
        });
      }

      if (elapsed - lastTick > 0.1 && !finished) {
        lastTick = elapsed;
        playTick(soundEnabled, isTwistWindow ? 860 : 600);
      }

      if (t >= 1 && !finished) {
        lockedReels = [true, true, true];
        lockedNames = [winnerName, winnerName, winnerName];
        finished = true;
      }

      const apparent = decoyName && t >= 0.64 && t < 0.86 ? decoyName : undefined;

      return {
        statusText: finished
          ? decoyName
            ? `ĐẢO NGƯỢC JACKPOT! Trục quay chốt tên: ${winnerName}`
            : `JACKPOT! Gọi tên: ${winnerName}`
          : isTwistWindow
            ? `LỖI HỆ THỐNG HÙ DỌA! Ba trục quay đang lật sang tên khác!!`
            : apparent
              ? `Ôi trời! Cả trục đang khóa vào ${apparent} rồi!!`
              : 'Ba trục quay đang chạy hết công suất!',
        remainingText: `Tổng ứng viên: ${pool.length} học sinh`,
        winner: finished ? winnerName : null,
        apparentPick: apparent,
        isTwistMoment: isTwistWindow,
      };
    },

    draw(ctx, width, height) {
      ctx.fillStyle = '#1E1B4B';
      ctx.fillRect(0, 0, width, height);

      const machineW = Math.min(680, width - 48);
      const machineH = 230;
      const mx = (width - machineW) / 2;
      const my = (height - machineH) / 2;

      roundRectPath(ctx, mx - 14, my - 14, machineW + 28, machineH + 28, 20);
      ctx.fillStyle = '#F59E0B';
      ctx.fill();
      roundRectPath(ctx, mx, my, machineW, machineH, 14);
      ctx.fillStyle = '#0F172A';
      ctx.fill();

      const reelGap = 14;
      const reelW = (machineW - reelGap * 4) / 3;
      const reelH = machineH - 36;

      for (let r = 0; r < 3; r++) {
        const rx = mx + reelGap + r * (reelW + reelGap);
        const ry = my + 18;
        roundRectPath(ctx, rx, ry, reelW, reelH, 10);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();

        const centerIdx = Math.floor(reelOffsets[r]) % pool.length;
        const targetLabel = lockedNames[r] || winnerName;
        const tIdx = Math.max(0, pool.indexOf(targetLabel));
        const displayList = lockedReels[r]
          ? [
              pool[(tIdx - 1 + pool.length) % pool.length],
              targetLabel,
              pool[(tIdx + 1) % pool.length],
            ]
          : [
              pool[(centerIdx - 1 + pool.length) % pool.length],
              pool[centerIdx],
              pool[(centerIdx + 1) % pool.length],
            ];

        displayList.forEach((label, rowIdx) => {
          const textY = ry + reelH * (0.22 + rowIdx * 0.28);
          ctx.fillStyle = rowIdx === 1 ? (lockedReels[r] ? '#B45309' : '#0F172A') : '#94A3B8';
          ctx.font =
            rowIdx === 1
              ? '700 15px "Plus Jakarta Sans", sans-serif'
              : '500 12px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(shortDisplayName(label, 16), rx + reelW / 2, textY);
        });

        ctx.strokeStyle = lockedReels[r] ? '#10B981' : '#CBD5E1';
        ctx.lineWidth = lockedReels[r] ? 3 : 1.5;
        roundRectPath(ctx, rx + 6, ry + reelH * 0.36, reelW - 12, reelH * 0.28, 6);
        ctx.stroke();
      }
    },
  };
}
