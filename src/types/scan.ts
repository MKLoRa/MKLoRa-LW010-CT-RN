import {ScannedDeviceModel} from '../sdk/MKCTSDKDefines';

export interface ScanListItem extends ScannedDeviceModel {
  scanTime: string;
  lastScanDate: number;
}
