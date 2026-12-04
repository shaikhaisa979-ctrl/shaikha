import { useRef, useState } from 'react';
import {
  Award,
  BookOpenCheck,
  CheckCircle2,
  ChevronLeft,
  Gamepad2,
  Home,
  LogOut,
  Palette,
  PenTool,
  Play,
  Star,
  Trophy,
  Tv,
  Users,
  X,
} from 'lucide-react';
import {
  ARABIC_ALPHABET,
  AVATAR_OPTIONS,
  BADGE_DEFINITIONS,
  getDefaultCustomization,
  getDefaultShapeColor,
} from '../utils/arabicAlphabet';
import type {
  AssignmentType,
  AvatarCustomization,
  GameConfig,
  HomeworkAssignment,
  StudentProfile,
  VideoCategory,
  VideoItem,
} from '../types/curriculum';
import { AvatarArt } from './AvatarArt';
import { AvatarCustomizer } from './AvatarCustomizer';
import { InteractiveGameModal } from './InteractiveGameModal';
import { LettersExplorer } from './LettersExplorer';
import { SkyHeaderBackdrop, SmilingStarMascot } from './SkyHeaderBackdrop';
import { VideoPlayerModal } from './VideoPlayerModal';
import { playTapChime } from '../utils/soundFx';

type StudentTab = 'home' | 'games' | 'videos' | 'achievements';

interface StudentDashboardProps {
  student: StudentProfile;
  games: GameConfig[];
  videos: VideoItem[];
  assignments: HomeworkAssignment[];
  onCompleteLetter: (letter: string, practicedWriting?: boolean) => Promise<void>;
  onFinishGame: (gameId: string, score: number, practicedLetters: string[]) => Promise<number>;
  onCompleteVideo: (videoId: string) => Promise<{ starsEarned: number; alreadyWatched: boolean }>;
  onUpdateAvatarCustomization?: (custom: AvatarCustomization) => Promise<void>;
  onAssignHomework?: (params: {
    type: AssignmentType;
    targetLetter: string;
    refId?: string;
    title?: string;
    starReward?: number;
  }) => Promise<boolean>;
  onLogout: () => void;
  onOpenTeacherPortal: () => void;
}

const GAME_CARD_THEMES = [
  'bg-gradient-to-b from-[#EDE7FF] to-[#F7F3FF] border-purple-200/80',
  'bg-gradient-to-b from-[#E0F5FF] to-[#F3FAFF] border-sky-200/80',
  'bg-gradient-to-b from-[#FFF3D6] to-[#FFFBF0] border-amber-200/80',
  'bg-gradient-to-b from-[#E3FAEC] to-[#F4FDF7] border-emerald-200/80',
];

