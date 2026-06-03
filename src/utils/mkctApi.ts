import MKCTInterface from '../sdk/MKCTInterface';
import MKCTInterfaceConfig from '../sdk/MKCTInterfaceConfig';
import MKCTCentralManager from '../sdk/MKCTCentralManager';
import {parseFilterAdvNameList} from '../sdk/MKCTSDKDataAdopter';
import {BluetoothFixMechanism, LoRaWanModem} from '../sdk/MKCTSDKDefines';
import {
  type BleFixState,
  SAVE_VALIDATION_MSG_BLE,
  validateBleFix,
} from './bleFixModel';
import {
  type GpsFixState,
  type OutdoorFixState,
  SAVE_VALIDATION_MSG_GPS,
  SAVE_VALIDATION_MSG_OUTDOOR,
  validateGpsFix,
  validateOutdoorFix,
} from './gpsFixModel';
import {
  type FilterByListState,
  SAVE_VALIDATION_MSG_FILTER,
  formatHexList,
  validateAdvNameList,
  validateMacList,
} from './filterByListModel';
import {
  type ConnectionSettingsState,
  DEFAULT_CONNECTION_SETTINGS,
  SAVE_VALIDATION_MSG,
  exchangeRegionFromDevice,
  deviceModemToUiModel,
  uiRegionToLoRaWanRegion,
  showCHSection,
  showDutySection,
  showJoinSection,
  uiModemToDeviceModem,
  validateConnectionSettings,
} from './connectionSettingsModel';

type ReadFn = (
  suc?: (data: {result: Record<string, unknown>}) => void,
  failed?: (e: Error) => void,
) => void;

type ConfigFn = (suc?: () => void, failed?: (e: Error) => void) => void;

/** 全局串行 BLE 队列，避免多 Tab / 并发导致应答错位、超时 */
let bleReadChain: Promise<unknown> = Promise.resolve();

function enqueueBleRead<T>(fn: () => Promise<T>): Promise<T> {
  const run = () => bleReadChain.then(fn, fn);
  const result = run();
  bleReadChain = result.catch(() => undefined);
  return result;
}

export function readPromise(fn: ReadFn): Promise<Record<string, unknown>> {
  return enqueueBleRead(
    () =>
      new Promise((resolve, reject) => {
        fn(
          data => {
            const payload = data as {result?: Record<string, unknown>} | undefined;
            if (payload?.result != null) {
              resolve(payload.result);
              return;
            }
            reject(new Error('Request data error'));
          },
          err => reject(err),
        );
      }),
  );
}

export function configPromise(fn: ConfigFn): Promise<void> {
  return enqueueBleRead(
    () =>
      new Promise((resolve, reject) => {
        fn(
          () => resolve(),
          err => reject(err),
        );
      }),
  );
}

/** 等待全局 BLE Promise 队列空闲（例如 LoRa App 页 0540 读完后，再进 Message Type） */
export async function waitForBleIdle(): Promise<void> {
  await bleReadChain;
}

export async function waitForBleReady(timeoutMs = 5000): Promise<boolean> {
  const central = MKCTCentralManager.shared();
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (central.isReadyToCommunicate()) {
      return true;
    }
    await new Promise<void>(r => setTimeout(r, 80));
  }
  return central.isReadyToCommunicate();
}

