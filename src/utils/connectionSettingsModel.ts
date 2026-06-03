import {LoRaWanModem, LoRaWanRegion} from '../sdk/MKCTSDKDefines';

/** UI region index 0–10 ↔ LoRaWanRegion enum (aligned with iOS MKCTLoRaSettingModel) */
export const REGION_OPTIONS = [
  'AS923',
  'AU915',
  'EU868',
  'KR920',
  'IN865',
  'US915',
  'RU864',
  'AS923-1',
  'AS923-2',
  'AS923-3',
  'AS923-4',
] as const;

export const MODEM_OPTIONS = ['ABP', 'OTAA'] as const;

/** UI 下标 → 设备频段字节（与 iOS lorawanRegionString 一致） */
export const REGION_DEVICE_HEX_BY_UI = [
  '00',
  '01',
  '05',
  '06',
  '07',
  '08',
  '09',
  '0a',
  '0b',
  '0c',
  '0d',
] as const;

export function regionDeviceHexFromUiIndex(uiIndex: number): string {
  return REGION_DEVICE_HEX_BY_UI[uiIndex] ?? '00';
}

/** 1=ABP, 2=OTAA (iOS model) */
export type ConnectionSettingsState = {
  modem: number;
  devEUI: string;
  appEUI: string;
  appKey: string;
  devAddr: string;
  appSKey: string;
  nwkSKey: string;
  region: number;
  needAdvanceSetting: boolean;
  advancedStatus: boolean;
  CHL: number;
  CHH: number;
  dutyIsOn: boolean;
  join: number;
  adrIsOn: boolean;
  DRL: number;
  DRH: number;
  ackLimit: string;
  ackDelay: string;
  /** 读取到的设备频段键（0/1/5/6/…），用于判断 Region 是否需写入 */
  deviceRegionKey?: number;
};

export const DEFAULT_CONNECTION_SETTINGS: ConnectionSettingsState = {
  modem: 1,
  devEUI: '',
  appEUI: '',
  appKey: '',
  devAddr: '',
  appSKey: '',
  nwkSKey: '',
  region: 0,
  needAdvanceSetting: true,
  advancedStatus: false,
  CHL: 0,
  CHH: 15,
  dutyIsOn: false,
  join: 0,
  adrIsOn: true,
  DRL: 0,
  DRH: 0,
  ackLimit: '1',
  ackDelay: '1',
};

export function exchangeRegionFromDevice(deviceRegion: number): number {
  if (deviceRegion === 0 || deviceRegion === 1) {
    return deviceRegion;
  }
  return deviceRegion - 3;
}

/**
 * 设备 read modem → Model 1=ABP / 2=OTAA（iOS MKCTLoRaSettingModel，与 LoRa Tab 1=ABP/0=OTAA 兼容）
 */
export function deviceModemToUiModel(deviceModem: number): number {
  if (deviceModem === 1 || deviceModem === 2) {
    return deviceModem;
  }
  return deviceModem === 0 ? 2 : 1;
}

export function uiModemToDeviceModem(uiModem: number): LoRaWanModem {
  return (uiModem - 1) as LoRaWanModem;
}

/** iOS ct_configRegion:self.region — region 为 UI 下标，即 LoRaWanRegion 枚举值 */
export function uiRegionToLoRaWanRegion(uiIndex: number): LoRaWanRegion {
  if (uiIndex >= 0 && uiIndex <= 10) {
    return uiIndex as LoRaWanRegion;
  }
  return LoRaWanRegion.AS923;
}

function loadStringWithMaxValue(max: number): string[] {
  return Array.from({length: max + 1}, (_, i) => String(i));
}

export function chlValueList(region: number): string[] {
  if (region === 1 || region === 5) {
    return loadStringWithMaxValue(63);
  }
  if (region === 2 || region === 3 || region === 4) {
    return loadStringWithMaxValue(2);
  }
  return loadStringWithMaxValue(1);
}

export function chhValueList(region: number, chl: number): string[] {
  const list = chlValueList(region);
  return list.slice(chl);
}

export function drValueList(region: number): string[] {
  if (
    region === 0 ||
    region === 7 ||
    region === 8 ||
    region === 9 ||
    region === 10
  ) {
    return ['2', '3', '4', '5'];
  }
  if (region === 1) {
    return ['2', '3', '4', '5', '6'];
  }
  if (region === 5) {
    return loadStringWithMaxValue(4);
  }
  return loadStringWithMaxValue(5);
}

