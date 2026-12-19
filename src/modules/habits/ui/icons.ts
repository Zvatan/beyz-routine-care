import {
  Apple,
  BedDouble,
  BookOpen,
  Brain,
  Droplet,
  Dumbbell,
  Flower2,
  Footprints,
  HandHeart,
  Languages,
  Leaf,
  PenLine,
  Repeat,
  Salad,
  Smartphone,
  Sparkles,
  Sprout,
  Sun,
  Wind,
  type LucideIcon,
} from 'lucide-react'

/** Icons a habit can wear (stored by name on the record). Lucide names, checked against lucide-react 1.94. */
export const HABIT_ICONS: Readonly<Record<string, LucideIcon>> = {
  'book-open': BookOpen,
  dumbbell: Dumbbell,
  footprints: Footprints,
  droplet: Droplet,
  salad: Salad,
  apple: Apple,
  'bed-double': BedDouble,
  wind: Wind,
  brain: Brain,
  'pen-line': PenLine,
  languages: Languages,
  'hand-heart': HandHeart,
  leaf: Leaf,
  sprout: Sprout,
  'flower-2': Flower2,
  sun: Sun,
  sparkles: Sparkles,
  smartphone: Smartphone,
}

export const HABIT_ICON_NAMES = Object.keys(HABIT_ICONS)

export const habitIcon = (name: string): LucideIcon => HABIT_ICONS[name] ?? Repeat
