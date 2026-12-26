export type ModuleId =
  | 'dashboard'
  | 'news'
  | 'travel'
  | 'docs'
  | 'image'
  | 'video'
  | 'app'
  | 'music'
  | 'web'
  | 'game';

export type ProjectModuleId = Exclude<ModuleId, 'dashboard' | 'news' | 'travel'>;

export interface GroundedSource {
  url: string;
  title?: string;
}

export type NewsCategoryId =
  | 'all'
  | 'politics'
  | 'sports'
  | 'world'
  | 'culture'
  | 'religion'
  | 'economy'
  | 'tech'
  | 'health'
  | 'science';

export interface NewsArticle {
  title: string;
  summary: string;
  category: string;
  region: string;
  publishedHint: string;
  sourceName: string;
  keyPoint: string;
}

export interface TravelDayPlan {
  day: number;
  title: string;
  activities: string[];
}

export interface TravelGuide {
  destination: string;
  overview: string;
  bestSeason: string;
  estimatedBudget: string;
  visaAndTips: string;
  highlights: string[];
  localFood: string[];
  itinerary: TravelDayPlan[];
}

export interface GlobalEventItem {
  title: string;
  city: string;
  country: string;
  dateRange: string;
  category: string;
  venue: string;
  description: string;
}

export interface DocData {
  content: string;
  format: 'markdown' | 'plain' | 'html';
  outputPreview: string;
}

export interface ImageData {
  prompt: string;
  style: string;
  aspect: '4:3' | '16:9' | '1:1';
  palette: string[];
  brightness: number;
  contrast: number;
  saturation: number;
  grayscale: number;
  sepia: number;
  backgroundUrl: string;
  lastSvg: string;
}

export interface VideoClip {
  id: string;
  title: string;
  sourceType: 'image' | 'video';
  sourceUrl: string;
  overlayText: string;
  durationSec: number;
  trimStart: number;
  trimEnd: number;
  transition: 'none' | 'fade' | 'slide';
}

export interface VideoData {
  topic: string;
  voiceover: string;
  filter: 'none' | 'cinematic' | 'warm' | 'cool' | 'mono' | 'vivid';
  clips: VideoClip[];
}

export interface AppData {
  prompt: string;
  code: string;
  viewport: 'desktop' | 'tablet' | 'mobile';
}

export interface MusicData {
  prompt: string;
  genre: string;
  bpm: number;
  scale: 'minor' | 'major' | 'hijaz' | 'pentatonic';
  chords: string[];
  lyrics: string;
  kick: number[];
  snare: number[];
  hat: number[];
  melody: number[];
  bass: number[];
}

export interface WebFeatureItem {
  id: string;
  title: string;
  desc: string;
}

export interface WebSectionConfig {
  id: string;
  type: 'hero' | 'features' | 'showcase' | 'testimonial' | 'cta' | 'footer';
  visible: boolean;
}

export interface WebData {
  brandName: string;
  copyrightName?: string;
  accentColor: string;
  heroTitle: string;
  heroSubtitle: string;
  ctaText: string;
  heroImage: string;
  featuresTitle: string;
  features: WebFeatureItem[];
  quoteText: string;
  quoteAuthor: string;
  ctaBannerTitle: string;
  sections: WebSectionConfig[];
}

export interface GameData {
  prompt: string;
  code: string;
  difficulty: 'easy' | 'normal' | 'hard';
}

export interface WorkspaceProject {
  id: string;
  title: string;
  module: ProjectModuleId;
  updatedAt: string;
  docData?: DocData;
  imageData?: ImageData;
  videoData?: VideoData;
  appData?: AppData;
  musicData?: MusicData;
  webData?: WebData;
  gameData?: GameData;
}

export type CopilotActionType =
  | 'replace_doc'
  | 'append_doc'
  | 'set_image_prompt'
  | 'set_video_plan'
  | 'set_app_code'
  | 'set_song_lyrics'
  | 'set_web_copy'
  | 'set_game_code';

export interface CopilotAction {
  type: CopilotActionType;
  label: string;
  payload: string;
}

export interface CopilotMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  module: ModuleId;
  timestamp: string;
  suggestedAction?: CopilotAction | null;
  applied?: boolean;
  quickFollowups?: string[];
  isError?: boolean;
}

export interface ModuleMeta {
  id: ModuleId;
  label: string;
  shortLabel: string;
  description: string;
}
