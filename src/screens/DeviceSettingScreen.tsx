import React, {useCallback, useState} from 'react';
import {Alert, StyleSheet, View} from 'react-native';
import KeyboardFormScrollView from '../components/KeyboardFormScrollView';
import {useFocusEffect, useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import TabScreenLayout from '../components/TabScreenLayout';
import NormalTextCell from '../components/cells/NormalTextCell';
import TextSwitchCell from '../components/cells/TextSwitchCell';
import TextFieldCell from '../components/cells/TextFieldCell';
import PickerButtonCell from '../components/cells/PickerButtonCell';
import SectionSpacer from '../components/cells/SectionSpacer';
import OptionPickerModal from '../components/OptionPickerModal';
import {useTabBackToScan} from '../hooks/useTabBackToScan';
import {
  BUZZER_OPTIONS,
  LOW_POWER_PROMPT_OPTIONS,
  TIME_ZONE_LIST,
} from '../constants/timeZones';
import {mkctRead, mkctConfig, apiErrorMessage, waitForBleReady} from '../utils/mkctApi';
import {showToast} from '../utils/toast';
import {RootStackParamList} from '../types/navigation';

type Nav = NativeStackNavigationProp<RootStackParamList>;
type PickerKind = 'buzzer' | 'timezone' | 'prompt' | null;

const DeviceSettingScreen: React.FC = () => {
  const navigation = useNavigation<Nav>();
  const onBack = useTabBackToScan();
  const [loading, setLoading] = useState(true);
  const [buzzer, setBuzzer] = useState(0);
  const [timeZone, setTimeZone] = useState(24);
  const [lowPowerPayload, setLowPowerPayload] = useState(false);
  const [prompt, setPrompt] = useState(0);
  const [interval, setInterval] = useState('');
  const [picker, setPicker] = useState<PickerKind>(null);

  const readData = useCallback(async () => {
    setLoading(true);
    try {
      if (!(await waitForBleReady())) {
        showToast('The current connection device is in disconnect');
        return;
      }
      const b = await mkctRead.buzzerSoundType();
      const tz = await mkctRead.timeZone();
      const lp = await mkctRead.lowPowerPayloadStatus();
      const pr = await mkctRead.lowPowerPrompt();
      const iv = await mkctRead.lowPowerPayloadInterval();
      setBuzzer(Number(b.buzzer ?? 0));
      setTimeZone(Number(tz.timeZone ?? 0) + 24);
      setLowPowerPayload(Boolean(lp.isOn));
      setPrompt(Number(pr.prompt ?? 0));
      const ivVal = iv.interval;
      setInterval(ivVal != null ? String(ivVal) : '');
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      readData();
    }, [readData]),
  );

  const saveData = async () => {
    const n = parseInt(interval, 10);
    if (!interval || Number.isNaN(n) || n < 1 || n > 255) {
      Alert.alert(
        'Error',
        'Opps！Save failed. Please check the input characters and try again.',
      );
      return;
    }
    setLoading(true);
    try {
      await mkctConfig.buzzerSoundType(buzzer);
      await mkctConfig.timeZone(timeZone - 24);
      await mkctConfig.lowPowerPayloadStatus(lowPowerPayload);
      await mkctConfig.lowPowerPrompt(prompt);
      await mkctConfig.lowPowerPayloadInterval(n);
      showToast('Success');
      setPicker(null);
    } catch (e) {
      showToast(apiErrorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  const factoryReset = () => {
    Alert.alert(
      'Factory Reset',
      'After factory reset,all the data will be reseted to the factory values.',
      [
        {text: 'Cancel', style: 'cancel'},
        {
          text: 'OK',
          onPress: async () => {
            setLoading(true);
            try {
              await mkctConfig.factoryReset();
              showToast(
                'Factory reset successfully!Please reconnect the device.',
              );
            } catch (e) {
              showToast(apiErrorMessage(e));
            } finally {
              setLoading(false);
            }
          },
        },
      ],
    );
  };

  const pickerConfig = () => {
    if (picker === 'buzzer') {
      return {
        title: 'Buzzer',
        options: BUZZER_OPTIONS,
        selectedIndex: buzzer,
        onSelect: setBuzzer,
      };
    }
    if (picker === 'timezone') {
      return {
        title: 'Current Time Zone',
        options: TIME_ZONE_LIST,
        selectedIndex: timeZone,
        onSelect: setTimeZone,
      };
    }
    if (picker === 'prompt') {
      return {
        title: 'Low-power Prompt',
        options: LOW_POWER_PROMPT_OPTIONS,
        selectedIndex: prompt,
        onSelect: setPrompt,
      };
    }
    return null;
  };

  const pc = pickerConfig();

  return (
    <TabScreenLayout
      title="Device Settings"
      onBack={onBack}
      onSave={saveData}
      loading={loading}
      backgroundColor="#F2F2F2">
      <KeyboardFormScrollView style={styles.scroll}>
        <SectionSpacer />
        <View style={styles.group}>
          <PickerButtonCell
            label="Buzzer"
            value={BUZZER_OPTIONS[buzzer] ?? BUZZER_OPTIONS[0]}
            onPress={() => setPicker('buzzer')}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="Indicator Settings"
            showArrow
            onPress={() => navigation.navigate('IndicatorSettings')}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <PickerButtonCell
            label="Current Time Zone"
            value={TIME_ZONE_LIST[timeZone] ?? TIME_ZONE_LIST[24]}
            onPress={() => setPicker('timezone')}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <TextSwitchCell
            label="Low-power Payload"
            value={lowPowerPayload}
            onValueChange={setLowPowerPayload}
          />
        </View>
        <View style={styles.group}>
          <PickerButtonCell
            label="Low-power Prompt"
            value={LOW_POWER_PROMPT_OPTIONS[prompt] ?? LOW_POWER_PROMPT_OPTIONS[0]}
            onPress={() => setPicker('prompt')}
          />
        </View>
        <View style={styles.group}>
          <TextFieldCell
            label="Low-power Report Interval"
            value={interval}
            placeholder="1~255"
            unit="x30mins"
            maxLength={3}
            onChangeText={setInterval}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="ON/OFF Settings"
            showArrow
            onPress={() => navigation.navigate('OnOffSettings')}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="Device Information"
            showArrow
            onPress={() => navigation.navigate('DeviceInfo')}
          />
        </View>
        <SectionSpacer />
        <View style={styles.group}>
          <NormalTextCell
            label="Factory Reset"
            showArrow
            onPress={factoryReset}
          />
        </View>
      </KeyboardFormScrollView>

      {pc ? (
        <OptionPickerModal
          visible={picker != null}
          title={pc.title}
          options={pc.options}
          selectedIndex={pc.selectedIndex}
          onSelect={pc.onSelect}
          onDismiss={() => setPicker(null)}
        />
      ) : null}
    </TabScreenLayout>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1},
  group: {
    backgroundColor: '#fff',
    marginBottom: 0,
  },
});

export default DeviceSettingScreen;
