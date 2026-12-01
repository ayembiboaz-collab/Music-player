import React from 'react';
import {
  Globe,
  Music,
  Disc,
  Play,
  Tv,
  MessageSquare,
  Sparkles,
  Mail,
  Folder,
  Bot,
  Code2,
  BookOpen,
  Briefcase,
  Layers,
  ShoppingBag,
  Landmark,
  Compass,
  Terminal,
  type LucideProps,
} from 'lucide-react';

export interface GlyphDefinition {
  id: string;
  label: string;
  Icon: React.ComponentType<LucideProps>;
}

export const GLYPH_OPTIONS: GlyphDefinition[] = [
  { id: 'globe', label: 'Globe', Icon: Globe },
  { id: 'music', label: 'Music', Icon: Music },
  { id: 'disc', label: 'Disc', Icon: Disc },
  { id: 'play', label: 'Video', Icon: Play },
  { id: 'tv', label: 'Cinema', Icon: Tv },
  { id: 'message', label: 'Chat', Icon: MessageSquare },
  { id: 'sparkles', label: 'Sparkles', Icon: Sparkles },
  { id: 'mail', label: 'Mail', Icon: Mail },
  { id: 'folder', label: 'Drive', Icon: Folder },
  { id: 'bot', label: 'AI', Icon: Bot },
  { id: 'code', label: 'Code', Icon: Code2 },
  { id: 'book', label: 'Docs', Icon: BookOpen },
  { id: 'briefcase', label: 'Work', Icon: Briefcase },
  { id: 'layers', label: 'Space', Icon: Layers },
  { id: 'shopping', label: 'Shop', Icon: ShoppingBag },
  { id: 'finance', label: 'Finance', Icon: Landmark },
  { id: 'compass', label: 'Explore', Icon: Compass },
  { id: 'terminal', label: 'Console', Icon: Terminal },
];