export function StudentDashboard({
  student,
  games,
  videos,
  assignments,
  onCompleteLetter,
  onFinishGame,
  onCompleteVideo,
  onUpdateAvatarCustomization,
  onAssignHomework,
  onLogout,
  onOpenTeacherPortal,
}: StudentDashboardProps) {
  const [activeTab, setActiveTab] = useState<StudentTab>('home');
  const [videoFilter, setVideoFilter] = useState<'الكل' | VideoCategory>('الكل');
  const [activeGame, setActiveGame] = useState<GameConfig | null>(null);
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);
  const [focusedLetter, setFocusedLetter] = useState<string | undefined>(undefined);
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});
  const [teacherAssignNotice, setTeacherAssignNotice] = useState<string | null>(null);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [draftCustom, setDraftCustom] = useState<AvatarCustomization | null>(null);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const lettersSectionRef = useRef<HTMLDivElement | null>(null);

  const avatarLabel =
    AVATAR_OPTIONS.find((a) => a.id === student.avatarId)?.label ?? 'نجمة';

  const levelLabel =
    student.stars >= 25
      ? 'المستوى الثالث'
      : student.stars >= 10
        ? 'المستوى الثاني'
        : 'المستوى الأول';

  const nextLetter =
    ARABIC_ALPHABET.find(
      (item) =>
        !student.completedLetters.includes(item.letter) ||
        !student.writtenLetters.includes(item.letter)
    ) ?? ARABIC_ALPHABET[0];

  const filteredVideos =
    videoFilter === 'الكل'
      ? videos
      : videos.filter((v) => v.category === videoFilter);

  const featuredVideo = filteredVideos[0] ?? null;
  const secondaryVideos = filteredVideos.slice(1);

  const switchTab = (tab: StudentTab) => {
    playTapChime();
    setActiveTab(tab);
  };

  const jumpToLetterWriting = (letter: string) => {
    playTapChime();
    setFocusedLetter(letter);
    setActiveTab('home');
    setTimeout(() => {
      lettersSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleOpenHomework = (hw: HomeworkAssignment) => {
    playTapChime();
    if (hw.type === 'game' && hw.refId) {
      const targetGame = games.find((g) => g.id === hw.refId);
      if (targetGame) {
        setActiveGame(targetGame);
        return;
      }
    }
    if (hw.type === 'video' && hw.refId) {
      const targetVideo = videos.find((v) => v.id === hw.refId);
      if (targetVideo) {
        setActiveVideo(targetVideo);
        return;
      }
    }
    jumpToLetterWriting(hw.targetLetter);
  };

  const triggerQuickAssign = async (params: {
    type: AssignmentType;
    targetLetter: string;
    refId?: string;
    title?: string;
    starReward?: number;
  }) => {
    if (!onAssignHomework) return;
    const ok = await onAssignHomework(params);
    if (ok) {
      setTeacherAssignNotice(`تم تعيين واجب حرف (${params.targetLetter}) بنجاح!`);
      setTimeout(() => setTeacherAssignNotice(null), 3000);
    }
  };

  const completedAssignmentIds = student.completedAssignmentIds ?? [];
  const homeworkLetters = assignments
    .filter((hw) => hw.type === 'letter')
    .map((hw) => hw.targetLetter);

  const heroMetaByTab: Record<StudentTab, { title: string; subtitle: string }> = {
    home: {
      title: 'مغامرة الحروف',
      subtitle: `${student.completedLetters.length} / 28 حرفاً · كتابة ${student.writtenLetters.length} / 28`,
    },
    games: {
      title: 'الألعاب التعليمية',
      subtitle: 'العب وتعلّم واكسب النجوم والأوسمة!',
    },
    videos: {
      title: 'الفيديوهات',
      subtitle: `تعلّم واستمتع بالمقاطع مع ${student.name}`,
    },
    achievements: {
      title: 'أنت مبدع!',
      subtitle: 'استمر في التعلّم لتجمع المزيد من النجوم والأوسمة',
    },
  };

  const progressRatio = Math.round((student.completedLetters.length / 28) * 100);
  const gameProgressRatio =
    games.length > 0
      ? Math.round((student.completedGameIds.length / games.length) * 100)
      : 0;

  return (
    <div className="min-h-screen bg-[#EFF4FF] flex flex-col pb-24">
      {/* Enchanted Sky & Meadow Header */}
      <SkyHeaderBackdrop>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4 pb-14 sm:pb-16 space-y-5">
          {/* Top Student HUD Bar */}
          <div className="flex items-center justify-between gap-4">
            {/* Student Avatar & Name */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  playTapChime();
                  setDraftCustom(
                    student.avatarCustomization ??
                      (student.avatarId === 'girl' || student.avatarId === 'boy'
                        ? getDefaultCustomization(student.avatarId)
                        : { primaryColor: getDefaultShapeColor(student.avatarId) })
                  );
                  setShowAvatarModal(true);
                }}
                title="تلوين وتخصيص الصورة الرمزية"
                className="relative w-12 h-12 rounded-full bg-white/95 p-1 shadow-sm flex items-center justify-center shrink-0 cursor-pointer hover:scale-105 transition-transform"
              >
                <AvatarArt
                  avatarId={student.avatarId}
                  customization={student.avatarCustomization}
                  size={40}
                />
                <span className="absolute -bottom-0.5 -left-0.5 w-5 h-5 rounded-full bg-amber-400 border border-white flex items-center justify-center shadow-xs">
                  <Palette className="w-3 h-3 text-slate-900" />
                </span>
              </button>
              <div>
                <p className="font-display text-base sm:text-lg font-extrabold leading-tight">
                  {student.name}
                </p>
                <p className="text-xs text-indigo-100">
                  {levelLabel} · {avatarLabel} ({student.pin})
                </p>
              </div>
            </div>

            {/* Right/Left Actions: Star Counter + Switch Student + Teacher Portal */}
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-indigo-900/35 border border-white/25 backdrop-blur-xs">
                <Star className="w-4 h-4 text-amber-300 fill-amber-300" />
                <span className="font-display text-base font-extrabold tabular-nums">
                  {student.stars}
                </span>
              </div>

              <button
                type="button"
                onClick={onOpenTeacherPortal}
                className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/20 hover:bg-white/30 text-xs font-bold backdrop-blur-xs transition-colors cursor-pointer whitespace-nowrap"
              >
                <Users className="w-3.5 h-3.5" />
                <span>لوحة المعلمة</span>
              </button>

              <button
                type="button"
                onClick={onLogout}
                title="تبديل الطالب"
                aria-label="تبديل الطالب"
                className="w-9 h-9 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Hero Centerpiece */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-5 pt-1">
            <div className="flex items-center gap-4">
              <SmilingStarMascot size={82} />
              <div className="space-y-1.5 text-right">
                <h1 className="font-display text-2xl sm:text-4xl font-extrabold drop-shadow-xs">
                  {heroMetaByTab[activeTab].title}
                </h1>
                <p className="text-sm text-indigo-50 font-medium">
                  {heroMetaByTab[activeTab].subtitle}
                </p>
              </div>
            </div>

            {activeTab === 'home' && (
              <div className="w-full sm:w-64 bg-indigo-950/25 backdrop-blur-xs rounded-2xl p-3.5 border border-white/20">
                <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                  <span>تقدم الأبجدية</span>
                  <span className="tabular-nums">{student.completedLetters.length} / 28</span>
                </div>
                <div className="h-2.5 bg-white/25 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-l from-amber-300 to-emerald-400 transition-all duration-300"
                    style={{ width: `${progressRatio}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </SkyHeaderBackdrop>

      {/* Main Content Sheet rising gently over Meadow */}
      <main className="relative z-20 -mt-8 flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6">
        <div className="bg-[#F6F8FF] rounded-[32px] border border-white shadow-lg p-5 sm:p-8 space-y-8">
          {/* TAB 1: HOME */}
          {activeTab === 'home' && (
            <>
              {/* Today's Missions */}
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-xl font-extrabold text-slate-900">
                    مهام اليوم
                  </h2>
                  <button
                    type="button"
                    onClick={onOpenTeacherPortal}
                    className="sm:hidden text-xs font-bold text-indigo-700 cursor-pointer"
                  >
                    لوحة المعلمة ←
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                  {/* Next Lesson Featured Card */}
                  <button
                    type="button"
                    onClick={() => jumpToLetterWriting(nextLetter.letter)}
                    className="lg:col-span-5 text-right bg-gradient-to-l from-[#ECE8FF] to-[#F6F4FF] hover:from-[#E5DFFF] border border-indigo-200/80 rounded-[26px] p-5 flex items-center justify-between gap-4 shadow-xs transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-16 h-16 rounded-2xl bg-white shadow-xs flex items-center justify-center font-display text-4xl font-extrabold text-indigo-700 shrink-0">
                        {nextLetter.letter}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-indigo-600">الدرس التالي</p>
                        <h3 className="font-display text-xl font-extrabold text-slate-900 mt-0.5">
                          حرف {nextLetter.name}
                        </h3>
                        <p className="text-xs text-slate-600 mt-1">
                          تعلّم نطق وكتابة {nextLetter.wordWithHarakat}
                        </p>
                      </div>
                    </div>

                    <div className="w-11 h-11 rounded-full bg-indigo-600 group-hover:bg-indigo-700 text-white flex items-center justify-center shrink-0 transition-colors">
                      <ChevronLeft className="w-5 h-5" />
                    </div>
                  </button>

                  {/* 3 Pastel Quick Tiles */}
                  <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <button
                      type="button"
                      onClick={() => switchTab('games')}
                      className="rounded-[24px] bg-[#F5EBFF] hover:bg-[#EFE0FF] border border-purple-200/70 p-4 text-right flex flex-col justify-between gap-3 transition-colors cursor-pointer"
                    >
                      <div className="w-11 h-11 rounded-2xl bg-white shadow-xs flex items-center justify-center text-purple-600">
                        <Gamepad2 className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="font-display text-base font-extrabold text-slate-900">
                          لعبة تفاعلية
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5">العب واكسب النجوم</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => switchTab('videos')}
                      className="rounded-[24px] bg-[#E3F5FF] hover:bg-[#D5EEFF] border border-sky-200/70 p-4 text-right flex flex-col justify-between gap-3 transition-colors cursor-pointer"
                    >
                      <div className="w-11 h-11 rounded-2xl bg-white shadow-xs flex items-center justify-center text-sky-600">
                        <Tv className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="font-display text-base font-extrabold text-slate-900">
                          فيديو تعليمي
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5">أناشيد وقصص الحروف</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => jumpToLetterWriting(nextLetter.letter)}
                      className="rounded-[24px] bg-[#FFF4E0] hover:bg-[#FFEBC7] border border-amber-200/70 p-4 text-right flex flex-col justify-between gap-3 transition-colors cursor-pointer"
                    >
                      <div className="w-11 h-11 rounded-2xl bg-white shadow-xs flex items-center justify-center text-amber-600">
                        <PenTool className="w-6 h-6" />
                      </div>
                      <div>
                        <p className="font-display text-base font-extrabold text-slate-900">
                          تعلّم الكتابة
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5">تتبّع الحرف على السطر</p>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Teacher Homework Section */}
                {teacherAssignNotice && (
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-bold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{teacherAssignNotice}</span>
                  </div>
                )}

                {assignments.length > 0 && (
                  <div className="bg-white rounded-[26px] border border-amber-200/90 p-5 space-y-3.5 shadow-xs">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                          <BookOpenCheck className="w-5 h-5" />
                        </div>
                        <div>
                          <h3 className="font-display text-lg font-extrabold text-slate-900">
                            واجبات المعلمة
                          </h3>
                          <p className="text-xs text-slate-500 tabular-nums">
                            أنجزت {completedAssignmentIds.length} من {assignments.length} واجبات
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {assignments.map((hw) => {
                        const isDone = completedAssignmentIds.includes(hw.id);
                        return (
                          <div
                            key={hw.id}
                            className={`rounded-2xl border p-4 flex items-center justify-between gap-3 ${
                              isDone
                                ? 'bg-emerald-50/70 border-emerald-200'
                                : 'bg-amber-50/40 border-amber-200/80'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 rounded-2xl bg-white border border-amber-200 flex items-center justify-center font-display text-2xl font-extrabold text-indigo-700 shrink-0">
                                {hw.targetLetter}
                              </div>
                              <div>
                                <p className="text-[11px] font-bold text-amber-800">
                                  واجب · +{hw.starReward} نجوم
                                </p>
                                <p className="font-display text-sm font-extrabold text-slate-900">
                                  {hw.title}
                                </p>
                                {hw.note && (
                                  <p className="text-xs text-slate-600 mt-0.5">{hw.note}</p>
                                )}
                              </div>
                            </div>

                            {isDone ? (
                              <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-900 text-xs font-bold shrink-0">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>تم الإنجاز</span>
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleOpenHomework(hw)}
                                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold cursor-pointer shrink-0"
                              >
                                ابدأ الواجب
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Teacher Dashboard Link Banner */}
                <button
                  type="button"
                  onClick={onOpenTeacherPortal}
                  className="w-full rounded-[24px] bg-white hover:bg-indigo-50/50 border border-indigo-100 p-4 px-5 flex items-center justify-between gap-4 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3.5 text-right">
                    <div className="w-11 h-11 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-display text-base font-extrabold text-slate-900">
                        لوحة المعلمة
                      </p>
                      <p className="text-xs text-slate-500">
                        تمت مزامنة نجومك وكتابة الحروف تلقائياً مع معلمتك
                      </p>
                    </div>
                  </div>
                  <ChevronLeft className="w-5 h-5 text-indigo-500 shrink-0" />
                </button>
              </section>

              {/* Full 28 Letters + Writing Studio */}
              <div ref={lettersSectionRef}>
                <LettersExplorer
                  completedLetters={student.completedLetters}
                  writtenLetters={student.writtenLetters}
                  homeworkLetters={homeworkLetters}
                  initialSelectedLetter={focusedLetter}
                  onCompleteLetter={onCompleteLetter}
                  onAssignLetterHomework={
                    onAssignHomework
                      ? async (letter) => {
                          const item = ARABIC_ALPHABET.find((a) => a.letter === letter);
                          await triggerQuickAssign({
                            type: 'letter',
                            targetLetter: letter,
                            title: item
                              ? `واجب حرف ${item.name} (${item.letter})`
                              : `واجب حرف (${letter})`,
                            starReward: 2,
                          });
                        }
                      : undefined
                  }
                />
              </div>
            </>
          )}

          {/* TAB 2: GAMES */}
          {activeTab === 'games' && (
            <div className="space-y-7">
              {/* Game Progress Strip */}
              <div className="bg-white rounded-[26px] border border-indigo-100 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0">
                    <Gamepad2 className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-slate-900">
                      تقدمك في الألعاب
                    </h2>
                    <p className="text-xs text-slate-500 tabular-nums">
                      أكملت {student.completedGameIds.length} من {games.length} ألعاب
                    </p>
                  </div>
                </div>
                <div className="w-full sm:w-72 h-3 bg-indigo-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${gameProgressRatio}%` }}
                  />
                </div>
              </div>

              {/* Suggested Games Grid */}
              <section className="space-y-4">
                <h3 className="font-display text-xl font-extrabold text-slate-900">
                  ألعاب مقترحة لك
                </h3>
                {games.length === 0 ? (
                  <div className="bg-white rounded-3xl border border-indigo-100 p-10 text-center text-slate-500">
                    لا توجد ألعاب مفعّلة حالياً من قِبل المعلمة.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {games.map((game, idx) => {
                      const theme = GAME_CARD_THEMES[idx % GAME_CARD_THEMES.length];
                      return (
                        <article
                          key={game.id}
                          className={`rounded-[26px] border p-5 flex flex-col justify-between gap-5 shadow-xs ${theme}`}
                        >
                          <div className="space-y-2.5 text-center">
                            <div className="w-16 h-16 rounded-2xl bg-white mx-auto shadow-xs flex items-center justify-center font-display text-2xl font-extrabold text-indigo-700">
                              أ ي
                            </div>
                            <h4 className="font-display text-lg font-extrabold text-slate-900">
                              {game.title}
                            </h4>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {game.subtitle}
                            </p>
                            <p className="text-[11px] font-bold text-indigo-700">
                              {game.letterRangeLabel} · +{game.starReward} نجوم
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => {
                              playTapChime();
                              setActiveGame(game);
                            }}
                            className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-display text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                          >
                            <span>العب الآن</span>
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Completed Games Strip */}
              <section className="space-y-3">
                <div className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-500" />
                  <h3 className="font-display text-lg font-extrabold text-slate-900">
                    الألعاب المكتملة
                  </h3>
                </div>
                {student.completedGameIds.length === 0 ? (
                  <p className="text-sm text-slate-500 bg-white rounded-2xl border border-indigo-100 p-5">
                    العب أي لعبة بالأعلى لتظهر هنا مع نجومها الذهبية!
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    {games
                      .filter((g) => student.completedGameIds.includes(g.id))
                      .map((g) => (
                        <div
                          key={g.id}
                          className="bg-white rounded-2xl border border-indigo-100 p-4 flex items-center justify-between gap-3"
                        >
                          <div>
                            <p className="font-display text-sm font-extrabold text-slate-900">
                              {g.title}
                            </p>
                            <div className="flex items-center gap-0.5 mt-1">
                              {[1, 2, 3].map((n) => (
                                <Star
                                  key={n}
                                  className="w-4 h-4 text-amber-400 fill-amber-400"
                                />
                              ))}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveGame(g)}
                            className="px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-bold hover:bg-indigo-100 cursor-pointer"
                          >
                            إعادة
                          </button>
                        </div>
                      ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {/* TAB 3: VIDEOS */}
          {activeTab === 'videos' && (
            <div className="space-y-6">
              {/* Segmented Filter Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="inline-flex items-center gap-1.5 p-1.5 bg-indigo-100/70 rounded-2xl">
                  {(['الكل', 'حروف', 'أناشيد', 'قصص'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setVideoFilter(cat)}
                      className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        videoFilter === cat
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'text-indigo-900 hover:bg-white/70'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
                <p className="text-xs text-slate-500">
                  اضغط على أي مقطع للمشاهدة وحصد نجمته
                </p>
              </div>

              {filteredVideos.length === 0 ? (
                <div className="bg-white rounded-3xl border border-indigo-100 p-10 text-center text-slate-500">
                  لا توجد مقاطع فيديو في هذا القسم حالياً.
                </div>
              ) : (
                <div className="space-y-5">
                  {/* Featured Hero Video Card */}
                  {featuredVideo && (
                    <article className="bg-white rounded-[28px] border border-indigo-100 overflow-hidden shadow-xs grid grid-cols-1 lg:grid-cols-12">
                      <div className="lg:col-span-6 relative h-56 sm:h-64 bg-indigo-50">
                        {!failedThumbIds[featuredVideo.id] ? (
                          <img
                            src={featuredVideo.thumbnailUrl}
                            alt={featuredVideo.title}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedThumbIds((prev) => ({
                                ...prev,
                                [featuredVideo.id]: true,
                              }))
                            }
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-indigo-100 to-sky-100">
                            <Tv className="w-12 h-12 text-indigo-500" />
                          </div>
                        )}
                      </div>

                      <div className="lg:col-span-6 p-6 flex flex-col justify-between gap-4">
                        <div className="space-y-2">
                          <p className="text-xs font-bold text-indigo-600">
                            {featuredVideo.category} · {featuredVideo.targetLetter} · +
                            {featuredVideo.starReward} نجمة
                          </p>
                          <h3 className="font-display text-2xl font-extrabold text-slate-900">
                            {featuredVideo.title}
                          </h3>
                          <p className="text-sm text-slate-600 leading-relaxed">
                            {featuredVideo.description}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => {
                            playTapChime();
                            setActiveVideo(featuredVideo);
                          }}
                          className="w-full sm:w-auto self-start px-6 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-display text-sm font-extrabold inline-flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Play className="w-4 h-4 fill-white" />
                          <span>
                            {student.watchedVideoIds.includes(featuredVideo.id)
                              ? 'إعادة المشاهدة'
                              : 'شاهد واحصد نجمة'}
                          </span>
                        </button>
                      </div>
                    </article>
                  )}

                  {/* Remaining Video Cards */}
                  {secondaryVideos.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                      {secondaryVideos.map((video) => {
                        const watched = student.watchedVideoIds.includes(video.id);
                        return (
                          <article
                            key={video.id}
                            className="bg-white rounded-[24px] border border-indigo-100 overflow-hidden flex flex-col justify-between shadow-xs"
                          >
                            <div className="h-40 bg-indigo-50 overflow-hidden">
                              {!failedThumbIds[video.id] ? (
                                <img
                                  src={video.thumbnailUrl}
                                  alt={video.title}
                                  referrerPolicy="no-referrer"
                                  onError={() =>
                                    setFailedThumbIds((prev) => ({
                                      ...prev,
                                      [video.id]: true,
                                    }))
                                  }
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-sky-100 to-indigo-100">
                                  <Tv className="w-10 h-10 text-indigo-600" />
                                </div>
                              )}
                            </div>

                            <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                              <div>
                                <p className="text-xs text-slate-500">
                                  {video.category} · {video.targetLetter} · +{video.starReward} نجمة
                                </p>
                                <h4 className="font-display text-base font-extrabold text-slate-900 mt-1">
                                  {video.title}
                                </h4>
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  playTapChime();
                                  setActiveVideo(video);
                                }}
                                className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-display text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                              >
                                <Play className="w-3.5 h-3.5 fill-white" />
                                <span>{watched ? 'تمت المشاهدة · إعادة' : 'مشاهدة المقطع'}</span>
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: ACHIEVEMENTS */}
          {activeTab === 'achievements' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Stars Summary Card */}
                <div className="bg-white rounded-[26px] border border-indigo-100 p-6 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center shrink-0">
                      <Star className="w-9 h-9 text-amber-400 fill-amber-400" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-500">نجومي</p>
                      <p className="font-display text-3xl font-extrabold text-slate-900 tabular-nums">
                        {student.stars}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        نجمة جمعتها في رحلتك بالرقم السري ({student.pin})
                      </p>
                    </div>
                  </div>
                </div>

                {/* Progress Ring Card */}
                <div className="bg-white rounded-[26px] border border-indigo-100 p-6 flex items-center gap-5">
                  <div className="relative w-20 h-20 shrink-0">
                    <svg viewBox="0 0 80 80" className="w-full h-full -rotate-90">
                      <circle
                        cx="40"
                        cy="40"
                        r="32"
                        fill="none"
                        stroke="#E0E7FF"
                        strokeWidth="8"
                      />
                      <circle
                        cx="40"
                        cy="40"
                        r="32"
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={2 * Math.PI * 32}
                        strokeDashoffset={
                          2 * Math.PI * 32 * (1 - student.completedLetters.length / 28)
                        }
                      />
                    </svg>
                    <div className="absolute inset-0 flex items-center justify-center font-display text-sm font-extrabold text-slate-900 tabular-nums">
                      {student.completedLetters.length}/28
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-500">تقدمي في التعلم</p>
                    <h3 className="font-display text-lg font-extrabold text-slate-900 mt-0.5">
                      حروف الهجاء والكتابة
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 tabular-nums">
                      نطق {student.completedLetters.length} حرفاً · كتابة{' '}
                      {student.writtenLetters.length} حرفاً
                    </p>
                  </div>
                </div>
              </div>

              {/* Badges Grid */}
              <div className="bg-white rounded-[28px] border border-indigo-100 p-6 space-y-4">
                <h3 className="font-display text-xl font-extrabold text-slate-900">
                  أوسمتي التشجيعية
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                  {BADGE_DEFINITIONS.map((badge) => {
                    const unlocked = student.badges.includes(badge.id);
                    return (
                      <div
                        key={badge.id}
                        className={`rounded-2xl border p-4 text-center space-y-2 ${
                          unlocked
                            ? 'bg-gradient-to-b from-amber-50 to-white border-amber-300'
                            : 'bg-slate-50 border-slate-200/70 opacity-60'
                        }`}
                      >
                        <div
                          className={`w-12 h-12 rounded-2xl mx-auto flex items-center justify-center ${
                            unlocked
                              ? 'bg-amber-400 text-slate-950 shadow-xs'
                              : 'bg-slate-200 text-slate-400'
                          }`}
                        >
                          <Award className="w-6 h-6" />
                        </div>
                        <p className="font-display text-xs sm:text-sm font-extrabold text-slate-900">
                          {badge.title}
                        </p>
                        <p className="text-[11px] text-slate-500 leading-snug">
                          {badge.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Floating Bottom Navigation Bar matching Reference UI */}
      <nav
        aria-label="التنقل الرئيسي"
        className="fixed bottom-3 left-0 right-0 z-40 px-4 pointer-events-none"
      >
        <div className="max-w-lg mx-auto bg-white/95 backdrop-blur-md rounded-full border border-indigo-100 shadow-xl p-1.5 grid grid-cols-4 gap-1 pointer-events-auto">
          {(
            [
              { id: 'home', label: 'الرئيسية', icon: Home },
              { id: 'games', label: 'الألعاب', icon: Gamepad2 },
              { id: 'videos', label: 'الفيديوهات', icon: Tv },
              { id: 'achievements', label: 'إنجازاتي', icon: Trophy },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                className={`flex flex-col items-center justify-center py-2 px-1 rounded-full transition-colors cursor-pointer min-h-[48px] ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-500 hover:text-indigo-700 hover:bg-indigo-50/70'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[11px] font-bold mt-0.5 whitespace-nowrap">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {activeGame && (
        <InteractiveGameModal
          game={activeGame}
          onClose={() => setActiveGame(null)}
          onFinishGame={onFinishGame}
        />
      )}

      {activeVideo && (
        <VideoPlayerModal
          video={activeVideo}
          alreadyWatched={student.watchedVideoIds.includes(activeVideo.id)}
          onClose={() => setActiveVideo(null)}
          onCompleteWatch={onCompleteVideo}
        />
      )}

      {showAvatarModal && draftCustom && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-[28px] border border-indigo-100 shadow-2xl max-w-lg w-full p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-extrabold text-slate-900">
                تخصيص وتلوين صورتك
              </h2>
              <button
                type="button"
                onClick={() => setShowAvatarModal(false)}
                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4 text-slate-600" />
              </button>
            </div>

            <AvatarCustomizer
              avatarId={student.avatarId}
              value={draftCustom}
              onChange={setDraftCustom}
            />

            <button
              type="button"
              disabled={savingAvatar}
              onClick={async () => {
                if (!onUpdateAvatarCustomization || !draftCustom) {
                  setShowAvatarModal(false);
                  return;
                }
                setSavingAvatar(true);
                try {
                  await onUpdateAvatarCustomization(draftCustom);
                  setShowAvatarModal(false);
                } finally {
                  setSavingAvatar(false);
                }
              }}
              className="w-full py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-display font-bold text-sm cursor-pointer"
            >
              {savingAvatar ? 'جاري الحفظ...' : 'حفظ الشكل الجديد'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
