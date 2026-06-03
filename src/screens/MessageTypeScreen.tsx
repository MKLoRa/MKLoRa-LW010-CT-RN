import React, {useCallback, useRef, useState} from 'react';
import {useFocusEffect} from '@react-navigation/native';
import {ScrollView, StyleSheet, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import StackScreenLayout from '../components/StackScreenLayout';
import PickerButtonCell from '../components/cells/PickerButtonCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import OptionPickerModal from '../components/OptionPickerModal';
import {
  readMessageTypeSettings,
  configMessageTypeSettings,
  apiErrorMessage,
  waitForBleReady,
  type MessageTypePayloadState,
} from '../utils/mkctApi';
import {showToast} from '../utils/toast';

const PAYLOAD_TYPE_OPTIONS = ['Unconfirmed', 'Confirmed'];
const MAX_TIMES_OPTIONS = ['0', '1', '2', '3'];

type PayloadState = {type: number; maxTimes: number};

const INITIAL: PayloadState = {type: 0, maxTimes: 0};

type PickerState = {
  title: string;
  options: string[];
  selectedIndex: number;
  onSelect: (index: number) => void;
};

const MessageTypeScreen: React.FC = () => {
  const navigation = useNavigation();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deviceInfo, setDeviceInfo] = useState<PayloadState>(INITIAL);
  const [heartbeat, setHeartbeat] = useState<PayloadState>(INITIAL);
  const [position, setPosition] = useState<PayloadState>(INITIAL);
  const [lowPower, setLowPower] = useState<PayloadState>(INITIAL);
  const [shock, setShock] = useState<PayloadState>(INITIAL);
  const [event, setEvent] = useState<PayloadState>(INITIAL);
  const [gpsLimit, setGpsLimit] = useState<PayloadState>(INITIAL);
  const [picker, setPicker] = useState<PickerState | null>(null);

  const applySettings = useCallback((data: MessageTypePayloadState) => {
    setDeviceInfo(data.deviceInfo);
    setHeartbeat(data.heartbeat);
    setPosition(data.position);
    setLowPower(data.lowPower);
    setShock(data.shock);
    setEvent(data.event);
    setGpsLimit(data.gpsLimit);
  }, []);

  const readData = useCallback(async (cancelled: () => boolean) => {
    setLoading(true);
    try {
      if (!(await waitForBleReady())) {
        if (!cancelled()) {
          showToast('The current connection device is in disconnect');
        }
        return;
      }
      const data = await readMessageTypeSettings();
      if (!cancelled()) {
        applySettings(data);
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
  }, [applySettings]);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      const isCancelled = () => cancelled;
      readData(isCancelled);
      return () => {
        cancelled = true;
      };
    }, [readData]),
  );

  const saveData = async () => {
    setSaving(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        return;
      }
      await configMessageTypeSettings({
        deviceInfo,
        heartbeat,
        position,
        lowPower,
        shock,
        event,
        gpsLimit,
      });
      showToast('Success');
      setPicker(null);
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const openPicker = (
    title: string,
    options: string[],
    selectedIndex: number,
    onSelect: (index: number) => void,
  ) => {
    setPicker({title, options, selectedIndex, onSelect});
  };

  const renderPayloadSection = (
    typeLabel: string,
    state: PayloadState,
    setState: React.Dispatch<React.SetStateAction<PayloadState>>,
  ) => (
    <View style={styles.group}>
      <PickerButtonCell
        label={typeLabel}
        value={PAYLOAD_TYPE_OPTIONS[state.type] ?? PAYLOAD_TYPE_OPTIONS[0]}
        onPress={() =>
          openPicker(typeLabel, PAYLOAD_TYPE_OPTIONS, state.type, idx =>
            setState(s => ({...s, type: idx})),
          )
        }
      />
      {state.type === 1 ? (
        <PickerButtonCell
          label="Max Retransmission Times"
          value={MAX_TIMES_OPTIONS[state.maxTimes] ?? '0'}
          onPress={() =>
            openPicker(
              'Max Retransmission Times',
              MAX_TIMES_OPTIONS,
              state.maxTimes,
              idx => setState(s => ({...s, maxTimes: idx})),
            )
          }
        />
      ) : null}
    </View>
  );

  const busy = loading || saving;

  return (
    <StackScreenLayout
      title="Message Type Settings"
      onBack={() => navigation.goBack()}
      onSave={saveData}
      loading={busy}
      loadingText={saving ? 'Config...' : 'Reading...'}>
      <ScrollView style={styles.scroll}>
        <SectionSpacer />
        {renderPayloadSection(
          'Device Information Payload Type',
          deviceInfo,
          setDeviceInfo,
        )}
        <SectionSpacer />
        {renderPayloadSection('Heartbeat Payload Type', heartbeat, setHeartbeat)}
        <SectionSpacer />
        {renderPayloadSection(
          'Positioning Payload Type',
          position,
          setPosition,
        )}
        <SectionSpacer />
        {renderPayloadSection(
          'Low-Power Payload Type',
          lowPower,
          setLowPower,
        )}
        <SectionSpacer />
        {renderPayloadSection('Shock Payload Type', shock, setShock)}
        <SectionSpacer />
        <SectionSpacer />
        {renderPayloadSection('Event Payload Type', event, setEvent)}
        <SectionSpacer />
        {renderPayloadSection('GPS Limit Payload Type', gpsLimit, setGpsLimit)}
      </ScrollView>

      {picker ? (
        <OptionPickerModal
          visible
          title={picker.title}
          options={picker.options}
          selectedIndex={picker.selectedIndex}
          onSelect={picker.onSelect}
          onDismiss={() => setPicker(null)}
        />
      ) : null}
    </StackScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  group: {backgroundColor: '#fff'},
});

export default MessageTypeScreen;