export const mkctRead = {
  lorawanModem: () => readPromise(MKCTInterface.read_lorawanModem as ReadFn),
  lorawanRegion: () => readPromise(MKCTInterface.read_lorawanRegion as ReadFn),
  lorawanNetworkStatus: () =>
    readPromise(MKCTInterface.read_lorawanNetworkStatus as ReadFn),
  gpsLimitUploadStatus: () =>
    readPromise(MKCTInterface.read_gpsLimitUploadStatus as ReadFn),
  beaconVoltageReportInBleFix: () =>
    readPromise(MKCTInterface.read_beaconVoltageReportInBleFix as ReadFn),
  heartbeatInterval: () =>
    readPromise(MKCTInterface.read_heartbeatInterval as ReadFn),
  buzzerSoundType: () =>
    readPromise(MKCTInterface.read_buzzerSoundType as ReadFn),
  timeZone: () => readPromise(MKCTInterface.read_timeZone as ReadFn),
  lowPowerPayloadStatus: () =>
    readPromise(MKCTInterface.read_lowPowerPayloadStatus as ReadFn),
  lowPowerPrompt: () =>
    readPromise(MKCTInterface.read_lowPowerPrompt as ReadFn),
  lowPowerPayloadInterval: () =>
    readPromise(MKCTInterface.read_lowPowerPayloadInterval as ReadFn),
  lorawanDevTimeSyncInterval: () =>
    readPromise(MKCTInterface.read_lorawanDevTimeSyncInterval as ReadFn),
  lorawanNetworkCheckInterval: () =>
    readPromise(MKCTInterface.read_lorawanNetworkCheckInterval as ReadFn),
  deviceInfoPayloadData: () =>
    readPromise(MKCTInterface.read_deviceInfoPayloadData as ReadFn),
  heartbeatPayloadData: () =>
    readPromise(MKCTInterface.read_heartbeatPayloadData as ReadFn),
  positioningPayloadData: () =>
    readPromise(MKCTInterface.read_positioningPayloadData as ReadFn),
  lowPowerPayloadData: () =>
    readPromise(MKCTInterface.read_lowPowerPayloadData as ReadFn),
  shockPayloadData: () =>
    readPromise(MKCTInterface.read_shockPayloadData as ReadFn),
  eventPayloadData: () =>
    readPromise(MKCTInterface.read_eventPayloadData as ReadFn),
  gpsLimitPayloadData: () =>
    readPromise(MKCTInterface.read_gPSLimitPayloadData as ReadFn),
  lorawanDEVEUI: () => readPromise(MKCTInterface.read_lorawanDEVEUI as ReadFn),
  lorawanAPPEUI: () => readPromise(MKCTInterface.read_lorawanAPPEUI as ReadFn),
  lorawanAPPKEY: () => readPromise(MKCTInterface.read_lorawanAPPKEY as ReadFn),
  lorawanDEVADDR: () =>
    readPromise(MKCTInterface.read_lorawanDEVADDR as ReadFn),
  lorawanAPPSKEY: () =>
    readPromise(MKCTInterface.read_lorawanAPPSKEY as ReadFn),
  lorawanNWKSKEY: () =>
    readPromise(MKCTInterface.read_lorawanNWKSKEY as ReadFn),
  lorawanCH: () => readPromise(MKCTInterface.read_lorawanCH as ReadFn),
  lorawanDR: () => readPromise(MKCTInterface.read_lorawanDR as ReadFn),
  lorawanUplinkStrategy: () =>
    readPromise(MKCTInterface.read_lorawanUplinkStrategy as ReadFn),
  lorawanDutyCycleStatus: () =>
    readPromise(MKCTInterface.read_lorawanDutyCycleStatus as ReadFn),
  lorawanADRACKLimit: () =>
    readPromise(MKCTInterface.read_lorawanADRACKLimit as ReadFn),
  lorawanADRACKDelay: () =>
    readPromise(MKCTInterface.read_lorawanADRACKDelay as ReadFn),
  blePositioningTimeout: () =>
    readPromise(MKCTInterface.read_blePositioningTimeout as ReadFn),
  blePositioningNumberOfMac: () =>
    readPromise(MKCTInterface.read_blePositioningNumberOfMac as ReadFn),
  bluetoothFixMechanism: () =>
    readPromise(MKCTInterface.read_bluetoothFixMechanism as ReadFn),
  rssiFilterValue: () =>
    readPromise(MKCTInterface.read_rssiFilterValue as ReadFn),
  filterRelationship: () =>
    readPromise(MKCTInterface.read_filterRelationship as ReadFn),
  gpsFixPositioningTimeout: () =>
    readPromise(MKCTInterface.read_gPSFixPositioningTimeout as ReadFn),
  gpsFixPDOP: () => readPromise(MKCTInterface.read_gPSFixPDOP as ReadFn),
  outdoorBLEReportInterval: () =>
    readPromise(MKCTInterface.read_outdoorBLEReportInterval as ReadFn),
  outdoorGPSReportInterval: () =>
    readPromise(MKCTInterface.read_outdoorGPSReportInterval as ReadFn),
  filterByMacPreciseMatch: () =>
    readPromise(MKCTInterface.read_filterByMacPreciseMatch as ReadFn),
  filterByMacReverseFilter: () =>
    readPromise(MKCTInterface.read_filterByMacReverseFilter as ReadFn),
  filterMACAddressList: () =>
    readPromise(MKCTInterface.read_filterMACAddressList as ReadFn),
  filterByAdvNamePreciseMatch: () =>
    readPromise(MKCTInterface.read_filterByAdvNamePreciseMatch as ReadFn),
  filterByAdvNameReverseFilter: () =>
    readPromise(MKCTInterface.read_filterByAdvNameReverseFilter as ReadFn),
};

