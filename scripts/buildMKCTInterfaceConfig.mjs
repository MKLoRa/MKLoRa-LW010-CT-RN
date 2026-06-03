/**
 * Builds src/sdk/MKCTInterfaceConfig.ts from iOS MKCTInterface+MKCTConfig.m
 */
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const objcPath =
  '/Users/aa/Desktop/MKLoRaApp/Modules/MKLoRaWAN-CT/MKLoRaWAN-CT/Classes/SDK/MKCTInterface+MKCTConfig.m';
const outPath = path.join(__dirname, '../src/sdk/MKCTInterfaceConfig.ts');

const src = fs.readFileSync(objcPath, 'utf8');
const body = src.split('#pragma mark - private method')[0];
const chunks = body.split(/\+ \(void\)ct_/).slice(1);

const SKIP = new Set([
  'configFilterAdvNameList',
  'configFilterByURLContent',
]);

const HANDLED = new Set([
  ...SKIP,
  'configDeviceTime',
  'configTimeZone',
  'configHeartbeatInterval',
  'configIndicatorSettings',
  'configPassword',
  'configDeviceName',
  'configWorkMode',
  'configStandbyModePositioningStrategy',
  'configPeriodicModePositioningStrategy',
  'configTimingModePositioningStrategy',
  'configMotionModePosStrategyOnStart',
  'configMotionModePosStrategyInTrip',
  'configMotionModePosStrategyOnEnd',
  'configPosStrategyOnStationary',
  'configTimeSegmentedModeStrategy',
  'configTimingModeReportingTimePoint',
  'configTimeSegmentedModeTimePeriodSetting',
  'configRssiFilterValue',
  'configFilterMACAddressList',
  'configFilterByBeaconUUID',
  'configFilterByUIDNamespaceID',
  'configFilterByUIDInstanceID',
  'configFilterByBXPBeaconUUID',
  'configFilterBXPTagIDList',
  'configFilterBXPTofList',
  'configFilterByOtherConditions',
  'configRegion',
  'configModem',
  'configDEVEUI',
  'configAPPEUI',
  'configAPPKEY',
  'configDEVADDR',
  'configAPPSKEY',
  'configNWKSKEY',
  'configUplinkStrategy',
  'configTxPower',
  'configLightMonitorNotifyStatus',
  'configTemperatureMonitorNotifyStatus',
  'configTemperatureThreshold',
  'configAlertAlarmNotifyEventWithStart',
  'configSosAlarmNotifyEventWithStart',
  'configManDownDetectionStatus',
  'configBluetoothFixMechanism',
  'configFilterByBXPButtonAlarmStatus',
  'configPeriodicModeReportInterval',
  'configMotionModeReportIntervalInTrip',
  'configMotionModeReportIntervalOnEnd',
  'configReportIntervalOnStationary',
  'configFilterByBeaconMajorWithMinValue',
  'configFilterByBeaconMinorWithMinValue',
  'configFilterByBXPBeaconMajorWithMinValue',
  'configFilterByBXPBeaconMinorWithMinValue',
  'configFilterByPirMajorMinValue',
  'configFilterByPirMinorMinValue',
  'configCHL',
  'configDeviceInfoPayloadWithMessageType',
  'configHeartbeatPayloadWithMessageType',
  'configLowPowerPayloadWithMessageType',
  'configEventPayloadWithMessageType',
  'configPositioningPayloadWithMessageType',
  'configShockPayloadWithMessageType',
  'configManDownDetectionPayloadWithMessageType',
  'configGPSLimitPayloadWithMessageType',
]);

function tsName(n) {
  if (n === 'powerOff' || n === 'restartDevice' || n === 'factoryReset' || n === 'batteryReset') {
    return n;
  }
  return n.replace(/_([a-z])/g, (_, c) => c.toUpperCase());
}

