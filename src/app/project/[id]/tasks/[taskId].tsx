import { router, useLocalSearchParams, usePreventRemove } from 'expo-router';
import { Check, ChevronLeft, Ellipsis, Plus, X } from 'lucide-react-native';
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/Avatar';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { DateField } from '@/components/DateField';
import { IconButton } from '@/components/IconButton';
import { ListState } from '@/components/ListState';
import { Segmented } from '@/components/Segmented';
import { TextField } from '@/components/TextField';
import { avatarColor } from '@/features/auth/avatarColor';
import { isNetworkError, loadErrorMessage } from '@/features/errors';
import { useProjectId } from '@/features/projects/projectId';
import { useProject, type Member } from '@/features/projects/useProjects';
import { changedTaskFields, hasUnsavedChanges } from '@/features/tasks/changes';
import { taskErrorKey } from '@/features/tasks/errors';
import type { TaskStatus } from '@/features/tasks/status';
import {
  newSubtaskId,
  useAddSubtask,
  useCreateTask,
  useDeleteSubtask,
  useDeleteTask,
  useTask,
  useToggleSubtask,
  useUpdateTask,
  type Subtask,
  type Task,
} from '@/features/tasks/useTasks';
import {
  cleanTask,
  emptyTaskValues,
  SUBTASK_TITLE_MAX_LENGTH,
  validateSubtaskTitle,
  validateTask,
  type TaskFieldErrors,
  type TaskFormValues,
} from '@/features/tasks/validation';
import { strings } from '@/strings';
import { colors, radius, space, type } from '@/theme';

const statusOptions = [
  { value: 'todo', label: strings.taskStatus.todo, activeColor: colors.primary },
  { value: 'doing', label: strings.taskStatus.doing, activeColor: colors.doing },
  { value: 'done', label: strings.taskStatus.done, activeColor: colors.text },
] as const;

function backToTasks(projectId: string) {
  if (router.canGoBack()) router.back();
  else router.replace({ pathname: '/project/[id]/tasks', params: { id: projectId } });
}

function toFormValues(task: Task): TaskFormValues {
  return {
    title: task.title,
    status: task.status,
    assigneeId: task.assigneeId,
    dueDate: task.dueDate,
    description: task.description ?? '',
  };
}

// The same route creates a task ("new") and shows an existing one.
export default function TaskDetailScreen() {
  const id = useProjectId();
  const { taskId } = useLocalSearchParams<{ taskId: string }>();
  if (!taskId) return null;
  if (taskId === 'new') return <TaskEditor projectId={id} />;
  return <ExistingTask key={taskId} projectId={id} taskId={taskId} />;
}

function ExistingTask({ projectId, taskId }: { projectId: string; taskId: string }) {
  const task = useTask(projectId, taskId);

  if (task.data) return <TaskEditor projectId={projectId} task={task.data} onGone={() => task.refetch()} />;

  let state;
  if (task.isPending) {
    state = <ListState state="loading" />;
  } else if (task.isError) {
    state = (
      <ListState
        state="error"
        title={strings.taskDetail.loadErrorTitle}
        message={loadErrorMessage(task.error)}
        onRetry={() => task.refetch()}
      />
    );
  } else {
    state = (
      <ListState
        state="empty"
        title={strings.taskUnavailable.title}
        message={strings.taskUnavailable.message}
        actionLabel={strings.taskUnavailable.action}
        onAction={() => backToTasks(projectId)}
      />
    );
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <Header title={strings.taskDetail.title} onBack={() => backToTasks(projectId)} />
      <View style={styles.state}>{state}</View>
    </SafeAreaView>
  );
}

type HeaderProps = {
  title: string;
  onBack: () => void;
  onMenu?: () => void;
};

