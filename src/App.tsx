import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Edit3,
  Play,
  RotateCcw,
  Search,
  Shuffle,
  Trash2,
  Users,
} from 'lucide-react';
import { CATEGORIES_2D, GAMES_2D_CATALOG } from './data/games2dCatalog';
import { ClassRoster, Game2DCategory, Game2DId, PickedRecord } from './types/picker';
import {
  TeacherProfile,
  getKeysForProfile,
  loadActiveClassId,
  loadHistory,
  loadNoRepeat,
  loadProfiles,
  loadRosters,
  loadSoundPref,
  resolveInitialProfileId,
  saveActiveClassId,
  saveActiveProfileId,
  saveHistory,
  saveNoRepeat,
  saveProfiles,
  saveRosters,
  saveSoundPref,
  slugifyProfileId,
} from './utils/rosterStorage';
import { Header } from './components/Header';
import { GameThumbnail2D } from './components/GameThumbnail2D';
import { CanvasGameRunner } from './components/CanvasGameRunner';
import { RosterPanel } from './components/RosterPanel';
import { ThreeDStageCanvas } from './components/ThreeDStageCanvas';
import { TiltCard3D } from './components/TiltCard3D';
import { playClick } from './utils/sound';

export default function App() {
  const [boot] = useState(() => {
    const rawProfiles = loadProfiles();
    const { profileId, updatedProfiles } = resolveInitialProfileId(rawProfiles);
    const initialRosters = loadRosters(profileId);
    return {
      profiles: updatedProfiles,
      profileId,
      rosters: initialRosters,
      activeClassId: loadActiveClassId(initialRosters, profileId),
      noRepeat: loadNoRepeat(profileId),
      history: loadHistory(profileId),
    };
  });

  const [profiles, setProfiles] = useState<TeacherProfile[]>(boot.profiles);
  const [activeProfileId, setActiveProfileId] = useState<string>(boot.profileId);
  const [rosters, setRosters] = useState<ClassRoster[]>(boot.rosters);
  const [activeClassId, setActiveClassId] = useState<string>(boot.activeClassId);
  const [noRepeat, setNoRepeat] = useState<boolean>(boot.noRepeat);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundPref());
  const [history, setHistory] = useState<PickedRecord[]>(boot.history);

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) ?? profiles[0],
    [profiles, activeProfileId]
  );

  useEffect(() => {
    const keys = getKeysForProfile(activeProfileId);
    const handleStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === 'c3mhgame_teacher_profiles_v1') {
        setProfiles(loadProfiles());
      }
      if (e.key === null || e.key === keys.rosters) {
        const nextRosters = loadRosters(activeProfileId);
        setRosters(nextRosters);
        setActiveClassId((prev) =>
          nextRosters.some((r) => r.id === prev)
            ? prev
            : loadActiveClassId(nextRosters, activeProfileId)
        );
      }
      if (e.key === null || e.key === keys.activeClass) {
        const latestRosters = loadRosters(activeProfileId);
        setActiveClassId(loadActiveClassId(latestRosters, activeProfileId));
      }
      if (e.key === null || e.key === keys.history) {
        setHistory(loadHistory(activeProfileId));
      }
      if (e.key === null || e.key === keys.noRepeat) {
        setNoRepeat(loadNoRepeat(activeProfileId));
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [activeProfileId]);

  const [activeGameId, setActiveGameId] = useState<Game2DId | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<Game2DCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showRosterModal, setShowRosterModal] = useState(false);

  const activeClass = useMemo(
    () => rosters.find((r) => r.id === activeClassId) ?? rosters[0],
    [rosters, activeClassId]
  );

  const availableStudents = useMemo(() => {
    if (!activeClass) return [];
    if (!noRepeat) return activeClass.students;
    return activeClass.students.filter((s) => !activeClass.calledStudents.includes(s));
  }, [activeClass, noRepeat]);

  const activeGame = useMemo(
    () => GAMES_2D_CATALOG.find((g) => g.id === activeGameId) ?? null,
    [activeGameId]
  );

  const filteredGames = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GAMES_2D_CATALOG.filter((g) => {
      const catOk = selectedCategory === 'all' || g.category === selectedCategory;
      const queryOk =
        q === '' ||
        g.title.toLowerCase().includes(q) ||
        g.shortDesc.toLowerCase().includes(q) ||
        g.categoryLabel.toLowerCase().includes(q);
      return catOk && queryOk;
    });
  }, [selectedCategory, searchQuery]);

  const updateRosters = (next: ClassRoster[]) => {
    setRosters(next);
    saveRosters(next, activeProfileId);
  };

  const handleSelectClass = (id: string) => {
    setActiveClassId(id);
    saveActiveClassId(id, activeProfileId);
  };

  const handleSwitchProfile = (profileId: string) => {
    saveActiveProfileId(profileId);
    setActiveProfileId(profileId);
    const nextRosters = loadRosters(profileId);
    setRosters(nextRosters);
    setActiveClassId(loadActiveClassId(nextRosters, profileId));
    setNoRepeat(loadNoRepeat(profileId));
    setHistory(loadHistory(profileId));
  };

  const handleCreateProfile = (name: string) => {
    const baseId = slugifyProfileId(name);
    let uniqueId = baseId;
    let counter = 2;
    while (profiles.some((p) => p.id === uniqueId)) {
      uniqueId = `${baseId}-${counter}`;
      counter += 1;
    }
    const nextProfiles = [...profiles, { id: uniqueId, name }];
    setProfiles(nextProfiles);
    saveProfiles(nextProfiles);
    handleSwitchProfile(uniqueId);
  };

  const handleSaveClassStudents = (classId: string, name: string, students: string[]) => {
    const next = rosters.map((r) =>
      r.id === classId
        ? {
            ...r,
            name,
            students,
            calledStudents: r.calledStudents.filter((c) => students.includes(c)),
          }
        : r
    );
    updateRosters(next);
  };

  const handleCreateClass = (name: string, students: string[]) => {
    const newId = `class-${Date.now()}`;
    const newClass: ClassRoster = {
      id: newId,
      name,
      students,
      calledStudents: [],
    };
    const next = [...rosters, newClass];
    updateRosters(next);
    handleSelectClass(newId);
  };

  const handleDeleteClass = (classId: string) => {
    if (rosters.length <= 1) return;
    const next = rosters.filter((r) => r.id !== classId);
    updateRosters(next);
    handleSelectClass(next[0].id);
  };

  const handleResetCalled = (classId: string) => {
    const next = rosters.map((r) =>
      r.id === classId ? { ...r, calledStudents: [] } : r
    );
    updateRosters(next);
  };

  const handleToggleNoRepeat = () => {
    const next = !noRepeat;
    setNoRepeat(next);
    saveNoRepeat(next, activeProfileId);
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    saveSoundPref(next);
  };

  const handleWinnerConfirmed = (studentName: string) => {
    if (!activeClass || !activeGame) return;

    if (noRepeat && !activeClass.calledStudents.includes(studentName)) {
      const nextRosters = rosters.map((r) =>
        r.id === activeClass.id
          ? { ...r, calledStudents: [...r.calledStudents, studentName] }
          : r
      );
      updateRosters(nextRosters);
    }

    const record: PickedRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      studentName,
      className: activeClass.name,
      gameId: activeGame.id,
      gameTitle: activeGame.title,
      timestamp: new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      }),
    };
    const nextHistory = [record, ...history];
    setHistory(nextHistory);
    saveHistory(nextHistory, activeProfileId);
  };

  const handleOpenGame = (gameId: Game2DId) => {
    playClick(soundEnabled);
    setActiveGameId(gameId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePlayRandomGame = () => {
    const candidates = GAMES_2D_CATALOG.filter((g) => g.id !== activeGameId);
    const picked = candidates[Math.floor(Math.random() * candidates.length)];
    handleOpenGame(picked.id);
  };

  const handleScrollSection = (sectionId: string) => {
    if (activeGameId) {
      setActiveGameId(null);
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <Header
        onGoHome={() => {
          setActiveGameId(null);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onScrollSection={handleScrollSection}
        onOpenRoster={() => setShowRosterModal(true)}
        onPlayRandom={handlePlayRandomGame}
      />

      <main className="flex-1">
        {activeGame && activeClass ? (
          <CanvasGameRunner
            game={activeGame}
            classNameLabel={activeClass.name}
            availableStudents={availableStudents}
            totalStudentsCount={activeClass.students.length}
            noRepeat={noRepeat}
            soundEnabled={soundEnabled}
            onToggleSound={handleToggleSound}
            onWinnerConfirmed={handleWinnerConfirmed}
            onResetCalledRound={() => handleResetCalled(activeClass.id)}
            onOpenRoster={() => setShowRosterModal(true)}
            onBackToCatalog={() => setActiveGameId(null)}
            onRandomGame={handlePlayRandomGame}
          />
        ) : (
          <>
            {/* Hero Split: Editorial Intro + Live Interactive Three.js 3D Stage */}
            <section className="border-b border-slate-200 bg-white">
              <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:py-14">
                <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
                  {/* Left: Headline & Primary CTAs */}
                  <div className="flex flex-col justify-center lg:col-span-6">
                    <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl [text-wrap:balance]">
                      Biến giờ gọi tên thành gameshow 3D/4D cực cuốn
                    </h1>
                    <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
                      Dán danh sách học sinh của lớp, chọn bất kỳ trò nào trong 20 sân khấu 3D/4D kèm bình luận viên hài hước, nhịp tim tăng dần, hiệu ứng rung lắc kịch tính và cúp vàng vinh danh sau 15 giây.
                    </p>

                    <div className="mt-7 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setShowRosterModal(true)}
                        className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-700 whitespace-nowrap"
                      >
                        <Edit3 className="h-4 w-4" /> Nhập danh sách học sinh
                      </button>
                      <button
                        type="button"
                        onClick={handlePlayRandomGame}
                        className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap"
                      >
                        <Shuffle className="h-4 w-4" /> Chơi ngay 1 trò ngẫu nhiên
                      </button>
                    </div>

                    <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-200 pt-4 text-xs text-slate-600">
                      <span className="font-semibold text-slate-900">
                        {activeClass?.name}
                        {activeProfile && activeProfile.id !== 'default'
                          ? ` · ${activeProfile.name}`
                          : ''}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">
                        Sẵn sàng <strong>{availableStudents.length}</strong>/{activeClass?.students.length ?? 0} học sinh
                      </span>
                      <span aria-hidden="true">·</span>
                      <button
                        type="button"
                        onClick={() => setShowRosterModal(true)}
                        className="font-semibold text-blue-600 hover:underline"
                      >
                        Sửa / Đổi lớp
                      </button>
                    </div>
                  </div>

                  {/* Right: Real Three.js 3D Interactive Trophy & Capsules Stage */}
                  <div className="lg:col-span-6">
                    <div className="relative flex h-full min-h-[320px] flex-col justify-end overflow-hidden rounded-2xl border border-slate-800 bg-slate-950 shadow-xl">
                      <ThreeDStageCanvas
                        mode="hero"
                        phase="READY"
                        accentColor="#2563EB"
                        className="absolute inset-0 h-full w-full"
                      />

                      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-950/90 px-5 py-3.5 text-white">
                        <div className="text-xs text-slate-300">
                          <div className="font-display text-sm font-bold text-white">
                            Sân khấu 3D & Hiệu ứng 4D sống động
                          </div>
                          <div>Di chuyển chuột để xoay góc nhìn 3D quanh cúp vàng</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleOpenGame('duck-race')}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-500 whitespace-nowrap"
                        >
                          <Play className="h-3.5 w-3.5 fill-current" /> Đua vịt ngay
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 4-Column Summary Metrics Strip (Full width below Hero Split) */}
                <div className="mt-10 grid grid-cols-2 gap-4 border-t border-slate-200 pt-7 sm:grid-cols-4">
                  <div>
                    <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">20</div>
                    <div className="mt-1 text-xs text-slate-500">Trò chơi 3D/4D vui nhộn</div>
                  </div>
                  <div>
                    <div className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
                      {activeClass?.students.length ?? 0}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">Sĩ số lớp hiện tại</div>
                  </div>
                  <div>
                    <div className="font-mono text-2xl font-bold text-blue-600 tabular-nums">
                      {availableStudents.length}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">Học sinh chờ gọi tên</div>
                  </div>
                  <div>
                    <div className="font-mono text-2xl font-bold text-amber-600 tabular-nums">
                      {history.length}
                    </div>
                    <div className="mt-1 text-xs text-slate-500">Lượt gọi tên đã ghi</div>
                  </div>
                </div>

                {/* Live Class Roster Quick Strip */}
                <div className="mt-8 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Users className="h-4 w-4 text-blue-600" />
                      <h2 className="font-display text-base font-bold text-slate-900">
                        Danh sách đang dùng: {activeClass?.name}
                      </h2>
                      {activeProfile && activeProfile.id !== 'default' && (
                        <span className="text-xs font-medium text-emerald-700">
                          · {activeProfile.name}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-xs">
                      <label className="flex cursor-pointer items-center gap-2 font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={noRepeat}
                          onChange={handleToggleNoRepeat}
                          className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600"
                        />
                        <span>Không gọi lặp lại</span>
                      </label>
                      {activeClass && activeClass.calledStudents.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleResetCalled(activeClass.id)}
                          className="inline-flex items-center gap-1 font-semibold text-amber-700 hover:underline"
                        >
                          <RotateCcw className="h-3 w-3" /> Gọi lại từ đầu
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowRosterModal(true)}
                        className="font-semibold text-blue-600 hover:underline"
                      >
                        Quản lý lớp & Không gian GV
                      </button>
                    </div>
                  </div>

                  <div className="mt-3.5 flex flex-wrap gap-1.5 text-xs">
                    {(activeClass?.students ?? []).map((student) => {
                      const lastPicked =
                        activeClass.calledStudents[activeClass.calledStudents.length - 1];
                      const isLatest = lastPicked === student;
                      const alreadyCalled =
                        noRepeat && activeClass.calledStudents.includes(student);
                      return (
                        <span
                          key={student}
                          className={`rounded-md border px-2.5 py-1 font-medium ${
                            isLatest
                              ? 'animate-table-flash font-bold text-slate-900'
                              : alreadyCalled
                                ? 'border-slate-200 bg-slate-100 text-slate-400 line-through'
                                : 'border-slate-200 bg-white text-slate-800'
                          }`}
                        >
                          {student}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* 20 Interactive 3D-Tilt Games Catalog */}
            <section id="catalog-section" className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="font-display text-2xl font-bold text-slate-900">
                    Chọn 1 trong 20 trò chơi sân khấu 3D/4D
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 tabular-nums">
                    Rê chuột vào từng thẻ để xem hiệu ứng 3D, bấm mở sân khấu kèm bình luận viên hài hước cho {activeClass?.name}.
                  </p>
                </div>

                <div className="relative w-full lg:w-72">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm tên trò chơi (ví dụ: vịt, bom)..."
                    className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              {/* Filter Tabs */}
              <div className="mt-5 flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-200/70 p-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    selectedCategory === 'all'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tất cả (20)
                </button>
                {CATEGORIES_2D.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      selectedCategory === cat.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              {/* 20 3D-Tilt Game Cards Grid */}
              {filteredGames.length === 0 ? (
                <div className="mt-8 rounded-xl border border-slate-200 bg-white p-10 text-center">
                  <p className="text-base font-semibold text-slate-800">
                    Không tìm thấy trò chơi khớp với "{searchQuery}".
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('all');
                    }}
                    className="mt-4 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Hiển thị lại cả 20 trò chơi
                  </button>
                </div>
              ) : (
                <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {filteredGames.map((game) => (
                    <TiltCard3D
                      key={game.id}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition-colors hover:border-blue-400 hover:shadow-md"
                    >
                      <div>
                        <GameThumbnail2D id={game.id} accentColor={game.accentColor} />

                        <div className="mt-3.5 flex items-center gap-1.5 text-xs text-slate-500 tabular-nums">
                          <span className="font-mono font-semibold text-slate-700">
                            {String(game.index).padStart(2, '0')}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{game.categoryLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>{game.suspenseDuration}</span>
                        </div>

                        <h3 className="mt-1.5 font-display text-lg font-bold text-slate-900">
                          {game.title}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-slate-600">
                          {game.shortDesc}
                        </p>
                      </div>

                      <div className="mt-4 border-t border-slate-100 pt-3">
                        <button
                          type="button"
                          onClick={() => handleOpenGame(game.id)}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-600 whitespace-nowrap"
                        >
                          Mở sân khấu 3D <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </TiltCard3D>
                  ))}
                </div>
              )}
            </section>

            {/* Call History Table */}
            <section id="history-section" className="border-t border-slate-200 bg-white">
              <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-slate-900">
                      Lịch sử gọi tên học sinh
                    </h2>
                    <p className="mt-1 text-sm text-slate-600">
                      Ghi lại các học sinh đã được chọn ngẫu nhiên gần đây nhất.
                    </p>
                  </div>

                  {history.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setHistory([]);
                        saveHistory([], activeProfileId);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Xóa lịch sử
                    </button>
                  )}
                </div>

                {history.length === 0 ? (
                  <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-500">
                    Chưa có lượt gọi tên nào được ghi nhận. Hãy chọn một trò chơi ở trên và nhấn Bắt đầu!
                  </div>
                ) : (
                  <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full border-collapse text-left text-sm">
                      <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                        <tr>
                          <th className="px-4 py-3">STT</th>
                          <th className="px-4 py-3">Học sinh được chọn</th>
                          <th className="px-4 py-3">Lớp</th>
                          <th className="px-4 py-3">Trò chơi</th>
                          <th className="px-4 py-3 text-right">Thời gian</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white tabular-nums">
                        {history.slice(0, 20).map((item, idx) => (
                          <tr key={item.id} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3 font-mono text-xs text-slate-500">
                              {idx + 1}
                            </td>
                            <td className="px-4 py-3 font-semibold text-slate-900">
                              <span
                                className={
                                  idx === 0
                                    ? 'animate-table-flash inline-block rounded-md border-2 px-2.5 py-0.5 font-bold text-slate-900'
                                    : ''
                                }
                              >
                                {item.studentName}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-slate-600">{item.className}</td>
                            <td className="px-4 py-3 text-slate-700">{item.gameTitle}</td>
                            <td className="px-4 py-3 text-right font-mono text-xs text-slate-500">
                              {item.timestamp}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </section>
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6">
          <div>
            c3mhgame · 20 Trò chơi 3D/4D Gọi Tên Học Sinh Ngẫu Nhiên
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setShowRosterModal(true)}
              className="font-medium text-slate-700 hover:text-blue-600 hover:underline"
            >
              Nhập danh sách lớp
            </button>
            <button
              type="button"
              onClick={handlePlayRandomGame}
              className="font-medium text-slate-700 hover:text-blue-600 hover:underline"
            >
              Chơi ngẫu nhiên
            </button>
          </div>
        </div>
      </footer>

      <RosterPanel
        open={showRosterModal}
        onClose={() => setShowRosterModal(false)}
        profiles={profiles}
        activeProfileId={activeProfileId}
        onSwitchProfile={handleSwitchProfile}
        onCreateProfile={handleCreateProfile}
        rosters={rosters}
        activeClassId={activeClassId}
        noRepeat={noRepeat}
        onSelectClass={handleSelectClass}
        onSaveClassStudents={handleSaveClassStudents}
        onCreateClass={handleCreateClass}
        onDeleteClass={handleDeleteClass}
        onResetCalled={handleResetCalled}
        onToggleNoRepeat={handleToggleNoRepeat}
      />
    </div>
  );
}
