export interface ImagePin {
  readonly repository: string;
  readonly version: string;
  readonly digest: string;
}

export interface Pins {
  readonly juiceShop: ImagePin;
  readonly zap: ImagePin;
}

export const PINS: Pins;
export const JUICE_SHOP_IMAGE: string;
export const ZAP_IMAGE: string;