const auto = [];
for (const chunk of chunks) {
  const m = chunk.match(/^(\w+)/);
  if (!m) continue;
  const name = m[1];
  if (HANDLED.has(name) || SKIP.has(name)) continue;
  const task = chunk.match(/configDataWithTaskID:(mk_ct_\w+)/)?.[1];
  if (!task) continue;
  const bool =
    chunk.match(/commandString = \(isOn \? @"([^"]+)" : @"([^"]+)"\)/) ||
    chunk.match(/commandString = \(need \? @"([^"]+)" : @"([^"]+)"\)/);
  const stat = chunk.match(/commandString = @"([^"]+)"/);
  const prefix = chunk.match(
    /commandString = \[@"(ed01[^"]+)" stringByAppendingString:/,
  );
  const prefixFmt = chunk.match(
    /commandString = \[NSString stringWithFormat:@"%@%@",@"(ed01[^"]+)",/,
  );
  if (bool) {
    auto.push({name, ts: tsName(name), task, bool});
  } else if (stat && !chunk.includes('stringByAppendingString') && !prefixFmt) {
    auto.push({name, ts: tsName(name), task, stat: stat[1]});
  } else if (prefix || prefixFmt) {
    const pre = prefix?.[1] || prefixFmt?.[1];
    const byteMatch = chunk.match(/fetchHexValue:(\w+) byteLen:(\d+)/);
    const signedMatch = chunk.match(/hexStringFromSignedNumber:(\w+)/);
    const strategyMatch = chunk.match(/fetchPositioningStrategyCommand:(\w+)/);
    auto.push({
      name,
      ts: tsName(name),
      task,
      prefix: pre,
      param: byteMatch?.[1] || signedMatch?.[1] || strategyMatch?.[1],
      byteLen: byteMatch?.[2],
      signed: !!signedMatch,
      strategy: !!strategyMatch,
      validation: chunk.match(/if \(([^)]+)\)/)?.[1],
    });
  }
}

const header = `/**
 * MKCTInterface+MKCTConfig — full write/config API (aligned with iOS SDK)
 */

import {TaskOperationID} from './TaskOperationID';
import {fetchHexValue, hexStringFromSignedNumber} from '../utils/BleHexUtils';
import {
  BluetoothFixMechanism,
  DeviceMode,
  LoRaWanModem,
  FilterByOther,
  LoRaWanRegion,
  PositioningStrategy,
  TxPower,
} from './MKCTSDKDefines';
import type {IndicatorSettings} from './MKCTSDKDataAdopter';
import {
  type BLEFilterRawData,
  type FailedBlock,
  type SucBlock,
  type TimeSegmentedModePeriod,
  type TimingModeTimePoint,
  buildAsciiContentCommand,
  buildAsciiNameCommand,
  buildFilterMacListCommand,
  buildFilterOtherConditionsCommand,
  buildFilterTagOrTofListCommand,
  buildHexFieldCommand,
  buildVariableHexCommand,
  configBool,
  configData,
  configPayloadMessageType,
  fetchBluetoothFixMechanismString,
  fetchDeviceModeValue,
  fetchPositioningStrategyCommand,
  fetchTimingModeReportingTimePoint,
  fetchTxPower,
  fetchimeSegmentedModeTimePeriodSetting,
  lorawanRegionString,
  paramsError,
  parseIndicatorSettingsCommand,
  parseOtherRelationshipToCmd,
  passwordToHex,
  sendChunkedAdvNameList,
} from './MKCTConfigSupport';

`;