export const mkctConfig = {
  gpsLimitUploadStatus: (isOn: boolean) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configGpsLimitUploadStatus(isOn, s, f),
    ),
  beaconVoltageReportInBleFixStatus: (isOn: boolean) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configBeaconVoltageReportInBleFixStatus(isOn, s, f),
    ),
  heartbeatInterval: (interval: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configHeartbeatInterval(interval, s, f),
    ),
  buzzerSoundType: (type: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configBuzzerSoundType(type, s, f),
    ),
  timeZone: (timeZone: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configTimeZone(timeZone, s, f),
    ),
  lowPowerPayloadStatus: (isOn: boolean) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configLowPowerPayloadStatus(isOn, s, f),
    ),
  lowPowerPrompt: (prompt: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configLowPowerPrompt(prompt, s, f),
    ),
  lowPowerPayloadInterval: (interval: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configLowPowerPayloadInterval(interval, s, f),
    ),
  factoryReset: () =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.factoryResetWithSucBlock(s, f),
    ),
  lorawanDevTimeSyncInterval: (interval: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configTimeSyncInterval(interval, s, f),
    ),
  lorawanNetworkCheckInterval: (interval: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configLorawanNetworkCheckInterval(interval, s, f),
    ),
  deviceInfoPayload: (type: number, times: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configDeviceInfoPayloadWithMessageType(
        type,
        times,
        s,
        f,
      ),
    ),
  heartbeatPayload: (type: number, times: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configHeartbeatPayloadWithMessageType(
        type,
        times,
        s,
        f,
      ),
    ),
  positioningPayload: (type: number, times: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configPositioningPayloadWithMessageType(
        type,
        times,
        s,
        f,
      ),
    ),
  lowPowerPayload: (type: number, times: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configLowPowerPayloadWithMessageType(
        type,
        times,
        s,
        f,
      ),
    ),
  shockPayload: (type: number, times: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configShockPayloadWithMessageType(type, times, s, f),
    ),
  eventPayload: (type: number, times: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configEventPayloadWithMessageType(type, times, s, f),
    ),
  gpsLimitPayload: (type: number, times: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configGPSLimitPayloadWithMessageType(
        type,
        times,
        s,
        f,
      ),
    ),
  modem: (modem: LoRaWanModem) =>
    configPromise((s, f) => MKCTInterfaceConfig.configModem(modem, s, f)),
  region: (uiIndex: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configRegion(
        uiRegionToLoRaWanRegion(uiIndex),
        s,
        f,
      ),
    ),
  blePositioningTimeout: (timeout: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configBlePositioningTimeout(timeout, s, f),
    ),
  blePositioningNumberOfMac: (number: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configBlePositioningNumberOfMac(number, s, f),
    ),
  bluetoothFixMechanism: (priority: BluetoothFixMechanism) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configBluetoothFixMechanism(priority, s, f),
    ),
  rssiFilterValue: (rssi: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configRssiFilterValue(rssi, s, f),
    ),
  filterRelationship: (relationship: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configFilterRelationship(relationship, s, f),
    ),
  gpsFixPositioningTimeout: (timeout: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configGPSFixPositioningTimeout(timeout, s, f),
    ),
  gpsFixPDOP: (pdop: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configGPSFixPDOP(pdop, s, f),
    ),
  outdoorBLEReportInterval: (interval: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configOutdoorBLEReportInterval(interval, s, f),
    ),
  outdoorGPSReportInterval: (interval: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configOutdoorGPSReportInterval(interval, s, f),
    ),
  filterByMacPreciseMatch: (isOn: boolean) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configFilterByMacPreciseMatch(isOn, s, f),
    ),
  filterByMacReverseFilter: (isOn: boolean) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configFilterByMacReverseFilter(isOn, s, f),
    ),
  filterMACAddressList: (macList: string[]) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configFilterMACAddressList(macList, s, f),
    ),
  filterByAdvNamePreciseMatch: (isOn: boolean) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configFilterByAdvNamePreciseMatch(isOn, s, f),
    ),
  filterByAdvNameReverseFilter: (isOn: boolean) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configFilterByAdvNameReverseFilter(isOn, s, f),
    ),
  filterAdvNameList: (nameList: string[]) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configFilterAdvNameList(nameList, s, f),
    ),
  devEUI: (v: string) =>
    configPromise((s, f) => MKCTInterfaceConfig.configDEVEUI(v, s, f)),
  appEUI: (v: string) =>
    configPromise((s, f) => MKCTInterfaceConfig.configAPPEUI(v, s, f)),
  appKey: (v: string) =>
    configPromise((s, f) => MKCTInterfaceConfig.configAPPKEY(v, s, f)),
  devAddr: (v: string) =>
    configPromise((s, f) => MKCTInterfaceConfig.configDEVADDR(v, s, f)),
  appSkey: (v: string) =>
    configPromise((s, f) => MKCTInterfaceConfig.configAPPSKEY(v, s, f)),
  nwkSkey: (v: string) =>
    configPromise((s, f) => MKCTInterfaceConfig.configNWKSKEY(v, s, f)),
  ch: (chl: number, chh: number) =>
    configPromise((s, f) => MKCTInterfaceConfig.configCHL(chl, chh, s, f)),
  dr: (dr: number) =>
    configPromise((s, f) => MKCTInterfaceConfig.configDR(dr, s, f)),
  uplinkStrategy: (
    isOn: boolean,
    transmissions: number,
    drl: number,
    drh: number,
  ) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configUplinkStrategy(
        isOn,
        transmissions,
        drl,
        drh,
        s,
        f,
      ),
    ),
  dutyCycle: (isOn: boolean) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configDutyCycleStatus(isOn, s, f),
    ),
  adrAckLimit: (v: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configLorawanADRACKLimit(v, s, f),
    ),
  adrAckDelay: (v: number) =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configLorawanADRACKDelay(v, s, f),
    ),
  restartDevice: () =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.restartDeviceWithSucBlock(s, f),
    ),
};

