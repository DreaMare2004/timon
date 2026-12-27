import { createElement, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Check, Copy, LoaderCircle } from 'lucide-react';
import { Button, Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, Input, Label, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@timon/ui';
import { copyToClipboard, toast } from '@timon/system';
import type { AgentChoice } from './api.js';
import { t } from './strings.js';

/** Runs a gesture: one at a time, and its refusal as a sentence. */
export function useGesture(): { busy: boolean; run: (work: () => Promise<void>) => Promise<boolean> } {
  const [busy, setBusy] = useState(false);
  const running = useRef(false);
  const run = async (work: () => Promise<void>): Promise<boolean> => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    try { await work(); return true; }
    catch (error) { toast.error((error as Error).message); return false; }
    finally { running.current = false; setBusy(false); }
  };
  return { busy, run };
}

export function AgentSelect({ id, agents, value, disabled, onChange, className }: {
  id?: string; agents: readonly AgentChoice[]; value: string; disabled?: boolean; onChange: (agent: string) => void; className?: string;
}): ReactElement {
  // The agent of a connection may be gone from the list: its name still says who was chosen.
  const all = value && !agents.some(({ name }) => name === value) ? [...agents, { name: value, label: value }] : agents;
  return (
    <Select value={value} onValueChange={onChange} disabled={disabled}>
      <SelectTrigger id={id} className={className} aria-label={t('agent.row')}><SelectValue placeholder={t('agent.choose')} /></SelectTrigger>
      <SelectContent>{all.map(({ name, label }) => <SelectItem key={name} value={name}>{label}</SelectItem>)}</SelectContent>
    </Select>
  );
}

/** A value to carry elsewhere, its copy picto inside the field. */
export function CopyField({ label, value }: { label: string; value: string }): ReactElement {
  const [copied, setCopied] = useState(false);
  const copy = async (): Promise<void> => {
    if (!await copyToClipboard(value)) return;
    setCopied(true);
    setTimeout(() => setCopied(false), 1_500);
  };
  const Icon = copied ? Check : Copy;
  const action = t(copied ? 'action.copied' : 'action.copy');
  return (
    <div className="space-y-1.5">
      <Label className="text-[13px]">{label}</Label>
      <div className="relative">
        <Input readOnly value={value} aria-label={label} className="pr-10 font-medium tabular-nums" onFocus={(event) => event.target.select()} />
        <button type="button" className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          aria-label={action} title={action} onClick={() => void copy()}>
          <Icon aria-hidden className="size-4" />
        </button>
      </div>
    </div>
  );
}

/** Something is expected from the person, elsewhere. */
export function Waiting({ children }: { children: ReactNode }): ReactElement {
  return (
    <p role="status" className="m-0 flex items-center gap-2 text-[13px] text-muted-foreground">
      <LoaderCircle aria-hidden className="size-4 shrink-0 animate-spin motion-reduce:animate-none" />
      <span className="min-w-0">{children}</span>
    </p>
  );
}

export function Window({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer: ReactNode }): ReactElement {
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      {/* The window takes the focus itself when the button that had it is replaced: no ring for that. */}
      <DialogContent aria-describedby={undefined} className="outline-none" style={{ maxWidth: '26rem' }}>
        <DialogHeader><DialogTitle className="break-words pr-6">{title}</DialogTitle></DialogHeader>
        <div className="min-w-0 space-y-4">{children}</div>
        <DialogFooter className="gap-2">{footer}</DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Opens the platform. An address of the relay or of the plugin, already checked to be a web one. */
export function OpenLink({ href, children, variant = 'default' }: { href: string; children: ReactNode; variant?: 'default' | 'outline' }): ReactElement {
  return <Button asChild variant={variant}><a href={href} target="_blank" rel="noopener noreferrer">{children}</a></Button>;
}

/** A gesture at the end of a narrow row: its picto alone, its name for whoever hovers or listens. */
export function RowIcon({ icon: Icon, label, disabled, onClick }: { icon: typeof Check; label: string; disabled?: boolean; onClick: () => void }): ReactElement {
  return (
    <Button type="button" size="icon" variant="ghost" className="size-8 text-muted-foreground" aria-label={label} title={label} disabled={disabled} onClick={onClick}>
      <Icon aria-hidden className="size-4" />
    </Button>
  );
}
