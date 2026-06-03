/**
 * MKCTSDKDataAdopter — TypeScript port of MKCTSDKDataAdopter.m
 */

import {
  binaryByHex,
  fetchHexValue,
  getDecimalStringWithHex,
  getDecimalWithHex,
  getHexByBinary,
} from '../utils/BleHexUtils';
import {
  BluetoothFixMechanism,
  DeviceMode,
  FilterByOther,
  LoRaWanRegion,
  PositioningStrategy,
  TxPower,
} from './MKCTSDKDefines';
import {utf8Decode} from '../utils/base64';

export function fetchTxPowerValueString(content: string): string {
  const map: Record<string, string> = {
    '04': '4dBm',
    '03': '3dBm',
    '00': '0dBm',
    fc: '-4dBm',
    f8: '-8dBm',
    f4: '-12dBm',
    f0: '-16dBm',
    ec: '-20dBm',
    d8: '-40dBm',
  };
  return map[content.toLowerCase()] ?? '0dBm';
}

/** 对齐 iOS parseFilterAdvNameList: — 分包读取 041a 合并后的 chunk 列表 */
export function parseFilterAdvNameList(
  contentList: Uint8Array[] | null | undefined,
): string[] {
  if (!contentList?.length) {
    return [];
  }
  const totalLen = contentList.reduce((n, c) => n + c.length, 0);
  const merged = new Uint8Array(totalLen);
  let offset = 0;
  for (const chunk of contentList) {
    merged.set(chunk, offset);
    offset += chunk.length;
  }
  const names: string[] = [];
  let index = 0;
  while (index < merged.length) {
    const subLen = merged[index];
    if (subLen <= 0 || index + 1 + subLen > merged.length) {
      break;
    }
    const sub = merged.subarray(index + 1, index + 1 + subLen);
    try {
      const name = utf8Decode(sub);
      if (name) {
        names.push(name);
      }
    } catch {
      /* skip invalid utf8 */
    }
    index += subLen + 1;
  }
  return names;
}

export function parseFilterMacList(content: string): string[] {
  if (!content || content.length < 4) {
    return [];
  }
  let index = 0;
  const dataList: string[] = [];
  for (let i = 0; i < content.length; i++) {
    if (index >= content.length) {
      break;
    }
    const subLen = getDecimalWithHex(content, index, 2);
    index += 2;
    if (content.length < index + subLen * 2) {
      break;
    }
    dataList.push(content.substring(index, index + subLen * 2));
    index += subLen * 2;
  }
  return dataList;
}

export function parseOtherRelationship(other: string): string {
  const map: Record<string, string> = {
    '00': '0',
    '01': '1',
    '02': '2',
    '03': '3',
    '04': '4',
    '05': '5',
  };
  return map[other] ?? '0';
}

export function parseOtherFilterConditionList(content: string): Array<{
  type: string;
  start: string;
  end: string;
  data: string;
}> {
  if (!content || content.length < 4) {
    return [];
  }
  let index = 0;
  const dataList: Array<{type: string; start: string; end: string; data: string}> = [];
  for (let i = 0; i < content.length; i++) {
    if (index >= content.length) {
      break;
    }
    const subLen = getDecimalWithHex(content, index, 2);
    index += 2;
    if (content.length < index + subLen * 2) {
      break;
    }
    const subContent = content.substring(index, index + subLen * 2);
    dataList.push({
      type: subContent.substring(0, 2),
      start: getDecimalStringWithHex(subContent, 2, 2),
      end: getDecimalStringWithHex(subContent, 4, 2),
      data: subContent.substring(6) || '',
    });
    index += subLen * 2;
  }
  return dataList;
}

export function parseTimingModeReportingTimePoint(content: string): Array<{
  hour: number;
  minuteGear: number;
}> {
  if (!content || content.length < 4 || content === '00') {
    return [];
  }
  const totalByte = content.length / 4;
  const tempList: Array<{hour: number; minuteGear: number}> = [];
  for (let i = 0; i < totalByte; i++) {
    const tempString = content.substring(i * 4, i * 4 + 4);
    const tempValue = getDecimalWithHex(tempString, 0, tempString.length);
    let hour = 0;
    let minuteGear = 0;
    if (tempValue < 1440) {
      hour = Math.floor(tempValue / 60);
      minuteGear = tempValue % 60;
    }
    tempList.push({hour, minuteGear});
  }
  return tempList;
}

