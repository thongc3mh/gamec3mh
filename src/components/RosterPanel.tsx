import React, { useEffect, useState } from 'react';
import { Check, Copy, Plus, RotateCcw, ShieldCheck, Trash2, Users, X } from 'lucide-react';
import { ClassRoster } from '../types/picker';
import { TeacherProfile } from '../utils/rosterStorage';

interface RosterPanelProps {
  open: boolean;
  onClose: () => void;
  profiles: TeacherProfile[];
  activeProfileId: string;
  onSwitchProfile: (profileId: string) => void;
  onCreateProfile: (name: string) => void;
  rosters: ClassRoster[];
  activeClassId: string;
  noRepeat: boolean;
  onSelectClass: (id: string) => void;
  onSaveClassStudents: (classId: string, name: string, students: string[]) => void;
  onCreateClass: (name: string, students: string[]) => void;
  onDeleteClass: (classId: string) => void;
  onResetCalled: (classId: string) => void;
  onToggleNoRepeat: () => void;
}

export const RosterPanel: React.FC<RosterPanelProps> = ({
  open,
  onClose,
  profiles,
  activeProfileId,
  onSwitchProfile,
  onCreateProfile,
  rosters,
  activeClassId,
  noRepeat,
  onSelectClass,
  onSaveClassStudents,
  onCreateClass,
  onDeleteClass,
  onResetCalled,
  onToggleNoRepeat,
}) => {
  const activeClass = rosters.find((r) => r.id === activeClassId) ?? rosters[0];
  const [classNameInput, setClassNameInput] = useState(activeClass?.name ?? '');
  const [studentsText, setStudentsText] = useState((activeClass?.students ?? []).join('\n'));
  const [savedToast, setSavedToast] = useState(false);
  const [confirmDeleteClass, setConfirmDeleteClass] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [showNewProfileInput, setShowNewProfileInput] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (activeClass) {
      setClassNameInput(activeClass.name);
      setStudentsText(activeClass.students.join('\n'));
      setConfirmDeleteClass(false);
    }
  }, [activeClass?.id, activeProfileId, open]);

  if (!open || !activeClass) return null;

  const parseStudents = (raw: string): string[] => {
    const parts = raw
      .split(/\n|,|;/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    return Array.from(new Set(parts));
  };

  const parsedList = parseStudents(studentsText);

  const handleSave = () => {
    const cleanName = classNameInput.trim() || 'Lớp mới';
    onSaveClassStudents(activeClass.id, cleanName, parsedList);
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 1800);
  };

  const handleAddNewClass = () => {
    onCreateClass(`Lớp mới ${rosters.length + 1}`, [
      'Học sinh 1',
      'Học sinh 2',
      'Học sinh 3',
      'Học sinh 4',
      'Học sinh 5',
      'Học sinh 6',
    ]);
  };

  const handleCreateProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newProfileName.trim();
    if (!trimmed) return;
    onCreateProfile(trimmed);
    setNewProfileName('');
    setShowNewProfileInput(false);
  };

  const handleCopyPrivateLink = () => {
    const url = new URL(window.location.href);
    if (activeProfileId === 'default') {
      url.searchParams.delete('gv');
    } else {
      url.searchParams.set('gv', activeProfileId);
    }
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url.toString()).catch(() => {});
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1800);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="roster-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="roster-modal-title" className="font-display text-xl font-bold text-slate-900">
              Quản lý Danh sách Học sinh
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Dán danh sách từ Excel/Word (mỗi bạn một dòng hoặc cách nhau bằng dấu phẩy).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-6">
          {/* Isolated Teacher Profile Switcher */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                <span>Không gian riêng của giáo viên (chống lẫn danh sách khi dùng chung máy)</span>
              </div>
              <button
                type="button"
                onClick={handleCopyPrivateLink}
                className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedLink ? 'Đã chép link riêng!' : 'Chép link riêng'}</span>
              </button>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              {profiles.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSwitchProfile(p.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    p.id === activeProfileId
                      ? 'bg-emerald-700 text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {p.name}
                </button>
              ))}
              {!showNewProfileInput ? (
                <button
                  type="button"
                  onClick={() => setShowNewProfileInput(true)}
                  className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50"
                >
                  <Plus className="h-3.5 w-3.5" /> Tạo không gian GV
                </button>
              ) : (
                <form onSubmit={handleCreateProfileSubmit} className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={newProfileName}
                    onChange={(e) => setNewProfileName(e.target.value)}
                    placeholder="Tên thầy/cô..."
                    className="w-36 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    Tạo
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewProfileInput(false)}
                    className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs text-slate-600"
                  >
                    Hủy
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Class Switcher */}
          <div className="flex flex-wrap items-center gap-2">
            {rosters.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onSelectClass(r.id)}
                className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                  r.id === activeClass.id
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {r.name} ({r.students.length})
              </button>
            ))}
            <button
              type="button"
              onClick={handleAddNewClass}
              className="inline-flex items-center gap-1 rounded-lg border border-dashed border-slate-300 px-3 py-2 text-xs font-semibold text-blue-600 hover:bg-blue-50"
            >
              <Plus className="h-3.5 w-3.5" /> Thêm lớp mới
            </button>
          </div>

          {/* Class Name + Safe Delete */}
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs font-semibold text-slate-700">Tên lớp học</label>
              <input
                type="text"
                value={classNameInput}
                onChange={(e) => setClassNameInput(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            {rosters.length > 1 && (
              !confirmDeleteClass ? (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteClass(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Xóa lớp này
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteClass(activeClass.id);
                      setConfirmDeleteClass(false);
                    }}
                    className="rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    Xác nhận xóa
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteClass(false)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700"
                  >
                    Hủy
                  </button>
                </div>
              )
            )}
          </div>

          {/* Textarea Student List */}
          <div>
            <div className="flex items-center justify-between text-xs">
              <label className="font-semibold text-slate-700">
                Danh sách tên học sinh ({parsedList.length} học sinh hợp lệ)
              </label>
              <button
                type="button"
                onClick={() => setStudentsText('')}
                className="font-medium text-slate-500 hover:text-red-600"
              >
                Xóa trắng ô nhập
              </button>
            </div>
            <textarea
              rows={7}
              value={studentsText}
              onChange={(e) => setStudentsText(e.target.value)}
              placeholder="Nguyễn Văn A&#10;Trần Thị B&#10;Lê Hoàng C..."
              className="mt-1.5 w-full rounded-xl border border-slate-300 bg-slate-50/50 p-3.5 text-sm leading-relaxed text-slate-900 focus:border-blue-600 focus:bg-white focus:outline-none"
            />
          </div>

          {/* No-Repeat Setting & Called Progress */}
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm">
              <input
                type="checkbox"
                checked={noRepeat}
                onChange={onToggleNoRepeat}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <span className="font-medium text-slate-800">
                Không gọi lặp lại học sinh đã trúng trong vòng này
              </span>
            </label>

            {activeClass.calledStudents.length > 0 && (
              <button
                type="button"
                onClick={() => onResetCalled(activeClass.id)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Gọi lại từ đầu (đã gọi {activeClass.calledStudents.length})
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4">
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Users className="h-4 w-4" /> Lưu riêng trên trình duyệt theo từng hồ sơ GV.
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={handleSave}
              disabled={parsedList.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-40"
            >
              {savedToast ? <Check className="h-4 w-4" /> : null}
              <span>{savedToast ? 'Đã lưu danh sách!' : 'Lưu danh sách'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (parsedList.length > 0) handleSave();
                onClose();
              }}
              className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Xong & Quay lại
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
