import { MenuProps } from "@/types/common";
import { sortByLabel } from "@/utils/sortUtils";
import { useCallback, useMemo, useState } from "react";
import {
  FlatList,
  ListRenderItem,
  useWindowDimensions,
  View,
} from "react-native";
import { StyleSheet, useUnistyles } from "react-native-unistyles";
import { CustomModal } from "../../overlays";
import { CustomModalProps } from "../../overlays/CustomModal";
import {
  AppLinearGradient,
  CustomPressable,
  CustomText,
} from "../../primitives";
import CustomTextInput from "../CustomTextInput";

interface ModalMenuProps<T> extends MenuProps<T>, CustomModalProps {
  selectedItem?: T | null;
  onItemSelect?: (selectedItem: T | null) => void;
  addSearchBar?: boolean;
  buttonProperties?: {
    cancelable?: boolean;
    clearable?: boolean;
  };
  renderOption?: ListRenderItem<T>;
}

const ModalMenu = <T,>({
  modalVisible,
  setModalVisible,
  data,
  sortType,
  selectedItem,
  onItemSelect,
  title,
  getId,
  getLabel,
  getSublabel,
  buttonProperties = { cancelable: true },
  addSearchBar = false,
  renderOption,
  ...props
}: ModalMenuProps<T>) => {
  const { height, width } = useWindowDimensions();
  const [searchText, setSearchText] = useState<string>("");

  const { theme } = useUnistyles();
  const colors = theme.colors;

  const selectedId = selectedItem ? getId(selectedItem) : null;

  const sortedData = useMemo(
    () => sortByLabel(data, getLabel, sortType),
    [data, getLabel, sortType],
  );

  const filteredResults = useMemo(() => {
    return sortedData.filter((value) =>
      getLabel(value)
        .toString()
        .toLowerCase()
        .includes(searchText.toLowerCase()),
    );
  }, [sortedData, searchText, getLabel]);

  const listHeader = useMemo(
    () =>
      addSearchBar && data.length !== 0 ? (
        <CustomTextInput
          title="Type to Search"
          value={searchText}
          onChangeText={setSearchText}
          blendColor={colors.surfaceElevated}
        />
      ) : null,
    [addSearchBar, data.length, searchText, colors.surfaceElevated],
  );

  const handleSelect = useCallback(
    (item: T) => {
      setModalVisible(false);
      requestAnimationFrame(() => {
        onItemSelect?.(item);
      });
    },
    [onItemSelect, setModalVisible],
  );

  const renderItem = useCallback<ListRenderItem<T>>(
    ({ item }) => {
      const id = getId(item);
      const isSelected = id === selectedId;

      return (
        <CustomPressable
          inline
          onPress={() => handleSelect(item)}
          style={styles.menuItemContainer}
        >
          <AppLinearGradient
            type={"surfaceElevated"}
            style={[isSelected && styles.selectedItem, styles.menuItemGradient]}
            start={{ x: 1, y: 1 }}
            end={{ x: 0, y: 0 }}
          >
            <CustomText type="text" style={styles.menuItemLabel}>
              {getLabel(item)}
            </CustomText>

            {getSublabel && (
              <CustomText type="text">{getSublabel(item)}</CustomText>
            )}
          </AppLinearGradient>
        </CustomPressable>
      );
    },
    [getId, selectedId, handleSelect, getLabel, getSublabel],
  );

  const resolvedRenderItem = useCallback<ListRenderItem<T>>(
    (info) => {
      if (renderOption) {
        return (
          <CustomPressable
            inline
            onPress={() => handleSelect(info.item)}
            style={styles.menuItemContainer}
          >
            <View pointerEvents="none" style={styles.customOptionWrapper}>
              {renderOption(info)}
            </View>
          </CustomPressable>
        );
      }

      return renderItem(info);
    },
    [renderOption, renderItem, handleSelect],
  );

  const listEmpty = useMemo(() => {
    const message =
      filteredResults.length === 0 && addSearchBar && searchText
        ? `No results found for "${searchText}"`
        : "No items available";
    return <CustomText style={styles.emptyListText}>{message}</CustomText>;
  }, [filteredResults.length, searchText, addSearchBar]);

  const listFooter = useMemo(
    () => (
      <View style={styles.footerButtonContainer}>
        {buttonProperties.clearable && selectedItem !== null && (
          <CustomPressable
            noFill
            style={styles.footerButton}
            onPress={() => {
              onItemSelect?.(null);
              setModalVisible(false);
            }}
          >
            <CustomText style={{ fontWeight: "600" }}>Clear</CustomText>
          </CustomPressable>
        )}
        {buttonProperties.cancelable && (
          <CustomPressable
            noFill
            style={[styles.footerButton, styles.cancelButton]}
            onPress={() => setModalVisible(false)}
          >
            <CustomText style={{ fontWeight: "600" }}>Cancel</CustomText>
          </CustomPressable>
        )}
      </View>
    ),
    [
      buttonProperties.cancelable,
      buttonProperties.clearable,
      onItemSelect,
      selectedItem,
      setModalVisible,
    ],
  );

  return (
    <CustomModal
      modalVisible={modalVisible}
      animationType="fade"
      setModalVisible={(isVisible) => {
        if (!isVisible) setModalVisible(false);
      }}
    >
      <AppLinearGradient
        type="background"
        style={[
          styles.rootContainer,
          { maxHeight: height * 0.8, width: width * 0.95 },
        ]}
      >
        <AppLinearGradient type="surface">
          <CustomText type="text" style={styles.titleText}>
            {title}
          </CustomText>
        </AppLinearGradient>
        <FlatList
          data={filteredResults}
          keyExtractor={(item) => getId(item)}
          ListHeaderComponent={listHeader}
          contentContainerStyle={styles.menuList}
          renderItem={resolvedRenderItem}
          ListEmptyComponent={listEmpty}
          ListFooterComponent={listFooter}
        />
      </AppLinearGradient>
    </CustomModal>
  );
};

const styles = StyleSheet.create(({ colors, spacing, radius }) => ({
  rootContainer: {
    borderRadius: radius.xl,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
  },
  selectedItem: { borderWidth: 1, borderColor: colors.primary },
  customOptionWrapper: { width: "100%" },
  menuItemContainer: {
    width: "100%",
    alignItems: "stretch",
    justifyContent: "center",
  },
  menuItemGradient: {
    borderRadius: radius.md,
    padding: spacing.sm,
  },
  menuItemLabel: {
    fontWeight: "600",
    flexWrap: "wrap",
    flexShrink: 1,
  },
  titleText: {
    fontSize: 18,
    padding: spacing.sm,
    fontWeight: "800",
    textAlign: "center",
  },
  menuList: {
    gap: spacing.sm,
    padding: spacing.sm,
  },
  emptyListText: {
    padding: 12,
    fontWeight: "700",
    opacity: 0.9,
  },
  footerButtonContainer: {
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
  },
  cancelButton: { borderColor: colors.border },
  footerButton: {
    flex: 1,
    alignItems: "center",
    maxWidth: "50%",
  },
}));

export default ModalMenu;
