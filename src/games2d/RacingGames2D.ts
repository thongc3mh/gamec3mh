import { CanvasEngineState, Game2DEngine } from '../types/picker';
import { playBounce, playTick } from '../utils/sound';
import { ARENA_PALETTE, drawNamePill, roundRectPath, selectContenders } from './canvasHelpers';

type RacingTheme = 'duck' | 'f1' | 'sailboat' | 'rocket' | 'hurdle';

interface Racer {
  name: string;
  color: string;
  progress: number; // 0 to 1
  baseSpeed: number;
  wobbleSeed: number;
  burstAt: number;
  stumbleAt: number;
  isWinner: boolean;
}

function createRacingEngine(theme: RacingTheme): Game2DEngine {
  let racers: Racer[] = [];
  let winnerName = '';
  let finishTriggered = false;
  let lastTickSound = 0;
  const totalDuration = 15.0;

  return {
    init(students, winnerIndex) {
      const { contenders, winnerIdxInContenders } = selectContenders(students, winnerIndex, 10);
      winnerName = contenders[winnerIdxInContenders];
      finishTriggered = false;
      lastTickSound = 0;

      racers = contenders.map((name, idx) => {
        const isWinner = idx === winnerIdxInContenders;
        return {
          name,
          color: ARENA_PALETTE[idx % ARENA_PALETTE.length],
          progress: 0,
          baseSpeed: isWinner ? 1 : 0.85 + Math.random() * 0.12,
          wobbleSeed: Math.random() * Math.PI * 2,
          burstAt: isWinner ? 0.72 : 0.2 + Math.random() * 0.45,
          stumbleAt: isWinner ? 0.42 : 0.7 + Math.random() * 0.2,
          isWinner,
        };
      });
    },

    update(_dt, elapsed, _w, _h, soundEnabled): CanvasEngineState {
      const t = Math.min(1, elapsed / totalDuration);

      if (elapsed - lastTickSound > (t > 0.72 ? 0.16 : 0.34) && !finishTriggered) {
        lastTickSound = elapsed;
        playTick(soundEnabled, t > 0.72 ? 840 : 580);
      }

      racers.forEach((r) => {
        let targetProgress = t * r.baseSpeed;
        const wave = Math.sin(elapsed * 2.8 + r.wobbleSeed) * 0.03;

        if (r.isWinner) {
          // Winner stays neck-and-neck in mid-pack until 70% (~10.5s), then launches dramatic sprint!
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
          targetProgress = Math.min(0.965, t * r.baseSpeed + earlyBoost + midSurge - lateFade + wave);
        }

        r.progress = Math.max(0, Math.min(1, Math.max(r.progress * 0.98, targetProgress)));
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

      return {
        statusText: finishTriggered ? `Về đích đầu tiên: ${winnerName}` : statusMap[theme],
        remainingText: finishTriggered ? 'Đã có kết quả' : `Đang dẫn đầu: ${leader?.name ?? ''}`,
        winner: finishTriggered ? winnerName : null,
      };
    },

    draw(ctx, width, height, elapsed) {
      const startX = 72;
      const finishX = width - 92;
      const trackSpan = Math.max(120, finishX - startX);
      const topPad = 42;
      const bottomPad = 32;
      const laneH = (height - topPad - bottomPad) / Math.max(1, racers.length);

      // Background per theme
      if (theme === 'duck' || theme === 'sailboat') {
        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, theme === 'duck' ? '#BAE6FD' : '#0284C7');
        grad.addColorStop(1, theme === 'duck' ? '#38BDF8' : '#0369A1');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);

        // Animated water waves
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
        // Asphalt lane dividers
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
        // Moving starfield
        for (let s = 0; s < 55; s++) {
          const sx = ((s * 97 - elapsed * (70 + (s % 4) * 35)) % width + width) % width;
          const sy = (s * 53) % height;
          ctx.fillStyle = s % 3 === 0 ? '#93C5FD' : '#E2E8F0';
          ctx.fillRect(sx, sy, (s % 2) + 1.5, (s % 2) + 1.5);
        }
      } else {
        // Hurdle sprint track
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

      // Draw hurdles if hurdle theme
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

      // Draw racers
      racers.forEach((r, idx) => {
        const cy = topPad + (idx + 0.5) * laneH;
        let cx = startX + r.progress * trackSpan;
        let bobY = Math.sin(elapsed * 8 + r.wobbleSeed) * 3;

        if (theme === 'hurdle') {
          const jump = Math.abs(Math.sin(r.progress * Math.PI * 3)) * 10;
          bobY = -jump;
        }

        // Draw sprite by theme
        ctx.save();
        ctx.translate(cx, cy + bobY);

        if (theme === 'duck') {
          // Cute 2D duck
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.ellipse(0, 4, 15, 10, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(10, -6, 8, 0, Math.PI * 2);
          ctx.fill();
          // Color scarf
          ctx.fillStyle = r.color;
          ctx.fillRect(-3, -1, 14, 4);
          // Beak
          ctx.fillStyle = '#EA580C';
          ctx.beginPath();
          ctx.moveTo(17, -7);
          ctx.lineTo(24, -4);
          ctx.lineTo(17, -2);
          ctx.closePath();
          ctx.fill();
          // Eye
          ctx.fillStyle = '#0F172A';
          ctx.beginPath();
          ctx.arc(12, -8, 1.8, 0, Math.PI * 2);
          ctx.fill();
        } else if (theme === 'f1') {
          // F1 Car
          roundRectPath(ctx, -18, -8, 36, 16, 4);
          ctx.fillStyle = r.color;
          ctx.fill();
          ctx.fillStyle = '#0F172A';
          ctx.fillRect(-14, -11, 8, 3);
          ctx.fillRect(8, -11, 8, 3);
          ctx.fillRect(-14, 8, 8, 3);
          ctx.fillRect(8, 8, 8, 3);
          // Flame burst when surging
          if (r.isWinner && elapsed / totalDuration > 0.65) {
            ctx.fillStyle = '#F97316';
            ctx.beginPath();
            ctx.moveTo(-18, -4);
            ctx.lineTo(-32 - Math.random() * 8, 0);
            ctx.lineTo(-18, 4);
            ctx.closePath();
            ctx.fill();
          }
        } else if (theme === 'sailboat') {
          // Hull
          ctx.fillStyle = '#78350F';
          ctx.beginPath();
          ctx.moveTo(-16, 3);
          ctx.lineTo(16, 3);
          ctx.lineTo(10, 11);
          ctx.lineTo(-12, 11);
          ctx.closePath();
          ctx.fill();
          // Sail
          ctx.fillStyle = r.color;
          ctx.beginPath();
          ctx.moveTo(-2, 2);
          ctx.lineTo(-2, -16);
          ctx.lineTo(14, 2);
          ctx.closePath();
          ctx.fill();
        } else if (theme === 'rocket') {
          // Rocket flame
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.moveTo(-16, -4);
          ctx.lineTo(-26 - Math.random() * 10, 0);
          ctx.lineTo(-16, 4);
          ctx.closePath();
          ctx.fill();
          // Rocket body
          ctx.fillStyle = r.color;
          ctx.beginPath();
          ctx.moveTo(20, 0);
          ctx.lineTo(4, -8);
          ctx.lineTo(-16, -8);
          ctx.lineTo(-16, 8);
          ctx.lineTo(4, 8);
          ctx.closePath();
          ctx.fill();
          // Window
          ctx.fillStyle = '#E0F2FE';
          ctx.beginPath();
          ctx.arc(3, 0, 3.5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Runner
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

        ctx.restore();

        // Name badge trailing behind or beside sprite
        const pillX = Math.max(58, cx - 44);
        drawNamePill(
          ctx,
          r.name,
          pillX,
          cy,
          r.isWinner && finishTriggered ? '#FEF3C7' : 'rgba(255,255,255,0.92)',
          '#0F172A',
          11,
          r.isWinner && finishTriggered ? '#D97706' : r.color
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