function Header({ title, onBack, onMenu }: HeaderProps) {
  return (
    <View style={styles.header}>
      <IconButton icon={ChevronLeft} accessibilityLabel={strings.common.back} onPress={onBack} />
      <Text style={styles.headerTitle} accessibilityRole="header" numberOfLines={1}>
        {title}
      </Text>
      {onMenu ? <IconButton icon={Ellipsis} accessibilityLabel={strings.taskDetail.menu} onPress={onMenu} /> : null}
    </View>
  );
}

type TaskEditorProps = {
  projectId: string;
  // Missing when creating a task.
  task?: Task;
  // Reloads the task after the server said it is gone, so the screen explains it.
  onGone?: () => void;
};

type Dialog = { kind: 'delete' | 'discard'; open: boolean };

function TaskEditor({ projectId, task, onGone }: TaskEditorProps) {
  const project = useProject(projectId);
  const members = project.data?.members ?? [];
  const create = useCreateTask(projectId);
  const update = useUpdateTask(projectId, task?.id ?? '');
  const remove = useDeleteTask(projectId, task?.id ?? '');
  // Only used when the task exists: a new task has no subtasks yet.
  const draft = useSubtaskDraft(projectId, task?.id ?? '');

  // Read once: a reload of the task never overwrites what the user is typing.
  // `base` is what the form started from, so "Salvează" sends only what changed since then.
  const [base, setBase] = useState<TaskFormValues>(() => (task ? toFormValues(task) : emptyTaskValues));
  const [values, setValues] = useState<TaskFormValues>(base);
  const [errors, setErrors] = useState<TaskFieldErrors>({});
  const [assigneeGone, setAssigneeGone] = useState(false);
  const [sheet, setSheet] = useState<'menu' | 'assignee' | null>(null);
  const [dialog, setDialog] = useState<Dialog>({ kind: 'delete', open: false });
  const [leaving, setLeaving] = useState(false);
  const [addingOnSave, setAddingOnSave] = useState(false);
  const continueLeaving = useRef<() => void>(undefined);

  const saving = create.isPending || update.isPending || addingOnSave;
  const save = task ? update : create;

  const disablePrevention = usePreventRemove(hasUnsavedChanges(base, values, draft.text) && !leaving, ({ repeat }) => {
    continueLeaving.current = repeat;
    setDialog({ kind: 'discard', open: true });
  });

  // After a successful save or delete nothing is left to lose. The prevention is turned off
  // before navigating, because the state update alone arrives too late for this navigation.
  const leave = (navigate: () => void) => {
    setLeaving(true);
    disablePrevention();
    navigate();
  };

  const change = <K extends keyof TaskFormValues>(key: K, value: TaskFormValues[K]) => {
    setValues((current) => ({ ...current, [key]: value }));
    if (key === 'title' || key === 'description') setErrors((current) => ({ ...current, [key]: undefined }));
    if (key === 'assigneeId') setAssigneeGone(false);
    save.reset();
  };

  const onSaveError = (error: unknown) => {
    const key = taskErrorKey(error);
    if (key === 'assigneeNotMember') {
      setAssigneeGone(true);
      project.refetch();
    } else if (key === 'unavailable' && task) {
      onGone?.();
    }
  };

  const submit = async () => {
    if (saving) return;
    const found = validateTask(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    if (!task) {
      create.mutate(cleanTask(values), {
        onSuccess: (newId) =>
          leave(() => router.replace({ pathname: '/project/[id]/tasks/[taskId]', params: { id: projectId, taskId: newId } })),
        onError: onSaveError,
      });
      return;
    }

    // A subtask written but not added yet is added first. If that fails, the screen stays
    // open with the text, and the other fields are not saved either.
    if (draft.text.trim().length > 0) {
      setAddingOnSave(true);
      const added = await draft.add();
      setAddingOnSave(false);
      if (!added) return;
    }

    const changes = changedTaskFields(base, values);
    if (Object.keys(changes).length === 0) {
      leave(() => backToTasks(projectId));
      return;
    }
    update.mutate(changes, {
      onSuccess: () => {
        setBase(values);
        leave(() => backToTasks(projectId));
      },
      onError: onSaveError,
    });
  };

  const openDelete = () => {
    setSheet(null);
    remove.reset();
    setDialog({ kind: 'delete', open: true });
  };

  const cancelDialog = () => {
    // After a failed delete the task may be gone: reloading shows its explanation.
    if (dialog.kind === 'delete' && remove.isError) onGone?.();
    continueLeaving.current = undefined;
    setDialog((current) => ({ ...current, open: false }));
  };

  const confirmDialog = () => {
    if (dialog.kind === 'discard') {
      setLeaving(true);
      setDialog((current) => ({ ...current, open: false }));
      continueLeaving.current?.();
      return;
    }
    remove.mutate(undefined, {
      onSuccess: () => {
        setDialog((current) => ({ ...current, open: false }));
        leave(() => backToTasks(projectId));
      },
    });
  };

  let serverError: string | undefined;
  if (save.isError) {
    const key = taskErrorKey(save.error);
    // A lost assignee is shown under its field.
    if (key === 'unavailable' && !task) serverError = strings.projectErrors.unavailable;
    else if (key !== 'assigneeNotMember') serverError = strings.taskErrors[key];
  }

  const dialogTexts =
    dialog.kind === 'delete'
      ? { title: strings.taskDetail.deleteTitle, message: strings.taskDetail.deleteMessage, confirm: strings.taskDetail.deleteConfirm }
      : { title: strings.taskDetail.discardTitle, message: strings.taskDetail.discardMessage, confirm: strings.taskDetail.discardConfirm };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <KeyboardAvoidingView behavior="padding" style={styles.screen}>
        <Header
          title={task ? strings.taskDetail.title : strings.taskDetail.newTitle}
          onBack={() => backToTasks(projectId)}
          onMenu={task ? () => setSheet('menu') : undefined}
        />

        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.content}>
          <View style={styles.titleField}>
            <TextInput
              accessibilityLabel={strings.taskDetail.titleLabel}
              value={values.title}
              onChangeText={(text) => change('title', text)}
              placeholder={strings.taskDetail.titlePlaceholder}
              placeholderTextColor={colors.muted}
              selectionColor={colors.primary}
              autoCapitalize="sentences"
              multiline
              submitBehavior="blurAndSubmit"
              returnKeyType="done"
              style={styles.titleInput}
            />
            {errors.title ? <Text style={styles.fieldError}>{strings.fieldErrors[errors.title]}</Text> : null}
          </View>

          <Segmented<TaskStatus> options={statusOptions} value={values.status} onChange={(status) => change('status', status)} />

          <AssigneeField
            members={members}
            assigneeId={values.assigneeId}
            error={assigneeGone ? strings.taskErrors.assigneeNotMember : undefined}
            onPress={() => setSheet('assignee')}
          />

          <DateField
            label={strings.taskDetail.dueDate}
            value={values.dueDate}
            onChange={(date) => change('dueDate', date)}
            placeholder={strings.taskDetail.chooseDate}
            clearLabel={strings.taskDetail.clearDate}
          />

          <TextField
            label={strings.taskDetail.description}
            value={values.description}
            onChangeText={(text) => change('description', text)}
            error={errors.description ? strings.fieldErrors[errors.description] : undefined}
            autoCapitalize="sentences"
            multiline
          />

          {task ? <Subtasks projectId={projectId} taskId={task.id} subtasks={task.subtasks} draft={draft} /> : null}
        </ScrollView>

        <View style={styles.footer}>
          {serverError ? (
            <Text style={styles.serverError} accessibilityRole="alert" accessibilityLiveRegion="polite">
              {serverError}
            </Text>
          ) : null}
          <Button label={task ? strings.taskDetail.save : strings.taskDetail.create} loading={saving} onPress={() => void submit()} />
        </View>
      </KeyboardAvoidingView>

      <BottomSheet visible={sheet === 'menu'} onClose={() => setSheet(null)} closeLabel={strings.taskDetail.closeMenu}>
        <Button label={strings.taskDetail.delete} variant="secondary" onPress={openDelete} />
        <Button label={strings.common.cancel} onPress={() => setSheet(null)} />
      </BottomSheet>

      <AssigneeSheet
        visible={sheet === 'assignee'}
        members={members}
        assigneeId={values.assigneeId}
        onChoose={(assigneeId) => {
          change('assigneeId', assigneeId);
          setSheet(null);
        }}
        onClose={() => setSheet(null)}
      />

      <ConfirmDialog
        visible={dialog.open}
        title={dialogTexts.title}
        message={dialogTexts.message}
        confirmLabel={dialogTexts.confirm}
        cancelLabel={dialog.kind === 'discard' ? strings.taskDetail.keepEditing : undefined}
        destructive
        loading={dialog.kind === 'delete' && remove.isPending}
        error={dialog.kind === 'delete' && remove.isError ? strings.taskErrors[taskErrorKey(remove.error)] : undefined}
        onConfirm={confirmDialog}
        onCancel={cancelDialog}
      />
    </SafeAreaView>
  );
}

