import { Text, TouchableOpacity, View } from "react-native";
import { ChevronDown, ChevronUp } from "lucide-react-native";
import { app_colors } from "../../../../../helpers/variables";
import { proFaqItemStyles as styles } from "./ProFaqItem.styles";

interface ProFaqItemProps {
  question: string;
  answer: string;
  expanded: boolean;
  onToggle: () => void;
}

const ProFaqItem = ({ question, answer, expanded, onToggle }: ProFaqItemProps) => {
  const Chevron = expanded ? ChevronUp : ChevronDown;

  return (
    <View style={styles.card}>
      <TouchableOpacity activeOpacity={0.7} style={styles.header} onPress={onToggle}>
        <Text style={styles.header.question}>{question}</Text>
        <Chevron size={18} color={app_colors.primary.main} />
      </TouchableOpacity>

      {expanded && <Text style={styles.answer}>{answer}</Text>}
    </View>
  );
};

export default ProFaqItem;
