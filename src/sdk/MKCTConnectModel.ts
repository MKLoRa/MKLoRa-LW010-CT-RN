/**
 * MKCTConnectModel — 连接 + 时间同步（对齐 iOS ConnectModule）
 */

import MKCTCentralManager from './MKCTCentralManager';
import MKCTInterfaceConfig from './MKCTInterfaceConfig';
import {ScannedDeviceModel} from './MKCTSDKDefines';
import {clearDebuggerLogs} from '../utils/debuggerLogStorage';
import {
  clearConnectedMacAddress,
  getConnectedMacAddress,
  setConnectedMacAddress,
} from '../utils/ctSession';

export interface ConnectOptions {
  deviceId: string;
  password?: string;
  deviceType?: string;
}

class MKCTConnectModel {
  private static instance: MKCTConnectModel | null = null;
  hasPassword = false;
  deviceType = '00';
  /** 对齐 iOS TabBar isDebugger：调试模式下断开不自动回扫描页 */
  private debuggerMode = false;
  /** 对齐 mk_ct_startDfuProcessNotification：从 DFU 返回设备信息页不重复读取 */
  private dfuInProgress = false;
  static shared(): MKCTConnectModel {
    if (!MKCTConnectModel.instance) {
      MKCTConnectModel.instance = new MKCTConnectModel();
    }
    return MKCTConnectModel.instance;
  }

  async connectDevice(
    device: ScannedDeviceModel,
    password: string,
  ): Promise<void> {
    const needPwd = device.needPassword;
    const pwd = needPwd ? password : undefined;
    if (needPwd && (!pwd || pwd.length !== 8)) {
      throw new Error('The password should be 8 characters.');
    }

    const central = MKCTCentralManager.shared();
    await central.connectPeripheral(device.id, pwd);
    this.hasPassword = !!needPwd && !!pwd;
    this.deviceType = device.deviceType ?? '00';

    setConnectedMacAddress(device.macAddress ?? '');

    const synced = await this.configDate();
    if (!synced) {
      clearConnectedMacAddress();
      await central.disconnect();
      throw new Error('Config Date Error');
    }
  }

  /** 断开连接时清除该设备本地 Debugger 日志（含意外断开） */
  async clearLocalDebuggerLogs(): Promise<void> {
    const mac = getConnectedMacAddress();
    if (!mac) {
      return;
    }
    await clearDebuggerLogs(mac);
  }

  setDebuggerMode(enabled: boolean): void {
    this.debuggerMode = enabled;
  }

  isDebuggerMode(): boolean {
    return this.debuggerMode;
  }

  setDfuInProgress(inProgress: boolean): void {
    this.dfuInProgress = inProgress;
  }

  isDfuInProgress(): boolean {
    return this.dfuInProgress;
  }

  /** 对齐 iOS TabBar viewDidDisappear / 返回扫描前断开连接 */
  async disconnectFromDevice(): Promise<void> {
    await this.clearLocalDebuggerLogs();
    MKCTCentralManager.shared().suppressNextConnectStateAlert();
    await MKCTCentralManager.shared().disconnect();
    this.hasPassword = false;
    this.deviceType = '00';
    clearConnectedMacAddress();
  }

  private configDate(): Promise<boolean> {
    const timestamp = Math.floor(Date.now() / 1000);
    return new Promise(resolve => {
      MKCTInterfaceConfig.configDeviceTime(
        timestamp,
        () => resolve(true),
        () => resolve(false),
      );
    });
  }
}

export default MKCTConnectModel;