function strField(res: Record<string, unknown>, key: string): string {
  const v = res[key];
  return v != null ? String(v) : '';
}

function numField(res: Record<string, unknown>, key: string): number {
  return Number(res[key] ?? 0);
}

function boolField(res: Record<string, unknown>, key: string): boolean {
  const v = res[key];
  if (typeof v === 'boolean') {
    return v;
  }
  return Number(v) === 1;
}

async function readStep(
  msg: string,
  read: () => Promise<Record<string, unknown>>,
): Promise<Record<string, unknown>> {
  try {
    return await read();
  } catch (e) {
    const detail = apiErrorMessage(e);
    throw new Error(detail === 'Operation failed' ? msg : `${msg}: ${detail}`);
  }
}

/** 对齐 MKCTLoRaSettingModel readDataWithSucBlock */
export async function readConnectionSettings(): Promise<ConnectionSettingsState> {
  await waitForBleIdle();
  const base: ConnectionSettingsState = {...DEFAULT_CONNECTION_SETTINGS};

  const modemRes = await readStep('Read Modem Error', mkctRead.lorawanModem);
  base.modem = deviceModemToUiModel(numField(modemRes, 'modem') || 1);

  const regionRes = await readStep('Read Region Error', mkctRead.lorawanRegion);
  const deviceRegionKey = numField(regionRes, 'region');
  base.deviceRegionKey = deviceRegionKey;
  base.region = exchangeRegionFromDevice(deviceRegionKey);

  base.devEUI = strField(
    await readStep('Read DevEUI Error', mkctRead.lorawanDEVEUI),
    'devEUI',
  );
  base.appEUI = strField(
    await readStep('Read AppEUI Error', mkctRead.lorawanAPPEUI),
    'appEUI',
  );
  base.appKey = strField(
    await readStep('Read AppKey Error', mkctRead.lorawanAPPKEY),
    'appKey',
  );
  base.devAddr = strField(
    await readStep('Read DevAddr Error', mkctRead.lorawanDEVADDR),
    'devAddr',
  );
  base.appSKey = strField(
    await readStep('Read AppSKEY Error', mkctRead.lorawanAPPSKEY),
    'appSkey',
  );
  base.nwkSKey = strField(
    await readStep('Read NWKSKEY Error', mkctRead.lorawanNWKSKEY),
    'nwkSkey',
  );

  if (!base.needAdvanceSetting) {
    return base;
  }

  if (showCHSection(base.region)) {
    const ch = await readStep('Read CH Error', mkctRead.lorawanCH);
    base.CHL = numField(ch, 'CHL');
    base.CHH = numField(ch, 'CHH');
  }
  if (showDutySection(base.region)) {
    const duty = await readStep(
      'Read Duty Cycle Error',
      mkctRead.lorawanDutyCycleStatus,
    );
    base.dutyIsOn = boolField(duty, 'isOn');
  }
  if (showJoinSection(base.region)) {
    const dr = await readStep('Read Dr For Join Error', mkctRead.lorawanDR);
    base.join = numField(dr, 'DR');
  }
  const uplink = await readStep(
    'Read Uplink  Strategy Error',
    mkctRead.lorawanUplinkStrategy,
  );
  base.adrIsOn = boolField(uplink, 'isOn');
  base.DRL = numField(uplink, 'DRL');
  base.DRH = numField(uplink, 'DRH');

  const limit = await readStep(
    'Read ADR ACK LIMIT Error',
    mkctRead.lorawanADRACKLimit,
  );
  base.ackLimit = strField(limit, 'value') || '1';
  const delay = await readStep(
    'Read ADR ACK DELAY Error',
    mkctRead.lorawanADRACKDelay,
  );
  base.ackDelay = strField(delay, 'value') || '1';

  return base;
}

