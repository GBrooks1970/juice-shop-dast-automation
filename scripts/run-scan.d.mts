export interface ZapRunResult {
  status: number | null;
  error?: Error;
}

export interface RunScanDeps {
  reportsDir?: string;
  log?: (message: string) => void;
  error?: (message: string) => void;
  docker?: (args: string[]) => string | void;
  waitForContainerReady?: (
    network: string,
    targetUrl: string,
    containerName: string,
  ) => void | Promise<void>;
  runZap?: (reportsDir: string) => ZapRunResult;
  existsSync?: (path: string) => boolean;
  statSync?: (path: string) => { size: number };
  mkdirSync?: (path: string, options?: { recursive?: boolean }) => string | undefined | void;
  rmSync?: (path: string, options?: { recursive?: boolean; force?: boolean }) => void;
  preClean?: () => void;
  teardown?: () => void;
  installSignalHandlers?: boolean;
}

export function runScan(deps?: RunScanDeps): Promise<number>;
