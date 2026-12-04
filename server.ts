import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express, { type Request, type Response, type NextFunction } from 'express';
import type {
  AssignmentType,
  AvatarAccessoryId,
  AvatarCustomization,
  AvatarId,
  GameConfig,
  HairStyleId,
  HomeworkAssignment,
  StudentProfile,
  VideoCategory,
  VideoItem,
} from './src/types/curriculum.ts';

dotenv.config();

const PORT = 3000;
const APPROVED_PINS = ['510', '043', '129', '145', '691', '354', '10', '759'];
const VALID_AVATARS: AvatarId[] = [
  'star',
  'lion',
  'rabbit',
  'butterfly',
  'cat',
  'bird',
  'flower',
  'car',
  'ball',
  'gamepad',
  'girl',
  'boy',
];
const ARABIC_28_LETTERS = [
  'أ', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص',
  'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'م', 'ن', 'هـ', 'و', 'ي',
];

const VALID_HAIR_STYLES: HairStyleId[] = [
  'pigtails', 'long', 'bob', 'hijab', 'short', 'curly', 'spiky', 'cap',
];
const VALID_HAIR_COLORS = ['#291709', '#6D3B1A', '#C68642', '#581C87', '#9F1239'];
const VALID_OUTFIT_COLORS = ['#EC4899', '#2563EB', '#10B981', '#8B5CF6', '#F59E0B', '#EF4444'];
const VALID_SKIN_TONES = ['#FDE2C8', '#FDBA74', '#D9915B', '#9A5B32'];
const VALID_ACCESSORIES: AvatarAccessoryId[] = ['none', 'bow', 'glasses', 'crown'];
const VALID_SHAPE_COLORS = [
  '#FBBF24', '#F97316', '#EF4444', '#FB7185', '#8B5CF6',
  '#0EA5E9', '#2563EB', '#10B981', '#312E81', '#F8FAFC',
];

function getDefaultShapeColor(avatarId: AvatarId): string {
  switch (avatarId) {
    case 'star': return '#FBBF24';
    case 'lion': return '#F97316';
    case 'rabbit': return '#F8FAFC';
    case 'butterfly': return '#FB7185';
    case 'cat': return '#FBBF24';
    case 'bird': return '#0EA5E9';
    case 'flower': return '#FB7185';
    case 'car': return '#EF4444';
    case 'gamepad': return '#312E81';
    default: return '#2563EB';
  }
}

function sanitizeAvatarCustomization(
  raw: unknown,
  avatarId: AvatarId
): AvatarCustomization {
  if (avatarId !== 'girl' && avatarId !== 'boy') {
    const fallbackColor = getDefaultShapeColor(avatarId);
    const color =
      raw && typeof raw === 'object'
        ? String((raw as Record<string, unknown>).primaryColor ?? '')
        : '';
    return {
      primaryColor: VALID_SHAPE_COLORS.includes(color) ? color : fallbackColor,
    };
  }
  const fallback: AvatarCustomization =
    avatarId === 'girl'
      ? {
          hairStyle: 'pigtails',
          hairColor: '#581C87',
          outfitColor: '#EC4899',
          skinTone: '#FDBA74',
          accessory: 'bow',
        }
      : {
          hairStyle: 'short',
          hairColor: '#291709',
          outfitColor: '#2563EB',
          skinTone: '#FDBA74',
          accessory: 'none',
        };
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Record<string, unknown>;
  return {
    hairStyle: VALID_HAIR_STYLES.includes(obj.hairStyle as HairStyleId)
      ? (obj.hairStyle as HairStyleId)
      : fallback.hairStyle,
    hairColor: VALID_HAIR_COLORS.includes(String(obj.hairColor))
      ? String(obj.hairColor)
      : fallback.hairColor,
    outfitColor: VALID_OUTFIT_COLORS.includes(String(obj.outfitColor))
      ? String(obj.outfitColor)
      : fallback.outfitColor,
    skinTone: VALID_SKIN_TONES.includes(String(obj.skinTone))
      ? String(obj.skinTone)
      : fallback.skinTone,
    accessory: VALID_ACCESSORIES.includes(obj.accessory as AvatarAccessoryId)
      ? (obj.accessory as AvatarAccessoryId)
      : fallback.accessory,
  };
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');

interface StoreData {
  teacherPasscodeHash: string | null;
  teacherPasscodeSalt: string | null;
  students: Record<string, StudentProfile>;
  games: GameConfig[];
  videos: VideoItem[];
  assignments: HomeworkAssignment[];
}

function createInitialStudents(): Record<string, StudentProfile> {
  const map: Record<string, StudentProfile> = {};
  for (const pin of APPROVED_PINS) {
    map[pin] = {
      pin,
      pinUsed: false,
      name: '',
      avatarId: 'star',
      stars: 0,
      completedLetters: [],
      writtenLetters: [],
      watchedVideoIds: [],
      completedGameIds: [],
      completedAssignmentIds: [],
      badges: [],
      gameHistory: [],
      lastActiveAt: null,
    };
  }
  return map;
}

function createInitialGames(): GameConfig[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'game-letter-catch',
      title: 'صيد الحروف المرحة',
      subtitle: 'استمع إلى الحرف واختر البطاقة الصحيحة من حديقة الحروف',
      mode: 'letter-catch',
      starReward: 2,
      enabled: true,
      isCustom: false,
      letterRangeLabel: 'من أ إلى ي (٢٨ حرفاً)',
      createdAt: now,
    },
    {
      id: 'game-word-picture',
      title: 'كلمة وصورة',
      subtitle: 'طابق كل حرف هجائي مع كلمته وصورته المناسبة',
      mode: 'word-picture',
      starReward: 2,
      enabled: true,
      isCustom: false,
      letterRangeLabel: 'من أ إلى ي (٢٨ حرفاً)',
      createdAt: now,
    },
    {
      id: 'game-letter-order',
      title: 'قطار الحروف الهجائية',
      subtitle: 'رتّب عربات الحروف بالترتيب الهجائي الصحيح من الألف إلى الياء',
      mode: 'letter-order',
      starReward: 3,
      enabled: true,
      isCustom: false,
      letterRangeLabel: 'تسلسل كامل (٢٨ حرفاً)',
      createdAt: now,
    },
    {
      id: 'game-letter-sound',
      title: 'أذن المستكشف الصغير',
      subtitle: 'اسمع نطق الحرف بالصوت ثم اضغط على الفقاعة المطابقة',
      mode: 'letter-sound',
      starReward: 2,
      enabled: true,
      isCustom: false,
      letterRangeLabel: 'نطق جميع الحروف (٢٨ حرفاً)',
      createdAt: now,
    },
  ];
}

