/**
 * MKCTCentralManager — BLE 中心管理（对齐 MKCTCentralManager.m）
 */

import {BleManager, Device, Characteristic, Subscription, State} from 'react-native-ble-plx';
import {PermissionsAndroid, Platform} from 'react-native';
import {
  binaryByHex,
  getDecimalStringWithHex,
  getHexByBinary,
  hexStringFromData,
  stringToData,
} from '../utils/BleHexUtils';
import {
  CentralConnectStatus,
  CentralManagerStatus,
  PROTOCOL,
  ScannedDeviceModel,
} from './MKCTSDKDefines';
import {TaskOperationID} from './TaskOperationID';
import {
  mk_ct_contentKey,
  mk_ct_totalNumKey,
  parseReadDataWithCharacteristic,
  type TaskParseResult,
} from './MKCTTaskAdopter';
import {clearDebuggerLogs} from '../utils/debuggerLogStorage';
import {getConnectedMacAddress} from '../utils/ctSession';
import {buildPasswordCommand} from './protocol/CommandBuilder';
import {base64ToBytes, bytesToBase64, utf8Decode} from '../utils/base64';

export const NOTIFICATIONS = {
  connectStateChanged: 'mk_ct_peripheralConnectStateChangedNotification',
  centralStateChanged: 'mk_ct_centralManagerStateChangedNotification',
  deviceDisconnectType: 'mk_ct_deviceDisconnectTypeNotification',
} as const;

export type SdkResponse = {msg: string; code: string; result: unknown};

type SuccessCallback = (data: SdkResponse) => void;
type FailedCallback = (error: Error) => void;

interface PendingOperation {
  operationID: TaskOperationID;
  successBlock?: SuccessCallback;
  failureBlock?: FailedCallback;
  packetChunks?: Uint8Array[];
  commandBlock?: () => Promise<void>;
  /** ee 分包配置：先按序写入多帧（间隔 50ms），再等待最终 notify */
  chunkedWrites?: string[];
}

export interface ScanDelegate {
  mk_ct_receiveDevice?: (device: ScannedDeviceModel) => void;
  mk_ct_startScan?: () => void;
  mk_ct_stopScan?: () => void;
}

export interface LogDelegate {
  mk_ct_receiveLog?: (log: string) => void;
}

/** TabBar 层断开通知（对齐 MKCTTabBarController addNotifications） */
export interface TabBarDisconnectListener {
  onDisconnectType?: (type: string) => void;
  onConnectStateChanged?: () => void;
  onCentralStateChanged?: () => void;
}

function getFullUUID(short: string): string {
  return `0000${short}-0000-1000-8000-00805f9b34fb`.toUpperCase();
}

function normalizeUuid(uuid: string): string {
  return uuid.replace(/-/g, '').toUpperCase();
}

function shortUuid(uuid: string): string {
  const n = normalizeUuid(uuid);
  return n.length >= 8 ? n.substring(4, 8) : n;
}

/** 配置应答 cmd → TaskOperationID（与 MKCTTaskAdopter parseCustomConfigData 一致） */
const CONFIG_CMD_TO_TASK: Partial<Record<string, TaskOperationID>> = {
  '041a': TaskOperationID.mk_ct_taskConfigFilterAdvNameListOperation,
  '0501': TaskOperationID.mk_ct_taskConfigRegionOperation,
  '0502': TaskOperationID.mk_ct_taskConfigModemOperation,
  '0503': TaskOperationID.mk_ct_taskConfigDEVEUIOperation,
  '0504': TaskOperationID.mk_ct_taskConfigAPPEUIOperation,
  '0505': TaskOperationID.mk_ct_taskConfigAPPKEYOperation,
  '0506': TaskOperationID.mk_ct_taskConfigDEVADDROperation,
  '0507': TaskOperationID.mk_ct_taskConfigAPPSKEYOperation,
  '0508': TaskOperationID.mk_ct_taskConfigNWKSKEYOperation,
};

