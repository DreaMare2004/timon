/**
 * The tabs of a project's panel, in their order, and what each one reads.
 *
 * A list rather than five branches in the panel: the slot `project.panel.tab`
 * planned for plugins will append its occupants after the product's tabs
 * here, each with an id, a label and a component reading these same props,
 * without the panel learning about any of them.
 */

import type { ComponentType } from 'react';
import type { ProjectEditFields } from '@/components/project-edit-dialog-context';
import type { ProjectPanelData } from './use-project-panel-data';

export type ProjectTabProps = {
  slug: string;
  /** The record as the host read it, `null` while it is read. */
  project: ProjectEditFields | null;
  data: ProjectPanelData;
  /** The agent the project's conversation runs on: its orchestrator, if any. */
  lead: string | null;
  /** Opens the dialog that creates the remote repository and pushes. */
  onPublish: () => void;
  /** Closes the panel: a conversation opened from it is where the person goes. */
  onClose: () => void;
};

export type ProjectTab = {
  id: string;
  /** Its label, read when painted: the language can change while the panel is open. */
  label: () => string;
  Panel: ComponentType<ProjectTabProps>;
};
