import React from 'react';
import { Game2DId } from '../types/picker';

interface GameThumbnail2DProps {
  id: Game2DId;
  accentColor: string;
}

export const GameThumbnail2D: React.FC<GameThumbnail2DProps> = ({ id, accentColor }) => {
  const renderScene = () => {
    switch (id) {
      case 'duck-race':
        return (
          <g>
            <rect width="160" height="84" fill="#E0F2FE" />
            <path d="M0 58 Q 40 50, 80 58 T 160 58 L 160 84 L 0 84 Z" fill="#38BDF8" />
            <ellipse cx="52" cy="54" rx="14" ry="9" fill="#FACC15" />
            <circle cx="62" cy="44" r="7" fill="#FACC15" />
            <polygon points="68,43 75,46 68,48" fill="#EA580C" />
            <ellipse cx="106" cy="59" rx="12" ry="8" fill="#FDE047" />
            <circle cx="114" cy="50" r="6" fill="#FDE047" />
            <line x1="138" y1="12" x2="138" y2="76" stroke="#DC2626" strokeWidth="2.5" strokeDasharray="4 3" />
          </g>
        );
      case 'f1-grand-prix':
        return (
          <g>
            <rect width="160" height="84" fill="#1E293B" />
            <line x1="0" y1="42" x2="160" y2="42" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="8 6" />
            <rect x="34" y="18" width="34" height="14" rx="4" fill="#DC2626" />
            <rect x="78" y="52" width="34" height="14" rx="4" fill="#2563EB" />
            <polygon points="68,25 82,21 82,29" fill="#F59E0B" />
            <rect x="136" y="6" width="6" height="72" fill="#FFFFFF" />
          </g>
        );
      case 'sailboat-regatta':
        return (
          <g>
            <rect width="160" height="84" fill="#BAE6FD" />
            <path d="M0 56 Q 30 48, 60 56 T 120 56 T 160 56 L 160 84 L 0 84 Z" fill="#0284C7" />
            <polygon points="48,54 48,20 74,54" fill="#FFFFFF" />
            <polygon points="40,56 76,56 70,64 46,64" fill="#78350F" />
            <polygon points="98,52 98,26 118,52" fill="#FACC15" />
            <polygon points="92,54 120,54 115,61 97,61" fill="#92400E" />
          </g>
        );
      case 'space-rocket-race':
        return (
          <g>
            <rect width="160" height="84" fill="#0F172A" />
            <circle cx="24" cy="18" r="1.5" fill="#E2E8F0" />
            <circle cx="122" cy="22" r="2" fill="#93C5FD" />
            <circle cx="90" cy="68" r="1.5" fill="#E2E8F0" />
            <polygon points="40,36 58,36 68,42 58,48 40,48" fill="#6366F1" />
            <polygon points="24,42 40,38 40,46" fill="#F59E0B" />
            <polygon points="74,20 90,20 98,25 90,30 74,30" fill="#EC4899" />
            <polygon points="60,25 74,22 74,28" fill="#FBBF24" />
          </g>
        );
      case 'hurdle-sprint':
        return (
          <g>
            <rect width="160" height="84" fill="#FEE2E2" />
            <rect x="0" y="34" width="160" height="50" fill="#B91C1C" />
            <line x1="65" y1="34" x2="65" y2="84" stroke="#FDE047" strokeWidth="3" />
            <line x1="115" y1="34" x2="115" y2="84" stroke="#FDE047" strokeWidth="3" />
            <circle cx="52" cy="26" r="6" fill="#059669" />
            <line x1="52" y1="32" x2="52" y2="48" stroke="#FFFFFF" strokeWidth="3" />
            <circle cx="102" cy="36" r="6" fill="#2563EB" />
            <line x1="102" y1="42" x2="102" y2="58" stroke="#FFFFFF" strokeWidth="3" />
          </g>
        );
      case 'prize-wheel':
        return (
          <g>
            <rect width="160" height="84" fill="#EFF6FF" />
            <circle cx="80" cy="44" r="32" fill="#2563EB" stroke="#0F172A" strokeWidth="3" />
            <path d="M80,44 L80,12 A32,32 0 0,1 112,44 Z" fill="#F59E0B" />
            <path d="M80,44 L112,44 A32,32 0 0,1 80,76 Z" fill="#059669" />
            <path d="M80,44 L80,76 A32,32 0 0,1 48,44 Z" fill="#DC2626" />
            <circle cx="80" cy="44" r="7" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
            <polygon points="80,17 74,5 86,5" fill="#FACC15" stroke="#0F172A" strokeWidth="1.5" />
          </g>
        );
      case 'plinko-drop':
        return (
          <g>
            <rect width="160" height="84" fill="#0F172A" />
            {[36, 65, 95, 124].map((x) => (
              <circle key={`r1-${x}`} cx={x} cy="24" r="2.5" fill="#94A3B8" />
            ))}
            {[50, 80, 110].map((x) => (
              <circle key={`r2-${x}`} cx={x} cy="42" r="2.5" fill="#94A3B8" />
            ))}
            <circle cx="84" cy="30" r="6" fill="#FACC15" />
            <rect x="20" y="64" width="26" height="14" rx="3" fill="#2563EB" />
            <rect x="52" y="64" width="26" height="14" rx="3" fill="#059669" />
            <rect x="84" y="64" width="26" height="14" rx="3" fill="#F59E0B" />
            <rect x="116" y="64" width="26" height="14" rx="3" fill="#DC2626" />
          </g>
        );
      case 'claw-machine':
        return (
          <g>
            <rect width="160" height="84" fill="#FDF2F8" />
            <rect width="160" height="12" fill="#BE185D" />
            <line x1="80" y1="12" x2="80" y2="34" stroke="#334155" strokeWidth="2.5" />
            <path d="M68 46 L74 34 L86 34 L92 46" fill="none" stroke="#0F172A" strokeWidth="2.5" />
            <circle cx="48" cy="64" r="10" fill="#2563EB" />
            <circle cx="80" cy="60" r="10" fill="#F59E0B" />
            <circle cx="112" cy="64" r="10" fill="#059669" />
          </g>
        );
      case 'lottery-cage':
        return (
          <g>
            <rect width="160" height="84" fill="#F0F9FF" />
            <rect x="70" y="4" width="20" height="16" fill="#CBD5E1" />
            <circle cx="80" cy="46" r="28" fill="#FFFFFF" stroke="#0284C7" strokeWidth="3.5" />
            <circle cx="70" cy="42" r="7" fill="#DC2626" />
            <circle cx="90" cy="48" r="7" fill="#F59E0B" />
            <circle cx="78" cy="56" r="7" fill="#059669" />
            <circle cx="80" cy="14" r="7" fill="#2563EB" />
          </g>
        );
      case 'slot-machine':
        return (
          <g>
            <rect width="160" height="84" fill="#1E1B4B" />
            <rect x="20" y="16" width="120" height="52" rx="8" fill="#F59E0B" />
            <rect x="28" y="24" width="30" height="36" rx="4" fill="#FFFFFF" />
            <rect x="65" y="24" width="30" height="36" rx="4" fill="#FFFFFF" />
            <rect x="102" y="24" width="30" height="36" rx="4" fill="#FFFFFF" />
            <rect x="32" y="37" width="22" height="10" rx="2" fill="#0F172A" />
            <rect x="69" y="37" width="22" height="10" rx="2" fill="#0F172A" />
            <rect x="106" y="37" width="22" height="10" rx="2" fill="#B45309" />
          </g>
        );
      case 'musical-chairs':
        return (
          <g>
            <rect width="160" height="84" fill="#FAF5FF" />
            <circle cx="80" cy="42" r="28" fill="none" stroke="#DDD6FE" strokeWidth="2" strokeDasharray="4 4" />
            <rect x="68" y="32" width="10" height="10" rx="2" fill="#7C3AED" />
            <rect x="84" y="42" width="10" height="10" rx="2" fill="#7C3AED" />
            <circle cx="52" cy="42" r="7" fill="#2563EB" />
            <circle cx="80" cy="14" r="7" fill="#059669" />
            <circle cx="108" cy="42" r="7" fill="#EA580C" />
            <circle cx="80" cy="70" r="7" fill="#DB2777" />
          </g>
        );
      case 'hot-potato-bomb':
        return (
          <g>
            <rect width="160" height="84" fill="#FFF7ED" />
            <circle cx="80" cy="44" r="16" fill="#0F172A" />
            <path d="M88 32 Q 96 20, 106 24" fill="none" stroke="#F59E0B" strokeWidth="3" />
            <circle cx="107" cy="24" r="4" fill="#DC2626" />
            <circle cx="38" cy="44" r="8" fill="#2563EB" />
            <circle cx="122" cy="44" r="8" fill="#059669" />
          </g>
        );
      case 'meteor-dodge':
        return (
          <g>
            <rect width="160" height="84" fill="#0F172A" />
            <rect x="0" y="64" width="160" height="20" fill="#1E293B" />
            <circle cx="48" cy="24" r="7" fill="#F97316" />
            <circle cx="104" cy="34" r="8" fill="#F97316" />
            <circle cx="76" cy="56" r="7" fill="#38BDF8" />
            <circle cx="132" cy="56" r="7" fill="#10B981" />
          </g>
        );
      case 'ice-floe-survival':
        return (
          <g>
            <rect width="160" height="84" fill="#0369A1" />
            <rect x="20" y="20" width="44" height="22" rx="6" fill="#E0F2FE" />
            <rect x="92" y="18" width="46" height="24" rx="6" fill="#FEF08A" />
            <rect x="54" y="48" width="48" height="22" rx="6" fill="#E0F2FE" />
            <circle cx="115" cy="26" r="5" fill="#0F172A" />
          </g>
        );
      case 'sumo-ring':
        return (
          <g>
            <rect width="160" height="84" fill="#F0FDFA" />
            <circle cx="80" cy="42" r="30" fill="#FEF3C7" stroke="#0F766E" strokeWidth="4" />
            <circle cx="68" cy="42" r="9" fill="#2563EB" />
            <circle cx="92" cy="42" r="9" fill="#DC2626" />
            <circle cx="80" cy="25" r="8" fill="#059669" />
          </g>
        );
      case 'treasure-chests':
        return (
          <g>
            <rect width="160" height="84" fill="#FFFBEB" />
            <rect x="22" y="34" width="32" height="24" rx="4" fill="#92400E" />
            <rect x="22" y="42" width="32" height="5" fill="#F59E0B" />
            <rect x="64" y="28" width="34" height="26" rx="4" fill="#F59E0B" />
            <circle cx="81" cy="24" r="5" fill="#FEF08A" />
            <rect x="108" y="34" width="32" height="24" rx="4" fill="#92400E" />
            <rect x="108" y="42" width="32" height="5" fill="#F59E0B" />
          </g>
        );
      case 'archery-bullseye':
        return (
          <g>
            <rect width="160" height="84" fill="#ECFDF5" />
            <circle cx="108" cy="42" r="28" fill="#DC2626" stroke="#FFFFFF" strokeWidth="2" />
            <circle cx="108" cy="42" r="18" fill="#2563EB" />
            <circle cx="108" cy="42" r="8" fill="#FACC15" />
            <path d="M32 18 Q 50 42, 32 66" fill="none" stroke="#78350F" strokeWidth="3.5" />
            <line x1="36" y1="42" x2="104" y2="42" stroke="#0F172A" strokeWidth="2.5" />
          </g>
        );
      case 'frog-lilypad':
        return (
          <g>
            <rect width="160" height="84" fill="#CCFBF1" />
            <circle cx="42" cy="54" r="16" fill="#22C55E" />
            <circle cx="84" cy="30" r="16" fill="#22C55E" />
            <circle cx="122" cy="54" r="16" fill="#FACC15" />
            <ellipse cx="84" cy="28" rx="9" ry="7" fill="#166534" />
          </g>
        );
      case 'balloon-pop':
        return (
          <g>
            <rect width="160" height="84" fill="#BAE6FD" />
            <ellipse cx="44" cy="34" rx="12" ry="15" fill="#DC2626" />
            <line x1="44" y1="49" x2="44" y2="72" stroke="#475569" strokeWidth="1.5" />
            <ellipse cx="80" cy="26" rx="13" ry="16" fill="#2563EB" />
            <line x1="80" y1="42" x2="80" y2="70" stroke="#475569" strokeWidth="1.5" />
            <ellipse cx="116" cy="38" rx="12" ry="15" fill="#F59E0B" />
            <line x1="116" y1="53" x2="116" y2="74" stroke="#475569" strokeWidth="1.5" />
          </g>
        );
      case 'mystery-pinata':
        return (
          <g>
            <rect width="160" height="84" fill="#FDF2F8" />
            <line x1="80" y1="0" x2="80" y2="24" stroke="#94A3B8" strokeWidth="2.5" />
            <polygon
              points="80,18 87,34 104,35 91,46 95,63 80,53 65,63 69,46 56,35 73,34"
              fill="#DB2777"
              stroke="#FACC15"
              strokeWidth="2"
            />
          </g>
        );
    }
  };

  return (
    <div
      className="relative aspect-16/9 w-full overflow-hidden rounded-lg border border-slate-200"
      style={{ borderColor: `${accentColor}30` }}
    >
      <svg viewBox="0 0 160 84" className="h-full w-full" aria-hidden="true">
        {renderScene()}
      </svg>
    </div>
  );
};
