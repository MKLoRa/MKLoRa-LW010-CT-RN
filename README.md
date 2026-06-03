# MKLoRaWANCT (React Native)

LW010-CT 设备的 React Native 版本，由 iOS 工程 `MKLoRaWAN-CT` 一比一迁移。

- **路径**: `/Users/aa/Desktop/RN/MKLoRaWANCT`
- **协议**: LW010-CT（见 `010协议.md`）
- **平台**: iOS + Android

## 工程结构

```
src/
  sdk/                 # 对齐 iOS SDK 层
    MKCTCentralManager.ts
    MKCTInterface.ts   # 158+ 读接口
    MKCTTaskAdopter.ts # 协议解析（由 MKCTTaskAdopter.m 移植）
    MKCTSDKDataAdopter.ts
    TaskOperationID.ts
  screens/             # 38 个页面（当前为占位）
  navigation/
  store/
```

## 运行

```bash
cd /Users/aa/Desktop/RN/MKLoRaWANCT
npm install
npm start
# 另开终端
npm run ios
# 或
npm run android
```

## 阶段说明

| 阶段 | 状态 |
|------|------|
| 1. 框架 + 空页面 + SDK 骨架 | 当前 |
| 2. 各页面 UI/业务逻辑 | 待做 |
| 3. DFU (iOS iOSDFULibrary + Android Nordic DFU) | 已实现 |
| 3. 数据库 / 滤波模块 | 待做 |

### OTA / DFU

- **iOS**: 将 `.zip` 固件放入 App Documents（Files 应用），在 Device Info → OTA 中选择。
- **Android**: Device Info → OTA → **Select firmware file** 用系统文件管理器选 `.zip`；升级前会自动断开 ble-plx 连接，避免 GATT 冲突。
- 需真机调试；修改原生代码后请重新 `npm run ios` / `npm run android`。

原有 `MKLoRaCTRN` 未修改，可并行参考。
