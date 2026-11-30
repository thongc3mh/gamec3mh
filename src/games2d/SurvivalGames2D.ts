import { CanvasEngineState, Game2DEngine } from '../types/picker';
import { playBounce, playPop, playTick } from '../utils/sound';
import { ARENA_PALETTE, drawNamePill, roundRectPath, selectContenders } from './canvasHelpers';

// ============================================================================
// GAME 11: Trò Chơi Ghế Nhạc (Musical Chairs)
// ============================================================================
export function createMusicalChairsEngine(): Game2DEngine {
  interface Player {
    name: string;
    color: string;
    angle: number;
    alive: boolean;
    isWinner: boolean;
    eliminateAt: number;
  }

  let players: Player[] = [];
  let winnerName = '';
  let finished = false;
  let lastBeat = 0;
  let elimOrder: number[] = [];
  const duration = 15.0;

  return {
    init(students, fairWinnerIndex) {
      const { contenders, winnerIdxInContenders } = selectContenders(students, fairWinnerIndex, 10);
      winnerName = contenders[winnerIdxInContenders];
      finished = false;
      lastBeat = 0;

      const losers = contenders
        .map((_, i) => i)
        .filter((i) => i !== winnerIdxInContenders)
        .sort(() => Math.random() - 0.5);
      elimOrder = losers;

      players = contenders.map((name, i) => {
        const orderPos = losers.indexOf(i);
        const elimAt =
          i === winnerIdxInContenders
            ? 999
            : 1.6 + ((orderPos + 1) / Math.max(1, losers.length)) * (duration - 2.0);
        return {
          name,
          color: ARENA_PALETTE[i % ARENA_PALETTE.length],
          angle: (i / contenders.length) * Math.PI * 2,
          alive: true,
          isWinner: i === winnerIdxInContenders,
          eliminateAt: elimAt,
        };
      });
    },

    update(dt, elapsed, _w, _h, soundEnabled): CanvasEngineState {
      const aliveCountBefore = players.filter((p) => p.alive).length;
      players.forEach((p) => {
        if (p.alive) {
          p.angle += dt * (1.8 + (10 - aliveCountBefore) * 0.12);
          if (elapsed >= p.eliminateAt && !p.isWinner) {
            p.alive = false;
            playPop(soundEnabled);
          }
        }
      });

      const alivePlayers = players.filter((p) => p.alive);
      if (elapsed - lastBeat > 0.25 && alivePlayers.length > 1) {
        lastBeat = elapsed;
        playTick(soundEnabled, 620);
      }

      if (alivePlayers.length <= 1 && !finished) {
        finished = true;
      }

      return {
        statusText: finished
          ? `Người trụ lại chiếc ghế cuối cùng: ${winnerName}`
          : alivePlayers.length <= 3
            ? `Chỉ còn ${alivePlayers.length} bạn tranh ghế cuối!`
            : 'Nhạc đang phát — Các bạn xoay quanh vòng ghế!',
        remainingText: `Còn trên sân: ${alivePlayers.length}/${players.length}`,
        winner: finished ? winnerName : null,
      };
    },

    draw(ctx, width, height) {
      ctx.fillStyle = '#FAF5FF';
      ctx.fillRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2 + 6;
      const orbitR = Math.min(width, height) * 0.34;
      const aliveList = players.filter((p) => p.alive);
      const chairs = Math.max(1, aliveList.length - 1);

      // Draw inner chairs circle
      for (let c = 0; c < chairs; c++) {
        const ca = (c / chairs) * Math.PI * 2;
        const chx = cx + Math.cos(ca) * (orbitR * 0.45);
        const chy = cy + Math.sin(ca) * (orbitR * 0.45);
        roundRectPath(ctx, chx - 10, chy - 10, 20, 20, 4);
        ctx.fillStyle = '#7C3AED';
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Draw orbiting students
      players.forEach((p) => {
        if (!p.alive) return;
        const px = cx + Math.cos(p.angle) * orbitR;
        const py = cy + Math.sin(p.angle) * orbitR;

        ctx.beginPath();
        ctx.arc(px, py, 16, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        drawNamePill(ctx, p.name, px, py + 26, 'rgba(255,255,255,0.95)', '#0F172A', 10.5);
      });

      void elimOrder;
    },
  };
}

// ============================================================================
// GAME 12: Bom Hẹn Giờ Truyền Tay (Hot Potato Fuse Bomb)
// ============================================================================
export function createHotPotatoEngine(): Game2DEngine {
  let players: { name: string; x: number; y: number; color: string }[] = [];
  let winnerIdx = 0;
  let currentHolder = 0;
  let passTimer = 0;
  let passInterval = 0.35;
  let finished = false;
  const duration = 15.0;

  return {
    init(students, fairWinnerIndex, width, height) {
      const { contenders, winnerIdxInContenders } = selectContenders(students, fairWinnerIndex, 12);
      winnerIdx = winnerIdxInContenders;
      currentHolder = 0;
      passTimer = 0;
      passInterval = 0.25;
      finished = false;

      const cx = width / 2;
      const cy = height / 2 + 8;
      const r = Math.min(width, height) * 0.34;
      players = contenders.map((name, i) => {
        const angle = (i / contenders.length) * Math.PI * 2 - Math.PI / 2;
        return {
          name,
          x: cx + Math.cos(angle) * r,
          y: cy + Math.sin(angle) * r,
          color: ARENA_PALETTE[i % ARENA_PALETTE.length],
        };
      });
    },

    update(dt, elapsed, _w, _h, soundEnabled): CanvasEngineState {
      const t = Math.min(1, elapsed / duration);
      if (!finished) {
        passTimer += dt;
        // Speed up passes then slow down right before landing on winner!
        passInterval = t < 0.65 ? 0.16 : 0.24 + (t - 0.65) * 0.45;
        if (passTimer >= passInterval) {
          passTimer = 0;
          if (t > 0.88) {
            currentHolder = winnerIdx;
          } else {
            currentHolder = (currentHolder + 1) % players.length;
          }
          playTick(soundEnabled, 520 + t * 480);
        }

        if (t >= 1) {
          currentHolder = winnerIdx;
          finished = true;
          playPop(soundEnabled);
        }
      }

      const holderName = players[currentHolder]?.name ?? '';
      return {
        statusText: finished
          ? `BÙM! Quả bom gọi tên: ${holderName}`
          : t > 0.72
            ? 'Dây cháy gần hết rồi — Chuẩn bị nổ!'
            : 'Quả bom đang chuyền tay cực nhanh!',
        remainingText: `Đang giữ bom: ${holderName}`,
        winner: finished ? players[winnerIdx].name : null,
      };
    },

    draw(ctx, width, height, elapsed) {
      ctx.fillStyle = finished ? '#FEF2F2' : '#FFF7ED';
      ctx.fillRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2 + 8;

      // Dashed ring
      ctx.strokeStyle = '#FDBA74';
      ctx.lineWidth = 2;
      ctx.setLineDash([8, 8]);
      ctx.beginPath();
      ctx.arc(cx, cy, Math.min(width, height) * 0.34, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);

      players.forEach((p, i) => {
        const hasBomb = i === currentHolder;
        ctx.beginPath();
        ctx.arc(p.x, p.y, hasBomb ? 21 : 15, 0, Math.PI * 2);
        ctx.fillStyle = hasBomb ? '#DC2626' : p.color;
        ctx.fill();
        ctx.strokeStyle = hasBomb ? '#FEF08A' : '#FFFFFF';
        ctx.lineWidth = hasBomb ? 3.5 : 2;
        ctx.stroke();

        drawNamePill(
          ctx,
          p.name,
          p.x,
          p.y + 28,
          hasBomb ? '#FEE2E2' : 'rgba(255,255,255,0.92)',
          '#0F172A',
          10.5,
          hasBomb ? '#DC2626' : undefined
        );
      });

      // Draw bomb near current holder
      const holder = players[currentHolder];
      if (holder) {
        const bx = holder.x + (cx - holder.x) * 0.34;
        const by = holder.y + (cy - holder.y) * 0.34;
        const pulse = 1 + Math.sin(elapsed * 22) * 0.14;
        ctx.save();
        ctx.translate(bx, by);
        ctx.scale(pulse, pulse);
        ctx.beginPath();
        ctx.arc(0, 0, 14, 0, Math.PI * 2);
        ctx.fillStyle = '#0F172A';
        ctx.fill();
        // Fuse spark
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(6, -10);
        ctx.lineTo(13, -18);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(14, -19, 4 + Math.random() * 2, 0, Math.PI * 2);
        ctx.fillStyle = '#EF4444';
        ctx.fill();
        ctx.restore();
      }
    },
  };
}

// ============================================================================
// GAME 13: Mưa Thiên Thạch Sinh Tồn (Meteor Dodge)
// ============================================================================
export function createMeteorDodgeEngine(): Game2DEngine {
  interface Runner {
    name: string;
    x: number;
    vx: number;
    color: string;
    alive: boolean;
    isWinner: boolean;
    hitAt: number;
  }
  interface Meteor {
    x: number;
    y: number;
    vy: number;
    r: number;
  }

  let runners: Runner[] = [];
  let meteors: Meteor[] = [];
  let winnerName = '';
  let finished = false;
  let meteorSpawnTimer = 0;
  const duration = 15.0;

  return {
    init(students, fairWinnerIndex, width) {
      const { contenders, winnerIdxInContenders } = selectContenders(students, fairWinnerIndex, 10);
      winnerName = contenders[winnerIdxInContenders];
      finished = false;
      meteors = [];
      meteorSpawnTimer = 0;

      const losers = contenders
        .map((_, i) => i)
        .filter((i) => i !== winnerIdxInContenders)
        .sort(() => Math.random() - 0.5);

      runners = contenders.map((name, i) => {
        const order = losers.indexOf(i);
        return {
          name,
          x: 70 + (i / Math.max(1, contenders.length - 1)) * (width - 140),
          vx: (Math.random() > 0.5 ? 1 : -1) * (50 + Math.random() * 55),
          color: ARENA_PALETTE[i % ARENA_PALETTE.length],
          alive: true,
          isWinner: i === winnerIdxInContenders,
          hitAt: i === winnerIdxInContenders ? 999 : 1.4 + ((order + 1) / Math.max(1, losers.length)) * (duration - 1.8),
        };
      });
    },

    update(dt, elapsed, width, height, soundEnabled): CanvasEngineState {
      meteorSpawnTimer += dt;
      if (meteorSpawnTimer > 0.14 && !finished) {
        meteorSpawnTimer = 0;
        meteors.push({
          x: 30 + Math.random() * (width - 60),
          y: -15,
          vy: 230 + Math.random() * 140,
          r: 7 + Math.random() * 6,
        });
      }

      meteors.forEach((m) => {
        m.y += m.vy * dt;
      });
      meteors = meteors.filter((m) => m.y < height + 30);

      runners.forEach((r) => {
        if (!r.alive) return;
        r.x += r.vx * dt;
        if (r.x < 48 || r.x > width - 48) r.vx *= -1;
        if (!r.isWinner && elapsed >= r.hitAt) {
          r.alive = false;
          playPop(soundEnabled);
        }
      });

      const alive = runners.filter((r) => r.alive);
      if (alive.length <= 1 && !finished) {
        finished = true;
      }

      return {
        statusText: finished
          ? `Người sống sót cuối cùng: ${winnerName}`
          : 'Mưa thiên thạch đang trút xuống — Né nhanh!',
        remainingText: `Còn sống sót: ${alive.length}/${runners.length}`,
        winner: finished ? winnerName : null,
      };
    },

    draw(ctx, width, height) {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, width, height);

      // Ground
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(0, height - 64, width, 64);

      // Meteors
      meteors.forEach((m) => {
        ctx.fillStyle = '#F97316';
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.arc(m.x, m.y - 4, m.r * 0.55, 0, Math.PI * 2);
        ctx.fill();
      });

      // Runners
      runners.forEach((r) => {
        if (!r.alive) return;
        const ry = height - 76;
        ctx.beginPath();
        ctx.arc(r.x, ry, 14, 0, Math.PI * 2);
        ctx.fillStyle = r.color;
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2;
        ctx.stroke();

        drawNamePill(ctx, r.name, r.x, ry + 26, 'rgba(255,255,255,0.94)', '#0F172A', 10.5);
      });
    },
  };
}

// ============================================================================
// GAME 14: Băng Trôi Nam Cực (Ice Floe Survival)
// ============================================================================
export function createIceFloeEngine(): Game2DEngine {
  interface IceTile {
    name: string;
    x: number;
    y: number;
    color: string;
    intact: boolean;
    isWinner: boolean;
    crackAt: number;
  }

  let tiles: IceTile[] = [];
  let winnerName = '';
  let finished = false;
  const duration = 15.0;

  return {
    init(students, fairWinnerIndex, width, height) {
      const { contenders, winnerIdxInContenders } = selectContenders(students, fairWinnerIndex, 12);
      winnerName = contenders[winnerIdxInContenders];
      finished = false;

      const losers = contenders
        .map((_, i) => i)
        .filter((i) => i !== winnerIdxInContenders)
        .sort(() => Math.random() - 0.5);

      const cols = Math.min(4, contenders.length);
      const rows = Math.ceil(contenders.length / cols);
      const cellW = (width - 100) / cols;
      const cellH = (height - 90) / Math.max(1, rows);

      tiles = contenders.map((name, i) => {
        const col = i % cols;
        const row = Math.floor(i / cols);
        const order = losers.indexOf(i);
        return {
          name,
          x: 50 + (col + 0.5) * cellW,
          y: 45 + (row + 0.5) * cellH,
          color: ARENA_PALETTE[i % ARENA_PALETTE.length],
          intact: true,
          isWinner: i === winnerIdxInContenders,
          crackAt:
            i === winnerIdxInContenders
              ? 999
              : 1.2 + ((order + 1) / Math.max(1, losers.length)) * (duration - 1.5),
        };
      });
    },

    update(_dt, elapsed, _w, _h, soundEnabled): CanvasEngineState {
      tiles.forEach((tile) => {
        if (tile.intact && !tile.isWinner && elapsed >= tile.crackAt) {
          tile.intact = false;
          playBounce(soundEnabled, 340);
        }
      });

      const intactCount = tiles.filter((t) => t.intact).length;
      if (intactCount <= 1 && !finished) {
        finished = true;
      }

      return {
        statusText: finished
          ? `Tảng băng duy nhất còn vững vàng: ${winnerName}`
          : 'Các tảng băng đang nứt vỡ dần từng mảng!',
        remainingText: `Tảng băng còn nguyên: ${intactCount}/${tiles.length}`,
        winner: finished ? winnerName : null,
      };
    },

    draw(ctx, width, height, elapsed) {
      ctx.fillStyle = '#0369A1';
      ctx.fillRect(0, 0, width, height);

      tiles.forEach((tile, i) => {
        if (!tile.intact) {
          // Water ripple where ice sank
          ctx.strokeStyle = 'rgba(255,255,255,0.28)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(tile.x, tile.y, 32, 16, 0, 0, Math.PI * 2);
          ctx.stroke();
          return;
        }

        const warnShake = !tile.isWinner && tile.crackAt - elapsed < 0.7 ? Math.sin(elapsed * 45) * 3 : 0;
        ctx.save();
        ctx.translate(tile.x + warnShake, tile.y);

        // Ice hexagon/slab
        roundRectPath(ctx, -56, -28, 112, 56, 12);
        ctx.fillStyle = tile.isWinner && finished ? '#FEF08A' : '#E0F2FE';
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Cute penguin badge
        ctx.beginPath();
        ctx.arc(0, -10, 9, 0, Math.PI * 2);
        ctx.fillStyle = tile.color;
        ctx.fill();

        ctx.restore();
        drawNamePill(ctx, tile.name, tile.x + warnShake, tile.y + 12, 'rgba(255,255,255,0.95)', '#0F172A', 10.5);
        void i;
      });
    },
  };
}

// ============================================================================
// GAME 15: Đấu Trường Đẩy Vòng Sumo (Elastic Bumper Arena)
// ============================================================================
export function createSumoRingEngine(): Game2DEngine {
  interface Fighter {
    name: string;
    x: number;
    y: number;
    vx: number;
    vy: number;
    color: string;
    alive: boolean;
    isWinner: boolean;
    knockOutAt: number;
  }

  let fighters: Fighter[] = [];
  let winnerName = '';
  let finished = false;
  let lastBump = 0;
  const duration = 15.0;

  return {
    init(students, fairWinnerIndex, width, height) {
      const { contenders, winnerIdxInContenders } = selectContenders(students, fairWinnerIndex, 10);
      winnerName = contenders[winnerIdxInContenders];
      finished = false;
      lastBump = 0;

      const cx = width / 2;
      const cy = height / 2;
      const losers = contenders
        .map((_, i) => i)
        .filter((i) => i !== winnerIdxInContenders)
        .sort(() => Math.random() - 0.5);

      fighters = contenders.map((name, i) => {
        const angle = (i / contenders.length) * Math.PI * 2;
        const order = losers.indexOf(i);
        return {
          name,
          x: cx + Math.cos(angle) * 85,
          y: cy + Math.sin(angle) * 85,
          vx: (Math.random() - 0.5) * 140,
          vy: (Math.random() - 0.5) * 140,
          color: ARENA_PALETTE[i % ARENA_PALETTE.length],
          alive: true,
          isWinner: i === winnerIdxInContenders,
          knockOutAt:
            i === winnerIdxInContenders
              ? 999
              : 1.5 + ((order + 1) / Math.max(1, losers.length)) * (duration - 1.9),
        };
      });
    },

    update(dt, elapsed, width, height, soundEnabled): CanvasEngineState {
      const cx = width / 2;
      const cy = height / 2;
      const ringR = Math.min(width, height) * 0.4;

      fighters.forEach((f) => {
        if (!f.alive) return;

        if (!f.isWinner && elapsed >= f.knockOutAt) {
          // Fly out of ring!
          const angle = Math.atan2(f.y - cy, f.x - cx);
          f.vx = Math.cos(angle) * 320;
          f.vy = Math.sin(angle) * 320;
          f.x += f.vx * dt;
          f.y += f.vy * dt;
          if (Math.hypot(f.x - cx, f.y - cy) > ringR + 25) {
            f.alive = false;
            playPop(soundEnabled);
          }
          return;
        }

        // Pull gently toward center so fights stay lively
        f.vx += (cx - f.x) * 1.4 * dt + (Math.random() - 0.5) * 180 * dt;
        f.vy += (cy - f.y) * 1.4 * dt + (Math.random() - 0.5) * 180 * dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;

        const d = Math.hypot(f.x - cx, f.y - cy);
        if (d > ringR - 22) {
          const nx = (f.x - cx) / d;
          const ny = (f.y - cy) / d;
          f.x = cx + nx * (ringR - 22);
          f.y = cy + ny * (ringR - 22);
          f.vx *= -0.8;
          f.vy *= -0.8;
        }
      });

      // Elastic pair collisions
      for (let i = 0; i < fighters.length; i++) {
        for (let j = i + 1; j < fighters.length; j++) {
          const a = fighters[i];
          const b = fighters[j];
          if (!a.alive || !b.alive) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 34 && dist > 0.001) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = 34 - dist;
            a.x -= nx * overlap * 0.5;
            a.y -= ny * overlap * 0.5;
            b.x += nx * overlap * 0.5;
            b.y += ny * overlap * 0.5;
            const tempVx = a.vx;
            const tempVy = a.vy;
            a.vx = b.vx;
            a.vy = b.vy;
            b.vx = tempVx;
            b.vy = tempVy;
            if (elapsed - lastBump > 0.18) {
              lastBump = elapsed;
              playBounce(soundEnabled, 360);
            }
          }
        }
      }

      const alive = fighters.filter((f) => f.alive);
      if (alive.length <= 1 && !finished) {
        finished = true;
      }

      return {
        statusText: finished
          ? `Nhà vô địch võ đài: ${winnerName}`
          : 'Các đấu sĩ đang va chạm quyết liệt trong vòng tròn!',
        remainingText: `Còn trên võ đài: ${alive.length}/${fighters.length}`,
        winner: finished ? winnerName : null,
      };
    },

    draw(ctx, width, height) {
      ctx.fillStyle = '#F0FDFA';
      ctx.fillRect(0, 0, width, height);

      const cx = width / 2;
      const cy = height / 2;
      const ringR = Math.min(width, height) * 0.4;

      // Dohyo Ring
      ctx.beginPath();
      ctx.arc(cx, cy, ringR, 0, Math.PI * 2);
      ctx.fillStyle = '#FEF3C7';
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#0F766E';
      ctx.stroke();

      fighters.forEach((f) => {
        if (!f.alive) return;
        ctx.beginPath();
        ctx.arc(f.x, f.y, 17, 0, Math.PI * 2);
        ctx.fillStyle = f.color;
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        drawNamePill(ctx, f.name, f.x, f.y + 26, 'rgba(255,255,255,0.95)', '#0F172A', 10.5);
      });
    },
  };
}