/** 对齐 MKCTLoRaSettingModel configDataWithSucBlock */
export async function configConnectionSettings(
  state: ConnectionSettingsState,
): Promise<void> {
  if (!validateConnectionSettings(state)) {
    throw new Error(SAVE_VALIDATION_MSG);
  }

  const bleStepDelay = () =>
    new Promise<void>(r => setTimeout(r, 120));

  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await bleStepDelay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg
          ? msg
          : `${msg}: ${detail}`,
      );
    }
  };

  await run('Config Modem Error', () =>
    mkctConfig.modem(uiModemToDeviceModem(state.modem)),
  );
  await run('Config Region Error', () => mkctConfig.region(state.region));
  await run('Config DevEUI Error', () => mkctConfig.devEUI(state.devEUI));
  await run('Config AppEUI Error', () => mkctConfig.appEUI(state.appEUI));

  if (state.modem === 1) {
    await run('Config DevAddr Error', () => mkctConfig.devAddr(state.devAddr));
    await run('Config AppSKEY Error', () => mkctConfig.appSkey(state.appSKey));
    await run('Config NWKSKEY Error', () => mkctConfig.nwkSkey(state.nwkSKey));
  } else {
    await run('Config AppKey Error', () => mkctConfig.appKey(state.appKey));
  }

  if (!state.needAdvanceSetting) {
    await run('Connect network error', () => mkctConfig.restartDevice());
    return;
  }

  if (showCHSection(state.region)) {
    await run('Config CH Error', () =>
      mkctConfig.ch(state.CHL, state.CHH),
    );
  }
  if (showDutySection(state.region)) {
    await run('Config Duty Cycle Error', () =>
      mkctConfig.dutyCycle(state.dutyIsOn),
    );
  }
  if (showJoinSection(state.region)) {
    await run('Config DR For Join Error', () => mkctConfig.dr(state.join));
  }
  await run('Config Uplink  Strategy Error', () =>
    mkctConfig.uplinkStrategy(state.adrIsOn, 1, state.DRL, state.DRH),
  );
  await run('Config ADR ACK LIMIT Error', () =>
    mkctConfig.adrAckLimit(Number(state.ackLimit)),
  );
  await run('Config ADR ACK DELAY Error', () =>
    mkctConfig.adrAckDelay(Number(state.ackDelay)),
  );
  await run('Connect network error', () => mkctConfig.restartDevice());
}

