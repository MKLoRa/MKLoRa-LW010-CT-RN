import React from 'react';
import {
  ActivityIndicator,
  Platform,
  StyleSheet,
  View,
} from 'react-native';
import RootSiblings from 'react-native-root-siblings';
import Spinner, {SpinnerPropTypes} from 'react-native-loading-spinner-overlay';
import {NAVBAR_COLOR} from '../theme/colors';

const indicatorWrap = StyleSheet.create({
  wrap: {
    width: 48,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

const CircleIndicator = ({color}: {color: string}) => (
  <View style={indicatorWrap.wrap}>
    <ActivityIndicator
      size={Platform.OS === 'android' ? 36 : 'large'}
      color={color}
    />
  </View>
);

const defaultConfig: SpinnerPropTypes = {
  visible: true,
  color: NAVBAR_COLOR,
  animation: 'fade',
  overlayColor: 'rgba(255, 255, 255, 0.6)',
  size: 'large',
  textStyle: {
    fontSize: 14,
    color: '#666',
    top: 60,
  },
};

const configProps = (props: SpinnerPropTypes): SpinnerPropTypes => {
  const color = props.color ?? defaultConfig.color ?? NAVBAR_COLOR;
  return {
    ...defaultConfig,
    ...props,
    customIndicator: props.customIndicator ?? <CircleIndicator color={color} />,
  };
};

let instance: RootSiblings | null = null;

const SpinnerContainer: React.FC<SpinnerPropTypes> = props => (
  <Spinner {...props}>{props.children}</Spinner>
);

const Loading = {
  show: (message: string = '', config: SpinnerPropTypes = {}) => {
    const node = (
      <SpinnerContainer textContent={message} {...configProps(config)} />
    );
    if (instance instanceof RootSiblings) {
      instance.update(node);
    } else {
      instance = new RootSiblings(node);
    }
  },
  hidden: () => {
    if (instance instanceof RootSiblings) {
      instance.destroy();
      instance = null;
    }
  },
};

export default Loading;
