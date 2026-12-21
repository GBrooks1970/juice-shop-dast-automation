// Single source of truth for digest-pinned container images and versions (design note §3).
// The expected-class contract in src/findings/expected-classes.ts is valid only for this exact
// pair. Bumping either image requires re-running the Phase 0 probe and re-verifying the BDD
// confirmation scenarios (backlog trigger DAST-M1).

export const PINS = Object.freeze({
  juiceShop: Object.freeze({
    repository: 'bkimminich/juice-shop',
    version: '20.1.1',
    digest: 'sha256:e68144772ebaaca0ec117b38d44903af92416793230288ef7c5437fc4f26850a',
  }),
  zap: Object.freeze({
    repository: 'ghcr.io/zaproxy/zaproxy',
    version: '2.17.0',
    digest: 'sha256:8d387b1a63e3425beef4846e39719f5af2a787753af2d8b6558c6257d7a577a2',
  }),
});

export const JUICE_SHOP_IMAGE = `${PINS.juiceShop.repository}@${PINS.juiceShop.digest}`;
export const ZAP_IMAGE = `${PINS.zap.repository}@${PINS.zap.digest}`;
