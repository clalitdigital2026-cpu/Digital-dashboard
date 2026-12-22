import {
  Accessibility, Activity, AppWindow, Baby, BadgeCheck, Bell, Bone, BookOpen, Bot, Brain, CalendarCheck, CalendarDays,
  ChartColumn, ChartLine, CircleCheckBig, Clapperboard, ClipboardList, Clock, Contrast, Database, Eye, FileCheck,
  FileText, FlaskConical, Fingerprint, Folder, Globe, HandHeart, Heart, HeartPulse, Hospital, House, Info,
  Keyboard, Languages, Layers, Lightbulb, ListChecks, Lock, MapPin, MessageCircle, MessagesSquare, Mic, MousePointerClick,
  PenLine, Phone, Pill, Play, Pointer, Ribbon, Rocket, Route, ScanLine, Search, Send, Settings2, ShieldCheck, Shapes, Siren, Smartphone,
  Sparkles, Stethoscope, Syringe, Truck, User, Users, Venus, Video, Waypoints, Workflow, type LucideIcon,
} from 'lucide-react';

/** Names that the JSON files may use for stations, highlights and process steps. */
export const lineIcons: Record<string, LucideIcon> = {
  accessibility: Accessibility, activity: Activity, app: AppWindow, baby: Baby, badge: BadgeCheck, bell: Bell,
  book: BookOpen, bot: Bot, brain: Brain, calendar: CalendarDays, 'calendar-check': CalendarCheck,
  chart: ChartColumn, trend: ChartLine, check: CircleCheckBig, film: Clapperboard, clipboard: ClipboardList,
  clock: Clock, contrast: Contrast, database: Database, 'file-check': FileCheck, file: FileText,
  flask: FlaskConical, fingerprint: Fingerprint, folder: Folder, globe: Globe, care: HandHeart, heart: Heart,
  pulse: HeartPulse, clinic: Hospital, house: House, info: Info, languages: Languages, layers: Layers,
  idea: Lightbulb, list: ListChecks, lock: Lock, pin: MapPin, chat: MessageCircle, chats: MessagesSquare, mic: Mic,
  click: MousePointerClick, pen: PenLine, phone: Phone, pill: Pill, play: Play, tap: Pointer, rocket: Rocket,
  route: Route, search: Search, send: Send, settings: Settings2, shield: ShieldCheck, shapes: Shapes,
  eye: Eye, keyboard: Keyboard, bone: Bone, ribbon: Ribbon, scan: ScanLine, siren: Siren, women: Venus,
  smartphone: Smartphone, sparkles: Sparkles, doctor: Stethoscope, vaccine: Syringe, delivery: Truck, user: User,
  family: Users, video: Video, network: Waypoints, flow: Workflow,
};

export function LineIcon({ name, size = 32, stroke = 1.9 }: { name: string; size?: number; stroke?: number }) {
  const Icon = lineIcons[name] ?? Info;
  return <Icon size={size} strokeWidth={stroke} aria-hidden="true" />;
}
