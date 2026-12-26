import { Clock, GraduationCap, House, LayoutGrid, ListPlus, Shapes, type LucideIcon } from 'lucide-react';
export interface NavItem { to: string; label: string; short?: string; icon: LucideIcon; /** Shown in the mobile tab bar. */ tab?: boolean; feature?: 'learningPaths' }
export const navItems: NavItem[] = [
  { to: '/', label: 'Home', icon: House, tab: true },
  { to: '/browse', label: 'Browse', icon: LayoutGrid, tab: true },
  { to: '/categories', label: 'Categories', icon: Shapes },
  { to: '/my-list', label: 'My List', icon: ListPlus, tab: true },
  { to: '/continue-watching', label: 'Continue Watching', short: 'Continue', icon: Clock, tab: true },
  { to: '/learning-paths', label: 'Learning Paths', short: 'Paths', icon: GraduationCap, tab: true, feature: 'learningPaths' },
];
