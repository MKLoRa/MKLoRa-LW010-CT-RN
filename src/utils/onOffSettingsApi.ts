import MKCTInterface from '../sdk/MKCTInterface';
import MKCTInterfaceConfig from '../sdk/MKCTInterfaceConfig';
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

export type OnOffSettingsState = {
  shutDownPayload: boolean;
  offByMagnetic: boolean;
  autoPowerOn: boolean;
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

function boolField(res: Record<string, unknown>, key = 'isOn'): boolean {
  const v = res[key];
  if (typeof v === 'boolean') {
    return v;
  }
  return v === true || v === 'true' || v === '01' || v === 1;
}

async function ensureBle(): Promise<void> {
  await waitForBleIdle();
  if (!(await waitForBleReady())) {
    throw new Error('The current connection device is in disconnect');
  }
}

/** 对齐 MKCTOnOffSettingsModel readDataWithSucBlock */
export async function readOnOffSettings(): Promise<OnOffSettingsState> {
  await ensureBle();
  const shutRes = await readStep('Read Shut-Down Payload Error', () =>
    readPromise(MKCTInterface.read_shutdownPayloadStatus as ReadFn),
  );
  const hallRes = await readStep('Read Off By Button Error', () =>
    readPromise(MKCTInterface.read_hallPowerOffStatus as ReadFn),
  );
  const autoRes = await readStep('Read Auto Power On Error', () =>
    readPromise(MKCTInterface.read_autoPowerOnAfterCharging as ReadFn),
  );
  return {
    shutDownPayload: boolField(shutRes),
    offByMagnetic: boolField(hallRes),
    autoPowerOn: boolField(autoRes),
  };
}

export async function configShutDownPayload(isOn: boolean): Promise<void> {
  await ensureBle();
  await readStep('Config Shut-Down Payload Error', () =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configShutdownPayloadStatus(isOn, s, f),
    ).then(() => ({})),
  );
}

export async function configOffByMagnetic(isOn: boolean): Promise<void> {
  await ensureBle();
  await readStep('Config Off By Button Error', () =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configHallPowerOffStatus(isOn, s, f),
    ).then(() => ({})),
  );
}

export async function configAutoPowerOn(isOn: boolean): Promise<void> {
  await ensureBle();
  await readStep('Config Auto Power On Error', () =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.configAutoPowerOnAfterCharging(isOn, s, f),
    ).then(() => ({})),
  );
}

export async function powerOffDevice(): Promise<void> {
  await ensureBle();
  await readStep('Power Off Error', () =>
    configPromise((s, f) =>
      MKCTInterfaceConfig.powerOffWithSucBlock(s, f),
    ).then(() => ({})),
  );
}
