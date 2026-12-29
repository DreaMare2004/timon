import { createElement } from 'react';
import { MarkMergedSection } from '@timon/system';
import { Dialog, DialogContent, DialogDescription, DialogTitle, t as i18n } from '@timon/ui';

/** "Merged outside Timon?" for a DONE card, whose click opens the mission
 *  chat, not the editor (TIM-0109). */
export function MarkMergedDialog({ task, onClose, onMerged }: {
  task: { id: string; title: string };
  onClose: () => void;
  onMerged: () => void;
}) {
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogTitle className="text-sm">{task.title}</DialogTitle>
        <DialogDescription className="sr-only">{i18n('taskForm.markMerged.title')}</DialogDescription>
        <MarkMergedSection taskId={task.id} done onMerged={() => { onMerged(); onClose(); }} />
      </DialogContent>
    </Dialog>
  );
}
