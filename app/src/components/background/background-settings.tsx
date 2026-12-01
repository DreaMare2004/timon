'use client';

import { useEffect, useRef, useState, useId } from 'react';
import { ImagePlus, RotateCcw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { t } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { ProviderSection, ProviderSettingRow } from '@/components/provider-page/provider-section';
import { Button } from '@/components/ui/button';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { ColorAction, SegmentedChoice } from '@/components/settings/row-controls';
import { useColorScheme } from '@/components/theme-provider';
import { BACKGROUND_PATTERNS } from './background-model';
import { BackgroundPattern } from './background-pattern';
import { BackgroundSurface, useBackground } from './background-provider';
import { BackgroundPhotoError, prepareBackgroundPhoto, uploadBackgroundPhoto } from './background-photo';

export function BackgroundSettings() {
  const { background, ready, update } = useBackground();
  const { scheme } = useColorScheme();
  const [themeColor, setThemeColor] = useState('#181b20');
  useEffect(() => {
    const sync = () => {
      const rgb = getComputedStyle(document.body).backgroundColor.match(/\d+/g);
      if (rgb && rgb.length >= 3) setThemeColor('#' + rgb.slice(0, 3).map(v => Number(v).toString(16).padStart(2, '0')).join(''));
    };
    sync();
    window.addEventListener('timon:theme-painted', sync);
    return () => window.removeEventListener('timon:theme-painted', sync);
  }, [scheme]);
  const [uploading, setUploading] = useState(false);
  const [open, setOpen] = useState(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const id = useId();
  const fileInput = useRef<HTMLInputElement>(null);
  const busy = !ready || uploading;
  const upload = async (file: File) => {
    setUploading(true);
    try {
      const dataUrl = await prepareBackgroundPhoto(file);
      if (!alive.current) return;
      const url = await uploadBackgroundPhoto(dataUrl);
      if (!alive.current) {
        void fetch(url, { method: 'DELETE' }).catch(() => {});
        return;
      }
      const old = background.photo;
      const ok = await update({ photo: url, mode: 'photo' });
      if (ok && old && old !== url) void fetch(old, { method: 'DELETE' }).catch(() => {});
    } catch (error) {
      const code = error instanceof BackgroundPhotoError ? error.code : 'decode';
      if (alive.current) toast.error(t(`appearance.background.errors.${code}`));
    } finally { if (alive.current) setUploading(false); }
  };
  const removePhoto = async () => {
    const old = background.photo;
    if (!old) return;
    const ok = await update({ photo: null, mode: 'pattern' });
    if (ok) void fetch(old, { method: 'DELETE' }).catch(() => {});
  };
  const status = background.mode === 'photo'
    ? t('appearance.background.photoStatus', { veil: Math.round(background.veil * 100) })
    : background.pattern === 'none'
      ? t('appearance.background.patterns.none')
      : t('appearance.background.patternStatus', { pattern: t(`appearance.background.patterns.${background.pattern}`), intensity: Math.round(background.intensity * 100) });
  const customColor = background.colors[scheme];
  // A settings card: what the canvas is now, its editor unfolded on "Adjust"
  // (in place, so the preview and the page behind stay in sight), and its colour.
  return <fieldset className="min-w-0" disabled={busy} data-background-settings="">
    <ProviderSection title={t('appearance.background.title')}>
      <ProviderSettingRow
        data-background-row="look"
        leading={<span aria-hidden="true" className="relative block h-8 w-12 overflow-hidden rounded-md"><BackgroundSurface background={background} /></span>}
        title={t(`appearance.background.${background.mode}`)}
        status={status}
        action={<Button type="button" size="sm" variant="ghost" className="h-8" aria-expanded={open} onClick={() => setOpen(v => !v)} data-background-adjust="">{open ? t('appearance.done') : t('appearance.change')}</Button>}
      >
        {open && <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_240px]">
          <div className="min-w-0 space-y-5">
            {/* A segmented control: one plate, the chosen side raised. */}
            <SegmentedChoice
              name="background-mode"
              label={t('appearance.background.title')}
              options={(['pattern', 'photo'] as const).map(id => ({ id, label: t(`appearance.background.${id}`) }))}
              value={background.mode}
              onChoose={(mode) => {
                if (mode === 'photo' && !background.photo) fileInput.current?.click();
                else void update({ mode });
              }}
            />
            {background.mode === 'pattern' && <>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label={t('appearance.background.pattern')}>
                {BACKGROUND_PATTERNS.map(pattern => <label key={pattern} className={cn('relative cursor-pointer overflow-hidden rounded-lg border bg-card', pattern === background.pattern ? 'border-primary ring-1 ring-primary' : 'border-transparent')}>
                  <div className="relative h-14 overflow-hidden" style={{ backgroundColor: background.colors[scheme] ?? 'hsl(var(--background))' }}><BackgroundPattern pattern={pattern} intensity={0.65} /></div>
                  <span className="flex items-center gap-1.5 bg-muted/30 px-2 py-2 text-[11px]"><input type="radio" name="background-pattern" value={pattern} checked={background.pattern === pattern} onChange={() => void update({ pattern })} className="accent-primary" />{t(`appearance.background.patterns.${pattern}`)}</span>
                </label>)}
              </div>
              {background.pattern !== 'none' && <label className="flex flex-col gap-2 text-xs" htmlFor={`${id}-intensity`}>
                <span className="flex justify-between">{t('appearance.background.intensity')}<output className="tabular-nums">{Math.round(background.intensity * 100)} %</output></span>
                <input id={`${id}-intensity`} type="range" min="0" max="65" value={Math.round(background.intensity * 100)} onChange={e => void update({ intensity: Number(e.target.value) / 100 })} className="w-full accent-primary" />
              </label>}
            </>}
            {(background.mode === 'photo' || uploading) && <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" variant="outline" onClick={() => fileInput.current?.click()}><ImagePlus aria-hidden />{t(uploading ? 'appearance.background.uploading' : 'appearance.background.replace')}</Button>
                {background.photo && <Button type="button" size="sm" variant="outline" onClick={() => void removePhoto()}><Trash2 aria-hidden />{t('appearance.background.remove')}</Button>}
              </div>
              <label className="flex flex-col gap-2 text-xs" htmlFor={`${id}-veil`}>
                <span className="flex justify-between">{t('appearance.background.veil')}<output className="tabular-nums">{Math.round(background.veil * 100)} %</output></span>
                <input id={`${id}-veil`} type="range" min="10" max="95" value={Math.round(background.veil * 100)} onChange={e => void update({ veil: Number(e.target.value) / 100 })} className="w-full accent-primary" />
              </label>
              <p className="text-[11px] text-muted-foreground">{t('appearance.background.photoHint')}</p>
            </div>}
          </div>
          <div className="relative h-40 min-w-0 overflow-hidden rounded-xl bg-foreground/[0.03]" aria-label={t('appearance.background.preview')}>
            <BackgroundSurface background={background} />
            <div className="absolute inset-x-4 bottom-4 rounded-lg bg-card p-3 shadow-elev-1"><span className="text-xs font-medium text-card-foreground">{t('appearance.background.preview')}</span><p className="mt-1 text-[11px] text-muted-foreground">{t('appearance.background.previewHint')}</p></div>
          </div>
        </div>}
      </ProviderSettingRow>
      <ProviderSettingRow
        data-background-row="color"
        title={t('appearance.background.color')}
        status={customColor ?? t('appearance.background.themeColor')}
        action={<ColorAction value={customColor ?? themeColor} label={t('appearance.background.color')} disabled={busy} onChange={hex => void update({ colors: { ...background.colors, [scheme]: hex } })} data-background-color="" />}
        menu={customColor ? (
          <DropdownMenuItem onSelect={() => void update({ colors: { ...background.colors, [scheme]: null } })} data-background-color-reset="">
            <RotateCcw aria-hidden />{t('appearance.background.useThemeColor')}
          </DropdownMenuItem>
        ) : undefined}
      />
    </ProviderSection>
    <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="sr-only" aria-label={t('appearance.background.upload')} onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; if (file) void upload(file); }} />
  </fieldset>;
}
