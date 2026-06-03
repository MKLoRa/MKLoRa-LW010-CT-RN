import React, {useCallback, useEffect, useRef, useState} from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  useFocusEffect,
  useNavigation,
} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import StackScreenLayout from '../components/StackScreenLayout';
import MKCTCentralManager from '../sdk/MKCTCentralManager';
import MKCTConnectModel from '../sdk/MKCTConnectModel';
import {
  isNativeDfuAvailable,
  listDocumentFirmwareFiles,
  startNativeDFU,
} from '../native/MKCTNative';
import {showToast} from '../utils/toast';
import {useTabBackToScan} from '../hooks/useTabBackToScan';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Update'>;

const UpdateScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const backToScan = useTabBackToScan();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [files, setFiles] = useState<string[]>([]);
  const cleanupRef = useRef<(() => void) | null>(null);

  const loadFiles = useCallback(async () => {
    try {
      const list = await listDocumentFirmwareFiles();
      setFiles(list);
    } catch {
      setFiles([]);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      (async () => {
        setLoading(true);
        await loadFiles();
        if (!cancelled) {
          setLoading(false);
        }
      })();
      return () => {
        cancelled = true;
      };
    }, [loadFiles]),
  );

  useEffect(
    () => () => {
      cleanupRef.current?.();
      cleanupRef.current = null;
    },
    [],
  );

  const finishDfu = useCallback(
    async (message: string, delayMs: number) => {
      setStatusText(message);
      await new Promise<void>(resolve => setTimeout(resolve, delayMs));
      cleanupRef.current?.();
      cleanupRef.current = null;
      MKCTCentralManager.sharedDealloc();
      setBusy(false);
      setStatusText('');
      await backToScan();
    },
    [backToScan],
  );

  const onSelectFile = (fileName: string) => {
    if (!fileName.trim()) {
      showToast('Firmware cannot be empty!');
      return;
    }
    if (!isNativeDfuAvailable()) {
      Alert.alert(
        'DFU unavailable',
        'Firmware update requires the iOS native DFU module. Build the app on a device with iOSDFULibrary installed.',
      );
      return;
    }
    const device = MKCTCentralManager.shared().getPeripheral();
    if (!device?.id) {
      showToast('The device is disconnected.');
      return;
    }

    MKCTConnectModel.shared().setDfuInProgress(true);
    setBusy(true);
    setStatusText('Waiting...');

    cleanupRef.current?.();
    cleanupRef.current = startNativeDFU(device.id, fileName, {
      onUploading: () => {
        MKCTCentralManager.sharedDealloc();
      },
      onProgress: () => {},
      onSuccess: () => {
        finishDfu('Update firmware successfully!', 3000);
      },
      onError: () => {
        finishDfu('Opps!DFU Failed. Please try again!', 1000);
      },
    });
  };

  const handleBack = () => {
    if (busy) {
      return;
    }
    navigation.goBack();
  };

  return (
    <StackScreenLayout
      title="OTA"
      onBack={handleBack}
      loading={loading}
      saving={busy}
      loadingText={statusText || 'Reading...'}
>
      <View style={styles.body}>
        <FlatList
          data={files}
          keyExtractor={item => item}
          renderItem={({item}) => (
            <Pressable
              style={styles.row}
              onPress={() => onSelectFile(item)}
              disabled={busy}>
              <Text style={styles.fileName}>{item}</Text>
            </Pressable>
          )}
          ListEmptyComponent={
            <Text style={styles.empty}>
              Place firmware .zip files in the app Documents folder (e.g. via
              Files app).
            </Text>
          }
        />
      </View>
    </StackScreenLayout>
  );
};

const styles = StyleSheet.create({
  body: {flex: 1, backgroundColor: '#fff'},
  row: {
    height: 44,
    paddingHorizontal: 15,
    justifyContent: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#eee',
  },
  fileName: {fontSize: 15, color: '#333'},
  empty: {
    textAlign: 'center',
    color: '#999',
    marginTop: 32,
    paddingHorizontal: 24,
    fontSize: 14,
    lineHeight: 20,
  },
});

export default UpdateScreen;