/** 对齐 MKCTBleFixDataModel readDataWithSucBlock */
export async function readBleFixSettings(): Promise<BleFixState> {
  await waitForBleIdle();
  const timeoutRes = await readStep('Read Timeout Error', mkctRead.blePositioningTimeout);
  const numberRes = await readStep(
    'Read Number Error',
    mkctRead.blePositioningNumberOfMac,
  );
  const priorityRes = await readStep(
    'Read Ble Priority Error',
    mkctRead.bluetoothFixMechanism,
  );
  const rssiRes = await readStep('Read Filter Rssi Error', mkctRead.rssiFilterValue);
  const relRes = await readStep(
    'Read Filter Relationship Error',
    mkctRead.filterRelationship,
  );
  return {
    timeout: strField(timeoutRes, 'timeout') || '1',
    number: strField(numberRes, 'number') || '1',
    priority: numField(priorityRes, 'priority'),
    rssi: numField(rssiRes, 'rssi'),
    relationship: numField(relRes, 'relationship'),
  };
}

/** 对齐 MKCTBleFixDataModel configDataWithSucBlock */
export async function configBleFixSettings(state: BleFixState): Promise<void> {
  if (!validateBleFix(state)) {
    throw new Error(SAVE_VALIDATION_MSG_BLE);
  }
  const bleStepDelay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await bleStepDelay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config Timeout Error', () =>
    mkctConfig.blePositioningTimeout(parseInt(state.timeout, 10)),
  );
  await run('Config Number Error', () =>
    mkctConfig.blePositioningNumberOfMac(parseInt(state.number, 10)),
  );
  await run('Config Ble Priority Error', () =>
    mkctConfig.bluetoothFixMechanism(state.priority as BluetoothFixMechanism),
  );
  await run('Config Filter Rssi Error', () =>
    mkctConfig.rssiFilterValue(state.rssi),
  );
  await run('Config Filter Relationship Error', () =>
    mkctConfig.filterRelationship(state.relationship),
  );
}

/** 对齐 MKCTLCGpsFixModel */
export async function readGpsFixSettings(): Promise<GpsFixState> {
  await waitForBleIdle();
  const timeoutRes = await readStep(
    'Read Positioning Timeout Error',
    mkctRead.gpsFixPositioningTimeout,
  );
  const pdopRes = await readStep('Read PDOP Error', mkctRead.gpsFixPDOP);
  return {
    timeout: strField(timeoutRes, 'timeout') || '30',
    pdop: strField(pdopRes, 'pdop') || '25',
  };
}

export async function configGpsFixSettings(state: GpsFixState): Promise<void> {
  if (!validateGpsFix(state)) {
    throw new Error(SAVE_VALIDATION_MSG_GPS);
  }
  const delay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await delay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config Positioning Timeout Error', () =>
    mkctConfig.gpsFixPositioningTimeout(parseInt(state.timeout, 10)),
  );
  await run('Config PDOP Error', () =>
    mkctConfig.gpsFixPDOP(parseInt(state.pdop, 10)),
  );
}

/** 对齐 MKCTOutdoorFixModel */
export async function readOutdoorFixSettings(): Promise<OutdoorFixState> {
  await waitForBleIdle();
  const bleRes = await readStep(
    'Read Outdoor BLE Report Interval Error',
    mkctRead.outdoorBLEReportInterval,
  );
  const gpsRes = await readStep(
    'Read Outdoor GPS Report Interval Error',
    mkctRead.outdoorGPSReportInterval,
  );
  return {
    bleInterval: strField(bleRes, 'interval') || '1',
    gpsInterval: strField(gpsRes, 'interval') || '1',
  };
}

