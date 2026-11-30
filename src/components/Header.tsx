import React from 'react';

interface HeaderProps {
  onGoHome: () => void;
  onScrollSection: (sectionId: string) => void;
  onOpenRoster: () => void;
  onPlayRandom: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  onGoHome,
  onScrollSection,
  onOpenRoster,
  onPlayRandom,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={onGoHome}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 hover:text-blue-700 transition-colors"
        >
          c3mhgame
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <button
            type="button"
            onClick={() => onScrollSection('catalog-section')}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            20 Trò chơi 3D/4D
          </button>
          <button
            type="button"
            onClick={onOpenRoster}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Danh sách lớp
          </button>
          <button
            type="button"
            onClick={() => onScrollSection('history-section')}
            className="hover:text-slate-900 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Lịch sử gọi tên
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPlayRandom}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            Chơi ngẫu nhiên
          </button>
        </div>
      </div>
    </header>
  );
};