const manual = `
export const MKCTInterfaceConfig = {
  configDeviceTime(timestamp: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ct_taskConfigDeviceTimeOperation, \`ed01002004\${fetchHexValue(timestamp, 4)}\`, suc, failed);
  },
  configTimeZone(timeZone: number, suc?: SucBlock, failed?: FailedBlock) {
    if (timeZone < -24 || timeZone > 28) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigTimeZoneOperation, \`ed01002101\${hexStringFromSignedNumber(timeZone)}\`, suc, failed);
  },
  configHeartbeatInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 1 || interval > 14400) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigHeartbeatIntervalOperation, \`ed01002202\${fetchHexValue(interval, 2)}\`, suc, failed);
  },
  configIndicatorSettings(settings: IndicatorSettings, suc?: SucBlock, failed?: FailedBlock) {
    const v = parseIndicatorSettingsCommand(settings);
    if (!v) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigIndicatorSettingsOperation, \`ed01002302\${v}\`, suc, failed);
  },
  configPassword(password: string, suc?: SucBlock, failed?: FailedBlock) {
    if (password.length !== 8) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigPasswordOperation, \`ed01020108\${passwordToHex(password)}\`, suc, failed);
  },
  configDeviceName(deviceName: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildAsciiNameCommand('ed010206', deviceName);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigDeviceNameOperation, cmd, suc, failed);
  },
  configWorkMode(deviceMode: DeviceMode, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ct_taskConfigWorkModeOperation, \`ed01030001\${fetchDeviceModeValue(deviceMode)}\`, suc, failed);
  },
  configStandbyModePositioningStrategy(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ct_taskConfigStandbyModePositioningStrategyOperation, \`ed01031001\${fetchPositioningStrategyCommand(strategy)}\`, suc, failed);
  },
  configPeriodicModePositioningStrategy(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ct_taskConfigPeriodicModePositioningStrategyOperation, \`ed01032001\${fetchPositioningStrategyCommand(strategy)}\`, suc, failed);
  },
  configPeriodicModeReportInterval(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 1 || interval > 14400) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigPeriodicModeReportIntervalOperation, \`ed01032102\${fetchHexValue(interval, 2)}\`, suc, failed);
  },
  configTimingModePositioningStrategy(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ct_taskConfigTimingModePositioningStrategyOperation, \`ed01033001\${fetchPositioningStrategyCommand(strategy)}\`, suc, failed);
  },
  configTimingModeReportingTimePoint(dataList: TimingModeTimePoint[], suc?: SucBlock, failed?: FailedBlock) {
    const d = fetchTimingModeReportingTimePoint(dataList);
    if (!d) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigTimingModeReportingTimePointOperation, \`ed010331\${d}\`, suc, failed);
  },
  configMotionModePosStrategyOnStart(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ct_taskConfigMotionModePosStrategyOnStartOperation, \`ed01034201\${fetchPositioningStrategyCommand(strategy)}\`, suc, failed);
  },
  configMotionModePosStrategyInTrip(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ct_taskConfigMotionModePosStrategyInTripOperation, \`ed01035201\${fetchPositioningStrategyCommand(strategy)}\`, suc, failed);
  },
  configMotionModePosStrategyOnEnd(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ct_taskConfigMotionModePosStrategyOnEndOperation, \`ed01036201\${fetchPositioningStrategyCommand(strategy)}\`, suc, failed);
  },
  configMotionModeReportIntervalInTrip(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 10 || interval > 86400) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigMotionModeReportIntervalInTripOperation, \`ed01035304\${fetchHexValue(interval, 4)}\`, suc, failed);
  },
  configMotionModeReportIntervalOnEnd(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 10 || interval > 300) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigMotionModeReportIntervalOnEndOperation, \`ed01036302\${fetchHexValue(interval, 2)}\`, suc, failed);
  },
  configPosStrategyOnStationary(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ct_taskConfigPosStrategyOnStationaryOperation, \`ed01037101\${fetchPositioningStrategyCommand(strategy)}\`, suc, failed);
  },
  configReportIntervalOnStationary(interval: number, suc?: SucBlock, failed?: FailedBlock) {
    if (interval < 1 || interval > 14400) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigReportIntervalOnStationaryOperation, \`ed01037202\${fetchHexValue(interval, 2)}\`, suc, failed);
  },
  configTimeSegmentedModeStrategy(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ct_taskConfigTimeSegmentedModeStrategyOperation, \`ed01038001\${fetchPositioningStrategyCommand(strategy)}\`, suc, failed);
  },
  configTimeSegmentedModeTimePeriodSetting(dataList: TimeSegmentedModePeriod[], suc?: SucBlock, failed?: FailedBlock) {
    const d = fetchimeSegmentedModeTimePeriodSetting(dataList);
    if (!d) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigTimeSegmentedModeTimePeriodSettingOperation, \`ed010381\${d}\`, suc, failed);
  },
  configRssiFilterValue(rssi: number, suc?: SucBlock, failed?: FailedBlock) {
    if (rssi < -127 || rssi > 0) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigRssiFilterValueOperation, \`ed01040101\${hexStringFromSignedNumber(rssi)}\`, suc, failed);
  },
  configFilterMACAddressList(macList: string[], suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildFilterMacListCommand(macList);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigFilterMACAddressListOperation, cmd, suc, failed);
  },
  configFilterAdvNameList(nameList: string[], suc?: SucBlock, failed?: FailedBlock) {
    sendChunkedAdvNameList(nameList, suc, failed);
  },
  configFilterByBeaconUUID(uuid: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildVariableHexCommand('ed010423', uuid, 16);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigFilterByBeaconUUIDOperation, cmd, suc, failed);
  },
  configFilterByUIDNamespaceID(namespaceID: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildVariableHexCommand('ed010429', namespaceID, 10);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigFilterByUIDNamespaceIDOperation, cmd, suc, failed);
  },
  configFilterByUIDInstanceID(instanceID: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildVariableHexCommand('ed01042a', instanceID, 6);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigFilterByUIDInstanceIDOperation, cmd, suc, failed);
  },
  configFilterByURLContent(content: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildAsciiContentCommand('ed010431', content, 100);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigFilterByURLContentOperation, cmd, suc, failed);
  },
  configFilterByBXPBeaconUUID(uuid: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildVariableHexCommand('ed010443', uuid, 16);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigFilterByBXPBeaconUUIDOperation, cmd, suc, failed);
  },
  configFilterBXPTagIDList(tagIDList: string[], suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildFilterTagOrTofListCommand('ed010473', tagIDList, 12);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigFilterBXPTagIDListOperation, cmd, suc, failed);
  },
  configFilterBXPTofList(codeList: string[], suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildFilterTagOrTofListCommand('ed010479', codeList, 4);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigFilterBXPTofListOperation, cmd, suc, failed);
  },
  configFilterByOtherRelationship(relationship: FilterByOther, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ct_taskConfigFilterByOtherRelationshipOperation, \`ed0104f901\${parseOtherRelationshipToCmd(relationship)}\`, suc, failed);
  },
  configFilterByOtherConditions(conditions: BLEFilterRawData[], suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildFilterOtherConditionsCommand(conditions);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigFilterByOtherConditionsOperation, cmd, suc, failed);
  },
  configRegion(region: LoRaWanRegion, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ct_taskConfigRegionOperation, \`ed01050101\${lorawanRegionString(region)}\`, suc, failed);
  },
  configModem(modem: LoRaWanModem, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ct_taskConfigModemOperation, modem === LoRaWanModem.ABP ? 'ed0105020101' : 'ed0105020102', suc, failed);
  },
  configDEVEUI(devEUI: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed01050308', devEUI, 16);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigDEVEUIOperation, cmd, suc, failed);
  },
  configAPPEUI(appEUI: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed01050408', appEUI, 16);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigAPPEUIOperation, cmd, suc, failed);
  },
  configAPPKEY(appKey: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed01050510', appKey, 32);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigAPPKEYOperation, cmd, suc, failed);
  },
  configDEVADDR(devAddr: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed01050604', devAddr, 8);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigDEVADDROperation, cmd, suc, failed);
  },
  configAPPSKEY(appSkey: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed01050710', appSkey, 32);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigAPPSKEYOperation, cmd, suc, failed);
  },
  configNWKSKEY(nwkSkey: string, suc?: SucBlock, failed?: FailedBlock) {
    const cmd = buildHexFieldCommand('ed01050810', nwkSkey, 32);
    if (!cmd) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigNWKSKEYOperation, cmd, suc, failed);
  },
  configCHL(chlValue: number, chhValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (chlValue < 0 || chlValue > 95 || chhValue < chlValue || chhValue > 95) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigCHValueOperation, \`ed01052002\${fetchHexValue(chlValue, 1)}\${fetchHexValue(chhValue, 1)}\`, suc, failed);
  },
  configUplinkStrategy(isOn: boolean, transmissions: number, drl: number, drh: number, suc?: SucBlock, failed?: FailedBlock) {
    if (!isOn && (drl < 0 || drl > 6 || drh < drl || drh > 6 || transmissions < 1 || transmissions > 2)) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigUplinkStrategyOperation, \`ed01052204\${isOn ? '01' : '00'}\${fetchHexValue(transmissions, 1)}\${fetchHexValue(drl, 1)}\${fetchHexValue(drh, 1)}\`, suc, failed);
  },
  configTxPower(txPower: TxPower, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ct_taskConfigTxPowerOperation, \`ed01020501\${fetchTxPower(txPower)}\`, suc, failed);
  },
  configDeviceInfoPayloadWithMessageType(type: number, times: number, suc?: SucBlock, failed?: FailedBlock) {
    configPayloadMessageType(TaskOperationID.mk_ct_taskConfigDeviceInfoPayloadOperation, 'ed01055002', type, times, suc, failed);
  },
  configHeartbeatPayloadWithMessageType(type: number, times: number, suc?: SucBlock, failed?: FailedBlock) {
    configPayloadMessageType(TaskOperationID.mk_ct_taskConfigHeartbeatPayloadOperation, 'ed01055102', type, times, suc, failed);
  },
  configLowPowerPayloadWithMessageType(type: number, times: number, suc?: SucBlock, failed?: FailedBlock) {
    configPayloadMessageType(TaskOperationID.mk_ct_taskConfigLowPowerPayloadOperation, 'ed01055202', type, times, suc, failed);
  },
  configEventPayloadWithMessageType(type: number, times: number, suc?: SucBlock, failed?: FailedBlock) {
    configPayloadMessageType(TaskOperationID.mk_ct_taskConfigEventPayloadWithMessageTypeOperation, 'ed01055402', type, times, suc, failed);
  },
  configPositioningPayloadWithMessageType(type: number, times: number, suc?: SucBlock, failed?: FailedBlock) {
    configPayloadMessageType(TaskOperationID.mk_ct_taskConfigPositioningPayloadOperation, 'ed01055502', type, times, suc, failed);
  },
  configShockPayloadWithMessageType(type: number, times: number, suc?: SucBlock, failed?: FailedBlock) {
    configPayloadMessageType(TaskOperationID.mk_ct_taskConfigShockPayloadOperation, 'ed01055702', type, times, suc, failed);
  },
  configManDownDetectionPayloadWithMessageType(type: number, times: number, suc?: SucBlock, failed?: FailedBlock) {
    configPayloadMessageType(TaskOperationID.mk_ct_taskConfigManDownDetectionPayloadOperation, 'ed01055802', type, times, suc, failed);
  },
  configGPSLimitPayloadWithMessageType(type: number, times: number, suc?: SucBlock, failed?: FailedBlock) {
    configPayloadMessageType(TaskOperationID.mk_ct_taskConfigGPSLimitPayloadOperation, 'ed01055b02', type, times, suc, failed);
  },
  configLightMonitorNotifyStatus(isOn: boolean, alarmSwitch: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ct_taskConfigLightMonitorNotifyStatusOperation, \`ed01062002\${isOn ? '01' : '00'}\${alarmSwitch ? '01' : '00'}\`, suc, failed);
  },
  configTemperatureMonitorNotifyStatus(isOn: boolean, alarmSwitch: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ct_taskConfigTemperatureMonitorNotifyStatusOperation, \`ed01063002\${isOn ? '01' : '00'}\${alarmSwitch ? '01' : '00'}\`, suc, failed);
  },
  configTemperatureThreshold(max: number, min: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ct_taskConfigTemperatureThresholdOperation, \`ed01063202\${hexStringFromSignedNumber(max)}\${hexStringFromSignedNumber(min)}\`, suc, failed);
  },
  configAlertAlarmNotifyEventWithStart(start: boolean, end: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ct_taskConfigAlertAlarmNotifyEventOperation, \`ed01066502\${start ? '01' : '00'}\${end ? '01' : '00'}\`, suc, failed);
  },
  configSosAlarmNotifyEventWithStart(start: boolean, end: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ct_taskConfigSosAlarmNotifyEventOperation, \`ed01067502\${start ? '01' : '00'}\${end ? '01' : '00'}\`, suc, failed);
  },
  configManDownDetectionStatus(isOn: boolean, notifyStart: boolean, notifyEnd: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ct_taskConfigManDownDetectionStatusOperation, \`ed01070003\${isOn ? '01' : '00'}\${notifyStart ? '01' : '00'}\${notifyEnd ? '01' : '00'}\`, suc, failed);
  },
  configBluetoothFixMechanism(priority: BluetoothFixMechanism, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ct_taskConfigBluetoothFixMechanismOperation, \`ed01082001\${fetchBluetoothFixMechanismString(priority)}\`, suc, failed);
  },
  configFilterByBXPButtonAlarmStatus(singlePress: boolean, doublePress: boolean, longPress: boolean, abnormalInactivity: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.mk_ct_taskConfigFilterByBXPButtonAlarmStatusOperation, \`ed01046904\${singlePress ? '01' : '00'}\${doublePress ? '01' : '00'}\${longPress ? '01' : '00'}\${abnormalInactivity ? '01' : '00'}\`, suc, failed);
  },
  configFilterByBeaconMajorWithMinValue(minValue: number, maxValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (minValue < 0 || minValue > 65535 || maxValue < minValue || maxValue > 65535) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigFilterByBeaconMajorOperation, \`ed01042104\${fetchHexValue(minValue, 2)}\${fetchHexValue(maxValue, 2)}\`, suc, failed);
  },
  configFilterByBeaconMinorWithMinValue(minValue: number, maxValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (minValue < 0 || minValue > 65535 || maxValue < minValue || maxValue > 65535) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigFilterByBeaconMinorOperation, \`ed01042204\${fetchHexValue(minValue, 2)}\${fetchHexValue(maxValue, 2)}\`, suc, failed);
  },
  configFilterByBXPBeaconMajorWithMinValue(minValue: number, maxValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (minValue < 0 || minValue > 65535 || maxValue < minValue || maxValue > 65535) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigFilterByBXPBeaconMajorOperation, \`ed01044104\${fetchHexValue(minValue, 2)}\${fetchHexValue(maxValue, 2)}\`, suc, failed);
  },
  configFilterByBXPBeaconMinorWithMinValue(minValue: number, maxValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (minValue < 0 || minValue > 65535 || maxValue < minValue || maxValue > 65535) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigFilterByBXPBeaconMinorOperation, \`ed01044204\${fetchHexValue(minValue, 2)}\${fetchHexValue(maxValue, 2)}\`, suc, failed);
  },
  configFilterByPirMajorMinValue(minValue: number, maxValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (minValue < 0 || minValue > 65535 || maxValue < minValue || maxValue > 65535) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigFilterByPirMajorOperation, \`ed01048504\${fetchHexValue(minValue, 2)}\${fetchHexValue(maxValue, 2)}\`, suc, failed);
  },
  configFilterByPirMinorMinValue(minValue: number, maxValue: number, suc?: SucBlock, failed?: FailedBlock) {
    if (minValue < 0 || minValue > 65535 || maxValue < minValue || maxValue > 65535) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigFilterByPirMinorOperation, \`ed01048604\${fetchHexValue(minValue, 2)}\${fetchHexValue(maxValue, 2)}\`, suc, failed);
  },
  configFilterByTLMVersion(version: number, suc?: SucBlock, failed?: FailedBlock) {
    let versionString = '00';
    if (version === 1) { versionString = '01'; }
    else if (version === 2) { versionString = '02'; }
    configData(TaskOperationID.mk_ct_taskConfigFilterByTLMVersionOperation, \`ed01043901\${versionString}\`, suc, failed);
  },
`;

