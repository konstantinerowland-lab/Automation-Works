import {
  ArrowRight, BarChart3, Bell, CalendarDays, CheckCircle2, ClipboardList, FileText, Gauge, Globe, Handshake,
  Inbox, LayoutTemplate, LifeBuoy, Megaphone, MessageCircle, MessagesSquare, MousePointerClick, PenLine,
  Plug, Search, Send, Share2, Smartphone, Sparkles, Star, Store, Users, Workflow, Wrench, type LucideIcon,
} from 'lucide-react';

const ICONS = {
  'arrow-right': ArrowRight, chart: BarChart3, bell: Bell, calendar: CalendarDays, check: CheckCircle2,
  clipboard: ClipboardList, file: FileText, gauge: Gauge, globe: Globe, handshake: Handshake, inbox: Inbox,
  layout: LayoutTemplate, lifebuoy: LifeBuoy, megaphone: Megaphone, message: MessageCircle, messages: MessagesSquare,
  pointer: MousePointerClick, pen: PenLine, plug: Plug, search: Search, send: Send, share: Share2,
  phone: Smartphone, sparkles: Sparkles, star: Star, store: Store, users: Users, workflow: Workflow, wrench: Wrench,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

export default function Icon({ name, className = 'size-5' }: { name: IconName; className?: string }) {
  const C = ICONS[name];
  return <C aria-hidden="true" className={className} strokeWidth={1.6} />;
}
