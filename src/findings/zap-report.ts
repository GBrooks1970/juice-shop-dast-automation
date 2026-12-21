// Typed model of ZAP's JSON report, strict runtime validation, and normalisation to a comparable
// finding-class set.
//
// Only the fields the verdict depends on are modelled — ZAP's report carries far more, and
// pinning the whole shape would make us brittle to unrelated upstream additions. However, the
// fields the gate relies on (site array, alerts array, pluginid, alert, riskdesc) are strictly
// validated fail-closed so schema drift or malformed reports can never silently bypass the gate.

/** ZAP risk bands, as they appear at the start of a report's `riskdesc` ("Medium (High)"). */
export const RISK_BANDS = ['Informational', 'Low', 'Medium', 'High', 'Critical'] as const;
export type RiskBand = (typeof RISK_BANDS)[number];

/** Risk bands that participate in the pass/fail verdict (design note §4). */
export const GATING_RISK_BANDS: readonly RiskBand[] = ['Low', 'Medium', 'High', 'Critical'];

export class ZapReportValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ZapReportValidationError';
  }
}

export interface RawAlert {
  pluginid: string;
  alert: string;
  riskdesc: string;
  count?: string | number;
}

export interface RawSite {
  '@name'?: string;
  alerts?: RawAlert[];
}

/** The subset of ZAP's report shape this project depends on. */
export interface ZapReport {
  site: RawSite[];
}

/**
 * One finding class: the unit the gate reasons about. Deliberately excludes instance counts —
 * counts are an artifact of spider coverage and would break on any scope change (design note §4).
 */
export interface FindingClass {
  pluginId: string;
  name: string;
  risk: RiskBand;
}

/** Stable identity for comparing/deduplicating finding classes. */
export function classKey(finding: FindingClass): string {
  return `${finding.pluginId}|${finding.name}|${finding.risk}`;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * ZAP reports risk as e.g. "Medium (High)" — band first, confidence in parentheses.
 * Unrecognised or missing risk bands fail closed with ZapReportValidationError so an upstream
 * label change or corrupt report can never silently hide a gating finding as Informational.
 */
function parseRiskBand(riskdesc: unknown, location: string): RiskBand {
  if (typeof riskdesc !== 'string' || riskdesc.trim() === '') {
    throw new ZapReportValidationError(
      `Invalid ZAP report (${location}): missing or empty riskdesc.`,
    );
  }
  const band = riskdesc.trim().split(/\s+/)[0] ?? '';
  if (!(RISK_BANDS as readonly string[]).includes(band)) {
    throw new ZapReportValidationError(
      `Invalid ZAP report (${location}): unrecognised risk band "${band}" in riskdesc "${riskdesc}".`,
    );
  }
  return band as RiskBand;
}

/**
 * Validates raw parsed JSON into a ZapReport, failing closed on missing or malformed structure
 * while tolerating unrelated upstream ZAP fields (@version, generated, instances, desc, etc.).
 */
export function parseZapReport(raw: unknown): ZapReport {
  if (!isPlainObject(raw)) {
    throw new ZapReportValidationError('Invalid ZAP report: root JSON value must be an object.');
  }
  if (!Array.isArray(raw.site)) {
    throw new ZapReportValidationError('Invalid ZAP report: expected top-level "site" array.');
  }

  for (let siteIndex = 0; siteIndex < raw.site.length; siteIndex += 1) {
    const site: unknown = raw.site[siteIndex];
    if (!isPlainObject(site)) {
      throw new ZapReportValidationError(
        `Invalid ZAP report: site[${siteIndex}] must be an object.`,
      );
    }
    if (site.alerts === undefined) {
      continue;
    }
    if (!Array.isArray(site.alerts)) {
      throw new ZapReportValidationError(
        `Invalid ZAP report: site[${siteIndex}].alerts must be an array.`,
      );
    }
    for (let alertIndex = 0; alertIndex < site.alerts.length; alertIndex += 1) {
      const alert: unknown = site.alerts[alertIndex];
      const loc = `site[${siteIndex}].alerts[${alertIndex}]`;
      if (!isPlainObject(alert)) {
        throw new ZapReportValidationError(`Invalid ZAP report (${loc}): alert must be an object.`);
      }
      if (typeof alert.pluginid !== 'string' || alert.pluginid.trim() === '') {
        throw new ZapReportValidationError(
          `Invalid ZAP report (${loc}): missing or empty pluginid.`,
        );
      }
      if (typeof alert.alert !== 'string' || alert.alert.trim() === '') {
        throw new ZapReportValidationError(
          `Invalid ZAP report (${loc}): missing or empty alert name.`,
        );
      }
      parseRiskBand(alert.riskdesc, loc);
    }
  }

  return raw as unknown as ZapReport;
}

/**
 * Parses and validates raw ZAP JSON text, failing closed on empty text, invalid JSON syntax,
 * or schema violations.
 */
export function parseZapReportJson(jsonText: string): ZapReport {
  if (typeof jsonText !== 'string' || jsonText.trim() === '') {
    throw new ZapReportValidationError('Invalid ZAP report: JSON input is empty.');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err) {
    throw new ZapReportValidationError(
      `Invalid ZAP report: malformed JSON (${err instanceof Error ? err.message : String(err)}).`,
    );
  }
  return parseZapReport(parsed);
}

/**
 * Reduce a ZAP report to its distinct finding classes, sorted for stable comparison.
 * Validates the report strictly first so direct callers fail closed on malformed input.
 */
export function normalise(report: ZapReport): FindingClass[] {
  const validated = parseZapReport(report);
  const seen = new Map<string, FindingClass>();

  for (let siteIndex = 0; siteIndex < validated.site.length; siteIndex += 1) {
    const site = validated.site[siteIndex];
    const alerts = site?.alerts ?? [];
    for (let alertIndex = 0; alertIndex < alerts.length; alertIndex += 1) {
      const alert = alerts[alertIndex];
      if (!alert) continue;
      const loc = `site[${siteIndex}].alerts[${alertIndex}]`;
      const finding: FindingClass = {
        pluginId: alert.pluginid,
        name: alert.alert,
        risk: parseRiskBand(alert.riskdesc, loc),
      };
      seen.set(classKey(finding), finding);
    }
  }

  return [...seen.values()].sort((a, b) => classKey(a).localeCompare(classKey(b)));
}

/**
 * Keep only the bands that gate (design note §4): the Informational band was the sole source of
 * nondeterminism observed across the Phase 0 probe runs, so it is reported but never gates.
 */
export function gatingOnly(findings: FindingClass[]): FindingClass[] {
  return findings.filter((f) => GATING_RISK_BANDS.includes(f.risk));
}
