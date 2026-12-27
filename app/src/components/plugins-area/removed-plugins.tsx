'use client';

/** The plugins shipped with Timon that were uninstalled: absent, not off, each with its way back. */
import { useState, type ReactElement } from 'react';
import { toast } from 'sonner';
import { ProviderSettingRow } from '@/components/provider-page/provider-section';
import { Button } from '@/components/ui/button';
import { t } from '@/lib/i18n';
import { removedPluginWords } from '@/lib/plugin-gallery';
import { reinstallPlugin, type RemovedPlugin } from '@/lib/plugin-uninstall';

export function RemovedPlugins({ plugins, onRestored }: { plugins: readonly RemovedPlugin[]; onRestored: () => Promise<void> }): ReactElement | null {
  const [busy, setBusy] = useState<string | null>(null);
  if (plugins.length === 0) return null;

  const reinstall = async (plugin: RemovedPlugin): Promise<void> => {
    setBusy(plugin.id);
    try {
      await reinstallPlugin(plugin.id);
      toast.success(t('pluginsInstalled.reinstalled', { name: plugin.label ?? plugin.id }));
      // Applied already: a list that fails to reload is caught up by the next event.
      await onRestored().catch(() => {});
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('pluginsInstalled.reinstallFailed'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <section className="mt-7" data-group="removed">
      <header className="mb-2 flex min-h-[34px] flex-wrap items-center gap-2.5">
        <h2 className="m-0 text-[14.5px] font-semibold">
          {t('pluginsInstalled.removed')} <span className="font-normal tabular-nums text-muted-foreground">{plugins.length}</span>
        </h2>
      </header>
      <div className="rounded-[20px] bg-card p-2">
        {plugins.map((plugin) => {
          const { name, description } = removedPluginWords(plugin);
          return (
            <ProviderSettingRow
              key={plugin.id}
              data-removed-plugin={plugin.id}
              title={name}
              status={description ?? undefined}
              action={(
                <Button type="button" size="sm" variant="secondary" disabled={busy !== null} aria-label={t('pluginsInstalled.reinstallNamed', { name })} onClick={() => void reinstall(plugin)}>
                  {t('pluginsInstalled.reinstall')}
                </Button>
              )}
            />
          );
        })}
      </div>
    </section>
  );
}