export function drlValueList(region: number): string[] {
  return drValueList(region);
}

export function drhValueList(region: number, drl: number): string[] {
  const list = drlValueList(region);
  const lowIndex = Math.max(
    0,
    list.findIndex(v => Number(v) === drl),
  );
  return list.slice(lowIndex);
}

export function indexInList(list: string[], value: number): number {
  const idx = list.findIndex(v => Number(v) === value);
  return idx >= 0 ? idx : 0;
}

export function showCHSection(region: number): boolean {
  return region === 1 || region === 5;
}

export function showDutySection(region: number): boolean {
  return region === 2 || region === 6;
}

export function showJoinSection(region: number): boolean {
  return region === 2 || region === 3 || region === 4 || region === 6;
}

/** iOS configAdvanceSettingDefaultParams */
export function advanceDefaultsForRegion(
  region: number,
  base: ConnectionSettingsState,
): Partial<ConnectionSettingsState> {
  const next: Partial<ConnectionSettingsState> = {
    CHL: 0,
    dutyIsOn: false,
    adrIsOn: true,
  };
  if (region === 1 || region === 5) {
    next.CHL = 8;
    next.CHH = 15;
  } else if (region === 2 || region === 3 || region === 4) {
    next.CHH = 2;
  } else if (
    region === 0 ||
    region === 6 ||
    region === 7 ||
    region === 8 ||
    region === 9 ||
    region === 10
  ) {
    next.CHH = 1;
  }
  if (
    region === 0 ||
    region === 1 ||
    region === 7 ||
    region === 8 ||
    region === 9 ||
    region === 10
  ) {
    next.join = 2;
    next.DRL = 2;
    next.DRH = 2;
  } else {
    next.join = 0;
    next.DRL = 0;
    next.DRH = 0;
  }
  return next;
}

const HEX_RE = /^[0-9a-fA-F]*$/;

export function isValidHex(s: string, len?: number): boolean {
  if (!s || !HEX_RE.test(s)) {
    return false;
  }
  if (len != null && s.length !== len) {
    return false;
  }
  return true;
}

export function filterHexInput(text: string, maxLength: number): string {
  return text.replace(/[^0-9a-fA-F]/gi, '').slice(0, maxLength).toLowerCase();
}

export function filterDigits(text: string, maxLength: number): string {
  return text.replace(/\D/g, '').slice(0, maxLength);
}

/** iOS MKCTLoRaSettingModel checkParams */
export function validateConnectionSettings(
  s: ConnectionSettingsState,
): boolean {
  if (s.modem !== 1 && s.modem !== 2) {
    return false;
  }
  if (!isValidHex(s.devEUI, 16) || !isValidHex(s.appEUI, 16)) {
    return false;
  }
  if (s.modem === 1) {
    if (
      !isValidHex(s.devAddr, 8) ||
      !isValidHex(s.nwkSKey, 32) ||
      !isValidHex(s.appSKey, 32)
    ) {
      return false;
    }
  } else if (!isValidHex(s.appKey, 32)) {
    return false;
  }
  if (s.region < 0 || s.region > 10) {
    return false;
  }
  if (!s.needAdvanceSetting || !s.advancedStatus) {
    return true;
  }
  if (showCHSection(s.region)) {
    if (s.CHL < 0 || s.CHL > 95 || s.CHH < s.CHL || s.CHH > 95) {
      return false;
    }
  }
  if (
    s.region === 0 ||
    s.region === 2 ||
    s.region === 3 ||
    s.region === 4 ||
    s.region === 7 ||
    s.region === 8 ||
    s.region === 9 ||
    s.region === 10
  ) {
    if (s.join < 0 || s.join > 5) {
      return false;
    }
  }
  if (s.DRL < 0 || s.DRL > 6 || s.DRH < s.DRL || s.DRH > 6) {
    return false;
  }
  const limit = Number(s.ackLimit);
  const delay = Number(s.ackDelay);
  if (!s.ackLimit || limit < 1 || limit > 255) {
    return false;
  }
  if (!s.ackDelay || delay < 1 || delay > 255) {
    return false;
  }
  return true;
}

export const SAVE_VALIDATION_MSG =
  'Opps！Save failed. Please check the input characters and try again.';
