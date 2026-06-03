import MKCTInterface from '../sdk/MKCTInterface';
import MKCTInterfaceConfig from '../sdk/MKCTInterfaceConfig';
import {binaryByHex} from './BleHexUtils';
import {
  apiErrorMessage,
  configPromise,
  readPromise,
  waitForBleIdle,
  waitForBleReady,
} from './mkctApi';

type ReadFn = (
  suc?: (data: {result: Record<string, unknown>}) => void,
  failed?: (e: Error) => void,
) => void;

export type SelftestState = {
  gps: string;
  acceData: string;
  pcbaStatus: string;
  batteryInfo: BatteryCycleInfo;
};

export type BatteryCycleInfo = {
  workTimes: string;
  advCount: string;
  axisWakeupTimes: string;
  blePostionTimes: string;
  gpsPostionTimes: string;
  loraSendCount: string;
  loraPowerConsumption: string;
  batteryPower: string;
  staticPositionCount: string;
  movePositionCount: string;
};

async function readStep(
  msg: string,
  fn: () => Promise<Record<string, unknown>>,
): Promise<Record<string, unknown>> {
  try {
    return await fn();
  } catch (e) {
    const detail = apiErrorMessage(e);
    throw new Error(detail === 'Operation failed' ? msg : `${msg}: ${detail}`);
  }
}

function strField(res: Record<string, unknown>, key: string): string {
  const v = res[key];
  return v != null ? String(v) : '';
}

function mapBatteryInfo(res: Record<string, unknown>): BatteryCycleInfo {
  return {
    workTimes: strField(res, 'workTimes'),
    advCount: strField(res, 'advCount'),
    axisWakeupTimes: strField(res, 'axisWakeupTimes'),
    blePostionTimes: strField(res, 'blePostionTimes'),
    gpsPostionTimes: strField(res, 'gpsPostionTimes'),
    loraSendCount: strField(res, 'loraSendCount'),
    loraPowerConsumption: strField(res, 'loraPowerConsumption'),
    batteryPower: strField(res, 'batteryPower'),
    staticPositionCount: strField(res, 'staticPositionCount'),
    movePositionCount: strField(res, 'movePositionCount'),
  };
}

/** 对齐 MKCTSelftestModel readDataWithSucBlock */
export async function readSelftest(): Promise<SelftestState> {
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }

  const pcbaRes = await readStep('Read PCBA Status Error', () =>
    readPromise(MKCTInterface.read_pCBAStatus as ReadFn),
  );
  const selfRes = await readStep('Read Self Test Status Error', () =>
    readPromise(MKCTInterface.read_selftestStatus as ReadFn),
  );
  const batteryRes = await readStep(
    'Read All Cycle Battery Information Error',
    () => readPromise(MKCTInterface.read_allCycleBatteryInformation as ReadFn),
  );

  const statusHex = strField(selfRes, 'status');
  const binary = binaryByHex(statusHex);
  const gps = binary.length > 7 ? binary.charAt(7) : '0';
  const acceData = binary.length > 6 ? binary.charAt(6) : '0';

  return {
    pcbaStatus: strField(pcbaRes, 'status'),
    gps,
    acceData,
    batteryInfo: mapBatteryInfo(batteryRes),
  };
}

export async function batteryReset(): Promise<void> {
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }
  await readStep('Battery Reset Error', () =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.batteryResetWithSucBlock(s, f),
    ).then(() => ({})),
  );
}

export function selftestStatusDisplay(
  gps: string,
  acceData: string,
): Record<number, string> {
  const gpsN = parseInt(gps, 10);
  const acceN = parseInt(acceData, 10);
  const out: Record<number, string> = {};
  if (gpsN === 0 && acceN === 0) {
    out[0] = '0';
  }
  if (acceN === 1) {
    out[1] = '1';
  }
  if (gpsN === 1) {
    out[2] = '2';
  }
  return out;
}

export function pcbaStatusDisplay(status: string): Record<number, string> {
  const n = parseInt(status, 10);
  const out: Record<number, string> = {};
  if (n === 0) {
    out[0] = '0';
  } else if (n === 1) {
    out[1] = '1';
  } else if (n === 2) {
    out[2] = '2';
  }
  return out;
}

export function formatBatteryPowerMah(batteryPower: string): string {
  const n = parseInt(batteryPower, 10);
  if (Number.isNaN(n)) {
    return '0.000 mAH';
  }
  return `${(n * 0.001).toFixed(3)} mAH`;
}
