# MKLoRaWANCT (LW010-CT) — React Native App

React Native cross-platform configuration app (iOS + Android) for the **LW010-CT** device. The BLE SDK and page structure are ported from the native iOS module `MKLoRaWAN-CT`.

| Item | Value |
| --- | --- |
| Product | LW010-CT |
| Protocol | LW010-CT (010 protocol) |
| RN project | `MKLoRaWANCT` |
| SDK prefix | `MKCT` (`mk_ct_*`) |
| Scan service UUID | `AA15` / `BB10` |
| Command characteristic | `AA02` |
| Native reference | `/Users/aa/Desktop/MKLoRaApp/Modules/MKLoRaWAN-CT` |

## Design instructions

The BLE layer mirrors the native SDK and lives in `src/sdk/`:

- `MKCTCentralManager` — global manager: Bluetooth state, scanning, connection, the serial task queue and notification callbacks.
- `MKCTInterface` — read commands and data parsing after the device is connected.
- `MKCTInterfaceConfig` — configuration (write) commands.
- `MKCTTaskAdopter` — frame parsing and task-ID mapping.
- `MKCTSDKDefines` — protocol constants and enums.
- `MKCTConnectModel` — connection/session state.

## Scanning Stage

In this stage `MKCTCentralManager` scans and parses the advertisement data of LW010-CT devices.

```ts
import MKCTCentralManager from './src/sdk/MKCTCentralManager';

const manager = MKCTCentralManager.shared();
manager.delegate = {
  mk_ct_receiveDevice: device => {
    console.log(device.deviceName, device.macAddress, device.rssi, device.voltage);
  },
};
await manager.startScan();
// Stop when the device list is ready.
manager.stopScan();
```

## Connection Stage

The advertisement data includes whether the device requires a password (`needPassword`). Pass an 8-character password when required; otherwise connect without a password.

```ts
await manager.connectPeripheral(device.id);              // no password
await manager.connectPeripheral(device.id, '12345678');  // password required
```

```ts
await manager.disconnect();
```

# Get Started

### Development environment

- Node.js >= 22 and npm.
- iOS: Xcode + CocoaPods; run `cd ios && pod install` before building.
- Android: Android Studio (SDK 36), JDK 17+ and USB debugging enabled on the phone.

### Install and run

```bash
cd /Users/aa/Desktop/RN/LoRa/MKLoRaWANCT
npm install
npm start
```

In another terminal:

```bash
npm run ios      # iOS
# or
npm run android  # Android
```

On Android, if Metro cannot connect, run `npm run android:reverse` and build again. Grant Bluetooth and location / nearby-devices permissions on first launch.

## Start Developing

### Get the shared instance of the manager

```ts
const manager = MKCTCentralManager.shared();
```

### 1. Scan for devices

```ts
manager.delegate = {
  mk_ct_receiveDevice: device => {
    // device: ScannedDeviceModel
  },
};
await manager.startScan();
manager.stopScan();
```

### 2. Connect to a device

```ts
try {
  const device = await manager.connectPeripheral(deviceId, password);
  // connected
} catch (error) {
  // connection failed
}
```

### 3. Monitor the connection state

```ts
const status = manager.connectStatus;        // CentralConnectStatus
const bluetooth = manager.centralStatus();   // CentralManagerStatus
```

```ts
manager.setTabBarDisconnectListener({
  onDisconnectType: type => {
    // mk_ct_deviceDisconnectTypeNotification
  },
  onConnectStateChanged: () => {
    // mk_ct_peripheralConnectStateChangedNotification
  },
  onCentralStateChanged: () => {
    // mk_ct_centralManagerStateChangedNotification
  },
});
```

The raw notification names are exported as well:

```ts
import {NOTIFICATIONS} from './src/sdk/MKCTCentralManager';
// NOTIFICATIONS.connectStateChanged / centralStateChanged / deviceDisconnectType
```

### 4. Read and configure the device

After the device is connected, use the helpers in `MKCTInterface` (reads) and `MKCTInterfaceConfig` (configuration). They are thin wrappers around the manager's serial task queue:

```ts
manager.addTaskWithTaskID(
  operationID,
  commandHex,
  response => {
    // response.result contains the parsed data
  },
  error => {
    // handle the error
  },
);
```

Read and config helpers follow the native block pattern: `helper(sucBlock, failedBlock)`.

### 5. Monitor device logs

```ts
manager.logDelegate = {
  mk_ct_receiveLog: log => {
    console.log(log);
  },
};
manager.notifyLogData(true);
```

## SDK code generation

Regenerate the TypeScript protocol layer from the native SDK after updating the native module:

```bash
python3 scripts/generate_task_adopter.py
node scripts/buildMKCTInterfaceConfig.mjs
```

## Project notes

- Around 40 screens; the page skeleton and BLE SDK are in place while individual pages are being implemented.
- DFU is implemented: iOS uses iOSDFULibrary and Android uses Nordic DFU.
- OTA: on iOS place the `.zip` in the app's Documents folder and pick it from Device Info -> OTA; on Android use **Select firmware file** with the system file picker.
- On Android the app disconnects the ble-plx connection before DFU to avoid a GATT conflict.
- The legacy `MKLoRaCTRN` project is kept unchanged for reference.
- Main screens: Scan, LoRa, Position, General, Device settings, Device info, Update (OTA) and About.

# Change log

* 20261210 Rewrite the README in English;