export function parseTimeSegmentedModeTimePeriodSetting(content: string): Array<{
  startHour: number;
  startMinuteGear: number;
  endHour: number;
  endMinuteGear: number;
  reportInterval: string;
}> {
  if (!content || content.length < 16 || content === '00') {
    return [];
  }
  const totalByte = content.length / 16;
  const tempList: Array<{
    startHour: number;
    startMinuteGear: number;
    endHour: number;
    endMinuteGear: number;
    reportInterval: string;
  }> = [];
  for (let i = 0; i < totalByte; i++) {
    const tempString = content.substring(i * 16, i * 16 + 16);
    const startTempValue = getDecimalWithHex(tempString, 0, 4);
    let startHour = 0;
    let startMinuteGear = 0;
    if (startTempValue < 1440) {
      startHour = Math.floor(startTempValue / 60);
      startMinuteGear = startTempValue % 60;
    } else if (startTempValue === 1440) {
      startHour = 24;
      startMinuteGear = 0;
    }
    const endTempValue = getDecimalWithHex(tempString, 4, 4);
    let endHour = 0;
    let endMinuteGear = 0;
    if (endTempValue < 1440) {
      endHour = Math.floor(endTempValue / 60);
      endMinuteGear = endTempValue % 60;
    } else if (endTempValue === 1440) {
      endHour = 24;
      endMinuteGear = 0;
    }
    tempList.push({
      startHour,
      startMinuteGear,
      endHour,
      endMinuteGear,
      reportInterval: getDecimalStringWithHex(tempString, 8, 8),
    });
  }
  return tempList;
}

export function fetchIndicatorSettings(content: string): Record<string, boolean> {
  const highBinary = binaryByHex(content.substring(0, 2));
  const broadcast = highBinary.charAt(6) === '1';
  const lowPower = highBinary.charAt(7) === '1';
  const lowBinary = binaryByHex(content.substring(2, 4));
  return {
    charging: lowBinary.charAt(0) === '1',
    fullCharge: lowBinary.charAt(1) === '1',
    lowPower,
    networkCheck: lowBinary.charAt(2) === '1',
    failToFix: lowBinary.charAt(3) === '1',
    fixSuccessful: lowBinary.charAt(4) === '1',
    inFix: lowBinary.charAt(5) === '1',
    deviceState: lowBinary.charAt(7) === '1',
    broadcast,
  };
}

/** 与 iOS MKCTSDKDataAdopter lorawanRegionString: 枚举下标 → 设备频段 hex */
export function lorawanRegionString(region: LoRaWanRegion): string {
  switch (region) {
    case LoRaWanRegion.AS923:
      return '00';
    case LoRaWanRegion.AU915:
      return '01';
    case LoRaWanRegion.EU868:
      return '05';
    case LoRaWanRegion.KR920:
      return '06';
    case LoRaWanRegion.IN865:
      return '07';
    case LoRaWanRegion.US915:
      return '08';
    case LoRaWanRegion.RU864:
      return '09';
    case LoRaWanRegion.AS923_1:
      return '0a';
    case LoRaWanRegion.AS923_2:
      return '0b';
    case LoRaWanRegion.AS923_3:
      return '0c';
    case LoRaWanRegion.AS923_4:
      return '0d';
    default:
      return '00';
  }
}

export function fetchTxPower(txPower: TxPower): string {
  const map: Record<TxPower, string> = {
    [TxPower.Neg40dBm]: 'd8',
    [TxPower.Neg20dBm]: 'ec',
    [TxPower.Neg16dBm]: 'f0',
    [TxPower.Neg12dBm]: 'f4',
    [TxPower.Neg8dBm]: 'f8',
    [TxPower.Neg4dBm]: 'fc',
    [TxPower.dBm0]: '00',
    [TxPower.dBm3]: '03',
    [TxPower.dBm4]: '04',
  };
  return map[txPower];
}

export function fetchDeviceModeValue(deviceMode: DeviceMode): string {
  const map: Record<DeviceMode, string> = {
    [DeviceMode.Standby]: '00',
    [DeviceMode.Periodic]: '01',
    [DeviceMode.Timing]: '02',
    [DeviceMode.Motion]: '03',
    [DeviceMode.TimeSegmented]: '04',
  };
  return map[deviceMode];
}

