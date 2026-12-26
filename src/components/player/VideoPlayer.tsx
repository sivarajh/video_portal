import { ArrowLeft, Pause, Play, VolumeX } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { Video, VideoDetails } from '@/models';
import { config } from '@/app/config';
import { Button } from '@/components/common/Button';
import { IconButton } from '@/components/common/IconButton';
import { PlayerContext, useAutoHide, useFullscreen, usePlayerState, useProgressPersistence } from '@/features/playback/hooks';
import { PlayerController } from '@/features/playback/PlayerController';
import { adoptFrame, dropFrame } from '@/features/preview/bridge';
import { usePreferences, useSession, useUpdatePreferences } from '@/features/session/useSession';
import { useServices } from '@/services';
import { duration, transition } from '@/styles/motion';
import { cx } from '@/utils';
import { CaptionLayer } from './CaptionLayer';
import { NextVideoOverlay } from './NextVideoOverlay';
import { PlayerControls } from './PlayerControls';
import s from './VideoPlayer.module.css';

interface Props { details: VideoDetails; startAt: number; onExit: () => void; onGo: (v: Video) => void }

export function VideoPlayer(props: Props) {
  const { playback, telemetry } = useServices();
  const prefs = usePreferences();
  const { details, startAt } = props;
  // One controller per mounted title; later preference changes go through its methods.
  const [controller] = useState(() => new PlayerController({
    videoId: details.id, authorization: playback, startAt, volume: prefs.volume, rate: prefs.playbackRate, engine: { dataSaver: prefs.dataSaver },
    onDenied: (code) => telemetry.audit({ type: 'playback.denied', videoId: details.id, at: new Date().toISOString(), detail: { code } }),
  }));
  return <PlayerContext value={controller}><Stage {...props} controller={controller} /></PlayerContext>;
}

type Flash = { id: number; kind: 'play' | 'pause' | 'back' | 'forward'; amount?: number };

