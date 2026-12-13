import React, { useRef, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { COLORS } from '../constants';

const PIN_LENGTH = 6;

interface PinCodeInputProps {
  value: string;
  onChange: (value: string) => void;
  label?: string;
  disabled?: boolean;
  autoFocus?: boolean;
}

export const PinCodeInput: React.FC<PinCodeInputProps> = ({
  value,
  onChange,
  label,
  disabled = false,
  autoFocus = false,
}) => {
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);

  const digits = value.replace(/\D/g, '').slice(0, PIN_LENGTH);

  const handleChangeText = (text: string) => {
    const cleaned = text.replace(/\D/g, '').slice(0, PIN_LENGTH);
    onChange(cleaned);
  };

  const handlePress = () => {
    if (!disabled) {
      inputRef.current?.focus();
    }
  };

  return (
    <View style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}

      <Pressable
        style={styles.boxesRow}
        onPress={handlePress}
        disabled={disabled}
      >
        <TextInput
          ref={inputRef}
          style={styles.hiddenInput}
          value={digits}
          onChangeText={handleChangeText}
          keyboardType="number-pad"
          maxLength={PIN_LENGTH}
          editable={!disabled}
          autoFocus={autoFocus}
          caretHidden
          contextMenuHidden
          textContentType="oneTimeCode"
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />

        {Array.from({ length: PIN_LENGTH }).map((_, index) => {
          const isFilled = index < digits.length;
          const isActive =
            focused &&
            !disabled &&
            (index === digits.length ||
              (digits.length === PIN_LENGTH && index === PIN_LENGTH - 1));

          return (
            <View
              key={index}
              style={[
                styles.box,
                isFilled && styles.boxFilled,
                isActive && styles.boxActive,
                disabled && styles.boxDisabled,
              ]}
            >
              {isFilled ? <View style={styles.dot} /> : null}
            </View>
          );
        })}
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.secondaryText,
    marginBottom: 8,
  },
  boxesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    position: 'relative',
  },
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0,
  },
  box: {
    flex: 1,
    aspectRatio: 1,
    maxWidth: 48,
    maxHeight: 52,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxFilled: {
    borderColor: COLORS.navy,
    backgroundColor: COLORS.white,
  },
  boxActive: {
    borderColor: COLORS.blue,
    backgroundColor: '#EFF6FF',
  },
  boxDisabled: {
    opacity: 0.6,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: COLORS.navy,
  },
});
