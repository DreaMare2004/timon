/**
 * Test-only helper: the Memory page as the app shows it, from the slot the
 * shipped `memory` package fills. Its code comes with the first paint: wait for
 * its heading before acting on it. Call it once the test's DOM is up.
 */
import type { ComponentType } from 'react';
import { packageClient } from '@/lib/package-client-test-dom';

export async function memoryPage(): Promise<ComponentType> {
  const slots = await import('@/lib/plugin-host/slots');
  slots.resetSlotsForTests();
  slots.declareSlot('page', 'keyed');
  const { mountBundledClients } = await import('@/plugins-client/mount');
  mountBundledClients(null, [await packageClient('memory')]);
  return slots.slotEntry('page', '/memory')!.Component;
}