function createInitialVideos(): VideoItem[] {
  const now = new Date().toISOString();
  const thumbs = {
    letters: '/src/assets/images/video_letters_adventure_1796322119067.jpg',
    nasheed: '/src/assets/images/video_nasheed_meadow_1796322117380.jpg',
    story: '/src/assets/images/video_story_oasis_1796322119423.jpg',
  };

  const curated: Array<{
    ytId: string;
    title: string;
    description: string;
    category: VideoCategory;
    targetLetter: string;
    url: string;
    thumb: string;
  }> = [
    {
      ytId: 'Sv8JLqlfCAI',
      title: 'حرف الألف — مدينة الحروف السحرية',
      description: 'تعلم حروف الهجاء في مدينة الحروف السحرية مع حرف الألف (تعلم مع آدم).',
      category: 'حروف',
      targetLetter: 'أ',
      url: 'https://youtu.be/Sv8JLqlfCAI?si=VXsHYkYk4S7XAmI_',
      thumb: thumbs.letters,
    },
    {
      ytId: '82MntXcdHuw',
      title: 'كتابة الحروف الهجائية من الألف إلى الياء',
      description: 'تعليم طريقة كتابة الحروف الهجائية كاملة من الألف إلى الياء للأطفال (تعلم مع نور).',
      category: 'حروف',
      targetLetter: 'أ - ي',
      url: 'https://youtu.be/82MntXcdHuw?si=Kgk5NMZGvrFo-_0Q',
      thumb: thumbs.letters,
    },
    {
      ytId: 'OQs8g1DN55o',
      title: 'أغنية الحروف الأبجدية العربية للأطفال',
      description: 'أنشودة حروف الهجاء التعليمية للأطفال بأسلوب ممتع بدون موسيقى (تعلم مع زكريا).',
      category: 'أناشيد',
      targetLetter: 'أ - ي',
      url: 'https://youtu.be/OQs8g1DN55o?si=jkV8QTC6K7gdSove',
      thumb: thumbs.nasheed,
    },
    {
      ytId: 'R4Gwpo_Nmbw',
      title: 'روضة عدنان — أناشيد الحروف العربية',
      description: 'أناشيد الروضة لتعليم الحروف العربية للأطفال بطريقة مرحة ومحببة.',
      category: 'أناشيد',
      targetLetter: 'أ - ي',
      url: 'https://youtu.be/R4Gwpo_Nmbw?si=imwVcq6bFOShAnCj',
      thumb: thumbs.nasheed,
    },
    {
      ytId: 'XwtJJCSP2jI',
      title: 'كارتون سراج — حرف التاء',
      description: 'مغامرة كارتونية شيقة لتعلم حرف التاء وكلماته الجميلة.',
      category: 'قصص',
      targetLetter: 'ت',
      url: 'https://youtu.be/XwtJJCSP2jI?si=CnCRluKU4Whr6EEf',
      thumb: thumbs.story,
    },
    {
      ytId: 'yZ9_F1hMFqI',
      title: 'كارتون سراج — حرف الحاء',
      description: 'الحلقة السادسة من كارتون سراج لتعلم حرف الحاء بأسلوب قصصي.',
      category: 'قصص',
      targetLetter: 'ح',
      url: 'https://youtu.be/yZ9_F1hMFqI?si=ADL6bIMe9Ei1BuRs',
      thumb: thumbs.story,
    },
    {
      ytId: 'WtdiENxmxPM',
      title: 'كارتون سراج — حرف الذال',
      description: 'الحلقة التاسعة من كارتون سراج لاستكشاف حرف الذال.',
      category: 'قصص',
      targetLetter: 'ذ',
      url: 'https://youtu.be/WtdiENxmxPM?si=bjdaMaQLsgcsRpx1',
      thumb: thumbs.story,
    },
    {
      ytId: 'U5pjhJj5WTk',
      title: 'كارتون سراج — حرف الراء',
      description: 'الحلقة العاشرة من كارتون سراج لتعلم نطق وكلمات حرف الراء.',
      category: 'قصص',
      targetLetter: 'ر',
      url: 'https://youtu.be/U5pjhJj5WTk?si=xnuhO94n-1Q0FvV0',
      thumb: thumbs.story,
    },
    {
      ytId: 'TkIuo9eA6fw',
      title: 'كارتون سراج — حرف السين',
      description: 'الحلقة الثانية عشر من كارتون سراج لتعلم حرف السين.',
      category: 'قصص',
      targetLetter: 'س',
      url: 'https://youtu.be/TkIuo9eA6fw?si=6qwWgOigpcKoQz40',
      thumb: thumbs.story,
    },
    {
      ytId: 'ZPYoyNiH0nI',
      title: 'كارتون سراج — حرف الشين',
      description: 'الحلقة الثالثة عشر من كارتون سراج لتعلم حرف الشين.',
      category: 'قصص',
      targetLetter: 'ش',
      url: 'https://youtu.be/ZPYoyNiH0nI?si=pNXmFG08VtIlwbs7',
      thumb: thumbs.story,
    },
    {
      ytId: 'udbsfwEfUrc',
      title: 'كارتون سراج — حرف الصاد',
      description: 'الحلقة الرابعة عشر من كارتون سراج لتعلم حرف الصاد.',
      category: 'قصص',
      targetLetter: 'ص',
      url: 'https://youtu.be/udbsfwEfUrc?si=7xYb8ApJCpvXZFxp',
      thumb: thumbs.story,
    },
  ];

  return curated.map((item) => ({
    id: `yt-${item.ytId}`,
    title: item.title,
    description: item.description,
    category: item.category,
    targetLetter: item.targetLetter,
    durationLabel: 'مقطع فيديو',
    durationSeconds: 10,
    starReward: 1,
    thumbnailUrl: item.thumb,
    videoUrl: item.url,
    scenes: [
      {
        caption: item.description,
        highlightLetter: item.targetLetter,
        highlightWord: item.title,
        durationSec: 10,
      },
    ],
    enabled: true,
    createdAt: now,
  }));
}

