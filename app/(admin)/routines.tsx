import {
  RoutinesFooter,
  RoutinesHeader,
  SubjectCard,
  TeacherSelectionCard,
} from "@/components/features/routines";
import {
  AlertDialog,
  AppLinearGradient,
  CustomText,
  ModalMenu,
} from "@/components/ui";
import useRoutinesData from "@/hooks/useRoutinesData";
import { LocalProfilesData } from "@/types/localDbTypes";
import { RoutineListItem } from "@/types/routines";
import { memo, useCallback, useMemo } from "react";
import { FlatList, ListRenderItem, StatusBar, View } from "react-native";
import { StyleSheet } from "react-native-unistyles";

const LIST_PROPS = {
  windowSize: 5,
  removeClippedSubviews: true,
  initialNumToRender: 10,
  maxToRenderPerBatch: 5,
} as const;

const BUTTON_PROPERTIES = { clearable: true, cancelable: true } as const;

const EmptyRoutineComponent = memo(function EmptyRoutineComponent() {
  return (
    <CustomText style={styles.emptyRoutineText} type="text">
      Please select program details.
    </CustomText>
  );
});

const Routines = () => {
  const {
    slotByIndexMap,
    handleTeacherAssignment,
    activeModalState,
    activeSubjectsInfo,
    routineListItems,
    closeModal,
    approvedProfiles,
    onTeacherSelect,
    selectedTeacherId,
    getTeacherInfo,
  } = useRoutinesData();

  const modalListProps = useMemo(
    () => ({ ...LIST_PROPS, extraData: selectedTeacherId }),
    [selectedTeacherId],
  );

  // TODO: Change this to render using the actual subject index and display an error if the user tries to set user to a subject which isn't in the max subjects range. This is to be done when actually using draggable flatlist.
  const renderSubjectCardRow = useCallback(
    ({ item, index }: { item: RoutineListItem; index: number }) => {
      if (item.type === "required") {
        const teacherInfo = getTeacherInfo(item.subject.id);
        const durationInfo = teacherInfo && slotByIndexMap.get(index);

        return (
          <SubjectCard
            key={item.id}
            subject={item.subject}
            durationInfo={durationInfo}
            teacherInfo={teacherInfo}
            onAssignmentIconPress={handleTeacherAssignment}
          />
        );
      }

      return (
        <View style={styles.electiveSubjectsContainer}>
          <CustomText style={styles.electiveTitle} type="text">
            {item.title}
          </CustomText>
          <View style={styles.electiveSubjects}>
            {item.subjects.map(({ subject }) => {
              const teacherInfo = getTeacherInfo(subject.id);
              const durationInfo = teacherInfo && slotByIndexMap.get(index);

              return (
                <SubjectCard
                  key={subject.id}
                  subject={subject}
                  durationInfo={durationInfo}
                  teacherInfo={teacherInfo}
                  onAssignmentIconPress={handleTeacherAssignment}
                />
              );
            })}
          </View>
        </View>
      );
    },
    [handleTeacherAssignment, slotByIndexMap, getTeacherInfo],
  );

  const renderUserOption = useCallback<ListRenderItem<LocalProfilesData>>(
    ({ item }) => (
      <TeacherSelectionCard
        profile={item}
        selected={selectedTeacherId === item.id}
      />
    ),
    [selectedTeacherId],
  );

  return (
    <AppLinearGradient style={StyleSheet.absoluteFillObject}>
      <FlatList
        data={routineListItems}
        extraData={activeSubjectsInfo}
        style={styles.subjectList}
        keyExtractor={(item) => `${item.type}-${item.id}`}
        contentContainerStyle={styles.listContainer}
        ListHeaderComponent={RoutinesHeader}
        renderItem={renderSubjectCardRow}
        ListEmptyComponent={EmptyRoutineComponent}
        ListFooterComponent={RoutinesFooter}
        ListFooterComponentStyle={styles.listFooter}
      />
      <AlertDialog
        visible={activeModalState.type === "error"}
        setVisible={(visible) => {
          if (!visible) closeModal();
        }}
        title={
          activeModalState.type === "error" ? activeModalState.error.title : ""
        }
        description={
          activeModalState.type === "error"
            ? activeModalState.error.description
            : ""
        }
        onClose={closeModal}
        onConfirm={closeModal}
      />
      <ModalMenu
        title="Assign Teacher"
        data={approvedProfiles}
        modalVisible={activeModalState.type === "assign"}
        setModalVisible={(visible) => {
          if (!visible) closeModal();
        }}
        listProps={modalListProps}
        buttonProperties={BUTTON_PROPERTIES}
        getId={(profile) => profile.id}
        getLabel={(profile) => profile.fullName}
        renderOption={renderUserOption}
        onItemSelect={onTeacherSelect}
      />
    </AppLinearGradient>
  );
};

const styles = StyleSheet.create(({ colors, spacing, radius }) => ({
  emptyRoutineText: {
    fontWeight: "600",
    fontSize: 16,
    padding: spacing.xs,
    marginHorizontal: spacing.sm,
  },
  electiveSubjectsContainer: {
    paddingVertical: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.lg,
    borderColor: colors.border,
  },
  electiveTitle: {
    fontWeight: "600",
    fontSize: 16,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.xs,
  },
  electiveSubjects: { paddingLeft: spacing.lg, gap: spacing.sm },
  listContainer: { gap: spacing.sm, padding: spacing.sm },
  subjectList: {
    flex: 1,
    backgroundColor: "transparent",
    paddingTop: StatusBar.currentHeight,
  },
  listFooter: { marginBottom: 128 },
}));

export default Routines;