class MKCTCentralManager {
  private static instance: MKCTCentralManager | null = null;
  private manager = new BleManager();
  private connectedDevice: Device | null = null;
  private subscriptions: Subscription[] = [];
  private deviceDisconnectedSub: Subscription | null = null;
  private passwordChar: Characteristic | null = null;
  private customChar: Characteristic | null = null;
  private disconnectChar: Characteristic | null = null;
  private logChar: Characteristic | null = null;
  private logSubscription: Subscription | null = null;
  private operationQueue: PendingOperation[] = [];
  private currentOperation: PendingOperation | null = null;
  private operationTimer: ReturnType<typeof setInterval> | null = null;
  private receiveTimerCount = 0;
  /** 当前任务是否已收到应答（防止 notify 早于 write 完成时提前启动下一任务） */
  private opFinished = false;
  private opWaitResolve: (() => void) | null = null;
  private opWaitReject: ((e: Error) => void) | null = null;
  private bleState: State = State.Unknown;
  private passwordResolve: ((ok: boolean) => void) | null = null;
  private isScanning = false;

  connectStatus: CentralConnectStatus = CentralConnectStatus.Unknown;
  delegate?: ScanDelegate;
  logDelegate?: LogDelegate;
  /** 对齐 iOS notifyLogData：为 false 时不向上层派发日志 */
  private logNotifyEnabled = false;
  disconnectTypeCallback?: (type: string) => void;
  private tabBarDisconnectListener: TabBarDisconnectListener | null = null;
  private disconnectTypeNotified = false;
  private suppressConnectStateAlert = false;
  private suppressDisconnectAlertsForDfu = false;

  constructor() {
    this.manager.onStateChange(state => {
      const prev = this.bleState;
      this.bleState = state;
      // 仅连接中由 PoweredOn 变为不可用才提示（避免启动时 Unknown/Resetting 误弹窗）
      if (
        prev === State.PoweredOn &&
        state !== State.PoweredOn &&
        this.connectStatus === CentralConnectStatus.Connected
      ) {
        this.tabBarDisconnectListener?.onCentralStateChanged?.();
      }
    }, true);
  }

  setTabBarDisconnectListener(listener: TabBarDisconnectListener | null): void {
    this.tabBarDisconnectListener = listener;
  }

  suppressNextConnectStateAlert(): void {
    this.suppressConnectStateAlert = true;
  }

  prepareForDfuTeardown(): void {
    this.suppressDisconnectAlertsForDfu = true;
    this.suppressNextConnectStateAlert();
  }

  /** Android：Nordic DFU 启动前释放 ble-plx GATT，避免 GATT CONN TIMEOUT */
  async disconnectForDfu(): Promise<void> {
    this.prepareForDfuTeardown();
    await this.disconnect();
  }

  clearDisconnectTypeNotified(): void {
    this.disconnectTypeNotified = false;
  }

  private notifyDisconnectType(type: string): void {
    this.disconnectTypeNotified = true;
    this.disconnectTypeCallback?.(type);
    this.tabBarDisconnectListener?.onDisconnectType?.(type);
  }

  private notifyConnectStateChangedIfNeeded(): void {
    if (this.suppressDisconnectAlertsForDfu) {
      this.suppressDisconnectAlertsForDfu = false;
      this.suppressConnectStateAlert = false;
      return;
    }
    if (this.suppressConnectStateAlert || this.disconnectTypeNotified) {
      this.suppressConnectStateAlert = false;
      return;
    }
    this.tabBarDisconnectListener?.onConnectStateChanged?.();
    this.suppressConnectStateAlert = false;
  }

  private attachDeviceDisconnectMonitor(device: Device): void {
    this.deviceDisconnectedSub?.remove();
    this.deviceDisconnectedSub = device.onDisconnected(() => {
      void this.handleUnexpectedDisconnect();
    });
  }

  private clearConnectionResources(): void {
    this.stopReceiveTimer();
    const disconnectErr = new Error('Device disconnected');
    const activeOp = this.currentOperation;
    const queuedOps = this.operationQueue.splice(0);
    if (activeOp) {
      activeOp.failureBlock?.(disconnectErr);
    }
    for (const op of queuedOps) {
      op.failureBlock?.(disconnectErr);
    }
    this.opFinished = true;
    this.opWaitReject?.(disconnectErr);
    this.opWaitResolve = null;
    this.opWaitReject = null;
    this.deviceDisconnectedSub?.remove();
    this.deviceDisconnectedSub = null;
    this.subscriptions.forEach(s => s.remove());
    this.subscriptions = [];
    this.currentOperation = null;
    this.passwordResolve = null;
    this.connectedDevice = null;
    this.passwordChar = null;
    this.customChar = null;
    this.disconnectChar = null;
    this.logChar = null;
    this.logSubscription?.remove();
    this.logSubscription = null;
    this.logNotifyEnabled = false;
    this.connectStatus = CentralConnectStatus.Disconnect;
  }