function Stage({ details, onExit, onGo, controller: c }: Props & { controller: PlayerController }) {
  const video = useRef<HTMLVideoElement>(null);
  const prefs = usePreferences();
  const { mutate: savePrefs } = useUpdatePreferences();
  const pipAllowed = useSession().data?.features.pictureInPicture !== false && document.pictureInPictureEnabled;
  const status = usePlayerState((p) => p.status), playing = usePlayerState((p) => p.playing), buffering = usePlayerState((p) => p.buffering);
  const error = usePlayerState((p) => p.error), grant = usePlayerState((p) => p.grant), forcedMute = usePlayerState((p) => p.forcedMute);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<Flash | null>(null);
  const ended = status === 'ended';
  const ui = useAutoHide(config.player.controlsHideMs, busy || !playing);
  const [fullscreen, toggleFullscreen] = useFullscreen(useCallback(() => document.getElementById('player-root'), []), useCallback(() => video.current, []));

  useEffect(() => { c.attach(video.current!); return () => c.destroy(); }, [c]);
  useProgressPersistence(c, details.id);

  const { next, previous } = useMemo(() => {
    const eps = details.series?.episodes ?? [], i = eps.findIndex((e) => e.id === details.id);
    return { next: eps[i + 1] ?? details.related[0], previous: i > 0 ? eps[i - 1] : undefined };
  }, [details]);

  const show = useCallback((f: Omit<Flash, 'id'>) => setFlash((p) => ({ ...f, id: (p?.id ?? 0) + 1, amount: f.amount && p?.kind === f.kind ? (p.amount ?? 0) + f.amount : f.amount })), []);
  useEffect(() => { if (!flash) return; const t = setTimeout(() => setFlash(null), 650); return () => clearTimeout(t); }, [flash]);
  const toggle = useCallback(() => { show({ kind: c.getState().playing ? 'pause' : 'play' }); c.toggle(); ui.show(); }, [c, show, ui]);
  const seekBy = useCallback((d: number) => { c.seekBy(d); show({ kind: d < 0 ? 'back' : 'forward', amount: Math.abs(d) }); ui.show(); }, [c, show, ui]);
  const setCaptions = useCallback((captionsLanguage: string | null) => savePrefs({ captionsLanguage }), [savePrefs]);
  const pip = pipAllowed ? () => void (document.pictureInPictureElement ? document.exitPictureInPicture() : video.current?.requestPictureInPicture())?.catch(() => undefined) : undefined;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      const onButton = (e.target as Element).closest?.('button,a');
      const rates = config.player.rates, r = rates.indexOf(c.getState().rate as (typeof rates)[number]);
      const setRate = (i: number) => { const v = rates[i]; if (v) c.setRate(v); };
      const step = config.player.seekStepSeconds;
      const map: Record<string, () => void> = {
        k: toggle, j: () => seekBy(-step), l: () => seekBy(step), ArrowLeft: () => seekBy(-step), ArrowRight: () => seekBy(step),
        ArrowUp: () => c.setVolume(c.getState().volume + 0.1), ArrowDown: () => c.setVolume(c.getState().volume - 0.1), m: () => c.toggleMute(), f: toggleFullscreen,
        c: () => setCaptions(prefs.captionsLanguage ? null : (grant?.captions[0]?.language ?? null)), n: () => next && onGo(next), p: () => previous && onGo(previous), i: () => pip?.(),
        '>': () => setRate(r + 1), '<': () => setRate(r - 1), Escape: () => { if (!document.fullscreenElement) onExit(); },
        ...(onButton ? {} : { ' ': toggle }),
      };
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const run = map[key] ?? (/^\d$/.test(key) ? () => c.seek((c.getState().duration * Number(key)) / 10) : undefined);
      if (!run) return void ui.show();
      e.preventDefault();
      run();
      ui.show();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  // Mouse: click toggles. Touch: tap shows or hides the controls, double-tap on either side seeks.
  const lastTap = useRef({ t: 0, x: 0 });
  const onTap = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button) return;
    if (e.pointerType === 'mouse') return toggle();
    const w = e.currentTarget.clientWidth, now = e.timeStamp, double = now - lastTap.current.t < 300 && Math.abs(e.clientX - lastTap.current.x) < 80;
    lastTap.current = { t: now, x: e.clientX };
    if (double && e.clientX < w / 3) seekBy(-config.player.seekStepSeconds);
    else if (double && e.clientX > (w * 2) / 3) seekBy(config.player.seekStepSeconds);
    else if (ui.visible && playing) ui.hide(); else ui.show();
  };

  const visible = ui.visible && !ended;
  return (
    <div className={cx(s.stage, !visible && playing && s.idle)} onPointerMove={(e) => { if (e.pointerType === 'mouse') ui.show(); }} data-controls={visible} data-status={status}>
      <video ref={video} className={s.video} playsInline poster={details.heroImageUrl} aria-label={details.title}>
        {grant?.captions.map((t) => <track key={t.url} kind="captions" src={t.url} srcLang={t.language} label={t.label} />)}
      </video>
      <HandoffFrame done={(playing && !buffering) || !!error} />
      <div className={s.hit} onPointerUp={onTap} aria-hidden />
      <CaptionLayer video={video} language={prefs.captionsLanguage} ready={!!grant} raised={visible} />
      {buffering && !error && <div className={s.spinner} role="status"><span className="sr-only">Loading</span></div>}
      <AnimatePresence>{flash && <FlashIndicator key={flash.kind} flash={flash} />}</AnimatePresence>

      <div className={cx(s.top, visible && s.shown)} inert={!visible}><IconButton variant="bare" size="lg" tooltip={false} label="Back" onClick={onExit}><ArrowLeft /></IconButton></div>
      {forcedMute && playing && <Button variant="secondary" className={s.unmute} icon={<VolumeX aria-hidden />} onClick={() => c.toggleMute()}>Turn on sound</Button>}
      <div className={cx(s.bottom, visible && !error && s.shown)} inert={!visible || !!error}>
        <PlayerControls
          title={details.title} chapters={details.chapters} next={next} previous={previous} captions={prefs.captionsLanguage} fullscreen={fullscreen} onPip={pip}
          onSeek={seekBy} onToggle={toggle} onCaptions={setCaptions} onRate={(playbackRate) => savePrefs({ playbackRate })} onVolume={(volume) => savePrefs({ volume })}
          onFullscreen={toggleFullscreen} onGo={onGo} onBusy={setBusy}
        />
      </div>
      {ended && (
        <>
          <NextVideoOverlay next={next} autoplay={prefs.autoplayNext} onPlay={() => next && onGo(next)} onReplay={() => c.seek(0)} />
          <div className={cx(s.top, s.shown)}><IconButton variant="bare" size="lg" tooltip={false} label="Back" onClick={onExit}><ArrowLeft /></IconButton></div>
        </>
      )}
      {error && <PlayerErrorPanel {...error} onRetry={() => c.retry()} onExit={onExit} />}
    </div>
  );
}

function FlashIndicator({ flash }: { flash: Flash }) {
  const seek = flash.kind === 'back' || flash.kind === 'forward';
  return (
    <motion.div className={cx(s.flash, s[flash.kind])} aria-hidden initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: seek ? 1 : 1.25 }} transition={transition('controls')}>
      {seek ? <span>{flash.kind === 'back' ? '−' : '+'}{flash.amount}s</span> : flash.kind === 'play' ? <Play fill="currentColor" /> : <Pause fill="currentColor" />}
    </motion.div>
  );
}
export function PlayerErrorPanel({ title, message, retryable, onRetry, onExit }: { title: string; message: string; retryable: boolean; onRetry: () => void; onExit: () => void }) {
  return (
    <div className={s.error} role="alert">
      <h1>{title}</h1><p>{message}</p>
      <div>{retryable && <Button onClick={onRetry}>Try again</Button>}<Button variant="secondary" onClick={onExit}>Go back</Button></div>
    </div>
  );
}

/** Holds the picture carried over from a preview until the stream shows its own, so nothing flashes black. */
function HandoffFrame({ done }: { done: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(true);
  useLayoutEffect(() => { const el = host.current!; adoptFrame(el); return () => { setTimeout(() => { if (!el.isConnected) dropFrame(el); }); }; }, []);
  useEffect(() => {
    if (!done || !on) return;
    const t = setTimeout(() => setOn(false), duration.controls + 40);
    return () => clearTimeout(t);
  }, [done, on]);
  useEffect(() => { if (!on && host.current) dropFrame(host.current); }, [on]);
  return <div ref={host} className={cx(s.handoff, (done || !on) && s.handoffDone)} aria-hidden />;
}
