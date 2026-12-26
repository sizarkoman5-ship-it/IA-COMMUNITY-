import {
  CopilotAction,
  GlobalEventItem,
  GroundedSource,
  ModuleId,
  NewsArticle,
  NewsCategoryId,
  TravelGuide,
} from '../types/workspace';

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'تعذر الاتصال بالخادم، يرجى المحاولة لاحقاً.');
  }
  return data as T;
}

export const aiClient = {
  copilot(params: {
    module: ModuleId;
    message: string;
    contextSummary: string;
    history: Array<{ role: 'user' | 'assistant'; content: string }>;
  }) {
    return postJson<{
      reply: string;
      suggestedAction: CopilotAction | null;
      quickFollowups: string[];
    }>('/api/ai/copilot', params);
  },

  docs(params: { action: string; text: string; customInstruction?: string }) {
    return postJson<{ result: string }>('/api/ai/docs', params);
  },

  imageSvg(params: { prompt: string; style: string; aspect: '4:3' | '16:9' | '1:1' }) {
    return postJson<{ svg: string; refinedPrompt: string; palette: string[] }>('/api/ai/image-svg', params);
  },

  videoPlan(params: { topic: string; durationSec: number; mood: string }) {
    return postJson<{
      title: string;
      voiceover: string;
      suggestedFilter: 'none' | 'cinematic' | 'warm' | 'cool' | 'mono' | 'vivid';
      scenes: Array<{
        title: string;
        overlayText: string;
        durationSec: number;
        transition: string;
        directionNote: string;
      }>;
    }>('/api/ai/video-plan', params);
  },

  appCode(params: { prompt: string; currentCode?: string }) {
    return postJson<{ code: string }>('/api/ai/app-code', params);
  },

  musicCompose(params: { prompt: string; genre: string; bpm: number }) {
    return postJson<{
      title: string;
      bpm: number;
      scale: 'minor' | 'major' | 'hijaz' | 'pentatonic';
      chords: string[];
      lyrics: string;
      kick: number[];
      snare: number[];
      hat: number[];
      melody: number[];
      bass: number[];
    }>('/api/ai/music-compose', params);
  },

  website(params: { prompt: string; brandName: string }) {
    return postJson<{
      brandName: string;
      heroTitle: string;
      heroSubtitle: string;
      ctaText: string;
      featuresTitle: string;
      features: Array<{ title: string; desc: string }>;
      quoteText: string;
      quoteAuthor: string;
      ctaBannerTitle: string;
      accentColor: string;
    }>('/api/ai/website', params);
  },

  gameCode(params: { prompt: string; currentCode?: string }) {
    return postJson<{ code: string }>('/api/ai/game-code', params);
  },

  news(params: { category: NewsCategoryId; query?: string }) {
    return postJson<{
      briefing: string;
      articles: NewsArticle[];
      sources: GroundedSource[];
      updatedAt: string;
    }>('/api/ai/news', params);
  },

  travelEvents(params: {
    mode: 'trip' | 'events';
    destination: string;
    eventCategory?: string;
    durationDays?: number;
    budget?: string;
  }) {
    return postJson<{
      mode: 'trip' | 'events';
      guide?: TravelGuide | null;
      headline?: string;
      events?: GlobalEventItem[];
      sources: GroundedSource[];
      updatedAt: string;
    }>('/api/ai/travel-events', params);
  },
};