  private async handleUnexpectedDisconnect(): Promise<void> {
    if (this.connectStatus === CentralConnectStatus.Disconnect) {
      return;
    }
    const shouldNotify =
      this.connectStatus === CentralConnectStatus.Connected;
    const mac = getConnectedMacAddress();
    if (mac) {
      await clearDebuggerLogs(mac);
    }
    this.clearConnectionResources();
    if (shouldNotify) {
      this.notifyConnectStateChangedIfNeeded();
    }
  }

  static shared(): MKCTCentralManager {
    if (!MKCTCentralManager.instance) {
      MKCTCentralManager.instance = new MKCTCentralManager();
    }
    return MKCTCentralManager.instance;
  }

  static sharedDealloc(): void {
    const inst = MKCTCentralManager.instance;
    if (!inst) {
      return;
    }
    inst.prepareForDfuTeardown();
    MKCTCentralManager.instance = null;
    void inst.disconnect();
  }

  centralStatus(): CentralManagerStatus {
    return this.bleState === State.PoweredOn
      ? CentralManagerStatus.Enable
      : CentralManagerStatus.Unable;
  }

  getPeripheral(): Device | null {
    return this.connectedDevice;
  }

  isReadyToCommunicate(): boolean {
    return (
      this.connectStatus === CentralConnectStatus.Connected &&
      this.connectedDevice !== null &&
      this.customChar !== null
    );
  }

  async requestPermissions(): Promise<boolean> {
    if (Platform.OS !== 'android') {
      return true;
    }
    const granted = await PermissionsAndroid.requestMultiple([
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_SCAN,
      PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT,
    ]);
    return Object.values(granted).every(
      v => v === PermissionsAndroid.RESULTS.GRANTED,
    );
  }

  /** 等待蓝牙就绪（参考 MKBXPBDBleManager.state / onStateChange） */
  async ensureBluetoothReady(): Promise<boolean> {
    const current = await this.manager.state();
    this.bleState = current;
    if (current === State.PoweredOn) {
      return true;
    }
    if (Platform.OS === 'android') {
      try {
        await this.manager.enable();
      } catch {
        /* ignore */
      }
    }
    return new Promise(resolve => {
      const timeout = setTimeout(() => {
        sub.remove();
        resolve(false);
      }, 12000);
      const sub = this.manager.onStateChange(state => {
        this.bleState = state;
        if (state === State.PoweredOn) {
          clearTimeout(timeout);
          sub.remove();
          resolve(true);
        }
      }, true);
    });
  }

  async startScan(): Promise<void> {
    const permitted = await this.requestPermissions();
    if (!permitted) {
      return;
    }
    const ready = await this.ensureBluetoothReady();
    if (!ready) {
      return;
    }
    if (this.isScanning) {
      this.manager.stopDeviceScan();
    }
    this.isScanning = true;
    this.delegate?.mk_ct_startScan?.();

    // iOS 与原生一致按 AA15/BB10 过滤；Android 全量扫描再在解析层过滤（避免无 serviceData 回调）
    const serviceFilter =
      Platform.OS === 'ios'
        ? PROTOCOL.SCAN_SERVICE_UUIDS.map(u => getFullUUID(u.toLowerCase()))
        : null;

    this.manager.startDeviceScan(
      serviceFilter,
      {allowDuplicates: true},
      (error, device) => {
        if (error || !device) {
          return;
        }
        const model = this.parseAdvertisement(device);
        if (model) {
          this.delegate?.mk_ct_receiveDevice?.(model);
        }
      },
    );
  }

  stopScan(): void {
    if (!this.isScanning) {
      return;
    }
    this.isScanning = false;
    this.manager.stopDeviceScan();
    this.delegate?.mk_ct_stopScan?.();
  }

