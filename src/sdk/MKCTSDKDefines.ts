/**
 * MKCTSDKNormalDefines — enums and types from iOS MKCTSDKNormalDefines.h
 */

export enum CentralConnectStatus {
  Unknown = 0,
  Connecting,
  Connected,
  ConnectedFailed,
  Disconnect,
}

export enum CentralManagerStatus {
  Unable = 0,
  Enable,
}

export enum DeviceMode {
  Standby = 0,
  Periodic,
  Timing,
  Motion,
  TimeSegmented,
}

export enum PositioningStrategy {
  BLE = 0,
  GPS,
  BLE_GPS,
  BLE_MUL_GPS,
  BLE_AND_GPS,
}

/** 与 iOS mk_ct_loraWanRegion 一致：连续 0–10，对应 Connection Settings UI 下标 */
export enum LoRaWanRegion {
  AS923 = 0,
  AU915,
  EU868,
  KR920,
  IN865,
  US915,
  RU864,
  AS923_1,
  AS923_2,
  AS923_3,
  AS923_4,
}

export enum TxPower {
  Neg40dBm = 0,
  Neg20dBm,
  Neg16dBm,
  Neg12dBm,
  Neg8dBm,
  Neg4dBm,
  dBm0,
  dBm3,
  dBm4,
}

export enum BluetoothFixMechanism {
  TimePriority = 0,
  RssiPriority,
}

/** 与 iOS mk_ct_loraWanModem 一致：ABP=0，OTAA=1 */
export enum LoRaWanModem {
  ABP = 0,
  OTAA = 1,
}

export enum FilterByOther {
  A = 0,
  AB,
  AOrB,
  ABC,
  ABOrC,
  AOrBOrC,
}

/** LW010-CT protocol constants (010协议.md) */
export const PROTOCOL = {
  HEAD_SINGLE: 0xed,
  HEAD_PACKET: 0xee,
  FLAG_READ: 0x00,
  FLAG_WRITE: 0x01,
  FLAG_NOTIFY: 0x02,
  MAX_DATA_LEN_IOS: 177,
  MAX_DATA_LEN: 239,
  SERVICE_CUSTOM: 'AA00',
  CHAR_PASSWORD: 'AA00',
  CHAR_DISCONNECT: 'AA01',
  CHAR_CUSTOM: 'AA02',
  CHAR_DEFAULT: 'AA03',
  CHAR_LOG: 'AA04',
  CHAR_PRODUCTION: 'AA06',
  ADV_UUID: 'AA15',
  /** iOS startScan 过滤的广播 Service UUID */
  SCAN_SERVICE_UUIDS: ['AA15', 'BB10'] as const,
  DEFAULT_PASSWORD: 'Moko4321',
  SUPER_PASSWORD: 'MOKOMOKO',
} as const;

export interface ScannedDeviceModel {
  rssi: number;
  deviceName: string;
  deviceType: string;
  txPower: number;
  workMode: string;
  needPassword: boolean;
  lightOverThreshold: boolean;
  highTemperatureOverThreshold: boolean;
  lowTemperatureBelowThreshold: boolean;
  alarm: boolean;
  manDown: boolean;
  vibrate: boolean;
  downLink: boolean;
  voltage: string;
  batteryPercent: string;
  macAddress: string;
  connectable: boolean;
  id: string;
}
