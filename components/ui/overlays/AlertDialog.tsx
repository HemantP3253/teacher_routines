import React from "react";
import { View } from "react-native";
import { StyleSheet } from "react-native-unistyles";
import { Spacer } from "../layout";
import { CustomPressable, CustomText, CustomView } from "../primitives";
import CustomModal from "./CustomModal";

interface AlertDialogProps {
  title: string;
  description?: string;
  okButton?: boolean;
  cancelButton?: boolean;
  visible: boolean;
  setVisible?: React.Dispatch<React.SetStateAction<boolean>>;
  onClose: () => void;
  onConfirm?: () => void;
}

const AlertDialog = ({
  title,
  description,
  okButton = true,
  cancelButton = false,
  visible,
  onClose,
  onConfirm,
}: AlertDialogProps) => {
  const handleOk = () => {
    if (onConfirm) onConfirm();
    return;
  };

  const handleCancel = () => {
    if (onClose) onClose();
  };

  return (
    <CustomModal
      animationType="fade"
      modalVisible={visible}
      setModalVisible={onClose ?? onConfirm}
    >
      <CustomView style={styles.rootContainer}>
        <CustomText style={styles.titleText}>{title}</CustomText>

        <Spacer line={{ type: "accent" }} />

        <CustomText style={styles.descriptionText}>{description}</CustomText>

        <Spacer size={60} />

        <View style={styles.actionButtonsContainer}>
          {cancelButton && (
            <CustomPressable
              noFill
              onPress={handleCancel}
              style={[styles.actionButton, styles.cancelButton]}
            >
              <CustomText>Cancel</CustomText>
            </CustomPressable>
          )}

          {okButton && (
            <CustomPressable
              noFill
              onPress={handleOk}
              style={[styles.actionButton, styles.okButton]}
            >
              <CustomText>OK</CustomText>
            </CustomPressable>
          )}
        </View>
      </CustomView>
    </CustomModal>
  );
};

const styles = StyleSheet.create(({ colors, spacing, radius, typography }) => ({
  rootContainer: {
    alignContent: "center",
    width: "100%",
    borderRadius: radius.xl,
  },
  titleText: {
    ...typography.h3,
    padding: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    flexWrap: "wrap",
  },
  descriptionText: {
    ...typography.body,
    padding: spacing.sm,
    paddingHorizontal: spacing.lg,
    flexWrap: "wrap",
  },
  actionButtonsContainer: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingBottom: 8,
    paddingRight: 8,
  },
  actionButton: {
    width: "20%",
    alignItems: "center",
  },
  cancelButton: {
    borderColor: colors.secondary,
  },
  okButton: {
    borderColor: colors.primary,
  },
}));

export default AlertDialog;