function loadStore(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const initialVideos = createInitialVideos();
  if (fs.existsSync(STORE_PATH)) {
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoreData>;
      const students = createInitialStudents();
      if (parsed.students) {
        for (const pin of APPROVED_PINS) {
          if (parsed.students[pin]) {
            students[pin] = {
              ...students[pin],
              ...parsed.students[pin],
              pinUsed: typeof parsed.students[pin]?.pinUsed === 'boolean'
                ? parsed.students[pin]!.pinUsed
                : Boolean(parsed.students[pin]?.name),
              writtenLetters: Array.isArray(parsed.students[pin]?.writtenLetters)
                ? parsed.students[pin]!.writtenLetters
                : [],
              completedAssignmentIds: Array.isArray(parsed.students[pin]?.completedAssignmentIds)
                ? parsed.students[pin]!.completedAssignmentIds
                : [],
              pin,
            };
          }
        }
      }

      const existingVideos = Array.isArray(parsed.videos) ? parsed.videos : [];
      const legacyPlaceholderIds = new Set([
        'vid-alif-to-ya-intro',
        'vid-nasheed-meadow',
        'vid-story-oasis',
      ]);
      const customOrKeptVideos = existingVideos.filter(
        (v) => !legacyPlaceholderIds.has(v.id)
      );
      const existingIds = new Set(customOrKeptVideos.map((v) => v.id));
      const missingCurated = initialVideos.filter((v) => !existingIds.has(v.id));
      const mergedVideos = [...customOrKeptVideos, ...missingCurated];

      return {
        teacherPasscodeHash: parsed.teacherPasscodeHash ?? null,
        teacherPasscodeSalt: parsed.teacherPasscodeSalt ?? null,
        students,
        games: Array.isArray(parsed.games) && parsed.games.length > 0 ? parsed.games : createInitialGames(),
        videos: mergedVideos.length > 0 ? mergedVideos : initialVideos,
        assignments: Array.isArray(parsed.assignments) ? parsed.assignments : [],
      };
    } catch {
      // Fallback to fresh store if file is unreadable
    }
  }
  const fresh: StoreData = {
    teacherPasscodeHash: null,
    teacherPasscodeSalt: null,
    students: createInitialStudents(),
    games: createInitialGames(),
    videos: createInitialVideos(),
    assignments: [],
  };
  saveStore(fresh);
  return fresh;
}

