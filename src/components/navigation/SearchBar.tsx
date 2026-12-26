import { Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { cx } from '@/utils';
import s from './SearchBar.module.css';

/**
 * Expands from an icon. The query lives in the URL (/search?q=), so results are shareable and Back works.
 * Emptying the field returns to the page the search began on.
 */
export function SearchBar() {
  const { pathname, search } = useLocation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const onSearchPage = pathname === '/search';
  const urlQuery = onSearchPage ? (params.get('q') ?? '') : '';
  const [open, setOpen] = useState(onSearchPage);
  const [value, setValue] = useState(urlQuery);
  const input = useRef<HTMLInputElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const cameFrom = useRef('/');
  useEffect(() => { if (!onSearchPage) cameFrom.current = pathname + search; }, [onSearchPage, pathname, search]);
  // Follow the URL when it changes elsewhere: Back, or a recent search.
  useEffect(() => { setValue(urlQuery); if (onSearchPage) setOpen(true); else if (document.activeElement !== input.current) setOpen(false); }, [urlQuery, onSearchPage]);

  const change = (v: string) => {
    setValue(v);
    if (v.trim()) void navigate(`/search?q=${encodeURIComponent(v)}`, { replace: onSearchPage });
    else if (onSearchPage) void navigate(cameFrom.current, { replace: true });
  };
  const expand = () => { setOpen(true); input.current?.focus(); };
  const collapse = () => { setOpen(false); toggle.current?.focus(); };
  return (
    <div role="search" className={cx(s.root, open && s.open)}>
      <button ref={toggle} type="button" className={s.toggle} aria-label="Search" aria-expanded={open} onClick={() => (open ? input.current?.focus() : expand())}><Search /></button>
      <input
        ref={input} className={s.input} type="text" inputMode="search" enterKeyHint="search" autoComplete="off" spellCheck={false}
        aria-label="Search titles, people and topics" placeholder="Titles, people, topics" value={value} tabIndex={open ? 0 : -1}
        onChange={(e) => change(e.target.value)}
        onBlur={(e) => { if (!value && !e.relatedTarget) setOpen(false); }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') { e.stopPropagation(); if (value) change(''); else collapse(); }
          if (e.key === 'ArrowDown') { const first = document.querySelector<HTMLElement>('[data-card]'); if (first) { e.preventDefault(); first.focus(); } }
        }}
      />
      {open && value && <button type="button" className={s.clear} aria-label="Clear search" onClick={() => { change(''); input.current?.focus(); }}><X /></button>}
    </div>
  );
}
