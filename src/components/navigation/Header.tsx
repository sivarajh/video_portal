import { ChevronDown } from 'lucide-react';
import { NavLink } from 'react-router';
import { Logo } from '@/components/common/Logo';
import { useSession } from '@/features/session/useSession';
import { useInView } from '@/hooks/useInView';
import { useMedia } from '@/hooks/useMedia';
import { cx } from '@/utils';
import { Dropdown } from './Dropdown';
import { navItems } from './navItems';
import { NotificationMenu } from './NotificationMenu';
import { ProfileMenu } from './ProfileMenu';
import { SearchBar } from './SearchBar';
import s from './Header.module.css';

export function useNavItems() {
  const features = useSession().data?.features;
  return navItems.filter((i) => !i.feature || features?.[i.feature] !== false);
}

export function Header() {
  // A sentinel at the top of the page, so scrolling needs no listener.
  const [top, atTop] = useInView<HTMLDivElement>();
  const items = useNavItems();
  const productName = useSession().data?.tenant?.productName ?? 'Kinora';
  const wide = useMedia('(min-width: 1100px)');
  const mobile = useMedia('(max-width: 767.98px)');
  return (
    <>
      <div ref={top} className={s.sentinel} aria-hidden />
      <header className={cx(s.header, !atTop && s.solid)} data-solid={!atTop}>
        <NavLink to="/" className={s.logo} aria-label={`${productName} home`}><Logo /></NavLink>
        {!mobile && (
          <nav aria-label="Main" className={s.nav}>
            {wide
              ? <ul>{items.map((i) => <li key={i.to}><NavLink to={i.to} end={i.to === '/'} className={({ isActive }) => cx(s.link, isActive && s.active)}><span data-text={i.label}>{i.label}</span></NavLink></li>)}</ul>
              : <Dropdown align="left" label="Browse the portal" triggerClassName={s.compact} trigger={<>Explore <ChevronDown /></>}>
                  {() => <ul>{items.map((i) => <li key={i.to}><NavLink to={i.to} end={i.to === '/'} className={({ isActive }) => cx(s.menuLink, isActive && s.active)}><i.icon />{i.label}</NavLink></li>)}</ul>}
                </Dropdown>}
          </nav>
        )}
        <div className={s.tools}><SearchBar /><NotificationMenu /><ProfileMenu /></div>
      </header>
    </>
  );
}

export function MobileTabBar() {
  const items = useNavItems();
  if (!useMedia('(max-width: 767.98px)')) return null;
  return (
    <nav className={s.tabbar} aria-label="Main">
      {items.filter((i) => i.tab).map((i) => (
        <NavLink key={i.to} to={i.to} end={i.to === '/'} className={({ isActive }) => cx(s.tab, isActive && s.active)} aria-label={i.label}><i.icon /><span>{i.short ?? i.label}</span></NavLink>
      ))}
    </nav>
  );
}
