import { Link } from 'react-router';
import { Notice } from '@/components/common/Notice';
import s from './Pages.module.css';
export function NotFoundPage() {
  return <div className={s.head}><Notice title="We could not find that page" action={<Link className={s.link} to="/">Go to home</Link>}>The link may be old, or the page may have moved.</Notice></div>;
}
