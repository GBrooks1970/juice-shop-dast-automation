import type { SpawnSyncOptions, SpawnSyncReturns } from 'node:child_process';
import type { Pins } from './pins.mjs';

export const PINS: Pins;
export const JUICE_SHOP_IMAGE: string;
export const ZAP_IMAGE: string;

export function docker(args: string[], opts?: SpawnSyncOptions): string;
export function dockerQuiet(args: string[]): SpawnSyncReturns<Buffer>;
export function stopAndRemoveContainer(containerName: string): void;
export function removeNetwork(networkName: string): void;
export function getJuiceShopPort(defaultPort?: number, rawValue?: string): number;
export function waitForReady(port?: number, timeoutMs?: number): Promise<void>;
export function waitForContainerReady(
  network: string,
  targetUrl: string,
  containerName: string,
  timeoutMs?: number,
): void;
