import { MenuProps } from "@/types/common";
import { Pressable, PressableProps } from "react-native";
import { useUnistyles } from "react-native-unistyles";
import TagChip from "./DynamicTagSelect/TagChip";

interface SelectedChipsPressableProps<T>
  extends PressableProps, Omit<MenuProps<T>, "getSublabel" | "data" | "title"> {
  selectedItems: T[];
  onRemoveItemPress: (id: string, index: number, item: T) => void;
}

const SelectedChipsPressable = <T,>({
  selectedItems,
  onRemoveItemPress,
  getId,
  getLabel,
  ...props
}: SelectedChipsPressableProps<T>) => {
  const { colors } = useUnistyles().theme;
  return (
    <Pressable
      style={(state) => [
        {
          backgroundColor: "transparent",
          borderWidth: 1,
          borderColor: colors.primary,
          flexDirection: "row",
          padding: 4,
          flexWrap: "wrap",
        },
        typeof props.style === "function" ? props.style(state) : props.style,
      ]}
      {...props}
    >
      {selectedItems.map((item, index) => {
        const id = getId(item);
        const label = getLabel(item);

        return (
          <TagChip
            onRemoveIconPress={() => onRemoveItemPress(id, index, item)}
            removeIconProperties={{ size: 20, fill: colors.primaryContainer }}
            key={`tag-chip-${id}-${index}`}
            label={label}
          />
        );
      })}
    </Pressable>
  );
};

export default SelectedChipsPressable;
