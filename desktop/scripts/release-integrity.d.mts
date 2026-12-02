export const protectedRoots: string[];
export const RELEASE_MANIFEST_VERSION: number;
export function productFiles(root: string): string[];
export function digest(path: string): string;
export function verifyRelease(root: string, publicKey: string): {
  version: number;
  files: Record<string, string>;
};
export const RELEASE_READS_IN_FLIGHT: number;
export function verifyReleaseAsync(root: string, publicKey: string, inFlight?: number): Promise<{
  version: number;
  files: Record<string, string>;
}>;
