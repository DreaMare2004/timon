'use client';

import { useEffect, useRef, useState, type ReactElement } from 'react';
import { Minus, Plus, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ProviderSection, ProviderSettingRow } from '@/components/provider-page/provider-section';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { t } from '@/lib/i18n';
import { DEFAULT_UI_ZOOM, formatUiZoom, readUiZoom, stepUiZoom, subscribeUiZoom, type UiZoomDirection, type UiZoomState } from '@/lib/ui-zoom';

/**
 * "Interface size" (desktop app): how large Timon's text and controls are in
 * every window of this computer. Rendered only where the shell answers, so
 * the web and an older desktop never see it. The keys and Ctrl+wheel change
 * the same size: the control follows them while Settings is open.
 */
export function InterfaceSizeSetting(): ReactElement | null {
  const [zoom, setZoom] = useState<UiZoomState | null>(null);
  const [saving, setSaving] = useState(false);
  // Settings can close while the shell is still answering: no state is set on an unmounted control.
  const aliveRef = useRef(true);
  useEffect(() => {
    aliveRef.current = true;
    void readUiZoom().then((state) => { if (aliveRef.current && state) setZoom(state); });
    const stop = subscribeUiZoom((factor) => { if (aliveRef.current) setZoom((old) => (old ? { ...old, factor } : old)); });
    return () => { aliveRef.current = false; stop(); };
  }, []);
  if (zoom === null) return null;

  const { factor, steps } = zoom;
  const apply = async (change: () => Promise<number | null>): Promise<void> => {
    setSaving(true);
    const next = await change();
    if (!aliveRef.current) return;
    setSaving(false);
    if (next === null) { toast.error(t('appearance.zoomError')); return; }
    setZoom((old) => (old ? { ...old, factor: next } : old));
  };
  const step = (direction: UiZoomDirection) => { void apply(() => stepUiZoom(direction)); };
  const smallest = steps[0] ?? factor;
  const largest = steps[steps.length - 1] ?? factor;
  const control = (name: UiZoomDirection, label: string, glyph: ReactElement, disabled: boolean) => (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button type="button" variant="ghost" size="icon" className="size-8" aria-label={label} disabled={saving || disabled} onClick={() => step(name)} data-interface-size={name}>
          {glyph}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );

  return (
    <div data-interface-size-setting="">
      <ProviderSection title={t('appearance.zoomTitle')}>
        <ProviderSettingRow
          title={t('appearance.zoomRow')}
          status={<span className="tabular-nums" data-interface-size="value">{formatUiZoom(factor)}</span>}
          action={(
            <TooltipProvider delayDuration={300}>
              <div className="flex items-center gap-0.5">
                {control('out', t('appearance.zoomOut'), <Minus aria-hidden="true" />, factor <= smallest)}
                {control('in', t('appearance.zoomIn'), <Plus aria-hidden="true" />, factor >= largest)}
                {control('reset', t('appearance.zoomReset'), <RotateCcw aria-hidden="true" />, factor === DEFAULT_UI_ZOOM)}
              </div>
            </TooltipProvider>
          )}
        />
      </ProviderSection>
    </div>
  );
}
