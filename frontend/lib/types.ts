// Shared TypeScript types mirroring the FastAPI response schemas.

export type ExerciseType =
  | "multiple_choice"
  | "translate"
  | "match"
  | "fill_blank"
  | "type_answer"
  | "listen";

export type SkillState =
  | "locked"
  | "available"
  | "started"
  | "completed"
  | "legendary";

export interface User {
  id: number;
  username: string;
  display_name: string;
  avatar: string;
  total_xp: number;
  gems: number;
  hearts: number;
  max_hearts: number;
  streak_count: number;
  longest_streak: number;
  daily_goal_xp: number;
  last_active_date: string | null;
  level: number;
  xp_into_level: number;
  xp_for_next_level: number;
  today_xp: number;
  minutes_to_next_heart: number;
  streak_active_today: boolean;
}

export interface LessonNode {
  id: number;
  order_index: number;
  title: string;
  xp_reward: number;
  completed: boolean;
}

export interface SkillNode {
  id: number;
  order_index: number;
  title: string;
  icon: string;
  description: string;
  state: SkillState;
  crowns: number;
  max_crowns: number;
  total_lessons: number;
  completed_lessons: number;
  lessons: LessonNode[];
}

export interface UnitNode {
  id: number;
  order_index: number;
  title: string;
  description: string;
  color: string;
  skills: SkillNode[];
}

export interface CourseHeader {
  id: number;
  title: string;
  from_language: string;
  to_language: string;
  flag_emoji: string;
}

export interface PathData {
  course: CourseHeader;
  units: UnitNode[];
}

// Exercise payloads (type-specific shapes the client renders).
export interface MCOption {
  id: string;
  text: string;
  emoji?: string;
}
export interface Exercise {
  id: number;
  order_index: number;
  type: ExerciseType;
  prompt: string;
  payload: {
    options?: MCOption[];
    source?: string;
    tokens?: string[];
    left?: string[]; // match: shuffled left column
    right?: string[]; // match: shuffled right column
    sentence?: string;
    tts?: string;
  };
  hint: string | null;
}

export interface Lesson {
  id: number;
  skill_id: number;
  title: string;
  xp_reward: number;
  exercises: Exercise[];
}

export interface CheckResponse {
  correct: boolean;
  correct_answer: unknown;
  hearts: number;
  out_of_hearts: boolean;
}

export interface Achievement {
  code: string;
  title: string;
  description: string;
  icon: string;
  tier: string;
  metric: string;
  threshold: number;
  progress: number;
  unlocked: boolean;
  unlocked_at: string | null;
}

export interface Reward {
  xp_earned: number;
  total_xp: number;
  crowns_earned: number;
  lesson_first_completion: boolean;
  skill_completed: boolean;
  unlocked_skill_ids: number[];
  new_achievements: Achievement[];
}

export interface CompleteResponse {
  reward: Reward;
  user: User;
}

export interface LeaderboardEntry {
  rank: number;
  user_id: number;
  display_name: string;
  avatar: string;
  weekly_xp: number;
  is_current_user: boolean;
}

export interface Leaderboard {
  league: string;
  entries: LeaderboardEntry[];
}
