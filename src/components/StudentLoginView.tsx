import { useState, type FormEvent } from 'react';
import { ArrowLeft, KeyRound, ShieldCheck, UserRound } from 'lucide-react';
import {
  AVATAR_OPTIONS,
  getDefaultCustomization,
  getDefaultShapeColor,
} from '../utils/arabicAlphabet';
import type { AvatarCustomization, AvatarId, StudentProfile } from '../types/curriculum';
import { AvatarArt } from './AvatarArt';
import { AvatarCustomizer } from './AvatarCustomizer';
import { SkyHeaderBackdrop, SmilingStarMascot } from './SkyHeaderBackdrop';
import { playTapChime } from '../utils/soundFx';

interface StudentLoginViewProps {
  onLoginSuccess: (token: string, student: StudentProfile) => void;
  onOpenTeacherPortal: () => void;
}

export function StudentLoginView({
  onLoginSuccess,
  onOpenTeacherPortal,
}: StudentLoginViewProps) {
  const [name, setName] = useState('');
  const [avatarId, setAvatarId] = useState<AvatarId>('star');
  const [avatarChosen, setAvatarChosen] = useState(false);
  const [customByAvatar, setCustomByAvatar] = useState<
    Partial<Record<AvatarId, AvatarCustomization>>
  >(() => ({
    girl: getDefaultCustomization('girl'),
    boy: getDefaultCustomization('boy'),
  }));
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const getCustomizationFor = (id: AvatarId): AvatarCustomization => {
    if (customByAvatar[id]) return customByAvatar[id]!;
    if (id === 'girl' || id === 'boy') return getDefaultCustomization(id);
    return { primaryColor: getDefaultShapeColor(id) };
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!pin.trim()) {
      setError('من فضلك أدخل الرقم السري الخاص بك.');
      return;
    }

    setLoading(true);
    try {
      const selectedCustomization = getCustomizationFor(avatarId);
      const res = await fetch('/api/student/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          avatarId: avatarChosen ? avatarId : undefined,
          avatarCustomization: avatarChosen ? selectedCustomization : undefined,
          pin: pin.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'تعذر تسجيل الدخول، حاول مجدداً.');
        return;
      }
      playTapChime();
      onLoginSuccess(data.token, data.student);
    } catch {
      setError('حدث خطأ في الاتصال، يرجى المحاولة مرة أخرى.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#EFF4FF] flex flex-col">
      <SkyHeaderBackdrop>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-14">
          <div className="flex items-center justify-between gap-4 mb-6">
            <span className="font-display text-xl sm:text-2xl font-extrabold whitespace-nowrap">
              براعم المستقبل
            </span>
            <button
              type="button"
              onClick={onOpenTeacherPortal}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-xs text-xs sm:text-sm font-bold text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>لوحة المعلمة</span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-5">
            <SmilingStarMascot size={88} />
            <div className="text-center sm:text-right space-y-1.5">
              <p className="text-xs font-bold text-indigo-100">
                روضة اللغة العربية · ٢٨ حرفاً (أ إلى ي)
              </p>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold leading-snug">
                أهلاً بك في مغامرة الحروف!
              </h1>
              <p className="text-sm text-indigo-50 max-w-xl">
                اكتب اسمك، اختر صورتك الرمزية، ثم أدخل رقمك السري لتتعلم نطق وكتابة الحروف وتجمع النجوم.
              </p>
            </div>
          </div>
        </div>
      </SkyHeaderBackdrop>

      <main className="relative z-20 -mt-8 flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 pb-10">
        <div className="bg-white rounded-[32px] border border-indigo-100 shadow-lg p-6 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-7">
            {/* 1. What is your name? */}
            <div>
              <label
                htmlFor="student-name-input"
                className="flex items-center gap-2 font-display text-lg font-extrabold text-slate-900 mb-2.5"
              >
                <UserRound className="w-5 h-5 text-indigo-600" />
                <span>١. ما هو اسمك؟</span>
              </label>
              <input
                id="student-name-input"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError(null);
                }}
                placeholder="اكتب اسمك الجميل هنا (مثال: سلمى أو عمر)"
                maxLength={40}
                className="w-full px-4 py-3.5 rounded-2xl border-2 border-indigo-100 bg-[#F8FAFF] text-slate-900 text-base font-medium placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
              />
            </div>

            {/* 2. Choose Avatar */}
            <div>
              <p className="font-display text-lg font-extrabold text-slate-900 mb-3">
                ٢. اختر صورتك الرمزية
              </p>
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
                {AVATAR_OPTIONS.map((option) => {
                  const selected = avatarId === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => {
                        playTapChime();
                        setAvatarId(option.id);
                        setAvatarChosen(true);
                      }}
                      className={`flex flex-col items-center justify-center p-2.5 rounded-2xl border-2 transition-all cursor-pointer min-h-[92px] ${
                        selected
                          ? `${option.bgTint} border-indigo-600 ring-2 ${option.ringColor} scale-[1.03] shadow-sm`
                          : 'bg-[#F8FAFF] border-indigo-100 hover:border-indigo-300 hover:bg-white'
                      }`}
                    >
                      <AvatarArt
                        avatarId={option.id}
                        customization={getCustomizationFor(option.id)}
                        size={48}
                      />
                      <span
                        className={`mt-1.5 text-xs font-bold whitespace-nowrap ${
                          selected ? 'text-slate-900' : 'text-slate-600'
                        }`}
                      >
                        {option.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-4">
                <AvatarCustomizer
                  avatarId={avatarId}
                  value={getCustomizationFor(avatarId)}
                  onChange={(next) => {
                    setAvatarChosen(true);
                    setCustomByAvatar((prev) => ({ ...prev, [avatarId]: next }));
                  }}
                />
              </div>
            </div>

            {/* 3. What is your PIN? */}
            <div>
              <div className="flex items-center justify-between gap-4 mb-2.5">
                <label
                  htmlFor="student-pin-input"
                  className="flex items-center gap-2 font-display text-lg font-extrabold text-slate-900"
                >
                  <KeyRound className="w-5 h-5 text-amber-500" />
                  <span>٣. ما هو الرقم السري؟</span>
                </label>
                <span className="text-xs text-slate-500">
                  اطلب رقمك السري من معلمتك
                </span>
              </div>

              <div>
                <input
                  id="student-pin-input"
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  value={pin}
                  onChange={(e) => {
                    const digitsOnly = e.target.value.replace(/[^0-9]/g, '').slice(0, 4);
                    setPin(digitsOnly);
                    setError(null);
                  }}
                  placeholder="أدخل الرقم السري"
                  className="w-full px-4 py-4 rounded-2xl border-2 border-indigo-100 bg-amber-50/40 text-center font-display text-2xl font-extrabold tracking-widest text-slate-900 tabular-nums focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors"
                />
                <p className="mt-2 text-xs text-slate-500 leading-relaxed">
                  يُحفظ اسمك وصورتك ونجومك وإنجازاتك بشكل مستقل لكل رقم سري.
                </p>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-bold"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-display text-lg font-extrabold flex items-center justify-center gap-3 shadow-sm transition-colors cursor-pointer"
            >
              <span>{loading ? 'جاري فتح مغامرتك...' : 'ابدأ مغامرة التعلم الآن'}</span>
              <ArrowLeft className="w-5 h-5" />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}
