/**
 * The one line of state the panel shows for the code index, git and the
 * containers, in the card's words (`agentsGrid.*`): the overview and the Git
 * and Services tabs read the same sentence.
 */

export type SignalTone = 'ok' | 'idle' | 'warn' | 'alert';
export type Signal = { tone: SignalTone; text: string };
