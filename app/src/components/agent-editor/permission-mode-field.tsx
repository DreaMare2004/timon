'use client';

/**
 * The agent's permission mode, as a segmented choice.
 *
 * A backend that arbitrates its own tool uses (`selfManagedPermissions`, today
 * opencode) never reads this mode: leaving the choice clickable let a user pick
 * `plan` and believe the agent was read-only (TIM-0126). The choice is then
 * frozen and says where the rules really live. The saved value is kept as is,
 * so switching the agent back to another backend restores it.
 *
 * A backend that honours only some modes (`supportedPermissionModes`) offers
 * only those: `auto` only when its CLI has a judge of its own. A stored mode
 * outside them runs as another one (`auto` as acceptEdits, the rest as plan):
 * that one is checked and the field says why, instead of showing no choice.
 */
import React from 'react';
import { TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import { t } from '@/lib/i18n';
import { offeredPermissionModes, unsupportedModeRunsAs } from '@/lib/backends';
import { permissionModeHint, permissionModeLabel } from '@/lib/permission-modes';

// `default` is listed because it is what an agent without a stored mode runs
// in (claude gets no `--permission-mode`, the daemon reads `default`): leaving
// it out made the editor check `auto` on such an agent while the mission asked
// before every sensitive tool.
export const PERMISSION_MODES = ['default', 'auto', 'acceptEdits', 'plan', 'bypassPermissions'] as const;

/** The mode an agent runs in, as the daemon resolves an empty `permission_mode`. */
export function agentPermissionMode(stored: string | null | undefined): string {
  return stored || 'default';
}

export function PermissionModeField({
  value,
  onChange,
  ignored,
  supported = null,
}: {
  value: string;
  onChange: (mode: string) => void;
  /** The backend applies its own permission configuration. */
  ignored: boolean;
  /** The only modes the backend honours; null = every mode. */
  supported?: readonly string[] | null;
}): React.ReactElement {
  const modes = offeredPermissionModes(PERMISSION_MODES, supported);
  const runsAs = ignored ? null : unsupportedModeRunsAs(supported, value);
  const checked = runsAs ?? value;
  return (
    <div className="flex flex-col gap-2">
      <div
        role="radiogroup"
        aria-label={t('editPage.permissionModeLabel')}
        aria-disabled={ignored || undefined}
        className={cn(
          'inline-flex w-fit flex-wrap gap-0.5 rounded-lg border border-border bg-muted/40 p-0.5',
          ignored && 'opacity-50',
        )}
      >
        {modes.map((m) => (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={checked === m}
            data-mode={m}
            title={permissionModeHint(m) ?? undefined}
            disabled={ignored}
            onClick={() => onChange(m)}
            className={cn(
              'rounded-md px-3 py-1.5 text-[11.5px] transition-colors disabled:cursor-not-allowed',
              checked === m
                ? 'bg-primary text-primary-foreground'
                : 'text-muted-foreground enabled:hover:text-foreground',
            )}
          >
            {permissionModeLabel(m)}
          </button>
        ))}
      </div>
      {ignored && (
        <p
          role="note"
          data-permission-mode-ignored
          className="flex items-start gap-1.5 rounded-md bg-amber-500/10 px-2.5 py-2 text-[12px] text-amber-900 dark:text-amber-200"
        >
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span>{t('editPage.permissionModeIgnored')}</span>
        </p>
      )}
      {runsAs && runsAs !== 'auto' && (
        <p
          role="note"
          data-permission-mode-runs-as={runsAs}
          className="flex items-start gap-1.5 rounded-md bg-amber-500/10 px-2.5 py-2 text-[12px] text-amber-900 dark:text-amber-200"
        >
          <TriangleAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden />
          <span>
            {runsAs === 'acceptEdits'
              ? t('editPage.permissionModeRunsAsAcceptEdits')
              : t('editPage.permissionModeRunsAsPlan', { mode: value || 'default' })}
          </span>
        </p>
      )}
    </div>
  );
}