export async function configOutdoorFixSettings(
  state: OutdoorFixState,
): Promise<void> {
  if (!validateOutdoorFix(state)) {
    throw new Error(SAVE_VALIDATION_MSG_OUTDOOR);
  }
  const delay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await delay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config Outdoor BLE Report Interval Error', () =>
    mkctConfig.outdoorBLEReportInterval(parseInt(state.bleInterval, 10)),
  );
  await run('Config Outdoor GPS Report Interval Error', () =>
    mkctConfig.outdoorGPSReportInterval(parseInt(state.gpsInterval, 10)),
  );
}

function readAdvNameListPromise(): Promise<string[]> {
  return enqueueBleRead(
    () =>
      new Promise((resolve, reject) => {
        MKCTInterface.read_filterAdvNameList(
          data => {
            const payload = data as {result?: unknown};
            const r = payload?.result;
            if (Array.isArray(r)) {
              resolve(parseFilterAdvNameList(r as Uint8Array[]));
              return;
            }
            reject(new Error('Request data error'));
          },
          err => reject(err),
        );
      }),
  );
}

/** 对齐 MKCTFilterByMacModel */
export async function readFilterByMacSettings(): Promise<FilterByListState> {
  await waitForBleIdle();
  const matchRes = await readStep(
    'Read Filter Precise Match Error',
    mkctRead.filterByMacPreciseMatch,
  );
  const filterRes = await readStep(
    'Read Reverse Filter Error',
    mkctRead.filterByMacReverseFilter,
  );
  const listRes = await readStep('Read Mac List Error', mkctRead.filterMACAddressList);
  return {
    match: boolField(matchRes, 'isOn'),
    filter: boolField(filterRes, 'isOn'),
    items: formatHexList(listRes.macList),
  };
}

export async function configFilterByMacSettings(
  state: FilterByListState,
): Promise<void> {
  const macList = state.items.map(s => s.trim()).filter(Boolean);
  if (!validateMacList(macList)) {
    throw new Error(SAVE_VALIDATION_MSG_FILTER);
  }
  const delay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await delay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config Filter Precise Match Error', () =>
    mkctConfig.filterByMacPreciseMatch(state.match),
  );
  await run('Config Reverse Filter Error', () =>
    mkctConfig.filterByMacReverseFilter(state.filter),
  );
  await run('Config Mac List Error', () =>
    mkctConfig.filterMACAddressList(macList),
  );
}

/** 对齐 MKCTFilterByAdvNameModel */
export async function readFilterByAdvNameSettings(): Promise<FilterByListState> {
  await waitForBleIdle();
  const matchRes = await readStep(
    'Read Filter Precise Match Error',
    mkctRead.filterByAdvNamePreciseMatch,
  );
  const filterRes = await readStep(
    'Read Reverse Filter Error',
    mkctRead.filterByAdvNameReverseFilter,
  );
  let nameList: string[] = [];
  try {
    nameList = await readAdvNameListPromise();
  } catch (e) {
    const detail = apiErrorMessage(e);
    throw new Error(
      detail === 'Operation failed'
        ? 'Read Adv Name List Error'
        : `Read Adv Name List Error: ${detail}`,
    );
  }
  return {
    match: boolField(matchRes, 'isOn'),
    filter: boolField(filterRes, 'isOn'),
    items: nameList,
  };
}

export async function configFilterByAdvNameSettings(
  state: FilterByListState,
): Promise<void> {
  const nameList = state.items.map(s => s.trim()).filter(Boolean);
  if (!validateAdvNameList(nameList)) {
    throw new Error(SAVE_VALIDATION_MSG_FILTER);
  }
  const delay = () => new Promise<void>(r => setTimeout(r, 120));
  const run = async (msg: string, fn: () => Promise<void>) => {
    try {
      await fn();
      await delay();
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(
        detail === 'Operation failed' || detail === msg ? msg : `${msg}: ${detail}`,
      );
    }
  };
  await run('Config Filter Precise Match Error', () =>
    mkctConfig.filterByAdvNamePreciseMatch(state.match),
  );
  await run('Config Reverse Filter Error', () =>
    mkctConfig.filterByAdvNameReverseFilter(state.filter),
  );
  await run('Config Adv Name List Error', () =>
    mkctConfig.filterAdvNameList(nameList),
  );
}

