'use client';

import { useEffect, useMemo, useState, type FormEvent, type ReactElement } from 'react';
import * as Dropdown from '@radix-ui/react-dropdown-menu';
import { Check, Pencil, Save, Sparkles, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ProviderSection, ProviderSettingRow } from '@/components/provider-page/provider-section';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { useStoredLayout } from '@/hooks/use-stored-layout';
import { t } from '@/lib/i18n';
import { loadLayout, saveLayout } from '@/lib/ui-layout-store';
import {
  GLASS_PROFILES_SCOPE, MAX_GLASS_PROFILES, MAX_GLASS_PROFILE_NAME,
  editGlassProfiles, glassSettingsOf, newProfileId, readGlassProfiles, sameGlassSettings, writeGlassProfiles,
  type GlassProfile, type GlassSettings, type ProfileEdit,
} from '@/lib/glass-profiles';
import {
  APPEARANCE_EVENT, APPEARANCE_SCOPE, applyGlassAttributes, readNativeAppearance, type NativeAppearance,
} from '@/plugins-client/ui-theme-variants';

/** The saved glass profiles of the account, and one way to edit them. */
export function useGlassProfiles(): { profiles: GlassProfile[]; ready: boolean; edit: (edit: ProfileEdit) => Promise<boolean> } {
  const stored = useStoredLayout(GLASS_PROFILES_SCOPE);
  const profiles = useMemo(() => readGlassProfiles(stored.raw), [stored.raw]);
  const edit = async (change: ProfileEdit) => {
    let refused = false;
    const ok = await stored.update((raw: unknown) => {
      const next = editGlassProfiles(readGlassProfiles(raw), change);
      if (!next) { refused = true; return raw; }
      return writeGlassProfiles(next);
    });
    return ok && !refused;
  };
  return { profiles, ready: stored.ready, edit };
}

/**
 * Writes a profile into the Appearance row from outside the Appearance screen
 * (the Customize interface menu): read the row, lay the glass fields over it,
 * write it whole, then tell the theme and `<html>` — what the screen does for
 * its own changes. The screen, when open, follows the same event.
 */
export async function applyGlassSettings(settings: GlassSettings): Promise<boolean> {
  const out = await loadLayout({ scope: APPEARANCE_SCOPE, storage: null });
  if (!out.ok) return false;
  const next: NativeAppearance = { ...readNativeAppearance(out.raw), ...settings };
  if (!await saveLayout(next, { scope: APPEARANCE_SCOPE, storage: null })) return false;
  window.dispatchEvent(new CustomEvent(APPEARANCE_EVENT, { detail: next }));
  applyGlassAttributes(next);
  return true;
}

type NameDialogState = { kind: 'add' } | { kind: 'rename'; profile: GlassProfile };

