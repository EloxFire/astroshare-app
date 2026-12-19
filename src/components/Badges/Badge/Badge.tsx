import { View, Text, TouchableOpacity } from "react-native"
import { badgeStyles } from "./Badge.styles"
import { LucideIcon } from "lucide-react-native"

interface BadgeProps {
  text: string
  icon?: LucideIcon
  backgroundColor?: string
  foregroundColor?: string
  borderColor?: string
  action?: () => void
  active?: boolean
  small?: boolean
}

const Badge = ({ text, icon: Icon, backgroundColor, foregroundColor, borderColor, action, active, small }: BadgeProps) => {
  return (
    <TouchableOpacity
      disabled={!action}
      style={[badgeStyles.container, active && badgeStyles.container.active, backgroundColor && { backgroundColor }, borderColor && { borderColor, borderWidth: 1 }, action && { paddingVertical: 10, paddingHorizontal: 10 }, small && { paddingVertical: 2, paddingHorizontal: 4 }]}
      onPress={action}
    >
      { Icon && <Icon size={small ? 10 : 16} color={foregroundColor || "white"} /> }
      <Text style={[badgeStyles.container.text, active && badgeStyles.container.text.active, small && { fontSize: 8 }, foregroundColor && { color: foregroundColor }]}>{text}</Text>
    </TouchableOpacity>
  )
}

export default Badge