import React, {useEffect} from 'react';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
  StatusBar,
} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import NavBackButton from './NavBackButton';
import Loading from './Loading';
import {NAVBAR_COLOR, NAVBAR_TINT} from '../theme/colors';

interface Props {
  title: string;
  onBack: () => void;
  onSave?: () => void;
  loading?: boolean;
  backgroundColor?: string;
  children: React.ReactNode;
}

const TabScreenLayout: React.FC<Props> = ({
  title,
  onBack,
  onSave,
  loading,
  backgroundColor = '#F2F2F2',
  children,
}) => {
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (loading) {
      Loading.show('Reading...');
    } else {
      Loading.hidden();
    }
    return () => Loading.hidden();
  }, [loading]);

  return (
    <View style={[styles.root, {backgroundColor}]}>
      <StatusBar
        barStyle="light-content"
        backgroundColor={NAVBAR_COLOR}
        translucent={false}
      />
      {/* 状态栏 + 导航栏整块蓝色，对齐 iOS kTopBarHeight */}
      <View style={[styles.headerWrap, {paddingTop: insets.top}]}>
        <View style={styles.navBar}>
        <NavBackButton onPress={onBack} />
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {onSave ? (
            <Pressable style={styles.sideBtn} onPress={onSave} hitSlop={10}>
              <Image
                source={require('../../assets/images/ct_slotSaveIcon.png')}
                style={styles.saveIcon}
              />
            </Pressable>
          ) : (
            <View style={styles.sideBtn} />
          )}
        </View>
      </View>

      <View style={styles.body}>{children}</View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {flex: 1},
  headerWrap: {
    backgroundColor: NAVBAR_COLOR,
  },
  navBar: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: NAVBAR_COLOR,
    paddingHorizontal: 8,
  },
  sideBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    flex: 1,
    fontSize: 17,
    fontWeight: '600',
    color: NAVBAR_TINT,
    textAlign: 'center',
  },
  saveIcon: {width: 22, height: 22},
  body: {flex: 1},
});

export default TabScreenLayout;
