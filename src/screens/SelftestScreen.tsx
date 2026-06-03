import React, {useCallback, useState} from 'react';
import {Alert, StyleSheet, View} from 'react-native';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import StackScreenLayout from '../components/StackScreenLayout';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import StatusDigitRowCell from '../components/cells/StatusDigitRowCell';
import ButtonNoteCell from '../components/cells/ButtonNoteCell';
import BatteryCycleInfoPanel from '../components/BatteryCycleInfoPanel';
import SectionSpacer from '../components/cells/SectionSpacer';
import {
  batteryReset,
  pcbaStatusDisplay,
  readSelftest,
  selftestStatusDisplay,
  type SelftestState,
} from '../utils/selftestApi';
import {apiErrorMessage} from '../utils/mkctApi';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Selftest'>;

const EMPTY_BATTERY = {
  workTimes: '',
  advCount: '',
  axisWakeupTimes: '',
  blePostionTimes: '',
  gpsPostionTimes: '',
  loraSendCount: '',
  loraPowerConsumption: '',
  batteryPower: '',
  staticPositionCount: '',
  movePositionCount: '',
};

const SelftestScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<SelftestState>({
    gps: '0',
    acceData: '0',
    pcbaStatus: '0',
    batteryInfo: EMPTY_BATTERY,
  });

  const loadData = useCallback(async (cancelled: () => boolean) => {
    setLoading(true);
    try {
      const data = await readSelftest();
      if (!cancelled()) {
        setState(data);
      }
    } catch (e) {
      if (!cancelled()) {
        showToast(apiErrorMessage(e));
      }
    } finally {
      if (!cancelled()) {
        setLoading(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      loadData(() => cancelled);
      return () => {
        cancelled = true;
      };
    }, [loadData]),
  );

  const onBatteryReset = () => {
    Alert.alert('Warning!', 'Are you sure to reset battery?', [
      {text: 'Cancel', style: 'cancel'},
      {
        text: 'OK',
        onPress: async () => {
          setBusy(true);
          try {
            await batteryReset();
            let cancelled = false;
            await loadData(() => cancelled);
          } catch (e) {
            showToast(apiErrorMessage(e));
          } finally {
            setBusy(false);
          }
        },
      },
    ]);
  };

  return (
    <StackScreenLayout
      title="Selftest Interface"
      onBack={() => navigation.goBack()}
      loading={loading || busy}
      loadingText={busy ? 'Setting...' : 'Reading...'}>
      <KeyboardFormScrollView style={styles.scroll}>
        <SectionSpacer />
        <View style={styles.group}>
          <StatusDigitRowCell
            label="Selftest Status:"
            activeDigits={selftestStatusDisplay(state.gps, state.acceData)}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <StatusDigitRowCell
            label="PCBA Status:"
            activeDigits={pcbaStatusDisplay(state.pcbaStatus)}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <ButtonNoteCell
            label="Battery Reset"
            buttonTitle="Reset"
            note='*After replace with the new battery, need to click "Reset", otherwise the low power prompt will be unnormal.'
            onPress={onBatteryReset}
            disabled={loading || busy}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <BatteryCycleInfoPanel info={state.batteryInfo} />
        </View>
        <View style={styles.bottom} />
      </KeyboardFormScrollView>
    </StackScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  group: {backgroundColor: '#fff'},
  bottom: {height: 24},
});

export default SelftestScreen;
