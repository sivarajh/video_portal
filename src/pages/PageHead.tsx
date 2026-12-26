import type { ReactNode } from 'react';
import s from './Pages.module.css';
export function PageHead({ title, children, note }: { title: string; note?: ReactNode; children?: ReactNode }) {
  return <div className={s.head}><div><h1>{title}</h1>{note && <p>{note}</p>}</div>{children}</div>;
}
