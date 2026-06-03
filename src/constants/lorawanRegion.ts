/** 对齐 MKCTLoRaPageModel RegionDic */
export const LORAWAN_REGION_MAP: Record<string, string> = {
  '0': 'AS923',
  '1': 'AU915',
  '5': 'EU868',
  '6': 'KR920',
  '7': 'IN865',
  '8': 'US915',
  '9': 'RU864',
  '10': 'AS923-1',
  '11': 'AS923-2',
  '12': 'AS923-3',
  '13': 'AS923-4',
};

export function regionNameFromKey(key: string | number): string {
  return LORAWAN_REGION_MAP[String(key)] ?? String(key);
}
