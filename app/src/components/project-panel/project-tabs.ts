/**
 * The tabs of a project's panel, in their order, and what each one reads.
 *
 * A list rather than five branches in the panel: the slot `project.panel.tab`
 * planned for plugins will append its occupants after the product's tabs
 * here, each with an id, a label and a component reading these same props,
 * without the panel learning about any of them.
 *
 * A tab is either a component, or some of the project's state lines
 * (`project.signal`): those the panel paints itself, and hides while none of
 * them has anything to say about the project.
 */

import type { ComponentType } from 'react';
import type { ProjectEditFields } from '@/components/project-edit-dialog-context';
import type { SlotEntry } from '@/lib/plugin-host/slots';
import type { ProjectPanelData } from './use-project-panel-data';

export type ProjectTabProps = {
  slug: string;
  /** The record as the host read it, `null` while it is read. */
  project: ProjectEditFields | null;
  data: ProjectPanelData;
  /** The agent the project's conversation runs on: its orchestrator, if any. */
  lead: string | null;
  /** Closes the panel: a conversation opened from it is where the person goes. */
  onClose: () => void;
};

type TabBase = {
  id: string;
  /** Its label, read when painted: the language can change while the panel is open. */
  label: () => string;
};

export type ProjectTab =
  | TabBase & { Panel: ComponentType<ProjectTabProps>; lines?: never }
  /** The `project.signal` lines it keeps, painted in the panel's mode. */
  | TabBase & { lines: (entry: SlotEntry) => boolean; Panel?: never };