  /**
   * 解析广播 — 对齐 MKCTCentralManager.m parseModelWithRssi（AA15/BB10 各 12 字节）
   */
  private extractAdvPayloadHex(device: Device): string | null {
    const serviceData = device.serviceData ?? {};
    let payload: Uint8Array | null = null;

    for (const [uuid, raw] of Object.entries(serviceData)) {
      const short = shortUuid(uuid);
      if (short !== 'AA15' && short !== 'BB10') {
        continue;
      }
      if (typeof raw === 'string') {
        const bytes = base64ToBytes(raw);
        if (bytes.length === 12) {
          payload = bytes;
          break;
        }
      }
    }

    if (!payload) {
      return null;
    }
    return hexStringFromData(payload);
  }

  private formatMacFromHex(macHex: string): string {
    const pairs: string[] = [];
    for (let i = 0; i < 12; i += 2) {
      pairs.push(macHex.substring(i, i + 2));
    }
    return pairs.join(':');
  }

  private parseAdvertisement(device: Device): ScannedDeviceModel | null {
    const rssi = device.rssi;
    if (rssi == null || rssi === 127 || rssi === -127) {
      return null;
    }

    const content = this.extractAdvPayloadHex(device);
    if (!content || content.length !== 24) {
      return null;
    }

    let index = 0;
    const deviceType = content.substring(index, index + 2);
    index += 2;

    const macRaw = content.substring(index, index + 12).toUpperCase();
    const macAddress = this.formatMacFromHex(macRaw);
    index += 12;

    const batteryPercent = getDecimalStringWithHex(content, index, 2);
    index += 2;

    const voltage = getDecimalStringWithHex(content, index, 4);
    index += 4;

    const workBinary = binaryByHex(content.substring(index, index + 2));
    if (workBinary.length < 8) {
      return null;
    }
    const needPassword = workBinary.charAt(0) === '1';
    const tempWorkBinary = `0${workBinary.substring(1)}`;
    const tempWork = getHexByBinary(tempWorkBinary);
    const workMode = getDecimalStringWithHex(tempWork, 0, tempWork.length);
    index += 2;

    const assistanceBinary = binaryByHex(content.substring(index, index + 2));
    if (assistanceBinary.length < 8) {
      return null;
    }

    const deviceName = device.localName ?? device.name ?? '';

    return {
      id: device.id,
      rssi,
      deviceName,
      deviceType,
      txPower: device.txPowerLevel ?? 0,
      workMode,
      needPassword,
      lightOverThreshold: assistanceBinary.charAt(1) === '1',
      highTemperatureOverThreshold: assistanceBinary.charAt(2) === '1',
      lowTemperatureBelowThreshold: assistanceBinary.charAt(3) === '1',
      alarm: assistanceBinary.charAt(4) === '1',
      manDown: assistanceBinary.charAt(5) === '1',
      vibrate: assistanceBinary.charAt(6) === '1',
      downLink: assistanceBinary.charAt(7) === '1',
      voltage,
      batteryPercent,
      macAddress,
      connectable: device.isConnectable ?? true,
    };
  }

  async connectPeripheral(deviceId: string, password?: string): Promise<Device> {
    if (!this.isReadyToCommunicate() && this.connectedDevice?.id !== deviceId) {
      this.stopScan();
    }
    try {
      this.connectStatus = CentralConnectStatus.Connecting;
      if (this.connectedDevice?.id !== deviceId) {
        await this.disconnect();
      }
      this.connectedDevice = await this.manager.connectToDevice(deviceId, {
        timeout: 15000,
      });
      await this.connectedDevice.discoverAllServicesAndCharacteristics();
      await this.setupCharacteristics();

      if (password && password.length === 8) {
        const ok = await this.sendPassword(password);
        if (!ok) {
          throw new Error('Password Error');
        }
      }

      this.connectStatus = CentralConnectStatus.Connected;
      this.attachDeviceDisconnectMonitor(this.connectedDevice);
      return this.connectedDevice;
    } catch (e) {
      this.connectStatus = CentralConnectStatus.ConnectedFailed;
      await this.disconnect();
      throw e instanceof Error ? e : new Error(String(e));
    }
  }

