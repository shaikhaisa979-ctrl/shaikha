import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  CheckCircle2,
  Clock,
  Gamepad2,
  Lock,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  Tv,
  Users,
} from 'lucide-react';
import { ARABIC_ALPHABET, AVATAR_OPTIONS } from '../utils/arabicAlphabet';
import type {
  AssignmentType,
  GameConfig,
  HomeworkAssignment,
  StudentProfile,
  TeacherFullState,
  VideoCategory,
  VideoItem,
} from '../types/curriculum';
import { AvatarArt } from './AvatarArt';

type TeacherTab = 'students' | 'assignments' | 'games' | 'videos';

interface TeacherDashboardProps {
  teacherToken: string | null;
  onTeacherTokenChange: (token: string | null) => void;
  onBackToStudents: () => void;
  syncTick: number;
}

export function TeacherDashboard({
  teacherToken,
  onTeacherTokenChange,
  onBackToStudents,
  syncTick,
}: TeacherDashboardProps) {
  const [authConfigured, setAuthConfigured] = useState<boolean | null>(null);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [state, setState] = useState<TeacherFullState | null>(null);
  const [activeTab, setActiveTab] = useState<TeacherTab>('students');
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmResetPin, setConfirmResetPin] = useState<string | null>(null);

  // Add Game Form State
  const [gameTitle, setGameTitle] = useState('');
  const [gameLetter, setGameLetter] = useState('أ');
  const [gamePrompt, setGamePrompt] = useState('');
  const [gameOptionsText, setGameOptionsText] = useState('أ, ب, ت, ث');
  const [gameCorrect, setGameCorrect] = useState('أ');
  const [gameStars, setGameStars] = useState(2);

  // Add Video Form State
  const [videoTitle, setVideoTitle] = useState('');
  const [videoDesc, setVideoDesc] = useState('');
  const [videoCat, setVideoCat] = useState<VideoCategory>('حروف');
  const [videoLetter, setVideoLetter] = useState('أ');
  const [videoUrl, setVideoUrl] = useState('');
  const [videoStars, setVideoStars] = useState(1);

  // Add Homework Assignment State
  const [hwLetter, setHwLetter] = useState('أ');
  const [hwNote, setHwNote] = useState('');
  const [hwStars, setHwStars] = useState(2);
  const [hwItemLetters, setHwItemLetters] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch('/api/teacher/auth-status')
      .then((r) => r.json())
      .then((d) => setAuthConfigured(Boolean(d.configured)))
      .catch(() => setAuthConfigured(true));
  }, []);

  const fetchTeacherState = async (token: string) => {
    try {
      const res = await fetch('/api/teacher/state', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        onTeacherTokenChange(null);
        return;
      }
      if (res.ok) {
        const data = (await res.json()) as TeacherFullState;
        setState(data);
      }
    } catch {
      // Keep previous state on transient failure
    }
  };

  useEffect(() => {
    if (teacherToken) {
      fetchTeacherState(teacherToken);
    }
  }, [teacherToken, syncTick]);

  const handleTeacherAuth = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const endpoint = authConfigured ? '/api/teacher/login' : '/api/teacher/setup';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: passcodeInput.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || 'تعذر الدخول إلى لوحة المعلمة.');
        return;
      }
      setPasscodeInput('');
      setAuthConfigured(true);
      onTeacherTokenChange(data.token);
    } catch {
      setAuthError('حدث خطأ في الاتصال بالخادم.');
    } finally {
      setAuthLoading(false);
    }
  };

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  const handleAdjustStars = async (pin: string, delta: number, badgeId?: string) => {
    if (!teacherToken) return;
    const res = await fetch(`/api/teacher/students/${pin}/stars`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacherToken}`,
      },
      body: JSON.stringify({ delta, badgeId }),
    });
    if (res.ok) {
      await fetchTeacherState(teacherToken);
      showToast(badgeId ? `تم منح وسام المعلمة للرقم السري ${pin}` : `تم تحديث نجوم الطالب (${pin})`);
    }
  };

  const handleResetStudent = async (pin: string) => {
    if (!teacherToken) return;
    const res = await fetch(`/api/teacher/students/${pin}/reset`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${teacherToken}` },
    });
    if (res.ok) {
      setConfirmResetPin(null);
      await fetchTeacherState(teacherToken);
      showToast(`تمت إعادة ضبط ملف الرقم السري ${pin} بنجاح`);
    }
  };

  const handleCreateGame = async (e: FormEvent) => {
    e.preventDefault();
    if (!teacherToken) return;
    const options = gameOptionsText
      .split(/[،,]/)
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await fetch('/api/teacher/games', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacherToken}`,
      },
      body: JSON.stringify({
        title: gameTitle.trim(),
        targetLetter: gameLetter,
        prompt: gamePrompt.trim(),
        options,
        correctAnswer: gameCorrect.trim(),
        starReward: gameStars,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'تعذر إضافة اللعبة');
      return;
    }
    setGameTitle('');
    setGamePrompt('');
    await fetchTeacherState(teacherToken);
    showToast('تمت إضافة اللعبة ومزامنتها مع نسخة الطلاب فوراً!');
  };

  const handleToggleGame = async (game: GameConfig) => {
    if (!teacherToken) return;
    const res = await fetch(`/api/teacher/games/${game.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacherToken}`,
      },
      body: JSON.stringify({ enabled: !game.enabled }),
    });
    if (res.ok) {
      await fetchTeacherState(teacherToken);
      showToast('تم تحديث حالة اللعبة للطلاب.');
    }
  };

  const handleDeleteGame = async (gameId: string) => {
    if (!teacherToken) return;
    const res = await fetch(`/api/teacher/games/${gameId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${teacherToken}` },
    });
    if (res.ok) {
      await fetchTeacherState(teacherToken);
      showToast('تم حذف اللعبة.');
    }
  };

  const handleCreateVideo = async (e: FormEvent) => {
    e.preventDefault();
    if (!teacherToken) return;
    const res = await fetch('/api/teacher/videos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacherToken}`,
      },
      body: JSON.stringify({
        title: videoTitle.trim(),
        description: videoDesc.trim(),
        category: videoCat,
        targetLetter: videoLetter,
        videoUrl: videoUrl.trim(),
        starReward: videoStars,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'تعذر إضافة الفيديو');
      return;
    }
    setVideoTitle('');
    setVideoDesc('');
    setVideoUrl('');
    await fetchTeacherState(teacherToken);
    showToast('تم نشر الفيديو ومزامنته مع نسخة الطلاب فوراً!');
  };

  const handleToggleVideo = async (video: VideoItem) => {
    if (!teacherToken) return;
    const res = await fetch(`/api/teacher/videos/${video.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacherToken}`,
      },
      body: JSON.stringify({ enabled: !video.enabled }),
    });
    if (res.ok) {
      await fetchTeacherState(teacherToken);
      showToast('تم تحديث حالة الفيديو للطلاب.');
    }
  };

  const handleDeleteVideo = async (videoId: string) => {
    if (!teacherToken) return;
    const res = await fetch(`/api/teacher/videos/${videoId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${teacherToken}` },
    });
    if (res.ok) {
      await fetchTeacherState(teacherToken);
      showToast('تم حذف الفيديو.');
    }
  };

  const handleAssignHomework = async (params: {
    type: AssignmentType;
    targetLetter: string;
    refId?: string;
    title?: string;
    note?: string;
    starReward?: number;
  }) => {
    if (!teacherToken) return;
    const res = await fetch('/api/teacher/assignments', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${teacherToken}`,
      },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(data.error || 'تعذر تعيين الواجب.');
      return;
    }
    await fetchTeacherState(teacherToken);
    showToast(`تم تعيين واجب حرف (${params.targetLetter}) وإرساله لجميع الطلاب فوراً!`);
  };

  const handleCreateLetterHomework = async (e: FormEvent) => {
    e.preventDefault();
    const letterItem = ARABIC_ALPHABET.find((a) => a.letter === hwLetter);
    await handleAssignHomework({
      type: 'letter',
      targetLetter: hwLetter,
      title: letterItem
        ? `واجب حرف ${letterItem.name} (${letterItem.letter})`
        : `واجب حرف (${hwLetter})`,
      note: hwNote.trim() || undefined,
      starReward: hwStars,
    });
    setHwNote('');
  };

  const handleDeleteAssignment = async (id: string) => {
    if (!teacherToken) return;
    const res = await fetch(`/api/teacher/assignments/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${teacherToken}` },
    });
    if (res.ok) {
      await fetchTeacherState(teacherToken);
      showToast('تم حذف الواجب من قائمة الطلاب.');
    }
  };

  if (!teacherToken) {
    return (
      <div className="min-h-screen bg-[#FAF9F5] flex flex-col">
        <header className="w-full border-b border-stone-200/80 bg-white">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
            <span className="font-display text-xl font-extrabold text-emerald-800 whitespace-nowrap shrink-0">
              براعم المستقبل · لوحة المعلمة
            </span>
            <button
              type="button"
              onClick={onBackToStudents}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold text-stone-700 bg-stone-100 hover:bg-stone-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowRight className="w-4 h-4" />
              <span>العودة لنسخة الطلاب</span>
            </button>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl border border-stone-200 shadow-sm p-7 space-y-6">
            <div className="w-12 h-12 rounded-2xl bg-emerald-100 flex items-center justify-center">
              <Lock className="w-6 h-6 text-emerald-700" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-extrabold text-stone-900">
                {authConfigured === false
                  ? 'إعداد رمز المعلمة لأول مرة'
                  : 'تسجيل دخول المعلمة'}
              </h1>
              <p className="text-sm text-stone-600 mt-1.5 leading-relaxed">
                {authConfigured === false
                  ? 'أنشئي رمز دخول خاصاً بك لإدارة الألعاب والفيديوهات ومتابعة نجوم الطلاب الثمانية بشكل متزامن.'
                  : 'أدخلي رمز المعلمة للوصول إلى لوحة المتابعة والمحتوى.'}
              </p>
            </div>

            <form onSubmit={handleTeacherAuth} className="space-y-4">
              <div>
                <label
                  htmlFor="teacher-passcode"
                  className="block text-sm font-bold text-stone-700 mb-1.5"
                >
                  رمز المعلمة
                </label>
                <input
                  id="teacher-passcode"
                  type="password"
                  value={passcodeInput}
                  onChange={(e) => {
                    setPasscodeInput(e.target.value);
                    setAuthError(null);
                  }}
                  placeholder={authConfigured === false ? 'اختاري رمزاً (4 أحرف فأكثر)' : 'أدخلي الرمز السري'}
                  className="w-full px-4 py-3 rounded-2xl border-2 border-stone-200 bg-stone-50 focus:bg-white focus:border-emerald-600 focus:outline-none text-stone-900"
                />
              </div>

              {authError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3.5 px-5 rounded-2xl bg-emerald-700 hover:bg-emerald-800 text-white font-display font-bold text-base cursor-pointer disabled:opacity-60"
              >
                {authLoading
                  ? 'جاري التحقق...'
                  : authConfigured === false
                    ? 'حفظ الرمز والدخول للوحة'
                    : 'دخول لوحة المعلمة'}
              </button>
            </form>
          </div>
        </main>
      </div>
    );
  }

  const totalStarsAcrossClass =
    state?.students.reduce((sum, s) => sum + s.stars, 0) ?? 0;
  const activeStudentsCount =
    state?.students.filter((s) => Boolean(s.name)).length ?? 0;

  return (
    <div className="min-h-screen bg-[#FAF9F5] flex flex-col">
      <header className="w-full border-b border-stone-200/80 bg-white sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          <span className="font-display text-xl font-extrabold text-emerald-800 whitespace-nowrap shrink-0">
            لوحة المعلمة · براعم المستقبل
          </span>

          <nav className="hidden md:flex items-center gap-6 text-sm font-bold">
            <button
              type="button"
              onClick={() => setActiveTab('students')}
              className={`py-1 border-b-2 whitespace-nowrap cursor-pointer ${
                activeTab === 'students'
                  ? 'border-emerald-600 text-emerald-800'
                  : 'border-transparent text-stone-600 hover:text-stone-900'
              }`}
            >
              تقدم الطلاب
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('assignments')}
              className={`py-1 border-b-2 whitespace-nowrap cursor-pointer ${
                activeTab === 'assignments'
                  ? 'border-emerald-600 text-emerald-800'
                  : 'border-transparent text-stone-600 hover:text-stone-900'
              }`}
            >
              الواجبات ({state?.assignments.length ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('games')}
              className={`py-1 border-b-2 whitespace-nowrap cursor-pointer ${
                activeTab === 'games'
                  ? 'border-emerald-600 text-emerald-800'
                  : 'border-transparent text-stone-600 hover:text-stone-900'
              }`}
            >
              إدارة الألعاب
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('videos')}
              className={`py-1 border-b-2 whitespace-nowrap cursor-pointer ${
                activeTab === 'videos'
                  ? 'border-emerald-600 text-emerald-800'
                  : 'border-transparent text-stone-600 hover:text-stone-900'
              }`}
            >
              إدارة الفيديوهات
            </button>
          </nav>

          <button
            type="button"
            onClick={onBackToStudents}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold text-stone-800 bg-stone-100 hover:bg-stone-200 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>عرض نسخة الطلاب</span>
          </button>
        </div>

        {/* Mobile tabs */}
        <div className="md:hidden border-t border-stone-100 px-3 py-1.5 flex items-center justify-around bg-white">
          {(
            [
              { id: 'students', label: 'الطلاب' },
              { id: 'assignments', label: 'الواجبات' },
              { id: 'games', label: 'الألعاب' },
              { id: 'videos', label: 'الفيديوهات' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                activeTab === t.id ? 'bg-emerald-50 text-emerald-800' : 'text-stone-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        {notice && (
          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-bold flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {/* KPI Summary Row */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
            <p className="text-xs font-bold text-stone-500">الأرقام السرية المفعلة</p>
            <p className="font-display text-2xl font-extrabold text-stone-900 mt-1 tabular-nums">
              {activeStudentsCount} / 8
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
            <p className="text-xs font-bold text-stone-500">مجموع نجوم الصف</p>
            <p className="font-display text-2xl font-extrabold text-amber-600 mt-1 tabular-nums">
              {totalStarsAcrossClass}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
            <p className="text-xs font-bold text-stone-500">الألعاب المتاحة للطلاب</p>
            <p className="font-display text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">
              {state?.games.filter((g) => g.enabled).length ?? 0} / {state?.games.length ?? 0}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
            <p className="text-xs font-bold text-stone-500">الفيديوهات المنشورة</p>
            <p className="font-display text-2xl font-extrabold text-sky-700 mt-1 tabular-nums">
              {state?.videos.filter((v) => v.enabled).length ?? 0} / {state?.videos.length ?? 0}
            </p>
          </div>
        </section>

        {/* TAB 1: Students Roster (All 8 PINs) */}
        {activeTab === 'students' && state && (
          <section className="space-y-4">
            <div className="flex items-center gap-2">
              <Users className="w-5 h-5 text-emerald-700" />
              <h2 className="font-display text-xl font-extrabold text-stone-900">
                متابعة الطلاب حسب الأرقام السرية الثمانية (مزامنة فورية)
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {state.students.map((stu: StudentProfile) => {
                const avatarLabel =
                  AVATAR_OPTIONS.find((a) => a.id === stu.avatarId)?.label ?? 'نجمة';
                return (
                  <article
                    key={stu.pin}
                    className="bg-white rounded-3xl border border-stone-200/80 p-5 space-y-4 shadow-xs"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-center gap-3.5">
                        <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                          <AvatarArt
                            avatarId={stu.avatarId}
                            customization={stu.avatarCustomization}
                            size={46}
                          />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 text-xs text-stone-500 tabular-nums">
                            <span>الرقم السري: {stu.pin}</span>
                            <span aria-hidden="true">·</span>
                            <span>{avatarLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span className={stu.name ? 'text-emerald-700 font-bold' : 'text-stone-500 font-bold'}>
                              {stu.name ? 'نشط' : 'متاح للتسجيل'}
                            </span>
                          </div>
                          <h3 className="font-display text-lg font-extrabold text-stone-900 mt-0.5">
                            {stu.name || 'لم يسجل طالب بعد'}
                          </h3>
                        </div>
                      </div>

                      <div className="text-left">
                        <div className="inline-flex items-center gap-1 font-display text-xl font-extrabold text-amber-600 tabular-nums">
                          <Star className="w-5 h-5 fill-amber-500 text-amber-500" />
                          <span>{stu.stars}</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-5 gap-2 pt-3 border-t border-stone-100 text-center text-xs">
                      <div className="bg-indigo-50/70 rounded-xl p-2">
                        <p className="text-slate-500">النطق</p>
                        <p className="font-bold text-slate-900 tabular-nums mt-0.5">
                          {stu.completedLetters.length}/28
                        </p>
                      </div>
                      <div className="bg-emerald-50/70 rounded-xl p-2">
                        <p className="text-slate-500">الكتابة</p>
                        <p className="font-bold text-emerald-800 tabular-nums mt-0.5">
                          {(stu.writtenLetters ?? []).length}/28
                        </p>
                      </div>
                      <div className="bg-purple-50/70 rounded-xl p-2">
                        <p className="text-slate-500">الواجبات</p>
                        <p className="font-bold text-purple-800 tabular-nums mt-0.5">
                          {(stu.completedAssignmentIds ?? []).length}/{state.assignments.length}
                        </p>
                      </div>
                      <div className="bg-sky-50/70 rounded-xl p-2">
                        <p className="text-slate-500">المقاطع</p>
                        <p className="font-bold text-slate-900 tabular-nums mt-0.5">
                          {stu.watchedVideoIds.length}
                        </p>
                      </div>
                      <div className="bg-amber-50/70 rounded-xl p-2">
                        <p className="text-slate-500">الأوسمة</p>
                        <p className="font-bold text-slate-900 tabular-nums mt-0.5">
                          {stu.badges.length}
                        </p>
                      </div>
                    </div>

                    {state.assignments.length > 0 && (
                      <div className="pt-2 border-t border-stone-100 space-y-1.5">
                        <p className="text-[11px] font-bold text-stone-500">حالة الواجبات:</p>
                        <div className="flex flex-wrap gap-1.5">
                          {state.assignments.map((hw) => {
                            const solved = (stu.completedAssignmentIds ?? []).includes(hw.id);
                            return (
                              <span
                                key={hw.id}
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-[11px] font-bold ${
                                  solved
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : 'bg-rose-50 text-rose-800 border border-rose-200'
                                }`}
                              >
                                {solved ? (
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                ) : (
                                  <Clock className="w-3 h-3 text-rose-600" />
                                )}
                                <span>
                                  حرف {hw.targetLetter}: {solved ? 'تم الحل' : 'لم يُحل'}
                                </span>
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleAdjustStars(stu.pin, 1)}
                          className="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold cursor-pointer tabular-nums"
                        >
                          +1 نجمة
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAdjustStars(stu.pin, 3)}
                          className="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 text-xs font-bold cursor-pointer tabular-nums"
                        >
                          +3 نجوم
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAdjustStars(stu.pin, 2, 'teacher-hero')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-100 hover:bg-emerald-200 text-emerald-900 text-xs font-bold cursor-pointer"
                        >
                          <Award className="w-3.5 h-3.5" />
                          <span>وسام المعلمة</span>
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">

                        {confirmResetPin === stu.pin ? (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleResetStudent(stu.pin)}
                              className="px-2.5 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
                            >
                              تأكيد المسح
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmResetPin(null)}
                              className="px-2.5 py-1.5 rounded-xl bg-stone-100 text-stone-700 text-xs font-bold cursor-pointer"
                            >
                              إلغاء
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmResetPin(stu.pin)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-stone-500 hover:text-rose-700 hover:bg-rose-50 text-xs font-bold cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>إعادة ضبط</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB: Assign Homework (Choose any letter أ–ي) */}
        {activeTab === 'assignments' && state && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleCreateLetterHomework}
              className="lg:col-span-6 bg-white rounded-3xl border border-stone-200/80 p-6 space-y-5"
            >
              <div className="flex items-center gap-2">
                <BookOpenCheck className="w-5 h-5 text-emerald-700" />
                <div>
                  <h2 className="font-display text-lg font-extrabold text-stone-900">
                    تعيين حرف كواجب للطلاب
                  </h2>
                  <p className="text-xs text-stone-500">
                    اختاري الحرف المطلوب من الألف إلى الياء ليظهر في شاشة الطلاب كواجب اليوم
                  </p>
                </div>
              </div>

              <div>
                <p className="text-xs font-bold text-stone-700 mb-2">
                  ١. اختاري الحرف ليكون واجباً:
                </p>
                <div className="grid grid-cols-7 gap-1.5">
                  {ARABIC_ALPHABET.map((item) => {
                    const selected = hwLetter === item.letter;
                    return (
                      <button
                        key={item.letter}
                        type="button"
                        onClick={() => setHwLetter(item.letter)}
                        className={`h-11 rounded-xl border-2 font-display text-xl font-extrabold transition-all cursor-pointer ${
                          selected
                            ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs scale-[1.04]'
                            : 'bg-stone-50 text-stone-800 border-stone-200 hover:border-emerald-400 hover:bg-emerald-50'
                        }`}
                      >
                        {item.letter}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    ملاحظة المعلمة للطفل (اختياري)
                  </label>
                  <input
                    type="text"
                    value={hwNote}
                    onChange={(e) => setHwNote(e.target.value)}
                    placeholder={`مثال: تدرب على نطق وكتابة حرف ${hwLetter}`}
                    maxLength={140}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-emerald-600 focus:outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    نجوم الواجب
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={hwStars}
                    onChange={(e) => setHwStars(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm tabular-nums"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <BookOpenCheck className="w-4 h-4" />
                <span>تعيين حرف ({hwLetter}) كواجب للطلاب</span>
              </button>
            </form>

            <div className="lg:col-span-6 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-extrabold text-stone-900">
                  الواجبات المعيّنة حالياً ({state.assignments.length})
                </h2>
              </div>

              {state.assignments.length === 0 ? (
                <div className="bg-white rounded-3xl border border-stone-200/80 p-8 text-center text-sm text-stone-500">
                  لا توجد واجبات معيّنة حالياً. اختاري حرفاً من القائمة أو اضغطي «تعيين كواجب» داخل أي لعبة أو فيديو.
                </div>
              ) : (
                <div className="space-y-3">
                  {state.assignments.map((hw: HomeworkAssignment) => {
                    const solvedStudents = state.students.filter((s) =>
                      (s.completedAssignmentIds ?? []).includes(hw.id)
                    );
                    const unsolvedStudents = state.students.filter(
                      (s) => !(s.completedAssignmentIds ?? []).includes(hw.id)
                    );
                    const typeLabel =
                      hw.type === 'game' ? 'لعبة' : hw.type === 'video' ? 'فيديو' : 'حرف وكتابة';
                    return (
                      <div
                        key={hw.id}
                        className="bg-white rounded-2xl border border-stone-200/80 p-4 space-y-3.5"
                      >
                        <div className="flex items-center justify-between gap-4">
                          <div className="flex items-center gap-3.5">
                            <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center font-display text-2xl font-extrabold text-emerald-800 shrink-0">
                              {hw.targetLetter}
                            </div>
                            <div>
                              <p className="text-[11px] font-bold text-emerald-700">
                                {typeLabel} · +{hw.starReward} نجوم · حلّه {solvedStudents.length} من 8
                              </p>
                              <h3 className="font-display text-base font-extrabold text-stone-900">
                                {hw.title}
                              </h3>
                              {hw.note && (
                                <p className="text-xs text-stone-500 mt-0.5">{hw.note}</p>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDeleteAssignment(hw.id)}
                            aria-label="حذف الواجب"
                            className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-stone-100">
                          {/* Students who solved the homework */}
                          <div className="rounded-xl bg-emerald-50/60 border border-emerald-200/80 p-3 space-y-2">
                            <p className="text-xs font-extrabold text-emerald-900 flex items-center gap-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>حلّوا الواجب ({solvedStudents.length})</span>
                            </p>
                            {solvedStudents.length === 0 ? (
                              <p className="text-[11px] text-emerald-800/70">
                                لم يحلّه أي طالب بعد.
                              </p>
                            ) : (
                              <div className="flex flex-wrap gap-1.5">
                                {solvedStudents.map((stu) => (
                                  <span
                                    key={stu.pin}
                                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white border border-emerald-200 text-[11px] font-bold text-stone-800"
                                  >
                                    <AvatarArt
                                      avatarId={stu.avatarId}
                                      customization={stu.avatarCustomization}
                                      size={18}
                                    />
                                    <span>{stu.name || `رقم ${stu.pin}`}</span>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Students who have NOT solved the homework yet */}
                          <div className="rounded-xl bg-rose-50/60 border border-rose-200/80 p-3 space-y-2">
                            <p className="text-xs font-extrabold text-rose-900 flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-rose-600" />
                              <span>لم يحلّوا الواجب بعد ({unsolvedStudents.length})</span>
                            </p>
                            {unsolvedStudents.length === 0 ? (
                              <p className="text-[11px] text-emerald-700 font-bold">
                                أتمّ جميع الطلاب هذا الواجب!
                              </p>
                            ) : (
                              <div className="flex flex-wrap gap-1.5">
                                {unsolvedStudents.map((stu) => (
                                  <span
                                    key={stu.pin}
                                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white border border-rose-200 text-[11px] font-bold text-stone-700"
                                  >
                                    <AvatarArt
                                      avatarId={stu.avatarId}
                                      customization={stu.avatarCustomization}
                                      size={18}
                                    />
                                    <span>
                                      {stu.name ? stu.name : `غير مسجل (${stu.pin})`}
                                    </span>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        )}

        {/* TAB 2: Manage Games */}
        {activeTab === 'games' && state && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center gap-2">
                <Gamepad2 className="w-5 h-5 text-amber-600" />
                <h2 className="font-display text-xl font-extrabold text-stone-900">
                  الألعاب المتزامنة مع الطلاب
                </h2>
              </div>

              <div className="space-y-3">
                {state.games.map((g) => {
                  const chosenLetter =
                    hwItemLetters[g.id] ||
                    g.questions?.[0]?.targetLetter ||
                    'أ';
                  return (
                    <div
                      key={g.id}
                      className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-xs text-stone-500">
                            {g.letterRangeLabel} · المكافأة: {g.starReward} نجوم
                          </p>
                          <h3 className="font-display text-base font-extrabold text-stone-900 mt-0.5">
                            {g.title}
                          </h3>
                          <p className="text-xs text-stone-600 mt-0.5">{g.subtitle}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleGame(g)}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                              g.enabled
                                ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200'
                                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                            }`}
                          >
                            {g.enabled ? 'مفعّلة للطلاب' : 'مخفية'}
                          </button>
                          {g.isCustom && (
                            <button
                              type="button"
                              onClick={() => handleDeleteGame(g.id)}
                              aria-label="حذف اللعبة"
                              className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-stone-600">
                            الحرف المطلوب:
                          </span>
                          <select
                            value={chosenLetter}
                            onChange={(e) =>
                              setHwItemLetters((prev) => ({
                                ...prev,
                                [g.id]: e.target.value,
                              }))
                            }
                            className="px-2.5 py-1 rounded-lg border border-stone-200 bg-stone-50 text-xs font-bold"
                          >
                            {ARABIC_ALPHABET.map((item) => (
                              <option key={item.letter} value={item.letter}>
                                {item.letter} — {item.word}
                              </option>
                            ))}
                          </select>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleAssignHomework({
                              type: 'game',
                              refId: g.id,
                              targetLetter: chosenLetter,
                              title: `واجب لعبة: ${g.title} (حرف ${chosenLetter})`,
                              starReward: g.starReward,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-950 text-xs font-bold cursor-pointer"
                        >
                          <BookOpenCheck className="w-3.5 h-3.5" />
                          <span>تعيين كواجب</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <form
              onSubmit={handleCreateGame}
              className="lg:col-span-5 bg-white rounded-3xl border border-stone-200/80 p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-emerald-700" />
                <h3 className="font-display text-lg font-extrabold text-stone-900">
                  إضافة لعبة تفاعلية جديدة
                </h3>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  اسم اللعبة
                </label>
                <input
                  type="text"
                  required
                  value={gameTitle}
                  onChange={(e) => setGameTitle(e.target.value)}
                  placeholder="مثال: تحدي حرف الشين"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-emerald-600 focus:outline-none text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    الحرف المستهدف (أ - ي)
                  </label>
                  <select
                    value={gameLetter}
                    onChange={(e) => setGameLetter(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm font-bold"
                  >
                    {ARABIC_ALPHABET.map((item) => (
                      <option key={item.letter} value={item.letter}>
                        {item.letter} — {item.word}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    النجوم المكتسبة
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={5}
                    value={gameStars}
                    onChange={(e) => setGameStars(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  سؤال النشاط للطفل
                </label>
                <input
                  type="text"
                  required
                  value={gamePrompt}
                  onChange={(e) => setGamePrompt(e.target.value)}
                  placeholder="مثال: أي حرف تبدأ به كلمة شمس؟"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-emerald-600 focus:outline-none text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  الخيارات (افصلي بينها بفاصلة)
                </label>
                <input
                  type="text"
                  required
                  value={gameOptionsText}
                  onChange={(e) => setGameOptionsText(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  الإجابة الصحيحة (يجب أن تطابق أحد الخيارات)
                </label>
                <input
                  type="text"
                  required
                  value={gameCorrect}
                  onChange={(e) => setGameCorrect(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-display font-bold text-sm cursor-pointer"
              >
                نشر اللعبة للطلاب فوراً
              </button>
            </form>
          </section>
        )}

        {/* TAB 3: Manage Videos */}
        {activeTab === 'videos' && state && (
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-3">
              <div className="flex items-center gap-2">
                <Tv className="w-5 h-5 text-sky-600" />
                <h2 className="font-display text-xl font-extrabold text-stone-900">
                  الفيديوهات التعليمية المتزامنة
                </h2>
              </div>

              <div className="space-y-3">
                {state.videos.map((v) => {
                  const defaultVideoLetter = ARABIC_ALPHABET.some(
                    (a) => a.letter === v.targetLetter
                  )
                    ? v.targetLetter
                    : 'أ';
                  const chosenLetter = hwItemLetters[v.id] || defaultVideoLetter;
                  return (
                    <div
                      key={v.id}
                      className="bg-white rounded-2xl border border-stone-200/80 p-5 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-xs text-stone-500">
                            {v.category} · {v.targetLetter} · +{v.starReward} نجمة
                          </p>
                          <h3 className="font-display text-base font-extrabold text-stone-900 mt-0.5">
                            {v.title}
                          </h3>
                          <p className="text-xs text-stone-600 mt-0.5">{v.description}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleVideo(v)}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${
                              v.enabled
                                ? 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200'
                                : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                            }`}
                          >
                            {v.enabled ? 'ظاهر للطلاب' : 'مخفي'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteVideo(v.id)}
                            aria-label="حذف الفيديو"
                            className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="pt-2.5 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-stone-600">
                            تحديد الحرف للواجب:
                          </span>
                          <select
                            value={chosenLetter}
                            onChange={(e) =>
                              setHwItemLetters((prev) => ({
                                ...prev,
                                [v.id]: e.target.value,
                              }))
                            }
                            className="px-2.5 py-1 rounded-lg border border-stone-200 bg-stone-50 text-xs font-bold"
                          >
                            {ARABIC_ALPHABET.map((item) => (
                              <option key={item.letter} value={item.letter}>
                                {item.letter} — {item.word}
                              </option>
                            ))}
                          </select>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            handleAssignHomework({
                              type: 'video',
                              refId: v.id,
                              targetLetter: chosenLetter,
                              title: `واجب فيديو: ${v.title} (حرف ${chosenLetter})`,
                              starReward: Math.max(1, v.starReward),
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-100 hover:bg-sky-200 text-sky-950 text-xs font-bold cursor-pointer"
                        >
                          <BookOpenCheck className="w-3.5 h-3.5" />
                          <span>تعيين كواجب</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <form
              onSubmit={handleCreateVideo}
              className="lg:col-span-5 bg-white rounded-3xl border border-stone-200/80 p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-sky-700" />
                <h3 className="font-display text-lg font-extrabold text-stone-900">
                  إضافة فيديو تعليمي جديد
                </h3>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  عنوان الفيديو
                </label>
                <input
                  type="text"
                  required
                  value={videoTitle}
                  onChange={(e) => setVideoTitle(e.target.value)}
                  placeholder="مثال: قصة حرف الفاء والفراشة"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-sky-600 focus:outline-none text-sm"
                />
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    القسم
                  </label>
                  <select
                    value={videoCat}
                    onChange={(e) => setVideoCat(e.target.value as VideoCategory)}
                    className="w-full px-2.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm font-bold"
                  >
                    <option value="حروف">حروف</option>
                    <option value="أناشيد">أناشيد</option>
                    <option value="قصص">قصص</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    الحرف
                  </label>
                  <select
                    value={videoLetter}
                    onChange={(e) => setVideoLetter(e.target.value)}
                    className="w-full px-2.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm font-bold"
                  >
                    {ARABIC_ALPHABET.map((item) => (
                      <option key={item.letter} value={item.letter}>
                        {item.letter}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-1">
                    النجوم
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={3}
                    value={videoStars}
                    onChange={(e) => setVideoStars(Number(e.target.value))}
                    className="w-full px-2.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  وصف قصير ومحتوى القصة
                </label>
                <textarea
                  rows={2}
                  value={videoDesc}
                  onChange={(e) => setVideoDesc(e.target.value)}
                  placeholder="اشرحي للطفل ماذا سيشاهد في هذا المقطع..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-sky-600 focus:outline-none text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-1">
                  رابط المقطع (يوتيوب أو Vimeo أو MP4 — https://)
                </label>
                <input
                  type="url"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://www.youtube.com/watch?v=..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 bg-stone-50 text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 px-4 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-display font-bold text-sm cursor-pointer"
              >
                نشر الفيديو للطلاب فوراً
              </button>
            </form>
          </section>
        )}
      </main>
    </div>
  );
}