/** The name of a profile, asked only once "Save as profile" or "Rename" is chosen. */
function NameDialog({ state, busy, onConfirm, onClose }: {
  state: NameDialogState | null;
  busy: boolean;
  onConfirm: (name: string) => void;
  onClose: () => void;
}): ReactElement {
  const [name, setName] = useState('');
  useEffect(() => { if (state) setName(state.kind === 'rename' ? state.profile.name : ''); }, [state]);
  const submit = (event: FormEvent): void => {
    event.preventDefault();
    if (name.trim()) onConfirm(name);
  };
  return (
    <Dialog open={state !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-sm" data-glass-profile-dialog={state?.kind}>
        <form onSubmit={submit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>{state?.kind === 'rename' ? t('appearance.glassProfiles.renameOne', { name: state.profile.name }) : t('appearance.glassProfiles.saveTitle')}</DialogTitle>
          </DialogHeader>
          <Input
            value={name}
            maxLength={MAX_GLASS_PROFILE_NAME}
            onChange={(event) => { setName(event.target.value); }}
            placeholder={t('appearance.glassProfiles.namePlaceholder')}
            aria-label={t('appearance.glassProfiles.namePlaceholder')}
            autoFocus
          />
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>{t('appearance.glassProfiles.cancel')}</Button>
            <Button type="submit" disabled={busy || !name.trim()}>{state?.kind === 'rename' ? t('appearance.glassProfiles.rename') : t('appearance.glassProfiles.saveConfirm')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteDialog({ profile, busy, onConfirm, onClose }: {
  profile: GlassProfile | null;
  busy: boolean;
  onConfirm: (profile: GlassProfile) => void;
  onClose: () => void;
}): ReactElement {
  return (
    <Dialog open={profile !== null} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="sm:max-w-sm" data-glass-profile-dialog="delete">
        <DialogHeader>
          <DialogTitle>{profile ? t('appearance.glassProfiles.deleteConfirm', { name: profile.name }) : ''}</DialogTitle>
        </DialogHeader>
        <DialogFooter>
          <Button type="button" variant="ghost" onClick={onClose}>{t('appearance.glassProfiles.cancel')}</Button>
          <Button type="button" variant="destructive" disabled={busy} onClick={() => { if (profile) onConfirm(profile); }}>{t('appearance.glassProfiles.deleteAction')}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** The general blur and transparency a set of glass settings holds, on one line. */
function settingsStatus(settings: GlassSettings): string {
  return t('appearance.glassTuningStatus', { blur: settings.glassBlur, transparency: settings.glassTransparency });
}

/**
 * Saved glass profiles on the Appearance screen, as a settings card: one row
 * per profile (its values, "Apply", and rename / overwrite / delete in its
 * "…" menu), then the current glass with "Save as profile". A name is asked
 * in a dialog, only once the gesture is made. `onApply` goes through the
 * screen's own write, so the row stays whole.
 */
export function GlassProfilesSection({ native, onApply }: { native: NativeAppearance; onApply: (settings: GlassSettings) => void }): ReactElement {
  const { profiles, ready, edit } = useGlassProfiles();
  const [naming, setNaming] = useState<NameDialogState | null>(null);
  const [deleting, setDeleting] = useState<GlassProfile | null>(null);
  const [busy, setBusy] = useState(false);
  const current = glassSettingsOf(native);
  const run = async (change: ProfileEdit, done?: () => void) => {
    setBusy(true);
    const ok = await edit(change);
    setBusy(false);
    if (!ok) { toast.error(t('appearance.glassProfiles.saveError')); return; }
    done?.();
  };
  const confirmName = (name: string) => {
    if (!naming) return;
    if (naming.kind === 'rename') void run({ kind: 'rename', id: naming.profile.id, name }, () => setNaming(null));
    else void run({ kind: 'add', id: newProfileId(), name, settings: current }, () => setNaming(null));
  };
  const full = profiles.length >= MAX_GLASS_PROFILES;
  return (
    <>
      <ProviderSection title={t('appearance.glassProfiles.title')} className="mt-6">
        {profiles.map((profile) => {
          const active = sameGlassSettings(profile.settings, current);
          return (
            <ProviderSettingRow
              key={profile.id}
              data-glass-profile={profile.id}
              data-glass-profile-active={active ? '' : undefined}
              title={<span className="truncate">{profile.name}</span>}
              status={active ? t('appearance.glassProfiles.active') : settingsStatus(profile.settings)}
              action={active ? (
                <Check aria-label={t('appearance.glassProfiles.active')} className="mx-2 size-4 text-primary" />
              ) : (
                <Button type="button" size="sm" variant="outline" className="h-8" disabled={busy} onClick={() => onApply(profile.settings)} title={t('appearance.glassProfiles.apply', { name: profile.name })} data-glass-profile-apply={profile.id}>
                  {t('appearance.glassProfiles.applyShort')}
                </Button>
              )}
              menuLabel={t('appearance.glassProfiles.more', { name: profile.name })}
              menu={(
                <>
                  <DropdownMenuItem disabled={busy} onSelect={() => setNaming({ kind: 'rename', profile })} data-glass-profile-rename={profile.id}>
                    <Pencil aria-hidden />{t('appearance.glassProfiles.renameMenu')}
                  </DropdownMenuItem>
                  <DropdownMenuItem disabled={busy || active} onSelect={() => void run({ kind: 'overwrite', id: profile.id, settings: current }, () => toast.success(t('appearance.glassProfiles.overwritten', { name: profile.name })))} data-glass-profile-overwrite={profile.id}>
                    <Save aria-hidden />{t('appearance.glassProfiles.overwriteMenu')}
                  </DropdownMenuItem>
                  <DropdownMenuItem variant="destructive" disabled={busy} onSelect={() => setDeleting(profile)} data-glass-profile-delete={profile.id}>
                    <Trash2 aria-hidden />{t('appearance.glassProfiles.deleteMenu')}
                  </DropdownMenuItem>
                </>
              )}
            />
          );
        })}
        <ProviderSettingRow
          data-glass-profile-current=""
          title={t('appearance.glassProfiles.current')}
          status={full ? t('appearance.glassProfiles.full') : settingsStatus(current)}
          action={full ? undefined : (
            <Button type="button" size="sm" variant="outline" className="h-8" disabled={busy || !ready} onClick={() => setNaming({ kind: 'add' })} data-glass-profile-save="">
              {t('appearance.glassProfiles.saveAs')}
            </Button>
          )}
        />
      </ProviderSection>
      <NameDialog state={naming} busy={busy} onConfirm={confirmName} onClose={() => setNaming(null)} />
      <DeleteDialog profile={deleting} busy={busy} onConfirm={(profile) => void run({ kind: 'remove', id: profile.id }, () => setDeleting(null))} onClose={() => setDeleting(null)} />
    </>
  );
}

/** Same look as the menu's own items (`theme-toggle.tsx`). */
const MENU_ITEM = 'flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-xs outline-none focus:bg-muted';

/** The saved glass profiles in the Customize interface menu, one click to apply; nothing when none is saved. */
export function GlassProfilesMenuSection(): ReactElement | null {
  const { profiles } = useGlassProfiles();
  if (profiles.length === 0) return null;
  return (
    <>
      <Dropdown.Label className="mt-2 px-3 py-2 text-xs font-medium">{t('appearance.glassProfiles.title')}</Dropdown.Label>
      {profiles.map((profile) => (
        <Dropdown.Item
          key={profile.id}
          data-glass-profile-item={profile.id}
          className={MENU_ITEM}
          onSelect={() => { void applyGlassSettings(profile.settings).then((ok) => { if (!ok) toast.error(t('appearance.glassProfiles.saveError')); }); }}
        >
          <Sparkles className="size-4" /><span className="min-w-0 flex-1 truncate">{profile.name}</span>
        </Dropdown.Item>
      ))}
    </>
  );
}