  private async setupCharacteristics(): Promise<void> {
    if (!this.connectedDevice) {
      return;
    }
    this.passwordChar = null;
    this.customChar = null;
    this.disconnectChar = null;
    this.logChar = null;

    const services = await this.connectedDevice.services();
    for (const service of services) {
      const chars = await service.characteristics();
      for (const char of chars) {
        const short = shortUuid(char.uuid);
        if (short === PROTOCOL.CHAR_PASSWORD) {
          this.passwordChar = char;
          if (char.isNotifiable) {
            const sub = char.monitor((err, c) => {
              if (!err && c?.value) {
                this.onCharacteristicNotify(short, base64ToBytes(c.value));
              }
            });
            this.subscriptions.push(sub);
          }
        } else if (short === PROTOCOL.CHAR_CUSTOM) {
          this.customChar = char;
          if (char.isNotifiable) {
            const sub = char.monitor((err, c) => {
              if (!err && c?.value) {
                this.onCharacteristicNotify(short, base64ToBytes(c.value));
              }
            });
            this.subscriptions.push(sub);
          }
        } else if (short === PROTOCOL.CHAR_DISCONNECT) {
          this.disconnectChar = char;
          if (char.isNotifiable) {
            const sub = char.monitor((err, c) => {
              if (!err && c?.value) {
                this.onCharacteristicNotify(short, base64ToBytes(c.value));
              }
            });
            this.subscriptions.push(sub);
          }
        } else if (short === PROTOCOL.CHAR_LOG) {
          this.logChar = char;
        }
      }
    }

    if (!this.customChar) {
      throw new Error('AA02 characteristic not found');
    }
  }

  private onCharacteristicNotify(shortUuid: string, data: Uint8Array): void {
    if (shortUuid === PROTOCOL.CHAR_DISCONNECT) {
      const hex = hexStringFromData(data);
      if (hex.length >= 12) {
        const type = hex.substring(10, 12);
        this.notifyDisconnectType(type);
      }
      return;
    }

    const parsed = parseReadDataWithCharacteristic(shortUuid, data);
    if (!('operationID' in parsed)) {
      return;
    }

    const operationID = this.resolveNotifyOperationId(parsed, data);

    if (operationID === TaskOperationID.mk_ct_connectPasswordOperation) {
      const state = parsed.result.state as string | undefined;
      const ok = state === '01';
      if (this.passwordResolve) {
        this.passwordResolve(ok);
        this.passwordResolve = null;
      }
      return;
    }

    this.dataParserReceivedData(operationID, parsed.result);
  }

  /** 分包协议(ee)配置应答原先只映射 041a，0501 等会得到 defaultTaskOperationID 导致超时 */
  private resolveNotifyOperationId(
    parsed: TaskParseResult,
    data: Uint8Array,
  ): TaskOperationID {
    if (!('operationID' in parsed)) {
      return TaskOperationID.mk_ct_defaultTaskOperationID;
    }
    let opId = parsed.operationID;
    if (
      opId !== TaskOperationID.mk_ct_defaultTaskOperationID ||
      !this.currentOperation ||
      !('success' in parsed.result)
    ) {
      return opId;
    }
    const hex = hexStringFromData(data);
    if (hex.length < 8) {
      return opId;
    }
    const header = hex.substring(0, 2);
    if (header !== 'ed' && header !== 'ee') {
      return opId;
    }
    const cmd = hex.substring(4, 8);
    const expected = CONFIG_CMD_TO_TASK[cmd];
    if (expected === this.currentOperation.operationID) {
      return expected;
    }
    return opId;
  }

  private dataParserReceivedData(
    operationID: TaskOperationID,
    returnData: Record<string, unknown>,
  ): void {
    if (!this.currentOperation || this.currentOperation.operationID !== operationID) {
      return;
    }
    this.receiveTimerCount = 0;
    const totalNum = returnData[mk_ct_totalNumKey];
    if (typeof totalNum === 'string' || typeof totalNum === 'number') {
      this.receiveTimerCount = 0;
      const chunk = returnData[mk_ct_contentKey];
      if (chunk instanceof Uint8Array) {
        this.currentOperation.packetChunks = this.currentOperation.packetChunks ?? [];
        this.currentOperation.packetChunks.push(chunk);
      }
      const expected = Number(totalNum);
      if ((this.currentOperation.packetChunks?.length ?? 0) >= expected) {
        this.completeOperation(null, this.currentOperation.packetChunks);
      }
      return;
    }
    this.completeOperation(null, returnData);
  }

