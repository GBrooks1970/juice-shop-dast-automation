// The Actor's one ability: make HTTP calls to the Juice Shop target and remember the last response.

import { resolveTargetBaseUrl, TARGET_BASE_URL } from './target.js';

const DEFAULT_REQUEST_TIMEOUT_MS = 15_000;

export interface CapturedResponse {
  status: number;
  bodyText: string;
  json: unknown;
}

export class CallJuiceShop {
  private readonly baseUrl: string;

  constructor(baseUrl: string = TARGET_BASE_URL) {
    this.baseUrl = resolveTargetBaseUrl(baseUrl);
  }

  static at(baseUrl: string = TARGET_BASE_URL): CallJuiceShop {
    return new CallJuiceShop(baseUrl);
  }

  async request(
    path: string,
    init: RequestInit = {},
  ): Promise<CapturedResponse> {
    const signal = init.signal ?? AbortSignal.timeout(DEFAULT_REQUEST_TIMEOUT_MS);
    const res = await fetch(`${this.baseUrl}${path}`, { ...init, signal });
    const bodyText = await res.text();
    let json: unknown;
    try {
      json = JSON.parse(bodyText);
    } catch {
      json = undefined;
    }
    return { status: res.status, bodyText, json };
  }
}
