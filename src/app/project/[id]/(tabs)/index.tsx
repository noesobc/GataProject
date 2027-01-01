import { router, useIsFocused, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ChevronLeft, Ellipsis, Share as ShareIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { AvatarStack } from '@/components/AvatarStack';
import { Button } from '@/components/Button';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { IconButton } from '@/components/IconButton';
import { ListState } from '@/components/ListState';
import { useCurrentUser } from '@/features/auth/session';
import { formatDay } from '@/features/dates';
import { projectErrorKey } from '@/features/projects/errors';
import { useDeleteProject, useLeaveProject, useProject, type Project } from '@/features/projects/useProjects';
import { strings } from '@/strings';
import { colors, projectColors, radius, space, type } from '@/theme';

const backToProjects = () => router.dismissTo('/');

type Confirming = 'leave' | 'delete';

export default function DashboardScreen() {
  const user = useCurrentUser();
  const { id } = useLocalSearchParams<{ id: string }>();
  // Briefly null after signing out, until the route guard closes this screen.
  if (!user || !id) return null;
  return <Dashboard projectId={id} userId={user.id} />;
}

function Dashboard({ projectId, userId }: { projectId: string; userId: string }) {
  const focused = useIsFocused();
  const leave = useLeaveProject(projectId, userId);
  const remove = useDeleteProject(projectId);
  // After leaving or deleting, the cache of the project is gone: do not load it again
  // while the screen closes.
  const closing = leave.isSuccess || remove.isSuccess;
  const project = useProject(projectId, { enabled: !closing });
  // The kind outlives 'open', so the texts do not change while the dialog fades out.
  const [confirm, setConfirm] = useState<{ kind: Confirming; open: boolean }>({ kind: 'leave', open: false });

  if (closing) return <View style={styles.blank} />;

  if (!project.data) {
    let state;
    if (project.isPending) {
      state = <ListState state="loading" />;
    } else if (project.isError) {
      state = (
        <ListState
          state="error"
          title={strings.dashboard.loadErrorTitle}
          message={strings.dashboard.loadErrorMessage}
          onRetry={() => project.refetch()}
        />
      );
    } else {
      state = (
        <ListState
          state="empty"
          title={strings.projectUnavailable.title}
          message={strings.projectUnavailable.message}
          actionLabel={strings.projectUnavailable.action}
          onAction={backToProjects}
        />
      );
    }

    return (
      <SafeAreaView edges={['top']} style={styles.blank}>
        <View style={styles.stateHeader}>
          <IconButton icon={ChevronLeft} accessibilityLabel={strings.common.back} onPress={backToProjects} />
        </View>
        <View style={styles.state}>{state}</View>
      </SafeAreaView>
    );
  }

  const mutation = confirm.kind === 'delete' ? remove : leave;
  const texts =
    confirm.kind === 'delete'
      ? { title: strings.dashboard.deleteTitle, message: strings.dashboard.deleteMessage, confirm: strings.dashboard.deleteConfirm }
      : { title: strings.dashboard.leaveTitle, message: strings.dashboard.leaveMessage, confirm: strings.dashboard.leaveConfirm };

  const openConfirm = (kind: Confirming) => {
    leave.reset();
    remove.reset();
    setConfirm({ kind, open: true });
  };

  const cancelConfirm = () => {
    // After a failure the project may be gone: reloading shows its explanation.
    if (mutation.isError) project.refetch();
    setConfirm((current) => ({ ...current, open: false }));
  };

  return (
    <>
      <ProjectDashboard
        project={project.data}
        isOwner={project.data.ownerId === userId}
        darkStatusBar={focused}
        onLeave={() => openConfirm('leave')}
        onDelete={() => openConfirm('delete')}
      />
      <ConfirmDialog
        visible={confirm.open}
        title={texts.title}
        message={texts.message}
        confirmLabel={texts.confirm}
        destructive
        loading={mutation.isPending}
        error={mutation.isError ? strings.projectErrors[projectErrorKey(mutation.error)] : undefined}
        onConfirm={() => mutation.mutate(undefined, { onSuccess: backToProjects })}
        onCancel={cancelConfirm}
      />
    </>
  );
}

type ProjectDashboardProps = {
  project: Project;
  isOwner: boolean;
  darkStatusBar: boolean;
  onLeave: () => void;
  onDelete: () => void;
};

function ProjectDashboard({ project, isOwner, darkStatusBar, onLeave, onDelete }: ProjectDashboardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const color = projectColors[project.color];

  const share = () => {
    Share.share({ message: strings.dashboard.shareMessage(project.name, project.inviteCode) }).catch(() => undefined);
  };

  // Closes the menu first, so the confirmation dialog is not drawn under it.
  const fromMenu = (action: () => void) => () => {
    setMenuOpen(false);
    action();
  };

  return (
    <View style={[styles.screen, { backgroundColor: color }]}>
      {/* Only while visible: the other tabs keep the light icons. */}
      {darkStatusBar ? <StatusBar style="dark" /> : null}
      <SafeAreaView edges={['top']} style={styles.top}>
        <View style={styles.header}>
          <IconButton icon={ChevronLeft} accessibilityLabel={strings.common.back} onPress={backToProjects} onColor />
          <Text style={styles.name} accessibilityRole="header" numberOfLines={1}>
            {project.name}
          </Text>
          <IconButton
            icon={Ellipsis}
            accessibilityLabel={strings.dashboard.menu}
            onPress={() => setMenuOpen(true)}
            onColor
          />
        </View>
        {project.dueDate ? <Text style={styles.due}>{strings.projects.due(formatDay(project.dueDate))}</Text> : null}
      </SafeAreaView>

      <ScrollView style={styles.sheet} contentContainerStyle={styles.sheetContent}>
        <View style={styles.codeCard}>
          <AvatarStack members={project.members} size={44} />
          <View style={styles.code}>
            <Text style={styles.codeLabel}>{strings.dashboard.inviteCode}</Text>
            <Text style={styles.codeValue} selectable>
              {project.inviteCode}
            </Text>
          </View>
          <IconButton icon={ShareIcon} accessibilityLabel={strings.dashboard.share} onPress={share} onSurface />
        </View>
      </ScrollView>

      <ProjectMenu
        visible={menuOpen}
        isOwner={isOwner}
        onClose={() => setMenuOpen(false)}
        onEdit={fromMenu(() => router.push({ pathname: '/project/[id]/edit', params: { id: project.id } }))}
        onLeave={fromMenu(onLeave)}
        onDelete={fromMenu(onDelete)}
      />
    </View>
  );
}

type ProjectMenuProps = {
  visible: boolean;
  isOwner: boolean;
  onClose: () => void;
  onEdit: () => void;
  onLeave: () => void;
  onDelete: () => void;
};

// Members edit and leave; only the owner deletes, and the owner cannot leave.
function ProjectMenu({ visible, isOwner, onClose, onEdit, onLeave, onDelete }: ProjectMenuProps) {
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.menuRoot}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={strings.dashboard.closeMenu}
          onPress={onClose}
          style={styles.backdrop}
        />
        <View style={[styles.menu, { paddingBottom: insets.bottom + space.xl }]}>
          <Button label={strings.dashboard.edit} variant="secondary" onPress={onEdit} />
          {isOwner ? (
            <Button label={strings.dashboard.delete} variant="secondary" onPress={onDelete} />
          ) : (
            <Button label={strings.dashboard.leave} variant="secondary" onPress={onLeave} />
          )}
          <Button label={strings.common.cancel} onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  blank: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  stateHeader: {
    paddingHorizontal: space.xl,
    paddingTop: space.lg,
  },
  state: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: space.xl,
  },
  top: {
    paddingHorizontal: space.xl,
    paddingTop: space.lg,
    paddingBottom: space.xxl,
    gap: space.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
  },
  name: {
    ...type.header,
    color: colors.ink,
    flex: 1,
  },
  due: {
    ...type.item,
    color: colors.ink,
  },
  sheet: {
    flex: 1,
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
  },
  sheetContent: {
    padding: space.xl,
    paddingTop: space.xxl,
    gap: space.lg,
  },
  codeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.row,
    padding: space.md,
    paddingLeft: space.lg,
  },
  code: {
    flex: 1,
    gap: space.xs,
  },
  codeLabel: {
    ...type.meta,
    color: colors.muted,
  },
  codeValue: {
    ...type.section,
    color: colors.text,
    letterSpacing: 4,
  },
  menuRoot: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: colors.bg,
    opacity: 0.7,
  },
  menu: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    padding: space.xl,
    gap: space.md,
  },
});