  private async sendPassword(password: string): Promise<boolean> {
    const char = this.passwordChar ?? this.customChar;
    if (!char) {
      throw new Error('Password characteristic not found');
    }
    const cmd = buildPasswordCommand(password);
    const bytes = stringToData(cmd);

    return new Promise<boolean>((resolve, reject) => {
      const timeout = setTimeout(() => {
        this.passwordResolve = null;
        reject(new Error('Password verification timeout'));
      }, 5000);

      this.passwordResolve = ok => {
        clearTimeout(timeout);
        resolve(ok);
      };

      const write = char.isWritableWithResponse
        ? char.writeWithResponse(bytesToBase64(bytes))
        : char.writeWithoutResponse(bytesToBase64(bytes));

      write.catch(err => {
        clearTimeout(timeout);
        this.passwordResolve = null;
        reject(err);
      });
    });
  }

  addTaskWithTaskID(
    operationID: TaskOperationID,
    commandData: string,
    successBlock?: SuccessCallback,
    failureBlock?: FailedCallback,
  ): void {
    if (!this.isReadyToCommunicate()) {
      failureBlock?.(new Error('The current connection device is in disconnect'));
      return;
    }
    if (!commandData) {
      failureBlock?.(new Error('The data sent to the device cannot be empty'));
      return;
    }
    if (!this.customChar) {
      failureBlock?.(new Error('Characteristic error'));
      return;
    }
    const op: PendingOperation = {
      operationID,
      successBlock,
      failureBlock,
      commandBlock: async () => {
        const bytes = stringToData(commandData);
        if (this.customChar!.isWritableWithResponse) {
          await this.customChar!.writeWithResponse(bytesToBase64(bytes));
        } else {
          await this.customChar!.writeWithoutResponse(bytesToBase64(bytes));
        }
      },
    };
    this.enqueueOperation(op);
  }

  /**
   * ee 分包配置 Adv Name 列表：连发 chunkedWrites 后仅等待 ee01/041a 应答（对齐 iOS ct_configFilterAdvNameList）
   */
  addChunkedConfigTask(
    operationID: TaskOperationID,
    chunkedWrites: string[],
    successBlock?: SuccessCallback,
    failureBlock?: FailedCallback,
  ): void {
    if (!this.isReadyToCommunicate()) {
      failureBlock?.(new Error('The current connection device is in disconnect'));
      return;
    }
    if (!chunkedWrites.length || !this.customChar) {
      failureBlock?.(new Error('Characteristic error'));
      return;
    }
    const op: PendingOperation = {
      operationID,
      successBlock,
      failureBlock,
      chunkedWrites,
      commandBlock: async () => {
        /* 数据已在 preflight 写入，此处只等待 notify */
      },
    };
    this.enqueueOperation(op);
  }

  private async writeCommandHex(commandData: string): Promise<void> {
    if (!this.customChar) {
      throw new Error('Characteristic error');
    }
    const bytes = stringToData(commandData);
    if (this.customChar.isWritableWithResponse) {
      await this.customChar.writeWithResponse(bytesToBase64(bytes));
    } else {
      await this.customChar.writeWithoutResponse(bytesToBase64(bytes));
    }
  }

  addReadTaskWithTaskID(
    operationID: TaskOperationID,
    characteristicUuid: string,
    successBlock?: SuccessCallback,
    failureBlock?: FailedCallback,
  ): void {
    if (!this.connectedDevice) {
      failureBlock?.(new Error('Device disconnected'));
      return;
    }
    const op: PendingOperation = {
      operationID,
      successBlock,
      failureBlock,
      commandBlock: async () => {
        const target = characteristicUuid.toUpperCase();
        const services = await this.connectedDevice!.services();
        for (const s of services) {
          const chars = await s.characteristics();
          for (const c of chars) {
            if (normalizeUuid(c.uuid).includes(target)) {
              const data = await c.read();
              if (data?.value) {
                this.onCharacteristicNotify(shortUuid(c.uuid), base64ToBytes(data.value));
              }
              return;
            }
          }
        }
        throw new Error('Characteristic not found');
      },
    };
    this.enqueueOperation(op);
  }

  private enqueueOperation(op: PendingOperation): void {
    this.operationQueue.push(op);
    if (!this.currentOperation) {
      this.runNextOperation();
    }
  }