let autoCode = '';
for (const a of auto) {
  if (a.bool) {
    const param = a.name === 'configNeedPassword' ? 'need' : 'isOn';
    autoCode += `  ${a.ts}(${param}: boolean, suc?: SucBlock, failed?: FailedBlock) {
    configBool(TaskOperationID.${a.task}, ${param}, '${a.bool[1]}', '${a.bool[2]}', suc, failed);
  },
`;
  } else if (a.stat) {
    autoCode += `  ${a.ts}(suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.${a.task}, '${a.stat}', suc, failed);
  },
`;
  } else if (a.prefix && a.strategy) {
    autoCode += `  ${a.ts}(strategy: PositioningStrategy, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.${a.task}, \`${a.prefix}\${fetchPositioningStrategyCommand(strategy)}\`, suc, failed);
  },
`;
  } else if (a.prefix && a.signed) {
    autoCode += `  ${a.ts}(value: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.${a.task}, \`${a.prefix}\${hexStringFromSignedNumber(value)}\`, suc, failed);
  },
`;
  } else if (a.prefix && a.param && a.byteLen) {
    const param = a.param;
    autoCode += `  ${a.ts}(${param}: number, suc?: SucBlock, failed?: FailedBlock) {
    configData(TaskOperationID.${a.task}, \`${a.prefix}\${fetchHexValue(${param}, ${a.byteLen})}\`, suc, failed);
  },
`;
  }
}

const threeAxisMotion = `  configThreeAxisMotionParameters(threshold: number, duration: number, suc?: SucBlock, failed?: FailedBlock) {
    if (threshold < 10 || threshold > 250 || duration < 1 || duration > 50) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigThreeAxisMotionParametersOperation, \`ed01002902\${fetchHexValue(threshold, 1)}\${fetchHexValue(duration, 1)}\`, suc, failed);
  },
  configThreeAxisWakeupConditions(threshold: number, duration: number, suc?: SucBlock, failed?: FailedBlock) {
    if (threshold < 1 || threshold > 20 || duration < 1 || duration > 10) { paramsError(failed); return; }
    configData(TaskOperationID.mk_ct_taskConfigThreeAxisWakeupConditionsOperation, \`ed01002802\${fetchHexValue(threshold, 1)}\${fetchHexValue(duration, 1)}\`, suc, failed);
  },
`;

const footer = `
};

export default MKCTInterfaceConfig;
export {passwordToHex} from './MKCTConfigSupport';
`;

fs.writeFileSync(outPath, header + manual + threeAxisMotion + autoCode + footer);
console.log(`Built ${outPath}: ${auto.length} auto + manual methods`);
