import MKCTCentralManager from "./MKCTCentralManager";
import { TaskOperationID } from "./TaskOperationID";
import { buildReadCommand } from "./protocol/CommandBuilder";

type SucBlock = (data: { msg: string; code: string; result: unknown }) => void;
type FailedBlock = (error: Error) => void;

const central = () => MKCTCentralManager.shared();

function readData(taskID: TaskOperationID, cmdFlag: string, suc?: SucBlock, failed?: FailedBlock) {
  central().addTaskWithTaskID(taskID, buildReadCommand(cmdFlag), suc, failed);
}

function readGatt(taskID: TaskOperationID, uuid: string, suc?: SucBlock, failed?: FailedBlock) {
  central().addReadTaskWithTaskID(taskID, uuid, suc, failed);
}

export const MKCTInterface = {
  read_macAddress(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadMacAddressOperation, "0015", suc, failed);
  },
  read_timeZone(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadTimeZoneOperation, "0021", suc, failed);
  },
  read_heartbeatInterval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadHeartbeatIntervalOperation, "0022", suc, failed);
  },
  read_indicatorSettings(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadIndicatorSettingsOperation, "0023", suc, failed);
  },
  read_hallPowerOffStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadHallPowerOffStatusOperation, "0025", suc, failed);
  },
  read_shutdownPayloadStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadShutdownPayloadStatusOperation, "0026", suc, failed);
  },
  read_buzzerSoundType(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadBuzzerSoundTypeOperation, "0027", suc, failed);
  },
  read_threeAxisWakeupConditions(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadThreeAxisWakeupConditionsOperation, "0028", suc, failed);
  },
  read_threeAxisMotionParameters(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadThreeAxisMotionParametersOperation, "0029", suc, failed);
  },
  read_batteryVoltage(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadBatteryVoltageOperation, "0040", suc, failed);
  },
  read_pCBAStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadPCBAStatusOperation, "0041", suc, failed);
  },
  read_selftestStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadSelftestStatusOperation, "0042", suc, failed);
  },
  read_temperature(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadTemperatureOperation, "0043", suc, failed);
  },
  read_lightIlluminationIntensity(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLightIlluminationIntensityOperation, "0044", suc, failed);
  },
  read_allCycleBatteryInformation(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadAllCycleBatteryInformationOperation, "0103", suc, failed);
  },
  read_lowPowerPrompt(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLowPowerPromptOperation, "0104", suc, failed);
  },
  read_lowPowerPayloadStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLowPowerPayloadStatusOperation, "0106", suc, failed);
  },
  read_lowPowerPayloadInterval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLowPowerPayloadIntervalOperation, "0107", suc, failed);
  },
  read_autoPowerOnAfterCharging(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadAutoPowerOnAfterChargingOperation, "0108", suc, failed);
  },
  read_connectationNeedPassword(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadConnectationNeedPasswordOperation, "0200", suc, failed);
  },
  read_password(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadPasswordOperation, "0201", suc, failed);
  },
  read_broadcastTimeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadBroadcastTimeoutOperation, "0202", suc, failed);
  },
  read_beaconStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadBeaconStatusOperation, "0203", suc, failed);
  },
  read_advInterval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadAdvIntervalOperation, "0204", suc, failed);
  },
  read_txPower(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadTxPowerOperation, "0205", suc, failed);
  },
  read_deviceName(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadDeviceNameOperation, "0206", suc, failed);
  },
  read_workMode(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadWorkModeOperation, "0300", suc, failed);
  },
  read_standbyModePositioningStrategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadStandbyModePositioningStrategyOperation, "0310", suc, failed);
  },
  read_periodicModePositioningStrategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadPeriodicModePositioningStrategyOperation, "0320", suc, failed);
  },
  read_periodicModeReportInterval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadPeriodicModeReportIntervalOperation, "0321", suc, failed);
  },
  read_timingModePositioningStrategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadTimingModePositioningStrategyOperation, "0330", suc, failed);
  },
  read_timingModeReportingTimePoint(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadTimingModeReportingTimePointOperation, "0331", suc, failed);
  },
  read_motionModeEventsNotifyEventOnStart(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadMotionModeEventsNotifyEventOnStartOperation, "0340", suc, failed);
  },
  read_motionModeEventsFixOnStart(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadMotionModeEventsFixOnStartOperation, "0341", suc, failed);
  },
  read_motionModePosStrategyOnStart(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadMotionModePosStrategyOnStartOperation, "0342", suc, failed);
  },
  read_motionModeNumberOfFixOnStart(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadMotionModeNumberOfFixOnStartOperation, "0343", suc, failed);
  },
  read_motionModeEventsNotifyEventInTrip(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadMotionModeEventsNotifyEventInTripOperation, "0350", suc, failed);
  },
  read_motionModeEventsFixInTrip(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadMotionModeEventsFixInTripOperation, "0351", suc, failed);
  },
  read_motionModePosStrategyInTrip(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadMotionModePosStrategyInTripOperation, "0352", suc, failed);
  },
  read_motionModeReportIntervalInTrip(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadMotionModeReportIntervalInTripOperation, "0353", suc, failed);
  },
  read_motionModeEventsNotifyEventOnEnd(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadMotionModeEventsNotifyEventOnEndOperation, "0360", suc, failed);
  },
  read_motionModeEventsFixOnEnd(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadMotionModeEventsFixOnEndOperation, "0361", suc, failed);
  },
  read_motionModePosStrategyOnEnd(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadMotionModePosStrategyOnEndOperation, "0362", suc, failed);
  },
  read_motionModeReportIntervalOnEnd(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadMotionModeReportIntervalOnEndOperation, "0363", suc, failed);
  },
  read_motionModeNumberOfFixOnEnd(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadMotionModeNumberOfFixOnEndOperation, "0364", suc, failed);
  },
  read_motionModeTripEndTimeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadMotionModeTripEndTimeoutOperation, "0365", suc, failed);
  },
  read_motionModeEventsFixOnStationaryState(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadMotionModeEventsFixOnStationaryStateOperation, "0370", suc, failed);
  },
  read_posStrategyOnStationary(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadPosStrategyOnStationaryOperation, "0371", suc, failed);
  },
  read_reportIntervalOnStationary(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadReportIntervalOnStationaryOperation, "0372", suc, failed);
  },
  read_timeSegmentedModeStrategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadTimeSegmentedModeStrategyOperation, "0380", suc, failed);
  },
  read_timeSegmentedModeTimePeriodSetting(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadTimeSegmentedModeTimePeriodSettingOperation, "0381", suc, failed);
  },
  read_rssiFilterValue(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadRssiFilterValueOperation, "0401", suc, failed);
  },
  read_filterRelationship(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterRelationshipOperation, "0402", suc, failed);
  },
  read_filterTypeStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterTypeStatusOperation, "0403", suc, failed);
  },
  read_filterByMacPreciseMatch(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByMacPreciseMatchOperation, "0410", suc, failed);
  },
  read_filterByMacReverseFilter(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByMacReverseFilterOperation, "0411", suc, failed);
  },
  read_filterMACAddressList(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterMACAddressListOperation, "0412", suc, failed);
  },
  read_filterByAdvNamePreciseMatch(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByAdvNamePreciseMatchOperation, "0418", suc, failed);
  },
  read_filterByAdvNameReverseFilter(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByAdvNameReverseFilterOperation, "0419", suc, failed);
  },
  /** 分包读取 Adv Name 列表（对齐 ct_readFilterAdvNameList ee00041a00） */
  read_filterAdvNameList(suc?: SucBlock, failed?: FailedBlock) {
    central().addTaskWithTaskID(
      TaskOperationID.mk_ct_taskReadFilterAdvNameListOperation,
      'ee00041a00',
      suc,
      failed,
    );
  },
  read_filterByBeaconStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByBeaconStatusOperation, "0420", suc, failed);
  },
  read_filterByBeaconMajorRange(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByBeaconMajorRangeOperation, "0421", suc, failed);
  },
  read_filterByBeaconMinorRange(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByBeaconMinorRangeOperation, "0422", suc, failed);
  },
  read_filterByBeaconUUID(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByBeaconUUIDOperation, "0423", suc, failed);
  },
  read_filterByUIDStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByUIDStatusOperation, "0428", suc, failed);
  },
  read_filterByUIDNamespaceID(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByUIDNamespaceIDOperation, "0429", suc, failed);
  },
  read_filterByUIDInstanceID(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByUIDInstanceIDOperation, "042a", suc, failed);
  },
  read_filterByURLStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByURLStatusOperation, "0430", suc, failed);
  },
  read_filterByURLContent(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByURLContentOperation, "0431", suc, failed);
  },
  read_filterByTLMStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByTLMStatusOperation, "0438", suc, failed);
  },
  read_filterByTLMVersion(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByTLMVersionOperation, "0439", suc, failed);
  },
  read_filterByBXPBeaconStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByBXPBeaconStatusOperation, "0440", suc, failed);
  },
  read_filterByBXPBeaconMajorRange(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByBXPBeaconMajorRangeOperation, "0441", suc, failed);
  },
  read_filterByBXPBeaconMinorRange(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByBXPBeaconMinorRangeOperation, "0442", suc, failed);
  },
  read_filterByBXPBeaconUUID(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByBXPBeaconUUIDOperation, "0443", suc, failed);
  },
  read_bXPAccFilterStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadBXPAccFilterStatusOperation, "0450", suc, failed);
  },
  read_bXPTHFilterStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadBXPTHFilterStatusOperation, "0458", suc, failed);
  },
  read_bXPDeviceInfoFilterStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadBXPDeviceInfoFilterStatusOperation, "0460", suc, failed);
  },
  read_bXPButtonFilterStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadBXPButtonFilterStatusOperation, "0468", suc, failed);
  },
  read_bXPButtonAlarmFilterStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadBXPButtonAlarmFilterStatusOperation, "0469", suc, failed);
  },
  read_filterByBXPTagIDStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByBXPTagIDStatusOperation, "0470", suc, failed);
  },
  read_preciseMatchTagIDStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadPreciseMatchTagIDStatusOperation, "0471", suc, failed);
  },
  read_reverseFilterTagIDStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadReverseFilterTagIDStatusOperation, "0472", suc, failed);
  },
  read_filterBXPTagIDList(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterBXPTagIDListOperation, "0473", suc, failed);
  },
  read_filterBXPTofStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterBXPTofStatusOperation, "0478", suc, failed);
  },
  read_filterBXPTofMfgCodeList(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterBXPTofMfgCodeListOperation, "0479", suc, failed);
  },
  read_filterByPirStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByPirStatusOperation, "0480", suc, failed);
  },
  read_filterByPirDetectionStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByPirDetectionStatusOperation, "0481", suc, failed);
  },
  read_filterByPirSensorSensitivity(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByPirSensorSensitivityOperation, "0482", suc, failed);
  },
  read_filterByPirDoorStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByPirDoorStatusOperation, "0483", suc, failed);
  },
  read_filterByPirDelayResponseStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByPirDelayResponseStatusOperation, "0484", suc, failed);
  },
  read_filterByPirMajorRange(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByPirMajorRangeOperation, "0485", suc, failed);
  },
  read_filterByPirMinorRange(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByPirMinorRangeOperation, "0486", suc, failed);
  },
  read_filterByOtherStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByOtherStatusOperation, "04f8", suc, failed);
  },
  read_filterByOtherRelationship(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByOtherRelationshipOperation, "04f9", suc, failed);
  },
  read_filterByOtherConditions(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadFilterByOtherConditionsOperation, "04fa", suc, failed);
  },
  read_lorawanNetworkStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLorawanNetworkStatusOperation, "0500", suc, failed);
  },
  read_lorawanRegion(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLorawanRegionOperation, "0501", suc, failed);
  },
  read_lorawanModem(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLorawanModemOperation, "0502", suc, failed);
  },
  read_lorawanDEVEUI(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLorawanDEVEUIOperation, "0503", suc, failed);
  },
  read_lorawanAPPEUI(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLorawanAPPEUIOperation, "0504", suc, failed);
  },
  read_lorawanAPPKEY(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLorawanAPPKEYOperation, "0505", suc, failed);
  },
  read_lorawanDEVADDR(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLorawanDEVADDROperation, "0506", suc, failed);
  },
  read_lorawanAPPSKEY(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLorawanAPPSKEYOperation, "0507", suc, failed);
  },
  read_lorawanNWKSKEY(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLorawanNWKSKEYOperation, "0508", suc, failed);
  },
  read_lorawanADRACKLimit(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLorawanADRACKLimitOperation, "050a", suc, failed);
  },
  read_lorawanADRACKDelay(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLorawanADRACKDelayOperation, "050b", suc, failed);
  },
  read_lorawanCH(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLorawanCHOperation, "0520", suc, failed);
  },
  read_lorawanDR(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLorawanDROperation, "0521", suc, failed);
  },
  read_lorawanUplinkStrategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLorawanUplinkStrategyOperation, "0522", suc, failed);
  },
  read_lorawanDutyCycleStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLorawanDutyCycleStatusOperation, "0523", suc, failed);
  },
  read_lorawanDevTimeSyncInterval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLorawanDevTimeSyncIntervalOperation, "0540", suc, failed);
  },
  read_lorawanNetworkCheckInterval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLorawanNetworkCheckIntervalOperation, "0541", suc, failed);
  },
  read_deviceInfoPayloadData(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadDeviceInfoPayloadDataOperation, "0550", suc, failed);
  },
  read_heartbeatPayloadData(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadHeartbeatPayloadDataOperation, "0551", suc, failed);
  },
  read_lowPowerPayloadData(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLowPowerPayloadDataOperation, "0552", suc, failed);
  },
  read_eventPayloadData(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadEventPayloadDataOperation, "0554", suc, failed);
  },
  read_positioningPayloadData(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadPositioningPayloadDataOperation, "0555", suc, failed);
  },
  read_shockPayloadData(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadShockPayloadDataOperation, "0557", suc, failed);
  },
  read_manDownDetectionPayloadData(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadManDownDetectionPayloadDataOperation, "0558", suc, failed);
  },
  read_gPSLimitPayloadData(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadGPSLimitPayloadDataOperation, "055b", suc, failed);
  },
  read_downlinkPositioningStrategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadDownlinkPositioningStrategyOperation, "0600", suc, failed);
  },
  read_shockDetectionStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadShockDetectionStatusOperation, "0610", suc, failed);
  },
  read_shockThresholds(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadShockThresholdsOperation, "0611", suc, failed);
  },
  read_shockDetectionReportInterval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadShockDetectionReportIntervalOperation, "0612", suc, failed);
  },
  read_shockTimeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadShockTimeoutOperation, "0613", suc, failed);
  },
  read_lightMonitorNotifyStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLightMonitorNotifyStatusOperation, "0640", suc, failed);
  },
  read_lightDataSampleRateInterval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLightDataSampleRateIntervalOperation, "0641", suc, failed);
  },
  read_lightThreshold(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadLightThresholdOperation, "0642", suc, failed);
  },
  read_temperatureMonitorNotifyStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadTemperatureMonitorNotifyStatusOperation, "0650", suc, failed);
  },
  read_temperatureDataSampleRateInterval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadTemperatureDataSampleRateIntervalOperation, "0651", suc, failed);
  },
  read_temperatureThreshold(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadTemperatureThresholdOperation, "0652", suc, failed);
  },
  read_alarmType(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadAlarmTypeOperation, "0660", suc, failed);
  },
  read_exitAlarmTypeTime(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadExitAlarmTypeTimeOperation, "0661", suc, failed);
  },
  read_alertAlarmTriggerMode(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadAlertAlarmTriggerModeOperation, "0662", suc, failed);
  },
  read_alertAlarmPositioningStrategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadAlertAlarmPositioningStrategyOperation, "0663", suc, failed);
  },
  read_alertAlarmNotifyStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadAlertAlarmNotifyStatusOperation, "0664", suc, failed);
  },
  read_sosAlarmTriggerMode(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadSosAlarmTriggerModeOperation, "0665", suc, failed);
  },
  read_sosAlarmPositioningStrategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadSosAlarmPositioningStrategyOperation, "0666", suc, failed);
  },
  read_sosAlarmReportInterval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadSosAlarmReportIntervalOperation, "0667", suc, failed);
  },
  read_sosAlarmNotifyStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadSosAlarmNotifyStatusOperation, "0668", suc, failed);
  },
  read_manDownDetection(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadManDownDetectionOperation, "0670", suc, failed);
  },
  read_manDownDetectionTimeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadManDownDetectionTimeoutOperation, "0671", suc, failed);
  },
  read_manDownDetectionStrategy(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadManDownDetectionStrategyOperation, "0672", suc, failed);
  },
  read_manDownDetectionReportInterval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadManDownDetectionReportIntervalOperation, "0673", suc, failed);
  },
  read_gpsLimitUploadStatus(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadGpsLimitUploadStatusOperation, "0801", suc, failed);
  },
  read_outdoorBLEReportInterval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadOutdoorBLEReportIntervalOperation, "0808", suc, failed);
  },
  read_outdoorGPSReportInterval(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadOutdoorGPSReportIntervalOperation, "0809", suc, failed);
  },
  read_bluetoothFixMechanism(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadBluetoothFixMechanismOperation, "0820", suc, failed);
  },
  read_blePositioningTimeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadBlePositioningTimeoutOperation, "0821", suc, failed);
  },
  read_blePositioningNumberOfMac(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadBlePositioningNumberOfMacOperation, "0822", suc, failed);
  },
  read_beaconVoltageReportInBleFix(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadBeaconVoltageReportInBleFixOperation, "0823", suc, failed);
  },
  read_gPSFixPositioningTimeout(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadGPSFixPositioningTimeoutOperation, "0830", suc, failed);
  },
  read_gPSFixPDOP(suc?: SucBlock, failed?: FailedBlock) {
    readData(TaskOperationID.mk_ct_taskReadGPSFixPDOPOperation, "0831", suc, failed);
  },
  readDeviceModel(suc?: SucBlock, failed?: FailedBlock) { readGatt(TaskOperationID.mk_ct_taskReadDeviceModelOperation, "2A24", suc, failed); },
  readFirmware(suc?: SucBlock, failed?: FailedBlock) { readGatt(TaskOperationID.mk_ct_taskReadFirmwareOperation, "2A26", suc, failed); },
  readHardware(suc?: SucBlock, failed?: FailedBlock) { readGatt(TaskOperationID.mk_ct_taskReadHardwareOperation, "2A27", suc, failed); },
  readSoftware(suc?: SucBlock, failed?: FailedBlock) { readGatt(TaskOperationID.mk_ct_taskReadSoftwareOperation, "2A28", suc, failed); },
  readManufacturer(suc?: SucBlock, failed?: FailedBlock) { readGatt(TaskOperationID.mk_ct_taskReadManufacturerOperation, "2A29", suc, failed); },
};

export default MKCTInterface;