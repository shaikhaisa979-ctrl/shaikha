export type AvatarId =
  | 'star'
  | 'lion'
  | 'rabbit'
  | 'butterfly'
  | 'cat'
  | 'bird'
  | 'flower'
  | 'car'
  | 'ball'
  | 'gamepad'
  | 'girl'
  | 'boy';

export type HairStyleId =
  | 'pigtails'
  | 'long'
  | 'bob'
  | 'hijab'
  | 'short'
  | 'curly'
  | 'spiky'
  | 'cap';

export type AvatarAccessoryId = 'none' | 'glasses' | 'crown' | 'bow';

export interface AvatarCustomization {
  hairStyle?: HairStyleId;
  hairColor?: string;
  outfitColor?: string;
  skinTone?: string;
  accessory?: AvatarAccessoryId;
  primaryColor?: string;
}

export interface AvatarOption {
  id: AvatarId;
  label: string;
  bgTint: string;
  ringColor: string;
}

export type GameMode =
  | 'letter-catch'
  | 'word-picture'
  | 'letter-order'
  | 'letter-sound'
  | 'custom-quiz';

export interface CustomQuestion {
  prompt: string;
  targetLetter: string;
  options: string[];
  correctAnswer: string;
}

export interface GameConfig {
  id: string;
  title: string;
  subtitle: string;
  mode: GameMode;
  starReward: number;
  enabled: boolean;
  isCustom?: boolean;
  letterRangeLabel: string;
  questions?: CustomQuestion[];
  createdAt: string;
}

export type VideoCategory = 'حروف' | 'أناشيد' | 'قصص';

export interface StoryScene {
  caption: string;
  highlightLetter?: string;
  highlightWord?: string;
  durationSec: number;
}

export interface VideoItem {
  id: string;
  title: string;
  description: string;
  category: VideoCategory;
  targetLetter: string;
  durationLabel: string;
  durationSeconds: number;
  starReward: number;
  thumbnailUrl: string;
  videoUrl?: string;
  scenes: StoryScene[];
  enabled: boolean;
  createdAt: string;
}

export interface GameHistoryEntry {
  gameId: string;
  title: string;
  score: number;
  starsEarned: number;
  playedAt: string;
}

export type AssignmentType = 'letter' | 'game' | 'video';

export interface HomeworkAssignment {
  id: string;
  type: AssignmentType;
  title: string;
  targetLetter: string;
  refId?: string;
  note?: string;
  starReward: number;
  createdAt: string;
}

export interface StudentProfile {
  pin: string;
  pinUsed: boolean;
  name: string;
  avatarId: AvatarId;
  avatarCustomization?: AvatarCustomization;
  stars: number;
  completedLetters: string[];
  writtenLetters: string[];
  watchedVideoIds: string[];
  completedGameIds: string[];
  completedAssignmentIds: string[];
  badges: string[];
  gameHistory: GameHistoryEntry[];
  lastActiveAt: string | null;
}

export interface PublicAppState {
  games: GameConfig[];
  videos: VideoItem[];
  assignments: HomeworkAssignment[];
  approvedPins: string[];
}

export interface TeacherFullState {
  students: StudentProfile[];
  games: GameConfig[];
  videos: VideoItem[];
  assignments: HomeworkAssignment[];
  approvedPins: string[];
}

export interface BadgeDefinition {
  id: string;
  title: string;
  description: string;
  requiredStars?: number;
  requiredLetters?: number;
  requiredVideos?: number;
}
