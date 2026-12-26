import { useSession } from '@/features/session/useSession';
import s from './Logo.module.css';
/** Tenant logo when supplied, otherwise a wordmark in the tenant's accent. */
export function Logo() {
  const tenant = useSession().data?.tenant;
  const name = tenant?.productName ?? 'Kinora';
  return tenant?.logoUrl ? <img className={s.image} src={tenant.logoUrl} alt={name} /> : <span className={s.word}>{name}</span>;
}
