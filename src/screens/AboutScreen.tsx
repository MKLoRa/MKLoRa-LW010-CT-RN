import React, {useCallback, useEffect, useState} from 'react';
import {
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {useSelector} from 'react-redux';
import {RootStackParamList} from '../types/navigation';
import {RootState} from '../store';
import MKCTInterface from '../sdk/MKCTInterface';
import MKCTCentralManager from '../sdk/MKCTCentralManager';
import {CentralConnectStatus} from '../sdk/MKCTSDKDefines';
import packageJson from '../../package.json';

type Props = NativeStackScreenProps<RootStackParamList, 'About'>;

const AboutScreen: React.FC<Props> = () => {
  const connected = useSelector((s: RootState) => s.device.connectedDevice);
  const [firmware, setFirmware] = useState('FW Version:V1.0');

  const loadFirmware = useCallback(() => {
    if (
      MKCTCentralManager.shared().connectStatus !==
      CentralConnectStatus.Connected
    ) {
      return;
    }
    MKCTInterface.readFirmware(data => {
        const fw = (data.result as {firmware?: string} | undefined)?.firmware;
        if (fw) {
          setFirmware(`FW Version:${fw}`);
        }
      },
      () => {},
    );
  }, []);

  useEffect(() => {
    loadFirmware();
  }, [loadFirmware, connected]);

  const openWebsite = () => {
    Linking.openURL('https://www.mokosmart.com');
  };

  return (
    <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
      <Image
        source={require('../../assets/images/ct_aboutIcon.png')}
        style={styles.logo}
      />
      <Text style={styles.appName}>LW010-CT</Text>
      <Text style={styles.version}>
        APP Version:{packageJson.version}
      </Text>
      <Text style={styles.firmware}>{firmware}</Text>

      <View style={styles.spacer} />

      <Text style={styles.company}>MOKO TECHNOLOGY LTD.</Text>
      <Pressable onPress={openWebsite}>
        <Text style={styles.website}>www.mokosmart.com</Text>
        <View style={styles.underline} />
      </Pressable>

      <Image
        source={require('../../assets/images/ct_aboutBottomIcon.png')}
        style={styles.bottomImg}
        resizeMode="cover"
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scroll: {flex: 1, backgroundColor: '#fff'},
  content: {
    alignItems: 'center',
    paddingTop: 40,
    paddingBottom: 0,
    minHeight: '100%',
  },
  logo: {width: 110, height: 110},
  appName: {
    fontSize: 20,
    fontWeight: '600',
    color: '#333',
    marginTop: 17,
  },
  version: {
    fontSize: 16,
    color: '#BDBDBD',
    marginTop: 17,
  },
  firmware: {
    fontSize: 16,
    color: '#BDBDBD',
    marginTop: 17,
  },
  spacer: {flex: 1, minHeight: 40},
  company: {
    fontSize: 16,
    color: '#333',
    marginBottom: 17,
  },
  website: {
    fontSize: 16,
    color: '#03BFEA',
    textAlign: 'center',
  },
  underline: {
    width: 155,
    height: 0.5,
    backgroundColor: '#03BFEA',
    alignSelf: 'center',
    marginTop: 2,
    marginBottom: 24,
  },
  bottomImg: {
    width: '100%',
    height: 213,
  },
});

export default AboutScreen;
