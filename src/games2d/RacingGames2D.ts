import { CanvasEngineState, Game2DEngine } from '../types/picker';
import { playBounce, playTick, playWhoosh } from '../utils/sound';
import {
  ARENA_PALETTE,
  drawNamePill,
  pickDecoyIndex,
  roundRectPath,
  selectContenders,
} from './canvasHelpers';

type RacingTheme = 'duck' | 'f1' | 'sailboat' | 'rocket' | 'hurdle';

interface Racer {
  name: string;
  color: string;
  progress: number; // 0 to 1
  baseSpeed: number;
  wobbleSeed: number;
  isWinner: boolean;
  isDecoy: boolean;
}

function createRacingEngine(theme: RacingTheme): Game2DEngine {
  let racers: Racer[] = [];
  let winnerName = '';
  let decoyName: string | null = null;
  let finishTriggered = false;
  let twistSoundPlayed = false;
  let lastTickSound = 0;
  const totalDuration = 15.0;

  return {
    init(students, winnerIndex, _w, _h, twistEnabled = true) {
      const { contenders, winnerIdxInContenders } = selectContenders(students, winnerIndex, 10);
      winnerName = contenders[winnerIdxInContenders];
      const decoyIdx = pickDecoyIndex(contenders.length, winnerIdxInContenders, twistEnabled);
      decoyName = decoyIdx !== null ? contenders[decoyIdx] : null;
      finishTriggered = false;
      twistSoundPlayed = false;
      lastTickSound = 0;

      racers = contenders.map((name, idx) => {
        const isWinner = idx === winnerIdxInContenders;
        const isDecoy = decoyIdx !== null && idx === decoyIdx;
        return {
          name,
          color: ARENA_PALETTE[idx % ARENA_PALETTE.length],
          progress: 0,
          baseSpeed: isWinner ? 1 : isDecoy ? 0.96 : 0.8 + Math.random() * 0.12,
          wobbleSeed: Math.random() * Math.PI * 2,
          isWinner,
          isDecoy,
        };
      });
    },

    update(_dt, elapsed, _w, _h, soundEnabled): CanvasEngineState {
      const t = Math.min(1, elapsed / totalDuration);

      if (elapsed - lastTickSound > (t > 0.72 ? 0.16 : 0.34) && !finishTriggered) {
        lastTickSound = elapsed;
        playTick(soundEnabled, t > 0.72 ? 840 : 580);
      }

      const isTwistWindow = decoyName !== null && t >= 0.86 && t < 1;
      if (isTwistWindow && !twistSoundPlayed) {
        twistSoundPlayed = true;
        playWhoosh(soundEnabled);
      }

      racers.forEach((r) => {
        let targetProgress = t * r.baseSpeed;
        const wave = Math.sin(elapsed * 2.8 + r.wobbleSeed) * 0.025;

        if (decoyName !== null) {
          if (r.isDecoy) {
            // Decoy rockets ahead and almost touches finish line at 12.6s (t = 0.84), then stalls!
            if (t < 0.84) {
              const k = t / 0.84;
              targetProgress = Math.pow(k, 0.82) * 0.935 + wave * 0.4;
            } else {
              // Stumbles / slips right in front of the finish line!
              targetProgress = 0.935 + Math.sin(elapsed * 22) * 0.008;
            }
          } else if (r.isWinner) {
            // Winner stays around 2nd/3rd until t = 0.85, then fires hyper-nitro comeback!
            if (t < 0.85) {
              targetProgress = (t / 0.85) * 0.77 + wave * 0.6;
            } else {
              const k = (t - 0.85) / 0.15;
              const surge = k * k * (3 - 2 * k);
              targetProgress = 0.77 + surge * 0.23;
            }
          } else {
            targetProgress = Math.min(0.84, t * r.baseSpeed + wave);
          }
          // Allow decoy slight backwards wobble on stumble, keep winner moving smoothly
          r.progress = r.isDecoy && t >= 0.84
            ? targetProgress
            : Math.max(0, Math.min(1, Math.max(r.progress * 0.97, targetProgress)));
        } else {
          if (r.isWinner) {
            if (t < 0.7) {
              targetProgress = t * 0.92 + wave * 0.7;
            } else {
              const k = (t - 0.7) / 0.3;
              const surge = k * k * (3 - 2 * k);
              targetProgress = 0.644 + surge * 0.356;
            }
          } else {
            const earlyBoost = t < 0.68 ? Math.sin((t / 0.68) * Math.PI) * 0.08 : 0;
            const midSurge = Math.sin(t * Math.PI * 3 + r.wobbleSeed) * 0.025;
            const lateFade = t > 0.74 ? (t - 0.74) * 0.2 : 0;
            targetProgress = Math.min(0.955, t * r.baseSpeed + earlyBoost + midSurge - lateFade + wave);
          }
          r.progress = Math.max(0, Math.min(1, Math.max(r.progress * 0.98, targetProgress)));
        }
      });

      const leader = [...racers].sort((a, b) => b.progress - a.progress)[0];
      if (t >= 1 && !finishTriggered) {
        finishTriggered = true;
        playBounce(soundEnabled, 780);
      }

      const statusMap: Record<RacingTheme, string> = {
        duck: t < 0.65 ? 'Đàn vịt đang bám đuổi sát nút trên sông!' : 'Bứt tốc qua xoáy nước cuối cùng!',
        f1: t < 0.65 ? 'Các tay đua F1 đang so kè từng mili-giây!' : 'Kích hoạt NITRO ở khúc cua cuối!',
        sailboat: t < 0.65 ? 'Thuyền buồm đang đón gió vượt sóng lớn!' : 'Căng buồm lao về ngọn hải đăng!',
        rocket: t < 0.65 ? 'Phi thuyền tăng tốc xuyên dải ngân hà!' : 'Đốt tầng đẩy tối đa chạm cổng sao!',
        hurdle: t < 0.65 ? 'Các vận động viên đang vượt rào liên tiếp!' : 'Nước rút nghẹt thở về vạch đích!',
      };

      const apparentDecoy = decoyName !== null && t >= 0.7 && t < 0.87 ? decoyName : undefined;

      let liveStatus = statusMap[theme];
      if (finishTriggered) {
        liveStatus = decoyName
          ? `LẬT KÈO PHÚT CHÓT! Về đích đầu tiên: ${winnerName}`
          : `Về đích đầu tiên: ${winnerName}`;
      } else if (isTwistWindow) {
        liveStatus = `KHOAN ĐÃ!! ${decoyName} bị trượt chân — ${winnerName} đang bứt tốc vượt mặt!!`;
      } else if (apparentDecoy) {
        liveStatus = `Sát vạch đích rồi! ${apparentDecoy} gần như chắc suất?!`;
      }

      return {
        statusText: liveStatus,
        remainingText: finishTriggered ? 'Đã có kết quả' : `Đang dẫn đầu: ${leader?.name ?? ''}`,
        winner: finishTriggered ? winnerName : null,
        apparentPick: apparentDecoy,
        isTwistMoment: isTwistWindow,
      };
    },

    draw(ctx, width, height, elapsed) {
      const startX = 72;
      const finishX = width - 92;
      const trackSpan = Math.max(120, finishX - startX);
      const topPad = 42;
      const bottomPad = 32;
      const laneH = (height - topPad - bottomPad) / Math.max(1, racers.length);
      const t = Math.min(1, elapsed / totalDuration);

      // Background per theme
      if (theme === 'duck' || theme === 'sailboat') {
        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, theme === 'duck' ? '#BAE6FD' : '#0284C7');
        grad.addColorStop(1, theme === 'duck' ? '#38BDF8' : '#0369A1');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 2;
        for (let row = 0; row < 6; row++) {
          ctx.beginPath();
          const baseY = 30 + (row * height) / 6;
          for (let x = 0; x <= width; x += 24) {
            const wy = baseY + Math.sin(x * 0.03 + elapsed * 3 + row) * 5;
            if (x === 0) ctx.moveTo(x, wy);
            else ctx.lineTo(x, wy);
          }
          ctx.stroke();
        }
      } else if (theme === 'f1') {
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(0, 0, width, height);
        ctx.strokeStyle = 'rgba(255,255,255,0.22)';
        ctx.setLineDash([14, 14]);
        ctx.lineDashOffset = -elapsed * 180;
        ctx.lineWidth = 2;
        for (let i = 1; i < racers.length; i++) {
          const ly = topPad + i * laneH;
          ctx.beginPath();
          ctx.moveTo(0, ly);
          ctx.lineTo(width, ly);
          ctx.stroke();
        }
        ctx.setLineDash([]);
      } else if (theme === 'rocket') {
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(0, 0, width, height);
        for (let s = 0; s < 55; s++) {
          const sx = ((s * 97 - elapsed * (70 + (s % 4) * 35)) % width + width) % width;
          const sy = (s * 53) % height;
          ctx.fillStyle = s % 3 === 0 ? '#93C5FD' : '#E2E8F0';
          ctx.fillRect(sx, sy, (s % 2) + 1.5, (s % 2) + 1.5);
        }
      } else {
        ctx.fillStyle = '#FEF2F2';
        ctx.fillRect(0, 0, width, height);
        ctx.fillStyle = '#B91C1C';
        ctx.fillRect(0, topPad - 8, width, height - topPad - bottomPad + 16);
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 1.5;
        for (let i = 0; i <= racers.length; i++) {
          const ly = topPad + i * laneH;
          ctx.beginPath();
          ctx.moveTo(0, ly);
          ctx.lineTo(width, ly);
          ctx.stroke();
        }
      }

      // Checkered Finish Line
      const sq = 10;
      for (let y = topPad - 10; y < height - bottomPad + 10; y += sq) {
        const idx = Math.floor(y / sq);
        ctx.fillStyle = idx % 2 === 0 ? '#FFFFFF' : '#0F172A';
        ctx.fillRect(finishX, y, sq, sq);
        ctx.fillStyle = idx % 2 === 1 ? '#FFFFFF' : '#0F172A';
        ctx.fillRect(finishX + sq, y, sq, sq);
      }

      if (theme === 'hurdle') {
        [0.25, 0.5, 0.75].forEach((hp) => {
          const hx = startX + hp * trackSpan;
          ctx.strokeStyle = '#FDE047';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(hx, topPad);
          ctx.lineTo(hx, height - bottomPad);
          ctx.stroke();
        });
      }

      racers.forEach((r, idx) => {
        const cy = topPad + (idx + 0.5) * laneH;
        const cx = startX + r.progress * trackSpan;
        let bobY = Math.sin(elapsed * 8 + r.wobbleSeed) * 3;
        const decoyStumbled = r.isDecoy && decoyName !== null && t >= 0.85;

        if (theme === 'hurdle') {
          const jump = Math.abs(Math.sin(r.progress * Math.PI * 3)) * 10;
          bobY = -jump;
        }

        ctx.save();
        ctx.translate(cx, cy + bobY);
        if (decoyStumbled) {
          ctx.rotate(Math.sin(elapsed * 26) * 0.32);
        }

        if (theme === 'duck') {
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.ellipse(0, 4, 15, 10, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(10, -6, 8, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = r.color;
          ctx.fillRect(-3, -1, 14, 4);
          ctx.fillStyle = '#EA580C';
          ctx.beginPath();
          ctx.moveTo(17, -7);
          ctx.lineTo(24, -4);
          ctx.lineTo(17, -2);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#0F172A';
          ctx.beginPath();
          ctx.arc(12, -8, 1.8, 0, Math.PI * 2);
          ctx.fill();
        } else if (theme === 'f1') {
          roundRectPath(ctx, -18, -8, 36, 16, 4);
          ctx.fillStyle = r.color;
          ctx.fill();
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(-14, -11, 8, 3);
          ctx.fillRect(8, -11, 8, 3);
          ctx.fillRect(-14, 8, 8, 3);
          ctx.fillRect(8, 8, 8, 3);
          if (r.isWinner && t > 0.7) {
            ctx.fillStyle = '#F97316';
            ctx.beginPath();
            ctx.moveTo(-18, -4);
            ctx.lineTo(-34 - Math.random() * 10, 0);
            ctx.lineTo(-18, 4);
            ctx.closePath();
            ctx.fill();
          }
        } else if (theme === 'sailboat') {
          ctx.fillStyle = '#78350F';
          ctx.beginPath();
          ctx.moveTo(-16, 3);
          ctx.lineTo(16, 3);
          ctx.lineTo(10, 11);
          ctx.lineTo(-12, 11);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = r.color;
          ctx.beginPath();
          ctx.moveTo(-2, 2);
          ctx.lineTo(-2, -16);
          ctx.lineTo(14, 2);
          ctx.closePath();
          ctx.fill();
        } else if (theme === 'rocket') {
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.moveTo(-16, -4);
          ctx.lineTo(-28 - Math.random() * 12, 0);
          ctx.lineTo(-16, 4);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = r.color;
          ctx.beginPath();
          ctx.moveTo(20, 0);
          ctx.lineTo(4, -8);
          ctx.lineTo(-16, -8);
          ctx.lineTo(-16, 8);
          ctx.lineTo(4, 8);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = '#E0F2FE';
          ctx.beginPath();
          ctx.arc(3, 0, 3.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = r.color;
          ctx.beginPath();
          ctx.arc(0, -10, 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(0, -4);
          ctx.lineTo(0, 7);
          ctx.moveTo(0, 7);
          ctx.lineTo(Math.sin(elapsed * 16) * 7, 15);
          ctx.moveTo(0, 7);
          ctx.lineTo(-Math.sin(elapsed * 16) * 7, 15);
          ctx.stroke();
        }

        // Turbo flame indicator on winner during late surge
        if (r.isWinner && decoyName !== null && t >= 0.85 && !finishTriggered) {
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.arc(-22, 0, 6 + Math.random() * 4, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();

        const pillX = Math.max(58, cx - 44);
        drawNamePill(
          ctx,
          r.name,
          pillX,
          cy,
          r.isWinner && finishTriggered ? '#FEF3C7' : decoyStumbled ? '#FEE2E2' : 'rgba(255,255,255,0.92)',
          '#0F172A',
          11,
          r.isWinner && finishTriggered ? '#D97706' : decoyStumbled ? '#DC2626' : r.color
        );
      });
    },
  };
}

export const createDuckRaceEngine = () => createRacingEngine('duck');
export const createF1RaceEngine = () => createRacingEngine('f1');
export const createSailboatRaceEngine = () => createRacingEngine('sailboat');
export const createRocketRaceEngine = () => createRacingEngine('rocket');
export const createHurdleRaceEngine = () => createRacingEngine('hurdle');