  private async runNextOperation(): Promise<void> {
    const op = this.operationQueue.shift();
    if (!op) {
      return;
    }
    this.currentOperation = op;
    this.opFinished = false;
    this.opWaitResolve = null;
    this.opWaitReject = null;
    this.receiveTimerCount = 0;
    this.startReceiveTimer();
    try {
      if (op.chunkedWrites?.length) {
        for (let i = 0; i < op.chunkedWrites.length; i++) {
          await this.writeCommandHex(op.chunkedWrites[i]);
          if (i < op.chunkedWrites.length - 1) {
            await new Promise<void>(r => setTimeout(r, 50));
          }
        }
      } else if (op.commandBlock) {
        await op.commandBlock();
      }
      if (!this.opFinished) {
        await new Promise<void>((resolve, reject) => {
          this.opWaitResolve = resolve;
          this.opWaitReject = reject;
        });
      }
    } catch (e) {
      if (!this.opFinished) {
        this.finishCurrentOperation(e as Error, null);
      }
    } finally {
      this.opWaitResolve = null;
      this.opWaitReject = null;
      this.runNextIfQueued();
    }
  }

  private startReceiveTimer(): void {
    this.stopReceiveTimer();
    this.operationTimer = setInterval(() => {
      this.receiveTimerCount += 1;
      if (this.receiveTimerCount >= 50) {
        this.completeOperation(new Error('Communication timeout'), null);
      }
    }, 100);
  }

  private stopReceiveTimer(): void {
    if (this.operationTimer) {
      clearInterval(this.operationTimer);
      this.operationTimer = null;
    }
  }

  private completeOperation(error: Error | null, returnData: unknown): void {
    this.finishCurrentOperation(error, returnData);
  }

  /** 结束当前 BLE 任务；下一任务仅在 runNextOperation 的 finally 中启动（对齐 iOS NSOperation 串行） */
  private finishCurrentOperation(error: Error | null, returnData: unknown): void {
    if (this.opFinished) {
      return;
    }
    this.opFinished = true;
    this.stopReceiveTimer();
    const op = this.currentOperation;
    this.currentOperation = null;
    if (!op) {
      this.opWaitReject?.(error ?? new Error('Request data error'));
      return;
    }
    if (error) {
      op.failureBlock?.(error);
      this.opWaitReject?.(error);
    } else if (returnData !== null && returnData !== undefined) {
      op.successBlock?.({msg: 'success', code: '1', result: returnData});
      this.opWaitResolve?.();
    } else {
      const reqErr = new Error('Request data error');
      op.failureBlock?.(reqErr);
      this.opWaitReject?.(reqErr);
    }
  }

  private runNextIfQueued(): void {
    if (this.operationQueue.length > 0 && !this.currentOperation) {
      this.runNextOperation();
    }
  }

  async disconnect(): Promise<void> {
    const wasConnected =
      this.connectStatus === CentralConnectStatus.Connected;
    if (this.connectedDevice) {
      try {
        await this.manager.cancelDeviceConnection(this.connectedDevice.id);
      } catch {
        /* ignore */
      }
    }
    this.clearConnectionResources();
    if (wasConnected) {
      this.notifyConnectStateChangedIfNeeded();
    } else {
      this.suppressConnectStateAlert = false;
    }
  }

  /** 对齐 iOS setNotifyValue:forCharacteristic:ct_log */
  notifyLogData(enable: boolean): boolean {
    if (!this.logChar || !this.logChar.isNotifiable) {
      return false;
    }
    if (enable) {
      if (this.logSubscription) {
        this.logNotifyEnabled = true;
        return true;
      }
      this.logNotifyEnabled = true;
      this.logSubscription = this.logChar.monitor((err, c) => {
        if (err || !c?.value || !this.logNotifyEnabled) {
          return;
        }
        try {
          const text = utf8Decode(base64ToBytes(c.value)).trim();
          if (text) {
            this.logDelegate?.mk_ct_receiveLog?.(text);
          }
        } catch {
          /* ignore */
        }
      });
      return true;
    }
    this.logNotifyEnabled = false;
    this.logSubscription?.remove();
    this.logSubscription = null;
    return true;
  }
}

export default MKCTCentralManager;
