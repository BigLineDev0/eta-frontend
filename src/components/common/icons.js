import {
  Award,
  BookOpen,
  ChartColumnBig,
  CodeXml,
  Compass,
  GraduationCap,
  HandHeart,
  Laptop,
  Layers,
  Lightbulb,
  Monitor,
  MonitorSmartphone,
  PenTool,
  ShieldCheck,
  Smartphone,
  Target,
  Users,
} from 'lucide-react'
import { createElement } from 'react'

/**
 * Registre des icônes référencées par nom dans les données (src/data, future API).
 * Les données restent sérialisables : elles ne contiennent jamais de composant.
 * Une seule famille d'icônes (Lucide, trait homogène), conformément à la charte §16.
 */
const ICONS = {
  award: Award,
  book: BookOpen,
  chart: ChartColumnBig,
  code: CodeXml,
  compass: Compass,
  graduation: GraduationCap,
  handHeart: HandHeart,
  laptop: Laptop,
  layers: Layers,
  lightbulb: Lightbulb,
  monitor: Monitor,
  monitorSmartphone: MonitorSmartphone,
  pen: PenTool,
  shield: ShieldCheck,
  smartphone: Smartphone,
  target: Target,
  users: Users,
}

/** Noms reconnus, proposés dans l'éditeur des formations. */
export const ICON_NAMES = Object.keys(ICONS)

export function getIcon(name, fallback = GraduationCap) {
  return ICONS[name] ?? fallback
}

/** Rend l'icône nommée (décorative par défaut). */
export function DynamicIcon({ name, ...props }) {
  return createElement(getIcon(name), { 'aria-hidden': true, ...props })
}
