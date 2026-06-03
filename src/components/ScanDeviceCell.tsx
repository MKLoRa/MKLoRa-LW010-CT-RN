import React from 'react';
import {Image, Platform, Pressable, StyleSheet, Text, View} from 'react-native';
import {ScanListItem} from '../types/scan';
import {NAVBAR_COLOR} from '../theme/colors';

interface Props {
  item: ScanListItem;
  onConnect: () => void;
}

/** 对齐 iOS：voltage 为整数 mV，显示为 %.3f V */
function formatVoltage(voltage: string): string {
  const n = parseInt(voltage, 10);
  if (Number.isNaN(n)) {
    return '0.000 V';
  }
  return `${(n * 0.001).toFixed(3)} V`;
}

const ScanDeviceCell: React.FC<Props> = ({item, onConnect}) => {
  const displayName = item.deviceName?.trim() ? item.deviceName : 'N/A';
  const mac = item.macAddress?.trim() ? item.macAddress : 'N/A';

  return (
    <View style={styles.cell}>
      {item.connectable !== false && (
        <Pressable style={styles.connectBtn} onPress={onConnect}>
          <Text style={styles.connectText}>CONNECT</Text>
        </Pressable>
      )}

      <View style={styles.topRow}>
        <View style={styles.rssiCol}>
          <Image
            source={require('../../assets/images/ct_scan_rssiIcon.png')}
            style={styles.rssiIcon}
          />
          <Text style={styles.rssiText}>{item.rssi}dBm</Text>
        </View>
        <View style={styles.titleCol}>
          <Text style={styles.deviceName} numberOfLines={1}>
            {displayName}
          </Text>
          <Text style={styles.macLabel} numberOfLines={1}>
            {`MAC: ${mac}`}
          </Text>
        </View>
      </View>

      <View style={styles.bottomRow}>
        <View style={styles.batteryCol}>
          <Image
            source={require('../../assets/images/ct_scan_batteryIcon.png')}
            style={styles.batteryIcon}
          />
          <Text style={styles.batteryText}>{item.batteryPercent}%</Text>
        </View>
        <Text style={styles.txPower} numberOfLines={1}>
          {`Tx Power:  ${item.txPower}dBm`}
        </Text>
        <Text style={styles.voltageText} numberOfLines={1}>
          {formatVoltage(item.voltage)}
        </Text>
        <Text style={styles.timeText} numberOfLines={1}>
          {item.scanTime}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cell: {
    height: 90,
    backgroundColor: '#fff',
    position: 'relative',
  },
  connectBtn: {
    position: 'absolute',
    right: 15,
    top: 5,
    width: 80,
    height: 30,
    borderRadius: 10,
    backgroundColor: NAVBAR_COLOR,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 2,
  },
  connectText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 30,
    ...(Platform.OS === 'android'
      ? {includeFontPadding: false, textAlignVertical: 'center' as const}
      : {}),
  },
  topRow: {
    flexDirection: 'row',
    paddingTop: 10,
    paddingRight: 103,
  },
  rssiCol: {
    width: 40,
    marginLeft: 20,
    alignItems: 'center',
  },
  rssiIcon: {
    width: 20,
    height: 14,
  },
  rssiText: {
    marginTop: 5,
    width: 40,
    fontSize: 10,
    color: '#666',
    textAlign: 'center',
  },
  titleCol: {
    flex: 1,
    marginLeft: 15,
    paddingTop: 8,
    marginRight: 8,
  },
  deviceName: {
    fontSize: 15,
    color: '#333',
  },
  macLabel: {
    marginTop: 3,
    fontSize: 12,
    color: '#666',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingLeft: 20,
    paddingRight: 15,
    marginTop: 15,
    paddingBottom: 8,
  },
  batteryCol: {
    width: 50,
    alignItems: 'center',
  },
  batteryIcon: {
    width: 22,
    height: 12,
  },
  batteryText: {
    marginTop: 2,
    width: 50,
    fontSize: 10,
    color: '#666',
    textAlign: 'center',
  },
  txPower: {
    marginLeft: 5,
    width: 120,
    fontSize: 12,
    color: '#333',
    marginBottom: 2,
  },
  voltageText: {
    marginLeft: 5,
    width: 60,
    fontSize: 12,
    color: '#333',
    marginBottom: 2,
  },
  timeText: {
    flex: 1,
    fontSize: 10,
    color: '#333',
    textAlign: 'left',
    marginLeft: 8,
    marginBottom: 2,
  },
});

export default ScanDeviceCell;
