import React, {useEffect, useRef, useState} from 'react';
import {StyleSheet, Text, TextInput, View} from 'react-native';
import {useKeyboardScrollOnFocus} from '../KeyboardFormScrollView';
import {
  filterDecimalInput,
  filterHexInput,
} from '../../utils/filterByListModel';

export const borderedInputStyle = {
  borderWidth: 1,
  borderColor: '#ccc',
  borderRadius: 6,
  backgroundColor: '#fff',
} as const;

interface Props {
  label: string;
  value: string;
  placeholder?: string;
  unit?: string;
  maxLength?: number;
  onChangeText: (t: string) => void;
  /** 返回 false 时取消聚焦（对齐 iOS cellCanSelected 先收起删除） */
  onFocus?: () => void | boolean;
  editable?: boolean;
  keyboardType?: 'default' | 'number-pad' | 'ascii-capable';
  autoCapitalize?: 'none' | 'characters';
  inputFilter?: 'none' | 'hex' | 'decimal';
}

function applyInputFilter(
  raw: string,
  inputFilter: Props['inputFilter'],
  maxLength?: number,
): string {
  if (inputFilter === 'hex') {
    const v = filterHexInput(raw);
    return maxLength !== undefined ? v.slice(0, maxLength) : v;
  }
  if (inputFilter === 'decimal') {
    return filterDecimalInput(raw, maxLength);
  }
  if (maxLength !== undefined) {
    return raw.slice(0, maxLength);
  }
  return raw;
}

const TextFieldCell: React.FC<Props> = ({
  label,
  value,
  placeholder,
  unit,
  maxLength,
  onChangeText,
  onFocus,
  editable = true,
  keyboardType = 'number-pad',
  autoCapitalize = 'none',
  inputFilter = 'none',
}) => {
  const scrollOnFocus = useKeyboardScrollOnFocus();
  const inputRef = useRef<TextInput>(null);
  const focusedRef = useRef(false);
  const [text, setText] = useState(value);

  useEffect(() => {
    if (!focusedRef.current) {
      setText(value);
    }
  }, [value]);

  const handleChange = (raw: string) => {
    const next = applyInputFilter(raw, inputFilter, maxLength);
    setText(next);
    onChangeText(next);
  };

  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputWrap}>
        <TextInput
          ref={inputRef}
          style={styles.input}
          value={text}
          onChangeText={handleChange}
          onFocus={() => {
            if (onFocus?.() === false) {
              inputRef.current?.blur();
              return;
            }
            focusedRef.current = true;
            scrollOnFocus?.();
          }}
          onBlur={() => {
            focusedRef.current = false;
            setText(value);
          }}
          placeholder={placeholder}
          placeholderTextColor="#ccc"
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoCorrect={false}
          maxLength={inputFilter === 'none' ? maxLength : undefined}
          editable={editable}
          clearButtonMode="while-editing"
        />
        {unit ? <Text style={styles.unit}>{unit}</Text> : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 6,
    backgroundColor: '#fff',
  },
  label: {fontSize: 15, color: '#333', flexShrink: 1, marginRight: 8},
  inputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    maxWidth: '58%',
  },
  input: {
    flex: 1,
    minWidth: 120,
    minHeight: 36,
    fontSize: 15,
    color: '#333',
    textAlign: 'left',
    paddingHorizontal: 10,
    paddingVertical: 8,
    ...borderedInputStyle,
  },
  unit: {fontSize: 14, color: '#999', marginLeft: 6},
});

export default TextFieldCell;
