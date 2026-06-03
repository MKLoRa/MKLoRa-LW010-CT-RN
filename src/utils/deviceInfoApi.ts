import MKCTInterface from '../sdk/MKCTInterface';
import {
  apiErrorMessage,
  readPromise,
  waitForBleIdle,
  waitForBleReady,
} from './mkctApi';

type ReadFn = (
  suc?: (data: {result: Record<string, unknown>}) => void,
  failed?: (e: Error) => void,
) => void;

export type DeviceInfoState = {
  software: string;
  firmware: string;
  hardware: string;
  voltage: string;
  macAddress: string;
  productModel: string;
  manufacturer: string;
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

/** 对齐 MKCTDeviceInfoModel readDataWithSucBlock 顺序 */
export async function readDeviceInfo(): Promise<DeviceInfoState> {
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }

  const macRes = await readStep('Read mac address error', () =>
    readPromise(MKCTInterface.read_macAddress as ReadFn),
  );
  const modelRes = await readStep('Read device model error', () =>
    readPromise(MKCTInterface.readDeviceModel as ReadFn),
  );
  const softwareRes = await readStep('Read software error', () =>
    readPromise(MKCTInterface.readSoftware as ReadFn),
  );
  const hardwareRes = await readStep('Read hardware error', () =>
    readPromise(MKCTInterface.readHardware as ReadFn),
  );
  const voltageRes = await readStep('Read Voltage error', () =>
    readPromise(MKCTInterface.read_batteryVoltage as ReadFn),
  );
  const firmwareRes = await readStep('Read firmware error', () =>
    readPromise(MKCTInterface.readFirmware as ReadFn),
  );
  const manuRes = await readStep('Read manu error', () =>
    readPromise(MKCTInterface.readManufacturer as ReadFn),
  );

  return {
    macAddress: strField(macRes, 'macAddress'),
    productModel: strField(modelRes, 'modeID'),
    software: strField(softwareRes, 'software'),
    hardware: strField(hardwareRes, 'hardware'),
    voltage: strField(voltageRes, 'voltage'),
    firmware: strField(firmwareRes, 'firmware'),
    manufacturer: strField(manuRes, 'manufacturer'),
  };
}
