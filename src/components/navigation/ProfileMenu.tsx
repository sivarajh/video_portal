import { ChevronDown } from 'lucide-react';
import { usePreferences, useSession, useUpdatePreferences } from '@/features/session/useSession';
import { Dropdown } from './Dropdown';
import h from './Header.module.css';
import s from './Menus.module.css';

const settings = [
  ['autoplayPreviews', 'Autoplay previews', 'Play muted video on the banner and when you pause on a title'],
  ['autoplayNext', 'Autoplay next title', 'Start the next title when one ends'],
  ['dataSaver', 'Reduce data use', 'No previews, and lower quality playback'],
] as const;

export function ProfileMenu() {
  const { data } = useSession();
  const prefs = usePreferences();
  const { mutate } = useUpdatePreferences();
  return (
    <Dropdown label={`${data?.user.initials ?? ''} Profile and settings`.trim()} triggerClassName={h.profileTrigger} panelClassName={s.profile} trigger={<><span className={s.avatar}>{data?.user.initials}</span><ChevronDown className={s.caret} /></>}>
      {() => (
        <>
          <div className={s.identity}><strong>{data?.user.name}</strong><span>{data?.user.email}</span></div>
          <div className={s.settings}>
            {settings.map(([key, title, hint]) => (
              <button key={key} type="button" role="switch" aria-checked={prefs[key]} className={s.setting} onClick={() => mutate({ [key]: !prefs[key] })}>
                <span><strong>{title}</strong><span>{hint}</span></span><span className={s.switch} aria-hidden />
              </button>
            ))}
          </div>
          {data?.signOutUrl && <a className={s.signOut} href={data.signOutUrl}>Sign out</a>}
        </>
      )}
    </Dropdown>
  );
}
