'use client';

import { useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { BackgroundSettings } from '@/components/background/background-settings';
import { toast } from 'sonner';
import { fetchMe, type UserPrefs } from '@/lib/auth';
import { sharedGet } from '@/lib/shared-read';
import {
  appearanceOptions,
  layoutSelection,
  themeSelection,
  type AppearanceCatalogRow,
} from '@/lib/appearance-options';
import { useCapabilities } from '@/lib/capabilities';
import { t } from '@/lib/i18n';
import { syncClientPlugins } from '@/lib/plugin-host/loader';
import { loadLayout, saveLayout } from '@/lib/ui-layout-store';
import {
  THEME_VARIANTS, APPEARANCE_SCOPE, APPEARANCE_EVENT, DEFAULT_APPEARANCE,
  ambientShades, appearancePreviewVars, applyGlassAttributes, customPrimaryShades, hslTripleToHex, readNativeAppearance,
  type NativeAppearance,
} from './ui-theme-variants';
import { RotateCcw } from 'lucide-react';
import { ProviderSection, ProviderSettingRow } from '@/components/provider-page/provider-section';
import { Button } from '@/components/ui/button';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { ColorAction, SegmentedChoice } from '@/components/settings/row-controls';
import { useColorScheme } from '@/components/theme-provider';
import { cn } from '@/lib/utils';
import { GLASS_SCOPES, GLASS_TUNING_ENABLED } from '@/lib/glass-scope';
import { GlassTuningSettings } from './ui-theme-glass-tuning';
import { DockIconSetting } from './ui-theme-dock-icon';
import { InterfaceSizeSetting } from './ui-theme-zoom';
import { GlassProfilesSection } from '@/components/glass-profiles';
import { mascotAnimationPref, useMascotAnimation } from '@/components/mascot/mascot-animation-pref';
import { MASCOT_STYLES, mascotStylePref, useMascotStyle, useWebGL2, type MascotStyle } from '@/components/mascot/mascot-style-pref';

type CatalogPayload = { plugins?: AppearanceCatalogRow[] };

const MASCOT_STYLE_KEYS: Record<MascotStyle, string> = {
  '3d': 'appearance.mascotsStyle3d',
  '2d': 'appearance.mascotsStyle2d',
};

/**
 * "Animate mascots" and "Mascot style": the live states of the agents'
 * mascots (docs/AGENT-MASCOT.md), and whether they are drawn in 3D or 2D.
 */
export function MascotAnimationSetting(): ReactElement {
  const animate = useMascotAnimation();
  const style = useMascotStyle();
  const webgl2 = useWebGL2();
  const chooseStyle = (next: MascotStyle): void => {
    void mascotStylePref().set(next).then((ok) => { if (!ok) toast.error(t('appearance.saveError')); });
  };
  return (
    <ProviderSection title={t('appearance.mascotsTitle')}>
      <ProviderSettingRow
        title={t('appearance.mascotsAnimate')}
        action={(
          <Switch
            checked={animate}
            aria-label={t('appearance.mascotsAnimate')}
            onCheckedChange={(v) => { void mascotAnimationPref().set(v).then((ok) => { if (!ok) toast.error(t('appearance.saveError')); }); }}
            data-mascot-animation-switch=""
          />
        )}
      />
      <ProviderSettingRow
        data-mascot-style-choice=""
        title={t('appearance.mascotsStyle')}
        status={webgl2 ? undefined : <span data-mascot-style-no-webgl="">{t('appearance.mascotsStyleNoWebgl')}</span>}
        action={(
          <SegmentedChoice
            name="mascot-style"
            label={t('appearance.mascotsStyle')}
            options={MASCOT_STYLES.map((id) => ({ id, label: t(MASCOT_STYLE_KEYS[id]) }))}
            value={style}
            onChoose={chooseStyle}
          />
        )}
      />
    </ProviderSection>
  );
}

/** The fields `applyGlassAttributes` mirrors onto <html>. */
const GLASS_ATTRIBUTE_FIELDS = new Set<string>(['glass', 'glassBubbles', 'glassScope', 'widgetsBorderless', 'widgetsTransparent']);

/** The native canvas of each scheme (`--surface-0`), seeding a picker that holds no colour yet. */
const NATIVE_CANVAS = { dark: hslTripleToHex('220 12% 11%'), light: hslTripleToHex('220 14% 97%') } as const;

/**
 * Theme or layout: the chosen one at the left, the others in a select at the
 * right. One option alone is a state, not a choice.
 */
function ChoiceRow({ name, title, empty, options, value, disabled, onChoose }: {
  name: string;
  title: string;
  empty: string;
  options: readonly { id: string; label: string }[];
  value: string;
  disabled: boolean;
  onChoose: (id: string) => void;
}): ReactElement {
  const chosen = options.find((option) => option.id === value);
  return (
    <ProviderSettingRow
      data-appearance-choice={name}
      title={title}
      status={options.length === 0 ? empty : options.length === 1 ? chosen?.label ?? options[0]?.label : undefined}
      action={options.length > 1 ? (
        <Select value={chosen ? value : undefined} onValueChange={onChoose} disabled={disabled}>
          <SelectTrigger className="h-8 w-48 text-xs" aria-label={title}><SelectValue /></SelectTrigger>
          <SelectContent align="end">
            {options.map((option) => <SelectItem key={option.id} value={option.id}>{option.label}</SelectItem>)}
          </SelectContent>
        </Select>
      ) : undefined}
    />
  );
}

/**
 * Own settings category of `@timon/ui-theme` (`settings.section`). One
 * Appearance screen lists both themes and layouts; the topbar moon/sun
 * toggle writes `scheme` on its own, outside this page.
 */
export function AppearanceSettings(): ReactElement {
  const caps = useCapabilities();
  const { scheme } = useColorScheme();
  const [native, setNative] = useState<NativeAppearance>(DEFAULT_APPEARANCE);
  const [variantReady, setVariantReady] = useState(false);
  useEffect(() => { void loadLayout({ scope: APPEARANCE_SCOPE, storage: null }).then((out) => {
    if (!out.ok) return;
    const loaded = readNativeAppearance(out.raw);
    nativeRef.current = loaded;
    committedRef.current = loaded;
    setNative(loaded);
    setVariantReady(true);
  }); }, []);
  // A profile applied from the Customize interface menu writes the row from
  // outside: follow it, unless a drag of this screen is still in flight.
  useEffect(() => {
    const onExternal = (event: Event) => {
      if (previewFrame.current !== null || Object.keys(pendingPatch.current).length > 0) return;
      const next = readNativeAppearance((event as CustomEvent).detail);
      nativeRef.current = next;
      committedRef.current = next;
      setNative(next);
    };
    window.addEventListener(APPEARANCE_EVENT, onExternal);
    return () => window.removeEventListener(APPEARANCE_EVENT, onExternal);
  }, []);
  const variant = native.variant;
  // Always the whole row: the scope holds variant, colour and glass together,
  // and a write of one field alone would erase the others.
  // `nativeRef` runs ahead of the render during a drag (the latest pixel);
  // `committedRef` is the row last handed to the theme.
  const nativeRef = useRef(native);
  const committedRef = useRef(native);
  // A drag paints inline custom properties on <html>, at most once a frame;
  // the theme's stylesheet is rewritten once, when the row is written.
  const previewFrame = useRef<number | null>(null);
  const previewKeys = useRef<string[]>([]);
  const paintPreview = (next: NativeAppearance) => {
    const root = document.documentElement;
    const vars = appearancePreviewVars(next, root.classList.contains('light') ? 'light' : 'dark');
    for (const key of previewKeys.current) if (!(key in vars)) root.style.removeProperty(key);
    for (const [key, value] of Object.entries(vars)) root.style.setProperty(key, value);
    previewKeys.current = Object.keys(vars);
  };
  const clearPreview = () => {
    if (previewFrame.current !== null) { cancelAnimationFrame(previewFrame.current); previewFrame.current = null; }
    const keys = previewKeys.current;
    previewKeys.current = [];
    if (keys.length === 0) return;
    // Two frames: the theme's new stylesheet is painted before the inline values leave, so nothing flashes back.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (previewKeys.current.length > 0) return;
      for (const key of keys) document.documentElement.style.removeProperty(key);
    }));
  };
  const persistNative = async (patch: Partial<NativeAppearance>) => {
    // Changing the site-wide widget style dates it: every widget's own choice made
    // before now gives way to it, on every page, without opening a single layout.
    const restyles = 'widgetsBorderless' in patch || 'widgetsTransparent' in patch;
    const next = { ...nativeRef.current, ...patch, ...(restyles ? { widgetsStyleAt: Date.now() } : {}) };
    const previous = committedRef.current;
    // Only a switch of the glass or of the widget style concerns <html>'s
    // attributes; announcing it re-renders every widget, so a colour does not.
    const restyled = Object.keys(patch).some((key) => GLASS_ATTRIBUTE_FIELDS.has(key));
    setNative(next);
    nativeRef.current = next;
    committedRef.current = next;
    window.dispatchEvent(new CustomEvent(APPEARANCE_EVENT, { detail: next }));
    if (restyled) applyGlassAttributes(next);
    clearPreview();
    const ok = await saveLayout(next, { scope: APPEARANCE_SCOPE, storage: null });
    if (ok) return;
    toast.error(t('appearance.saveError'));
    setNative(previous);
    nativeRef.current = previous;
    committedRef.current = previous;
    window.dispatchEvent(new CustomEvent(APPEARANCE_EVENT, { detail: previous }));
    if (restyled) applyGlassAttributes(previous);
  };
  const chooseVariant = async (id: NativeAppearance['variant']) => {
    setSaving(true);
    await persistNative({ variant: id });
    setSaving(false);
  };
  // Pickers and sliders fire on every pixel of a drag: the page previews it
  // through inline properties, the row is written once the hand stops.
  const primaryTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pendingPatch = useRef<Partial<NativeAppearance>>({});
  const previewPatch = (patch: Partial<NativeAppearance>) => {
    // The state follows at once: a controlled input whose state lags is put
    // back to its old value by React, and the picker jumps under the hand.
    nativeRef.current = { ...nativeRef.current, ...patch };
    setNative(nativeRef.current);
    if (previewFrame.current === null) previewFrame.current = requestAnimationFrame(() => {
      previewFrame.current = null;
      paintPreview(nativeRef.current);
    });
    pendingPatch.current = { ...pendingPatch.current, ...patch };
    if (primaryTimer.current) clearTimeout(primaryTimer.current);
    primaryTimer.current = setTimeout(() => { const flushed = pendingPatch.current; pendingPatch.current = {}; void persistNative(flushed); }, 400);
  };
  const previewPrimary = (hex: string) => previewPatch({ primary: hex });
  // A reset writes at once: a pending drag of the same field must not land after it.
  const resetField = (patch: Partial<NativeAppearance>) => {
    if (primaryTimer.current) clearTimeout(primaryTimer.current);
    const flushed = { ...pendingPatch.current, ...patch };
    pendingPatch.current = {};
    void persistNative(flushed);
  };
  useEffect(() => () => {
    if (primaryTimer.current) clearTimeout(primaryTimer.current);
    if (previewFrame.current !== null) cancelAnimationFrame(previewFrame.current);
    for (const key of previewKeys.current) document.documentElement.style.removeProperty(key);
  }, []);
  const activeVariant = THEME_VARIANTS.find((v) => v.id === variant) ?? THEME_VARIANTS[1];
  const pickerValue = native.primary ?? hslTripleToHex(scheme === 'light' ? activeVariant.light : activeVariant.dark);
  const shades = native.primary ? customPrimaryShades(native.primary) : null;
  const [catalog, setCatalog] = useState<AppearanceCatalogRow[]>([]);
  const [prefs, setPrefs] = useState<UserPrefs | null>(null);
  const [saving, setSaving] = useState(false);
  const [styleOpen, setStyleOpen] = useState(false);

  const load = useCallback(async () => {
    const [me, pluginsRes] = await Promise.all([
      fetchMe(),
      sharedGet('/api/ui/plugins').catch(() => null),
    ]);
    setPrefs(me.prefs);
    if (!pluginsRes?.ok) {
      setCatalog([]);
      return;
    }
    const body = await pluginsRes.json() as CatalogPayload;
    setCatalog(body.plugins ?? []);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const themes = useMemo(() => appearanceOptions('theme', caps, catalog), [caps, catalog]);
  const layouts = useMemo(() => appearanceOptions('layout', caps, catalog), [caps, catalog]);
  const selectedTheme = themeSelection(prefs?.theme ?? '', themes);
  const selectedLayout = layoutSelection(prefs?.layout ?? '', layouts);

  const choose = useCallback(async (patch: { theme?: string; layout?: string }) => {
    setSaving(true);
    try {
      const response = await fetch('/api/ui/prefs', {
        method: 'PUT', headers: { 'content-type': 'application/json' },
        body: JSON.stringify(patch), cache: 'no-store',
      });
      if (!response.ok) throw new Error('save failed');
      const body = await response.json() as { prefs?: UserPrefs };
      if (body.prefs) setPrefs(body.prefs);
      await syncClientPlugins();
    } catch { toast.error(t('appearance.saveError')); }
    finally { setSaving(false); }
  }, []);

  const busy = saving || !variantReady;
  const glassScopeKey = (scope: string) => (scope === 'island' ? 'Island' : scope === 'widgets' ? 'Widgets' : 'Both');
  return (
    <div className="flex max-w-3xl flex-col gap-6">
      {/* First: the answer to a screen that reads too small, whatever the theme. */}
      <InterfaceSizeSetting />
      {selectedTheme === '@timon/ui-theme' && <ProviderSection title={t('appearance.styleTitle')}>
        <ProviderSettingRow
          data-appearance-row="style"
          title={t('appearance.styleRow')}
          status={t(`appearance.variants.${activeVariant.id}.name`)}
          action={(
            <Button type="button" size="sm" variant="ghost" className="h-8" disabled={busy} aria-expanded={styleOpen} onClick={() => setStyleOpen((open) => !open)} data-appearance-adjust="style">
              {styleOpen ? t('appearance.done') : t('appearance.change')}
            </Button>
          )}
        >
          {styleOpen && <div role="radiogroup" aria-label={t('appearance.styleRow')} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {THEME_VARIANTS.map((v) => <label key={v.id} className={cn('cursor-pointer overflow-hidden border bg-card transition-colors', variant === v.id ? 'border-primary ring-1 ring-primary' : 'border-border hover:border-muted-foreground', busy && 'pointer-events-none opacity-60')} style={{ borderRadius: v.radius }}>
              <div aria-hidden="true" className="flex h-16 gap-2 bg-background p-3">
                <div className="w-4 bg-muted" style={{ borderRadius: v.radius * 0.6 }} />
                <div className="flex flex-1 flex-col justify-center gap-2"><span className="h-1.5 w-3/4 rounded-sm bg-muted-foreground/30" /><span className="h-1.5 w-1/2 rounded-sm bg-muted-foreground/20" /><span className="mt-1 h-3 w-10" style={{ background: `hsl(${scheme === 'light' ? v.light : v.dark})`, borderRadius: v.radius * 0.6 }} /></div>
              </div>
              <div className="px-3 py-2.5"><span className="flex items-center gap-2 text-[13px] font-medium"><input type="radio" name="native-variant" checked={variant === v.id} disabled={busy} onChange={() => void chooseVariant(v.id)} className="accent-primary" />{t(`appearance.variants.${v.id}.name`)}</span><span className="mt-1 block text-[11px] text-muted-foreground">{t(`appearance.variants.${v.id}.description`)}</span></div>
            </label>)}
          </div>}
        </ProviderSettingRow>
        <ProviderSettingRow
          data-appearance-row="primary"
          title={t('appearance.primaryTitle')}
          status={shades ? (
            <span className="flex items-center gap-1.5" title={t('appearance.primaryShades')}>
              <span aria-hidden="true" className="size-3 rounded-sm ring-1 ring-inset ring-foreground/15" style={{ background: `hsl(${shades.dark})` }} />
              <span aria-hidden="true" className="size-3 rounded-sm ring-1 ring-inset ring-foreground/15" style={{ background: `hsl(${shades.light})` }} />
              {native.primary}
            </span>
          ) : t('appearance.primaryDefault')}
          action={<ColorAction value={pickerValue} label={t('appearance.primaryColor')} disabled={busy} onChange={previewPrimary} data-appearance-color="primary" />}
          menu={native.primary ? (
            <DropdownMenuItem disabled={saving} onSelect={() => resetField({ primary: null })} data-appearance-reset="primary">
              <RotateCcw aria-hidden />{t('appearance.primaryReset')}
            </DropdownMenuItem>
          ) : undefined}
        />
        {(['dark', 'light'] as const).map((mode) => {
          const field = mode === 'dark' ? 'tintDark' : 'tintLight';
          const value = native[field];
          const levels = value ? ambientShades(value, mode, parseFloat((mode === 'dark' ? activeVariant.borderDark : activeVariant.borderLight).split(' ')[2] ?? '0')) : null;
          const title = t(mode === 'dark' ? 'appearance.tintDarkTitle' : 'appearance.tintLightTitle');
          return (
            <ProviderSettingRow
              key={mode}
              data-appearance-row={field}
              title={title}
              status={levels ? (
                <span className="flex items-center gap-1" title={t('appearance.tintLevels')}>
                  {(['--chrome', '--surface-sunken', '--surface-0', '--surface-1', '--surface-2', '--surface-4', '--border'] as const).map((token) => (
                    <span key={token} aria-hidden="true" className="size-3 rounded-sm ring-1 ring-inset ring-foreground/15" style={{ background: `hsl(${levels[token]})` }} />
                  ))}
                </span>
              ) : t('appearance.tintNative')}
              action={<ColorAction value={value ?? (mode === 'dark' ? NATIVE_CANVAS.dark : NATIVE_CANVAS.light)} label={title} disabled={busy} onChange={(hex) => previewPatch({ [field]: hex })} data-appearance-color={field} />}
              menu={value ? (
                <DropdownMenuItem disabled={saving} onSelect={() => resetField({ [field]: null })} data-appearance-reset={field}>
                  <RotateCcw aria-hidden />{t('appearance.tintReset')}
                </DropdownMenuItem>
              ) : undefined}
            />
          );
        })}
      </ProviderSection>}
      <ProviderSection title={t('appearance.widgetsTitle')}>
        <ProviderSettingRow
          title={t('appearance.widgetsBorderless')}
          action={<Switch checked={native.widgetsBorderless} disabled={!variantReady} aria-label={t('appearance.widgetsBorderless')} onCheckedChange={(v) => { void persistNative({ widgetsBorderless: v }); }} data-appearance-switch="widgetsBorderless" />}
        />
        <ProviderSettingRow
          title={t('appearance.widgetsTransparent')}
          action={<Switch checked={native.widgetsTransparent} disabled={!variantReady} aria-label={t('appearance.widgetsTransparent')} onCheckedChange={(v) => { void persistNative({ widgetsTransparent: v }); }} data-appearance-switch="widgetsTransparent" />}
        />
      </ProviderSection>
      <div>
        <ProviderSection title={t('appearance.glassTitle')}>
          <ProviderSettingRow
            title={t('appearance.glassChrome')}
            action={<Switch checked={native.glass} disabled={!variantReady} aria-label={t('appearance.glassChrome')} onCheckedChange={(v) => { void persistNative({ glass: v }); }} data-appearance-switch="glass" />}
          />
          <ProviderSettingRow
            title={t('appearance.glassBubbles')}
            action={<Switch checked={native.glassBubbles} disabled={!variantReady} aria-label={t('appearance.glassBubbles')} onCheckedChange={(v) => { void persistNative({ glassBubbles: v }); }} data-appearance-switch="glassBubbles" />}
          />
          {/* Where the glass sits: the default each island follows until its menu says otherwise. */}
          <ProviderSettingRow
            data-appearance-row="glassScope"
            title={t('appearance.glassScope')}
            action={(
              <SegmentedChoice
                name="glass-scope"
                label={t('appearance.glassScope')}
                options={GLASS_SCOPES.map((id) => ({ id, label: t(`appearance.glassScope${glassScopeKey(id)}`) }))}
                value={native.glassScope}
                disabled={!native.glass || !variantReady}
                onChoose={(scope) => { void persistNative({ glassScope: scope }); }}
              />
            )}
          />
        </ProviderSection>
        {/* Hidden until finished (`GLASS_TUNING_ENABLED`). */}
        {GLASS_TUNING_ENABLED && <>
          <GlassTuningSettings
            native={native}
            disabled={(!native.glass && !native.glassBubbles) || !variantReady}
            scheme={scheme === 'light' ? 'light' : 'dark'}
            onPreview={previewPatch}
            onReset={resetField}
          />
          <GlassProfilesSection native={native} onApply={(settings) => resetField(settings)} />
        </>}
      </div>
      <MascotAnimationSetting />
      <DockIconSetting />
      <BackgroundSettings />
      <ProviderSection title={t('appearance.themeLayoutTitle')}>
        <ChoiceRow
          name="theme"
          title={t('appearance.theme')}
          empty={t('appearance.emptyThemes')}
          options={themes}
          value={selectedTheme}
          disabled={saving}
          onChoose={(id) => { void choose({ theme: id }); }}
        />
        <ChoiceRow
          name="layout"
          title={t('appearance.layout')}
          empty={t('appearance.emptyLayouts')}
          options={layouts}
          value={selectedLayout}
          disabled={saving}
          onChoose={(id) => { void choose({ layout: id }); }}
        />
      </ProviderSection>
    </div>
  );
}