export type {ConnectionSettingsState};
export type {BleFixState} from './bleFixModel';
export type {GpsFixState, OutdoorFixState} from './gpsFixModel';
export type {FilterByListState} from './filterByListModel';

export type MessageTypePayloadState = {
  deviceInfo: {type: number; maxTimes: number};
  heartbeat: {type: number; maxTimes: number};
  position: {type: number; maxTimes: number};
  lowPower: {type: number; maxTimes: number};
  shock: {type: number; maxTimes: number};
  event: {type: number; maxTimes: number};
  gpsLimit: {type: number; maxTimes: number};
};

/** 对齐 MKCTMessageTypeModel 顺序与错误文案 */
export async function readMessageTypeSettings(): Promise<MessageTypePayloadState> {
  await waitForBleIdle();
  const steps: Array<[string, () => Promise<Record<string, unknown>>]> = [
    ['Read Device Info Payload Error', mkctRead.deviceInfoPayloadData],
    ['Read Heartbeat Payload Error', mkctRead.heartbeatPayloadData],
    ['Read Positioning Payload Error', mkctRead.positioningPayloadData],
    ['Read Low-Power Payload Error', mkctRead.lowPowerPayloadData],
    ['Read Shock Payload Error', mkctRead.shockPayloadData],
    ['Read Event Payload Error', mkctRead.eventPayloadData],
    ['Read GPS Payload Error', mkctRead.gpsLimitPayloadData],
  ];
  const results: Array<{type: number; maxTimes: number}> = [];
  for (const [msg, read] of steps) {
    try {
      results.push(parsePayloadReadResult(await read()));
    } catch (e) {
      const detail = apiErrorMessage(e);
      throw new Error(detail === 'Operation failed' ? msg : `${msg}: ${detail}`);
    }
  }
  const [
    deviceInfo,
    heartbeat,
    position,
    lowPower,
    shock,
    event,
    gpsLimit,
  ] = results;
  return {deviceInfo, heartbeat, position, lowPower, shock, event, gpsLimit};
}

/** 对齐 MKCTMessageTypeModel 写入顺序与错误文案 */
export async function configMessageTypeSettings(
  state: MessageTypePayloadState,
): Promise<void> {
  const steps: Array<
    [string, (type: number, times: number) => Promise<void>]
  > = [
    ['Config Device Info Payload Error', mkctConfig.deviceInfoPayload],
    ['Config Heartbeat Payload Error', mkctConfig.heartbeatPayload],
    ['Config Positioning Payload Error', mkctConfig.positioningPayload],
    ['Config Low-Power Payload Error', mkctConfig.lowPowerPayload],
    ['Config Shock Payload Error', mkctConfig.shockPayload],
    ['Config Event Payload Error', mkctConfig.eventPayload],
    ['Config GPS Payload Error', mkctConfig.gpsLimitPayload],
  ];
  const payloads = [
    state.deviceInfo,
    state.heartbeat,
    state.position,
    state.lowPower,
    state.shock,
    state.event,
    state.gpsLimit,
  ];
  for (let i = 0; i < steps.length; i++) {
    const [msg, config] = steps[i];
    const {type, maxTimes} = payloads[i];
    try {
      await config(type, maxTimes + 1);
    } catch {
      throw new Error(msg);
    }
  }
}

/** 解析 payload 读结果：retransmissionTimes 为 1~4，UI 下标为 times-1 */
export function parsePayloadReadResult(
  res: Record<string, unknown>,
): {type: number; maxTimes: number} {
  const type = Number(res.type ?? 0);
  const retrans = Number(res.retransmissionTimes ?? 1);
  return {type, maxTimes: Math.max(0, Math.min(3, retrans - 1))};
}

export function apiErrorMessage(e: unknown): string {
  if (e instanceof Error) {
    return e.message || 'Operation failed';
  }
  return 'Operation failed';
}