type AssigneeFieldProps = {
  members: readonly Member[];
  assigneeId: string | null;
  error?: string;
  onPress: () => void;
};

function AssigneeField({ members, assigneeId, error, onPress }: AssigneeFieldProps) {
  const assignee = members.find((member) => member.id === assigneeId);
  const shown = assignee?.name ?? strings.taskDetail.nobody;

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{strings.taskDetail.assignee}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${strings.taskDetail.assignee}: ${shown}`}
        onPress={onPress}
        style={[styles.select, error ? styles.selectError : null]}
      >
        {assignee ? <Avatar name={assignee.name} color={avatarColor(assignee.id)} /> : null}
        <Text style={[type.body, styles.selectText, { color: assignee ? colors.text : colors.muted }]} numberOfLines={1}>
          {shown}
        </Text>
      </Pressable>
      {error ? <Text style={styles.fieldError}>{error}</Text> : null}
    </View>
  );
}

type AssigneeSheetProps = {
  visible: boolean;
  members: readonly Member[];
  assigneeId: string | null;
  onChoose: (assigneeId: string | null) => void;
  onClose: () => void;
};

function AssigneeSheet({ visible, members, assigneeId, onChoose, onClose }: AssigneeSheetProps) {
  return (
    <BottomSheet visible={visible} onClose={onClose} closeLabel={strings.taskDetail.closeMenu}>
      <Text style={styles.sheetTitle} accessibilityRole="header">
        {strings.taskDetail.chooseAssignee}
      </Text>
      <ScrollView style={styles.options} accessibilityRole="radiogroup">
        <AssigneeOption label={strings.taskDetail.nobody} selected={assigneeId === null} onPress={() => onChoose(null)} />
        {members.map((member) => (
          <AssigneeOption
            key={member.id}
            label={member.name}
            selected={assigneeId === member.id}
            onPress={() => onChoose(member.id)}
          >
            <Avatar name={member.name} color={avatarColor(member.id)} />
          </AssigneeOption>
        ))}
      </ScrollView>
      <Button label={strings.common.cancel} variant="secondary" onPress={onClose} />
    </BottomSheet>
  );
}

type AssigneeOptionProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  children?: ReactNode;
};

function AssigneeOption({ label, selected, onPress, children }: AssigneeOptionProps) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.option, pressed && styles.pressed]}
    >
      {children}
      <Text style={[type.item, styles.optionText]} numberOfLines={1}>
        {label}
      </Text>
      {selected ? <Check size={22} strokeWidth={2} color={colors.text} /> : null}
    </Pressable>
  );
}

function subtaskError(action: 'add' | 'toggle' | 'delete', error: unknown): string {
  return strings.subtaskErrors[action][isNetworkError(error) ? 'network' : 'other'];
}

type SubtaskDraft = {
  // What the user wrote in the new subtask field and has not added yet.
  text: string;
  setText: (text: string) => void;
  // A message in the subtasks card, for any subtask change that failed.
  error?: string;
  setError: (error: string | undefined) => void;
  // Adds the written subtask. True when it was added, or when there was nothing to add.
  add: () => Promise<boolean>;
};

// Kept by the editor, because "Salvează" also adds the written subtask and leaving would lose it.
function useSubtaskDraft(projectId: string, taskId: string): SubtaskDraft {
  const mutation = useAddSubtask(projectId, taskId);
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();

  const add = async (): Promise<boolean> => {
    const problem = validateSubtaskTitle(text);
    if (problem === 'required') return true;
    if (problem) {
      setError(strings.fieldErrors[problem]);
      return false;
    }
    const title = text.trim();
    setError(undefined);
    setText('');
    try {
      await mutation.mutateAsync({ title, tempId: newSubtaskId() });
      return true;
    } catch (failure) {
      setError(subtaskError('add', failure));
      // Gives the text back, unless the user already started the next one.
      setText((current) => (current === '' ? title : current));
      return false;
    }
  };

  return { text, setText, error, setError, add };
}

type SubtasksProps = {
  projectId: string;
  taskId: string;
  subtasks: readonly Subtask[];
  draft: SubtaskDraft;
};

// Every change is saved at once; "Salvează" is not needed for subtasks.
function Subtasks({ projectId, taskId, subtasks, draft }: SubtasksProps) {
  const toggle = useToggleSubtask(projectId, taskId);
  const remove = useDeleteSubtask(projectId, taskId);
  const input = useRef<ComponentRef<typeof TextInput>>(null);
  const { text, setText, error, setError } = draft;

  const done = subtasks.filter((subtask) => subtask.done).length;

  // With an empty field the plus only moves the focus there, so the user can start writing.
  const onPlus = () => {
    if (text.trim().length === 0) input.current?.focus();
    else void draft.add();
  };

  const onToggle = (subtask: Subtask) => {
    setError(undefined);
    toggle.mutateAsync({ id: subtask.id, done: !subtask.done }).catch((failure: unknown) => setError(subtaskError('toggle', failure)));
  };

  const onDelete = (subtask: Subtask) => {
    setError(undefined);
    remove.mutateAsync(subtask.id).catch((failure: unknown) => setError(subtaskError('delete', failure)));
  };

  return (
    <View style={styles.subtasks}>
      <View style={styles.subtasksHeader}>
        <Text style={styles.subtasksTitle} accessibilityRole="header">
          {strings.taskDetail.subtasks}
        </Text>
        {subtasks.length > 0 ? (
          <Text style={styles.subtasksCount}>{strings.taskDetail.subtasksProgress(done, subtasks.length)}</Text>
        ) : null}
      </View>

      {subtasks.map((subtask) => (
        <View key={subtask.id} style={[styles.subtask, subtask.pending && styles.pending]}>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityLabel={subtask.title}
            accessibilityState={{ checked: subtask.done, disabled: subtask.pending }}
            disabled={subtask.pending}
            onPress={() => onToggle(subtask)}
            style={styles.subtaskToggle}
          >
            <View style={[styles.check, subtask.done ? styles.checkDone : styles.checkOpen]}>
              {subtask.done ? <Check size={16} strokeWidth={3} color={colors.ink} /> : null}
            </View>
            <Text style={styles.subtaskText}>{subtask.title}</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={strings.taskDetail.deleteSubtask(subtask.title)}
            disabled={subtask.pending}
            onPress={() => onDelete(subtask)}
            style={styles.subtaskDelete}
          >
            <X size={22} strokeWidth={2} color={colors.muted} />
          </Pressable>
        </View>
      ))}

      <View style={styles.subtaskAdd}>
        {/* A Pressable does not take the focus, so the keyboard stays open. */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.taskDetail.addSubtaskButton}
          onPress={onPlus}
          style={({ pressed }) => [styles.subtaskPlus, pressed && styles.pressed]}
        >
          <Plus size={22} strokeWidth={2} color={colors.text} />
        </Pressable>
        <TextInput
          ref={input}
          accessibilityLabel={strings.taskDetail.addSubtask}
          value={text}
          onChangeText={(value) => {
            setText(value);
            setError(undefined);
          }}
          placeholder={strings.taskDetail.addSubtask}
          placeholderTextColor={colors.muted}
          selectionColor={colors.primary}
          maxLength={SUBTASK_TITLE_MAX_LENGTH}
          autoCapitalize="sentences"
          // Keeps the keyboard open, to write the next subtask right away.
          submitBehavior="submit"
          returnKeyType="done"
          onSubmitEditing={() => void draft.add()}
          style={styles.subtaskInput}
        />
      </View>

      {error ? (
        <Text style={styles.serverError} accessibilityRole="alert" accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const TOUCH_SIZE = 48;
const CHECK_SIZE = 26;
const PLUS_INSET = (TOUCH_SIZE - CHECK_SIZE) / 2;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  state: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: space.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    paddingHorizontal: space.xl,
    paddingTop: space.lg,
    paddingBottom: space.sm,
  },
  headerTitle: {
    ...type.header,
    color: colors.text,
    flex: 1,
  },
  content: {
    paddingHorizontal: space.xl,
    paddingTop: space.lg,
    paddingBottom: space.xl,
    gap: space.xl,
  },
  titleField: {
    gap: space.sm,
  },
  titleInput: {
    ...type.screen,
    color: colors.text,
    padding: 0,
  },
  field: {
    gap: space.sm,
  },
  label: {
    ...type.label,
    color: colors.text,
  },
  fieldError: {
    ...type.meta,
    color: colors.error,
  },
  select: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    borderRadius: radius.field,
    backgroundColor: colors.raised,
    borderWidth: 2,
    borderColor: colors.raised,
    paddingHorizontal: space.lg,
  },
  selectError: {
    borderColor: colors.error,
  },
  selectText: {
    flex: 1,
  },
  sheetTitle: {
    ...type.section,
    color: colors.text,
  },
  options: {
    maxHeight: 360,
  },
  option: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  optionText: {
    flex: 1,
    color: colors.text,
  },
  pressed: {
    opacity: 0.8,
  },
  subtasks: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    padding: space.xl,
    gap: space.xs,
  },
  subtasksHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: space.sm,
  },
  subtasksTitle: {
    ...type.section,
    color: colors.text,
  },
  subtasksCount: {
    ...type.label,
    color: colors.text,
  },
  subtask: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pending: {
    opacity: 0.6,
  },
  subtaskToggle: {
    flex: 1,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
  },
  check: {
    width: CHECK_SIZE,
    height: CHECK_SIZE,
    borderRadius: radius.check,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkOpen: {
    borderWidth: 2,
    borderColor: colors.text,
  },
  checkDone: {
    backgroundColor: colors.text,
  },
  subtaskText: {
    ...type.body,
    color: colors.text,
    flex: 1,
  },
  subtaskDelete: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtaskAdd: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    // The text starts where the subtask titles above start.
    gap: space.lg - PLUS_INSET,
  },
  // Centered on the check boxes above, with a 48 x 48 touch target.
  subtaskPlus: {
    width: TOUCH_SIZE,
    height: TOUCH_SIZE,
    marginLeft: -PLUS_INSET,
    borderRadius: radius.field,
    alignItems: 'center',
    justifyContent: 'center',
  },
  subtaskInput: {
    ...type.body,
    color: colors.text,
    flex: 1,
    paddingVertical: space.md,
  },
  footer: {
    paddingHorizontal: space.xl,
    paddingTop: space.md,
    paddingBottom: space.lg,
    gap: space.md,
  },
  serverError: {
    ...type.label,
    color: colors.error,
  },
});
