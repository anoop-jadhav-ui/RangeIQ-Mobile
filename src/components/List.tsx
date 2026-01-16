import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  Modal,
  FlatList,
  Pressable,
  Platform,
} from "react-native";
import Slider from "@react-native-community/slider";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing, borderRadius } from "../theme";

interface ListGroupProps {
  header?: string;
  footer?: string;
  children: React.ReactNode;
}

export function ListGroup({ header, footer, children }: ListGroupProps) {
  return (
    <View style={styles.group}>
      {header && <Text style={styles.header}>{header}</Text>}
      <View style={styles.content}>{children}</View>
      {footer && <Text style={styles.footer}>{footer}</Text>}
    </View>
  );
}

interface ListItemProps {
  label: string;
  value?: string;
  icon?: React.ReactNode;
  showChevron?: boolean;
  onPress?: () => void;
}

export function ListItem({
  label,
  value,
  icon,
  showChevron = false,
  onPress,
}: ListItemProps) {
  const content = (
    <View style={styles.item}>
      {icon && <View style={styles.iconContainer}>{icon}</View>}
      <Text style={styles.label}>{label}</Text>
      <View style={styles.rightContent}>
        {value && <Text style={styles.value}>{value}</Text>}
        {showChevron && (
          <Ionicons name="chevron-forward" size={20} color={colors.gray3} />
        )}
      </View>
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.6}>
        {content}
      </TouchableOpacity>
    );
  }

  return content;
}

interface PickerOption {
  key: string;
  label: string;
}

interface ListPickerProps {
  label: string;
  value: string;
  options: PickerOption[];
  onValueChange: (key: string) => void;
  icon?: React.ReactNode;
}

export function ListPicker({
  label,
  value,
  options,
  onValueChange,
  icon,
}: ListPickerProps) {
  const [visible, setVisible] = useState(false);
  const insets = useSafeAreaInsets();
  const selectedOption = options.find((o) => o.key === value);

  const handleSelect = useCallback((key: string) => {
    onValueChange(key);
    setVisible(false);
  }, [onValueChange]);

  const renderItem = useCallback(({ item }: { item: PickerOption }) => (
    <TouchableOpacity
      style={styles.sheetItem}
      onPress={() => handleSelect(item.key)}
      activeOpacity={0.6}
    >
      <Text style={[
        styles.sheetItemText,
        item.key === value && styles.sheetItemTextSelected
      ]}>
        {item.label}
      </Text>
      {item.key === value && (
        <Ionicons name="checkmark" size={22} color={colors.blue} />
      )}
    </TouchableOpacity>
  ), [value, handleSelect]);

  return (
    <>
      <TouchableOpacity
        style={styles.item}
        onPress={() => setVisible(true)}
        activeOpacity={0.6}
      >
        {icon && <View style={styles.iconContainer}>{icon}</View>}
        <Text style={styles.label}>{label}</Text>
        <View style={styles.rightContent}>
          <Text style={styles.value}>{selectedOption?.label || value}</Text>
          <Ionicons name="chevron-forward" size={20} color={colors.gray3} />
        </View>
      </TouchableOpacity>

      <Modal
        visible={visible}
        transparent
        animationType="slide"
        onRequestClose={() => setVisible(false)}
      >
        <Pressable
          style={styles.sheetOverlay}
          onPress={() => setVisible(false)}
        >
          <Pressable
            style={[styles.sheetContainer, { paddingBottom: insets.bottom + spacing.md }]}
            onPress={(e) => e.stopPropagation()}
          >
            {Platform.OS === "ios" && (
              <BlurView intensity={100} tint="light" style={StyleSheet.absoluteFill} />
            )}
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{label}</Text>
              <TouchableOpacity onPress={() => setVisible(false)}>
                <View style={styles.sheetCloseButton}>
                  <Ionicons name="close" size={20} color={colors.gray1} />
                </View>
              </TouchableOpacity>
            </View>
            <FlatList
              data={options}
              keyExtractor={(item) => item.key}
              renderItem={renderItem}
              style={styles.sheetList}
              showsVerticalScrollIndicator={false}
              ItemSeparatorComponent={() => <View style={styles.sheetSeparator} />}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </>
  );
}

interface ListToggleProps {
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
  icon?: React.ReactNode;
}

export function ListToggle({
  label,
  value,
  onValueChange,
  icon,
}: ListToggleProps) {
  return (
    <View style={styles.item}>
      {icon && <View style={styles.iconContainer}>{icon}</View>}
      <Text style={styles.label}>{label}</Text>
      <Switch
        value={value}
        onValueChange={onValueChange}
        trackColor={{ false: colors.gray4, true: colors.green }}
        thumbColor="#FFFFFF"
      />
    </View>
  );
}

interface ListSliderProps {
  label: string;
  value: number;
  minimumValue: number;
  maximumValue: number;
  step?: number;
  unit?: string;
  onValueChange: (value: number) => void;
  icon?: React.ReactNode;
}

export function ListSlider({
  label,
  value,
  minimumValue,
  maximumValue,
  step = 1,
  unit = "",
  onValueChange,
  icon,
}: ListSliderProps) {
  return (
    <View style={styles.sliderItem}>
      <View style={styles.sliderHeader}>
        {icon && <View style={styles.iconContainer}>{icon}</View>}
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.sliderValue}>{value}{unit}</Text>
      </View>
      <Slider
        style={styles.slider}
        minimumValue={minimumValue}
        maximumValue={maximumValue}
        step={step}
        value={value}
        onValueChange={onValueChange}
        minimumTrackTintColor={colors.blue}
        maximumTrackTintColor={colors.gray4}
        thumbTintColor={colors.blue}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    marginBottom: spacing.lg,
  },
  header: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.gray1,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
    marginLeft: spacing.sm,
  },
  content: {
    backgroundColor: colors.backgroundSecondary,
    borderRadius: borderRadius.lg,
    overflow: "hidden",
  },
  footer: {
    fontSize: 12,
    color: colors.gray1,
    marginTop: spacing.sm,
    marginLeft: spacing.sm,
  },
  item: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
    minHeight: 52,
  },
  iconContainer: {
    width: 32,
    alignItems: "center",
    marginRight: spacing.md,
  },
  label: {
    flex: 1,
    fontSize: 16,
    color: colors.textPrimary,
  },
  rightContent: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  value: {
    fontSize: 16,
    color: colors.gray1,
  },
  // Slider styles
  sliderItem: {
    paddingVertical: 12,
    paddingHorizontal: spacing.lg,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
  sliderHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: spacing.sm,
  },
  sliderValue: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.blue,
  },
  slider: {
    width: "100%",
    height: 40,
  },
  // Bottom Sheet Styles
  sheetOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "flex-end",
  },
  sheetContainer: {
    backgroundColor: Platform.OS === "ios" ? "rgba(255,255,255,0.95)" : colors.backgroundSecondary,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: "70%",
    overflow: "hidden",
  },
  sheetHandle: {
    width: 36,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.gray3,
    alignSelf: "center",
    marginTop: spacing.sm,
    marginBottom: spacing.sm,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.separator,
  },
  sheetTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: colors.textPrimary,
  },
  sheetCloseButton: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.gray5,
    alignItems: "center",
    justifyContent: "center",
  },
  sheetList: {
    paddingHorizontal: spacing.lg,
  },
  sheetItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 16,
  },
  sheetItemText: {
    fontSize: 17,
    color: colors.textPrimary,
  },
  sheetItemTextSelected: {
    color: colors.blue,
    fontWeight: "500",
  },
  sheetSeparator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.separator,
  },
});
