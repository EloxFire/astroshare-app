import { Text, View } from "react-native";
import { Award, Lock } from "lucide-react-native";
import { app_colors } from "../../../helpers/variables";
import { achievementCardStyles as styles } from "./AchievementCard.styles";

interface AchievementCardProps {
  title: string;
  description?: string;
  current: number;
  target: number;
  unlocked: boolean;
}

const AchievementCard = ({ title, description, current, target, unlocked }: AchievementCardProps) => {
  const locked = !unlocked && current === 0;
  const inProgress = !unlocked && !locked;

  return (
    <View style={[styles.card, unlocked && styles.card.unlocked, locked && styles.card.locked]}>
      <View style={styles.card.row}>
        <View style={[styles.card.badge, unlocked && styles.card.badge.unlocked, locked && styles.card.badge.locked]}>
          {locked ? <Lock size={18} color={app_colors.primary.medium} /> : <Award size={18} color={unlocked ? app_colors.primary.main : app_colors.accent.main} />}
        </View>

        <View style={styles.card.texts}>
          <Text style={[styles.card.texts.title, unlocked && styles.card.texts.title.unlocked, locked && styles.card.texts.title.locked]}>{title}</Text>
          {description && (
            <Text style={[styles.card.texts.description, unlocked && styles.card.texts.description.unlocked, locked && styles.card.texts.description.locked]}>
              {description}
            </Text>
          )}
        </View>

        {inProgress && <Text style={styles.card.fraction}>{current}/{target}</Text>}
      </View>

      {inProgress && (
        <View style={styles.card.progressBar}>
          <View style={[styles.card.progressBar.fill, { width: `${(current / target) * 100}%` }]} />
        </View>
      )}
    </View>
  );
};

export default AchievementCard;
