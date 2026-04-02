export enum MoodType {
  HAPPY = "開心",
  CALM = "平靜",
  ANXIOUS = "焦慮",
  SAD = "悲傷",
  ANGRY = "憤怒",
  GRATEFUL = "感激",
  TIRED = "疲累",
  EXCITED = "興奮",
  LONELY = "孤獨",
  CONFIDENT = "自信",
}

export interface MoodInfo {
  type: MoodType;
  emoji: string;
  score: number; // For the chart
  color: string;
}

export const MOODS: Record<MoodType, MoodInfo> = {
  [MoodType.HAPPY]: { type: MoodType.HAPPY, emoji: "😊", score: 310, color: "#10B981" }, // 樂觀
  [MoodType.CALM]: { type: MoodType.CALM, emoji: "😌", score: 250, color: "#3B82F6" }, // 滿足
  [MoodType.ANXIOUS]: { type: MoodType.ANXIOUS, emoji: "😰", score: 100, color: "#8B5CF6" }, // 害怕/焦慮
  [MoodType.SAD]: { type: MoodType.SAD, emoji: "😢", score: 75, color: "#3B82F6" }, // 悲痛
  [MoodType.ANGRY]: { type: MoodType.ANGRY, emoji: "😠", score: 150, color: "#8B5CF6" }, // 憤怒
  [MoodType.GRATEFUL]: { type: MoodType.GRATEFUL, emoji: "🙏", score: 500, color: "#10B981" }, // 愛
  [MoodType.TIRED]: { type: MoodType.TIRED, emoji: "😴", score: 50, color: "#3B82F6" }, // 冷淡
  [MoodType.EXCITED]: { type: MoodType.EXCITED, emoji: "🤩", score: 310, color: "#10B981" }, // 樂觀
  [MoodType.LONELY]: { type: MoodType.LONELY, emoji: "😔", score: 75, color: "#3B82F6" }, // 悲痛
  [MoodType.CONFIDENT]: { type: MoodType.CONFIDENT, emoji: "🦁", score: 200, color: "#8B5CF6" }, // 勇氣
};

export interface MoodHistoryEntry {
  id: number;
  mood_type: string;
  mood_score: number;
  affirmation: string;
  image_url: string;
  transcript?: string;
  created_at: string;
}
