import { ACHIEVEMENTS, AchievementCondition } from "./achievements.config";
import { AchievementStats } from "./achievementStats";

export type AchievementProgress = { current: number; target: number; unlocked: boolean };

const progress = (current: number, target: number): AchievementProgress => ({
  current: Math.min(current, target),
  target,
  unlocked: current >= target,
});

export const getAchievementProgress = (condition: AchievementCondition, stats: AchievementStats): AchievementProgress => {
  switch (condition.type) {
    case "messier": return progress(stats.messierObserved, condition.target);
    case "messierPhotographed": return progress(stats.messierPhotographed, condition.target);
    case "messierSketched": return progress(stats.messierSketched, condition.target);
    case "category": return progress(stats.categoryObserved[condition.category] ?? 0, condition.target);
    case "notes": return progress(stats.sessionsWithNotes, condition.target);
    case "magnitude": return progress(stats.maxMagnitudeObserved, condition.target);
    case "observed": return progress(stats.observedIds.has(condition.id) ? 1 : 0, 1);
  }
};

export const getAchievementSummary = (stats: AchievementStats): { unlocked: number; total: number } => ({
  unlocked: ACHIEVEMENTS.filter((achievement) => getAchievementProgress(achievement.condition, stats).unlocked).length,
  total: ACHIEVEMENTS.length,
});