export function fetchPositioningStrategyCommand(strategy: PositioningStrategy): string {
  const map: Record<PositioningStrategy, string> = {
    [PositioningStrategy.BLE]: '00',
    [PositioningStrategy.GPS]: '01',
    [PositioningStrategy.BLE_GPS]: '02',
    [PositioningStrategy.BLE_MUL_GPS]: '03',
    [PositioningStrategy.BLE_AND_GPS]: '04',
  };
  return map[strategy] ?? '00';
}

export function parseOtherRelationshipToCmd(relationship: FilterByOther): string {
  const map: Record<FilterByOther, string> = {
    [FilterByOther.A]: '00',
    [FilterByOther.AB]: '01',
    [FilterByOther.AOrB]: '02',
    [FilterByOther.ABC]: '03',
    [FilterByOther.ABOrC]: '04',
    [FilterByOther.AOrBOrC]: '05',
  };
  return map[relationship];
}

export function fetchBluetoothFixMechanismString(priority: BluetoothFixMechanism): string {
  return priority === BluetoothFixMechanism.RssiPriority ? '01' : '00';
}

export interface IndicatorSettings {
  DeviceState: boolean;
  LowPower: boolean;
  Charging: boolean;
  FullCharge: boolean;
  Broadcast: boolean;
  NetworkCheck: boolean;
  InFix: boolean;
  FixSuccessful: boolean;
  FailToFix: boolean;
}

export function parseIndicatorSettingsCommand(protocol: IndicatorSettings): string {
  const lowBinary = `${protocol.Charging ? '1' : '0'}${protocol.FullCharge ? '1' : '0'}${protocol.NetworkCheck ? '1' : '0'}${protocol.FailToFix ? '1' : '0'}${protocol.FixSuccessful ? '1' : '0'}${protocol.InFix ? '1' : '0'}1${protocol.DeviceState ? '1' : '0'}`;
  const highBinary = `000000${protocol.Broadcast ? '1' : '0'}${protocol.LowPower ? '1' : '0'}`;
  return getHexByBinary(highBinary) + getHexByBinary(lowBinary);
}

export interface TimingModeTimePoint {
  hour: number;
  minuteGear: number;
}

export function fetchTimingModeReportingTimePoint(
  dataList: TimingModeTimePoint[],
): string {
  if (dataList.length > 10) {
    return '';
  }
  if (!dataList.length) {
    return '00';
  }
  let result = fetchHexValue(dataList.length * 2, 1);
  for (const data of dataList) {
    if (data.hour < 0 || data.hour > 23 || data.minuteGear < 0 || data.minuteGear > 59) {
      return '';
    }
    const timeValue =
      data.hour === 0 && data.minuteGear === 0
        ? 1440
        : 60 * data.hour + data.minuteGear;
    result += fetchHexValue(timeValue, 2);
  }
  return result;
}

export interface TimeSegmentedModePeriod {
  startHour: number;
  startMinuteGear: number;
  endHour: number;
  endMinuteGear: number;
  interval: number;
}

function timeToMinutes(hour: number, minuteGear: number): number {
  if (hour === 0 && minuteGear === 0) {
    return 0;
  }
  if (hour === 24 && minuteGear === 0) {
    return 1440;
  }
  return 60 * hour + minuteGear;
}

export function fetchimeSegmentedModeTimePeriodSetting(
  dataList: TimeSegmentedModePeriod[],
): string {
  if (dataList.length > 3) {
    return '';
  }
  if (!dataList.length) {
    return '00';
  }
  let result = fetchHexValue(dataList.length * 8, 1);
  for (let i = 0; i < dataList.length; i++) {
    const data = dataList[i];
    if (
      data.startHour < 0 ||
      data.startHour > 24 ||
      data.startMinuteGear < 0 ||
      data.startMinuteGear > 59 ||
      data.endHour < 0 ||
      data.endHour > 24 ||
      data.endMinuteGear < 0 ||
      data.endMinuteGear > 59 ||
      data.interval < 30 ||
      data.interval > 86400
    ) {
      return '';
    }
    const startTimeValue = timeToMinutes(data.startHour, data.startMinuteGear);
    const endTimeValue = timeToMinutes(data.endHour, data.endMinuteGear);
    if (startTimeValue > endTimeValue) {
      return '';
    }
    if (i > 0) {
      const prev = dataList[i - 1];
      const preEnd = timeToMinutes(prev.endHour, prev.endMinuteGear);
      if (startTimeValue < preEnd) {
        return '';
      }
    }
    result +=
      fetchHexValue(startTimeValue, 2) +
      fetchHexValue(endTimeValue, 2) +
      fetchHexValue(data.interval, 4);
  }
  return result;
}