function saveStore(data: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

const store: StoreData = loadStore();

// In-memory session stores (Bearer tokens held in client React state)
interface StudentSession {
  pin: string;
  createdAt: number;
}
const studentSessions = new Map<string, StudentSession>();
const teacherSessions = new Set<string>();

// SSE Clients for real-time Teacher <-> Student synchronization
const sseClients = new Set<Response>();

function broadcastSyncEvent(eventType: string, detail?: Record<string, unknown>): void {
  const payload = JSON.stringify({
    type: eventType,
    timestamp: Date.now(),
    ...(detail ?? {}),
  });
  for (const client of sseClients) {
    try {
      client.write(`event: sync\ndata: ${payload}\n\n`);
    } catch {
      sseClients.delete(client);
    }
  }
}

function computeBadges(student: StudentProfile): string[] {
  const earned = new Set<string>(student.badges);
  if (student.stars >= 1) earned.add('first-star');
  if (student.stars >= 10) earned.add('star-collector');
  if (student.stars >= 25) earned.add('golden-sprout');
  if (student.completedLetters.length >= 7) earned.add('letter-explorer');
  if (student.completedLetters.length >= 14) earned.add('half-alphabet');
  if (student.completedLetters.length >= 28) earned.add('alphabet-master');
  if (student.watchedVideoIds.length >= 2) earned.add('curious-listener');
  if (student.completedGameIds.length >= 3) earned.add('game-champion');
  return Array.from(earned);
}

function hashPasscode(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

function verifyPasscode(passcode: string, salt: string, expectedHash: string): boolean {
  const actualBuf = Buffer.from(hashPasscode(passcode, salt), 'hex');
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token.length > 0 ? token : null;
}

function requireStudentAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token) {
    res.status(401).json({ error: 'يرجى تسجيل الدخول برقمك السري أولاً.' });
    return;
  }
  const session = studentSessions.get(token);
  if (!session || !store.students[session.pin]) {
    res.status(401).json({ error: 'انتهت الجلسة، يرجى إدخال الرقم السري مجدداً.' });
    return;
  }
  (req as Request & { studentPin: string }).studentPin = session.pin;
  next();
}

function requireTeacherAuth(req: Request, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  if (!token || !teacherSessions.has(token)) {
    res.status(401).json({ error: 'يتطلب صلاحية دخول المعلمة.' });
    return;
  }
  next();
}

function isValidSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '[::1]' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  // SSE stream for live synchronization between Student App and Teacher Dashboard
  app.get('/api/stream', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);
    sseClients.add(res);

    const keepAlive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        clearInterval(keepAlive);
        sseClients.delete(res);
      }
    }, 25000);

    req.on('close', () => {
      clearInterval(keepAlive);
      sseClients.delete(res);
    });
  });

  // Public curriculum & enabled games/videos (no student PII or PINs exposed)
  app.get('/api/public/content', (_req, res) => {
    res.json({
      games: store.games.filter((g) => g.enabled),
      videos: store.videos.filter((v) => v.enabled),
      assignments: store.assignments,
      approvedPinsCount: APPROVED_PINS.length,
    });
  });

  // Student login using one of the 8 approved PINs with independent per-PIN persistence
  app.post('/api/student/login', (req, res) => {
    const rawName = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
    const rawAvatar = typeof req.body?.avatarId === 'string' ? req.body.avatarId : '';
    const rawPin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';

    if (!APPROVED_PINS.includes(rawPin)) {
      res.status(401).json({
        error: 'الرقم السري غير معتمد. تأكد من إدخال أحد الأرقام السرية الثمانية الخاصة بالصف.',
      });
      return;
    }

    const existing = store.students[rawPin];
    const resolvedName = rawName.slice(0, 40) || existing.name;
    if (!resolvedName) {
      res.status(400).json({
        error: 'من فضلك اكتب اسمك الجميل في خانة "ما هو اسمك؟" لنرحب بك!',
      });
      return;
    }

    const resolvedAvatar: AvatarId = VALID_AVATARS.includes(rawAvatar as AvatarId)
      ? (rawAvatar as AvatarId)
      : existing.avatarId || 'star';

    existing.name = resolvedName;
    existing.avatarId = resolvedAvatar;
    if (req.body?.avatarCustomization || !existing.avatarCustomization) {
      existing.avatarCustomization = sanitizeAvatarCustomization(
        req.body?.avatarCustomization,
        resolvedAvatar
      );
    }
    existing.pinUsed = true;
    existing.lastActiveAt = new Date().toISOString();
    existing.badges = computeBadges(existing);
    saveStore(store);

    const token = crypto.randomBytes(32).toString('hex');
    studentSessions.set(token, { pin: rawPin, createdAt: Date.now() });

    broadcastSyncEvent('student:login', { pin: rawPin });

    res.json({
      token,
      student: existing,
    });
  });

  app.post('/api/student/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) {
      studentSessions.delete(token);
    }
    res.json({ ok: true });
  });

  app.get('/api/student/me', requireStudentAuth, (req, res) => {
    const pin = (req as Request & { studentPin: string }).studentPin;
    res.json({
      student: store.students[pin],
      games: store.games.filter((g) => g.enabled),
      videos: store.videos.filter((v) => v.enabled),
      assignments: store.assignments,
    });
  });

  app.post('/api/student/profile', requireStudentAuth, (req, res) => {
    const pin = (req as Request & { studentPin: string }).studentPin;
    const student = store.students[pin];
    const name = typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 40) : '';
    const avatarId = typeof req.body?.avatarId === 'string' ? req.body.avatarId : '';

    if (name) student.name = name;
    if (VALID_AVATARS.includes(avatarId as AvatarId)) {
      student.avatarId = avatarId as AvatarId;
    }
    if (req.body?.avatarCustomization) {
      student.avatarCustomization = sanitizeAvatarCustomization(
        req.body.avatarCustomization,
        student.avatarId
      );
    }
    student.lastActiveAt = new Date().toISOString();
    saveStore(store);
    broadcastSyncEvent('student:updated', { pin });
    res.json({ student });
  });

  // Mark an Arabic letter practiced (and/or written) & award a star on first completion
  app.post('/api/student/progress/letter', requireStudentAuth, (req, res) => {
    const pin = (req as Request & { studentPin: string }).studentPin;
    const student = store.students[pin];
    const letter = typeof req.body?.letter === 'string' ? req.body.letter.trim() : '';
    const practicedWriting = Boolean(req.body?.practicedWriting);

    if (!ARABIC_28_LETTERS.includes(letter)) {
      res.status(400).json({ error: 'الحرف المحدد غير صالح.' });
      return;
    }

    let starsAdded = 0;
    if (!student.completedLetters.includes(letter)) {
      student.completedLetters.push(letter);
      student.stars += 1;
      starsAdded += 1;
    }
    if (practicedWriting && !student.writtenLetters.includes(letter)) {
      student.writtenLetters.push(letter);
      student.stars += 1;
      starsAdded += 1;
    }

    // Auto-complete matching letter homework assignments
    for (const hw of store.assignments) {
      if (
        hw.type === 'letter' &&
        hw.targetLetter === letter &&
        !student.completedAssignmentIds.includes(hw.id)
      ) {
        student.completedAssignmentIds.push(hw.id);
        student.stars += hw.starReward;
        starsAdded += hw.starReward;
      }
    }

    student.lastActiveAt = new Date().toISOString();
    student.badges = computeBadges(student);
    saveStore(store);
    broadcastSyncEvent('student:progress', { pin });

    res.json({ student, starsAdded });
  });

  // Record game completion and award stars
  app.post('/api/student/progress/game', requireStudentAuth, (req, res) => {
    const pin = (req as Request & { studentPin: string }).studentPin;
    const student = store.students[pin];
    const gameId = typeof req.body?.gameId === 'string' ? req.body.gameId.trim() : '';
    const score = typeof req.body?.score === 'number' ? Math.max(0, Math.min(100, Math.round(req.body.score))) : 0;
    const practicedLetters: string[] = Array.isArray(req.body?.practicedLetters)
      ? req.body.practicedLetters.filter((l: unknown): l is string => typeof l === 'string' && ARABIC_28_LETTERS.includes(l))
      : [];

    const game = store.games.find((g) => g.id === gameId && g.enabled);
    if (!game) {
      res.status(404).json({ error: 'اللعبة غير موجودة أو غير مفعّلة حالياً.' });
      return;
    }

    let starsEarned = score >= 50 ? game.starReward : 1;
    student.stars += starsEarned;
    if (!student.completedGameIds.includes(game.id)) {
      student.completedGameIds.push(game.id);
    }
    for (const letter of practicedLetters) {
      if (!student.completedLetters.includes(letter)) {
        student.completedLetters.push(letter);
      }
    }

    // Auto-complete matching game homework assignments
    for (const hw of store.assignments) {
      if (
        hw.type === 'game' &&
        hw.refId === game.id &&
        !student.completedAssignmentIds.includes(hw.id)
      ) {
        student.completedAssignmentIds.push(hw.id);
        student.stars += hw.starReward;
        starsEarned += hw.starReward;
      }
    }

    student.gameHistory.unshift({
      gameId: game.id,
      title: game.title,
      score,
      starsEarned,
      playedAt: new Date().toISOString(),
    });
    student.gameHistory = student.gameHistory.slice(0, 20);
    student.lastActiveAt = new Date().toISOString();
    student.badges = computeBadges(student);
    saveStore(store);
    broadcastSyncEvent('student:progress', { pin });

    res.json({ student, starsEarned });
  });

  // Record video watch completion and award star
  app.post('/api/student/progress/video', requireStudentAuth, (req, res) => {
    const pin = (req as Request & { studentPin: string }).studentPin;
    const student = store.students[pin];
    const videoId = typeof req.body?.videoId === 'string' ? req.body.videoId.trim() : '';

    const video = store.videos.find((v) => v.id === videoId && v.enabled);
    if (!video) {
      res.status(404).json({ error: 'الفيديو غير موجود.' });
      return;
    }

    let starsEarned = 0;
    if (!student.watchedVideoIds.includes(video.id)) {
      student.watchedVideoIds.push(video.id);
      starsEarned = video.starReward;
      student.stars += starsEarned;
    }

    // Auto-complete matching video homework assignments
    for (const hw of store.assignments) {
      if (
        hw.type === 'video' &&
        hw.refId === video.id &&
        !student.completedAssignmentIds.includes(hw.id)
      ) {
        student.completedAssignmentIds.push(hw.id);
        student.stars += hw.starReward;
        starsEarned += hw.starReward;
      }
    }

    student.lastActiveAt = new Date().toISOString();
    student.badges = computeBadges(student);
    saveStore(store);
    broadcastSyncEvent('student:progress', { pin });

    res.json({ student, starsEarned, alreadyWatched: starsEarned === 0 });
  });

  // Teacher auth status (indicates whether env passcode or first-run claimed hash exists)
  app.get('/api/teacher/auth-status', (_req, res) => {
    const envPass = process.env.TEACHER_PASSCODE?.trim();
    const configured = Boolean(envPass || (store.teacherPasscodeHash && store.teacherPasscodeSalt));
    res.json({ configured });
  });

  // First-run teacher passcode claim (only when env TEACHER_PASSCODE is unset and no hash claimed yet)
  app.post('/api/teacher/setup', (req, res) => {
    const envPass = process.env.TEACHER_PASSCODE?.trim();
    if (envPass || (store.teacherPasscodeHash && store.teacherPasscodeSalt)) {
      res.status(409).json({ error: 'تم إعداد رمز المعلمة مسبقاً.' });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 4 || passcode.length > 40) {
      res.status(400).json({ error: 'يرجى اختيار رمز للمعلمة مكون من 4 أحرف أو أرقام على الأقل.' });
      return;
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = hashPasscode(passcode, salt);
    store.teacherPasscodeSalt = salt;
    store.teacherPasscodeHash = hash;
    saveStore(store);

    const token = crypto.randomBytes(32).toString('hex');
    teacherSessions.add(token);
    res.json({ token });
  });

  app.post('/api/teacher/login', (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    const envPass = process.env.TEACHER_PASSCODE?.trim();

    let valid = false;
    if (envPass) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(envPass);
      valid = a.length === b.length && crypto.timingSafeEqual(a, b);
    } else if (store.teacherPasscodeHash && store.teacherPasscodeSalt) {
      valid = verifyPasscode(passcode, store.teacherPasscodeSalt, store.teacherPasscodeHash);
    } else {
      res.status(400).json({ error: 'يرجى إعداد رمز المعلمة أولاً.' });
      return;
    }

    if (!valid) {
      res.status(401).json({ error: 'رمز المعلمة غير صحيح.' });
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    teacherSessions.add(token);
    res.json({ token });
  });

  // Teacher dashboard state
  app.get('/api/teacher/state', requireTeacherAuth, (_req, res) => {
    const orderedStudents = APPROVED_PINS.map((pin) => store.students[pin]);
    res.json({
      students: orderedStudents,
      games: store.games,
      videos: store.videos,
      assignments: store.assignments,
      approvedPins: APPROVED_PINS,
    });
  });

  // Teacher awards or adjusts stars for a student PIN
  app.post('/api/teacher/students/:pin/stars', requireTeacherAuth, (req, res) => {
    const pin = req.params.pin;
    if (!APPROVED_PINS.includes(pin)) {
      res.status(404).json({ error: 'الرقم السري غير موجود.' });
      return;
    }
    const delta = typeof req.body?.delta === 'number' ? Math.round(req.body.delta) : 0;
    const badgeId = typeof req.body?.badgeId === 'string' ? req.body.badgeId.trim() : '';
    const student = store.students[pin];

    if (delta !== 0) {
      student.stars = Math.max(0, student.stars + delta);
    }
    if (badgeId && !student.badges.includes(badgeId)) {
      student.badges.push(badgeId);
    }
    student.badges = computeBadges(student);
    saveStore(store);
    broadcastSyncEvent('teacher:student-updated', { pin });
    res.json({ student });
  });

  // Teacher unlocks a used PIN to allow one more login while keeping progress
  app.post('/api/teacher/students/:pin/unlock', requireTeacherAuth, (req, res) => {
    const pin = req.params.pin;
    if (!APPROVED_PINS.includes(pin)) {
      res.status(404).json({ error: 'الرقم السري غير موجود.' });
      return;
    }
    store.students[pin].pinUsed = false;
    saveStore(store);
    broadcastSyncEvent('teacher:student-updated', { pin });
    res.json({ student: store.students[pin] });
  });

  // Teacher resets a student PIN slot
  app.post('/api/teacher/students/:pin/reset', requireTeacherAuth, (req, res) => {
    const pin = req.params.pin;
    if (!APPROVED_PINS.includes(pin)) {
      res.status(404).json({ error: 'الرقم السري غير موجود.' });
      return;
    }
    store.students[pin] = {
      pin,
      pinUsed: false,
      name: '',
      avatarId: 'star',
      stars: 0,
      completedLetters: [],
      writtenLetters: [],
      watchedVideoIds: [],
      completedGameIds: [],
      completedAssignmentIds: [],
      badges: [],
      gameHistory: [],
      lastActiveAt: null,
    };
    saveStore(store);
    broadcastSyncEvent('teacher:student-updated', { pin });
    res.json({ student: store.students[pin] });
  });

  // Teacher creates a new custom game
  app.post('/api/teacher/games', requireTeacherAuth, (req, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 80) : '';
    const subtitle = typeof req.body?.subtitle === 'string' ? req.body.subtitle.trim().slice(0, 160) : '';
    const starReward = typeof req.body?.starReward === 'number' ? Math.max(1, Math.min(5, Math.round(req.body.starReward))) : 2;
    const targetLetter = typeof req.body?.targetLetter === 'string' ? req.body.targetLetter.trim() : 'أ';
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim().slice(0, 120) : '';
    const rawOptions = Array.isArray(req.body?.options) ? req.body.options : [];
    const options = rawOptions
      .filter((o: unknown): o is string => typeof o === 'string' && o.trim().length > 0)
      .map((o: string) => o.trim().slice(0, 40))
      .slice(0, 4);
    const correctAnswer = typeof req.body?.correctAnswer === 'string' ? req.body.correctAnswer.trim() : '';

    if (!title || !prompt || options.length < 2 || !options.includes(correctAnswer)) {
      res.status(400).json({ error: 'يرجى تعبئة عنوان اللعبة والسؤال وخيارات الإجابة بشكل صحيح.' });
      return;
    }

    const newGame: GameConfig = {
      id: `game-custom-${crypto.randomUUID().slice(0, 8)}`,
      title,
      subtitle: subtitle || `نشاط تفاعلي لحرف ${targetLetter}`,
      mode: 'custom-quiz',
      starReward,
      enabled: true,
      isCustom: true,
      letterRangeLabel: `حرف ${targetLetter}`,
      questions: [
        {
          prompt,
          targetLetter: ARABIC_28_LETTERS.includes(targetLetter) ? targetLetter : 'أ',
          options,
          correctAnswer,
        },
      ],
      createdAt: new Date().toISOString(),
    };

    store.games.push(newGame);
    saveStore(store);
    broadcastSyncEvent('teacher:games-updated');
    res.status(201).json({ game: newGame, games: store.games });
  });

  // Teacher updates game (toggle enabled or change starReward)
  app.patch('/api/teacher/games/:id', requireTeacherAuth, (req, res) => {
    const game = store.games.find((g) => g.id === req.params.id);
    if (!game) {
      res.status(404).json({ error: 'اللعبة غير موجودة.' });
      return;
    }
    if (typeof req.body?.enabled === 'boolean') {
      game.enabled = req.body.enabled;
    }
    if (typeof req.body?.starReward === 'number') {
      game.starReward = Math.max(1, Math.min(5, Math.round(req.body.starReward)));
    }
    if (typeof req.body?.title === 'string' && req.body.title.trim()) {
      game.title = req.body.title.trim().slice(0, 80);
    }
    saveStore(store);
    broadcastSyncEvent('teacher:games-updated');
    res.json({ game, games: store.games });
  });

  app.delete('/api/teacher/games/:id', requireTeacherAuth, (req, res) => {
    const idx = store.games.findIndex((g) => g.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'اللعبة غير موجودة.' });
      return;
    }
    if (!store.games[idx].isCustom) {
      res.status(400).json({ error: 'لا يمكن حذف الألعاب الأساسية؛ يمكنك إخفاؤها مؤقتاً.' });
      return;
    }
    store.games.splice(idx, 1);
    saveStore(store);
    broadcastSyncEvent('teacher:games-updated');
    res.json({ games: store.games });
  });

  // Teacher adds an educational video
  app.post('/api/teacher/videos', requireTeacherAuth, (req, res) => {
    const title = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 90) : '';
    const description = typeof req.body?.description === 'string' ? req.body.description.trim().slice(0, 180) : '';
    const categoryRaw = typeof req.body?.category === 'string' ? req.body.category.trim() : 'حروف';
    const category: VideoCategory = (['حروف', 'أناشيد', 'قصص'] as VideoCategory[]).includes(categoryRaw as VideoCategory)
      ? (categoryRaw as VideoCategory)
      : 'حروف';
    const targetLetter = typeof req.body?.targetLetter === 'string' ? req.body.targetLetter.trim().slice(0, 12) : 'أ';
    const starReward = typeof req.body?.starReward === 'number' ? Math.max(1, Math.min(3, Math.round(req.body.starReward))) : 1;
    const rawVideoUrl = typeof req.body?.videoUrl === 'string' ? req.body.videoUrl.trim() : '';

    if (!title) {
      res.status(400).json({ error: 'يرجى إدخال عنوان الفيديو التعليمي.' });
      return;
    }

    if (rawVideoUrl && !isValidSafeHttpUrl(rawVideoUrl)) {
      res.status(400).json({ error: 'رابط الفيديو يجب أن يبدأ بـ https:// وصالح وآمن.' });
      return;
    }

    const thumbByCategory: Record<VideoCategory, string> = {
      'حروف': '/src/assets/images/video_letters_adventure_1796322119067.jpg',
      'أناشيد': '/src/assets/images/video_nasheed_meadow_1796322117380.jpg',
      'قصص': '/src/assets/images/video_story_oasis_1796322119423.jpg',
    };

    const newVideo: VideoItem = {
      id: `vid-custom-${crypto.randomUUID().slice(0, 8)}`,
      title,
      description: description || 'فيديو تعليمي مضاف من المعلمة لأطفال الروضة.',
      category,
      targetLetter: targetLetter || 'أ',
      durationLabel: '١:٠٠ دقيقة',
      durationSeconds: 12,
      starReward,
      thumbnailUrl: thumbByCategory[category],
      videoUrl: rawVideoUrl || undefined,
      scenes: [
        {
          caption: title,
          highlightLetter: ARABIC_28_LETTERS.includes(targetLetter) ? targetLetter : 'أ',
          highlightWord: description || 'هيا نتعلم معاً يا أبطال!',
          durationSec: 6,
        },
        {
          caption: 'أحسنت المشاهدة والاستماع! استعد لحصد نجمتك التشجيعية.',
          highlightLetter: ARABIC_28_LETTERS.includes(targetLetter) ? targetLetter : 'أ',
          highlightWord: 'ممتاز يا بطل الروضة',
          durationSec: 6,
        },
      ],
      enabled: true,
      createdAt: new Date().toISOString(),
    };

    store.videos.push(newVideo);
    saveStore(store);
    broadcastSyncEvent('teacher:videos-updated');
    res.status(201).json({ video: newVideo, videos: store.videos });
  });

  app.patch('/api/teacher/videos/:id', requireTeacherAuth, (req, res) => {
    const video = store.videos.find((v) => v.id === req.params.id);
    if (!video) {
      res.status(404).json({ error: 'الفيديو غير موجود.' });
      return;
    }
    if (typeof req.body?.enabled === 'boolean') {
      video.enabled = req.body.enabled;
    }
    if (typeof req.body?.starReward === 'number') {
      video.starReward = Math.max(1, Math.min(3, Math.round(req.body.starReward)));
    }
    saveStore(store);
    broadcastSyncEvent('teacher:videos-updated');
    res.json({ video, videos: store.videos });
  });

  app.delete('/api/teacher/videos/:id', requireTeacherAuth, (req, res) => {
    const idx = store.videos.findIndex((v) => v.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'الفيديو غير موجود.' });
      return;
    }
    store.videos.splice(idx, 1);
    saveStore(store);
    broadcastSyncEvent('teacher:videos-updated');
    res.json({ videos: store.videos });
  });

  // Teacher creates a homework assignment (by choosing a letter, game, or video)
  app.post('/api/teacher/assignments', requireTeacherAuth, (req, res) => {
    const rawType = typeof req.body?.type === 'string' ? req.body.type.trim() : 'letter';
    const type: AssignmentType = (['letter', 'game', 'video'] as AssignmentType[]).includes(rawType as AssignmentType)
      ? (rawType as AssignmentType)
      : 'letter';
    const targetLetter = typeof req.body?.targetLetter === 'string' ? req.body.targetLetter.trim() : '';
    const refId = typeof req.body?.refId === 'string' ? req.body.refId.trim() : undefined;
    const rawTitle = typeof req.body?.title === 'string' ? req.body.title.trim().slice(0, 90) : '';
    const note = typeof req.body?.note === 'string' ? req.body.note.trim().slice(0, 160) : '';
    const starReward =
      typeof req.body?.starReward === 'number'
        ? Math.max(1, Math.min(5, Math.round(req.body.starReward)))
        : 2;

    if (!ARABIC_28_LETTERS.includes(targetLetter)) {
      res.status(400).json({ error: 'يرجى اختيار حرف هجائي صحيح من أ إلى ي.' });
      return;
    }

    let resolvedTitle = rawTitle;
    if (type === 'game') {
      const game = store.games.find((g) => g.id === refId);
      if (!game) {
        res.status(404).json({ error: 'اللعبة المختارة غير موجودة.' });
        return;
      }
      resolvedTitle = resolvedTitle || `واجب لعبة: ${game.title} (حرف ${targetLetter})`;
    } else if (type === 'video') {
      const video = store.videos.find((v) => v.id === refId);
      if (!video) {
        res.status(404).json({ error: 'الفيديو المختار غير موجود.' });
        return;
      }
      resolvedTitle = resolvedTitle || `واجب فيديو: ${video.title} (حرف ${targetLetter})`;
    } else {
      resolvedTitle = resolvedTitle || `واجب نطق وكتابة حرف (${targetLetter})`;
    }

    const assignment: HomeworkAssignment = {
      id: `hw-${crypto.randomUUID().slice(0, 8)}`,
      type,
      title: resolvedTitle,
      targetLetter,
      refId,
      note: note || undefined,
      starReward,
      createdAt: new Date().toISOString(),
    };

    store.assignments.unshift(assignment);
    saveStore(store);
    broadcastSyncEvent('teacher:assignments-updated');
    res.status(201).json({ assignment, assignments: store.assignments });
  });

  app.delete('/api/teacher/assignments/:id', requireTeacherAuth, (req, res) => {
    const idx = store.assignments.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'الواجب غير موجود.' });
      return;
    }
    store.assignments.splice(idx, 1);
    saveStore(store);
    broadcastSyncEvent('teacher:assignments-updated');
    res.json({ assignments: store.assignments });
  });

  // Vite middleware in dev, static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
