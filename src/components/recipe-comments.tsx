import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  ActivityIndicator,
  Button,
  Card,
  HelperText,
  IconButton,
  Text,
  TextInput,
  Tooltip,
  useTheme,
} from 'react-native-paper';

import { ConfirmDialog } from '@/components/dialogs';
import { useLimits } from '@/hooks/use-admin-settings';
import {
  useAddComment,
  useComments,
  useDeleteComment,
  useVoteComment,
  type RecipeComment,
} from '@/hooks/use-comments';
import { useIsReadOnly } from '@/hooks/use-cookbooks';
import { useI18n } from '@/i18n/i18n';
import { useAuth } from '@/lib/auth';
import { age } from '@/lib/format';

/** The comments under a recipe, each with its replies. The cookbook's owner may delete anybody's. */
export function RecipeComments({ recipeId, isOwner }: { recipeId: string; isOwner: boolean }) {
  const { t, language } = useI18n();
  const { session } = useAuth();
  const theme = useTheme();
  const readOnly = useIsReadOnly();
  const comments = useComments(recipeId);
  const remove = useDeleteComment(recipeId);
  const vote = useVoteComment(recipeId);
  const maxLength = useLimits(!readOnly).data?.find((limit) => limit.key === 'comment_len')?.value;
  const [replyingTo, setReplyingTo] = useState<RecipeComment | null>(null);
  const [deleting, setDeleting] = useState<RecipeComment | null>(null);
  // The comments' ages move on while the page stays open.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const all = comments.data ?? [];
  const threads = all.filter((comment) => !comment.parent_id);
  const repliesTo = (id: string) => all.filter((comment) => comment.parent_id === id);

  const closeDelete = () => {
    remove.reset();
    setDeleting(null);
  };

  const renderComment = (comment: RecipeComment) => {
    const own = comment.user_id === session?.user.id;
    const canVote = !readOnly && !own;
    const { unit, count } = age(comment.created_at, now);
    const createdAt = new Date(comment.created_at).toLocaleString(language);
    return (
      <View style={styles.comment}>
        <View style={styles.head}>
          <View style={styles.who}>
            <Text variant="labelLarge" style={styles.author}>
              {comment.author}
            </Text>
            {/* The exact time: on mouse-over, or by holding a finger on it. */}
            <Tooltip title={createdAt} leaveTouchDelay={0}>
              <Text variant="bodySmall" accessibilityLabel={createdAt}>
                {t(`age.${unit}`, { count })}
              </Text>
            </Tooltip>
          </View>
          {!readOnly && (isOwner || own) && (
            <IconButton
              icon="delete-outline"
              size={20}
              style={styles.noMargin}
              accessibilityLabel={t('common.delete')}
              onPress={() => setDeleting(comment)}
            />
          )}
        </View>
        <Text variant="bodyLarge">{comment.body}</Text>
        <View style={styles.actions}>
          {canVote ? (
            <Button
              compact
              icon={comment.voted ? 'thumb-up' : 'thumb-up-outline'}
              mode={comment.voted ? 'contained-tonal' : 'text'}
              accessibilityLabel={`${t(comment.voted ? 'comment.unvote' : 'comment.vote')} (${comment.votes})`}
              disabled={vote.isPending}
              onPress={() => vote.mutate({ id: comment.id, vote: !comment.voted })}>
              {t('comment.vote')}
              {comment.votes > 0 ? ` · ${comment.votes}` : ''}
            </Button>
          ) : (
            // One's own comment (or a read-only account): the count only.
            comment.votes > 0 && (
              <Text variant="bodySmall">{t('comment.votes', { count: comment.votes })}</Text>
            )
          )}
          {!readOnly && (
            <Button compact icon="reply" onPress={() => setReplyingTo(comment)}>
              {t('comment.reply')}
            </Button>
          )}
        </View>
      </View>
    );
  };

  return (
    <Card mode="outlined">
      <Card.Title title={t('comment.title')} titleVariant="titleMedium" />
      <Card.Content style={styles.content}>
        {comments.isPending && <ActivityIndicator />}
        {comments.error && <HelperText type="error">{t('common.error')}</HelperText>}
        {comments.data?.length === 0 && <Text variant="bodyMedium">{t('comment.none')}</Text>}
        {vote.isError && <HelperText type="error">{t('common.error')}</HelperText>}

        {threads.map((thread) => {
          const replies = repliesTo(thread.id);
          // A reply to a reply goes under the same comment.
          const replying = replyingTo && (replyingTo.parent_id ?? replyingTo.id) === thread.id;
          return (
            <View key={thread.id} style={[styles.thread, { backgroundColor: theme.colors.surfaceVariant }]}>
              {renderComment(thread)}
              {(replies.length > 0 || replying) && (
                <View style={[styles.replies, { borderLeftColor: theme.colors.outline }]}>
                  {replies.map((reply) => (
                    <View key={reply.id}>{renderComment(reply)}</View>
                  ))}
                  {replying && (
                    <CommentForm
                      key={replyingTo.id}
                      recipeId={recipeId}
                      parentId={thread.id}
                      placeholder={t('comment.reply_placeholder', { name: replyingTo.author })}
                      maxLength={maxLength}
                      onSent={() => setReplyingTo(null)}
                      onCancel={() => setReplyingTo(null)}
                    />
                  )}
                </View>
              )}
            </View>
          );
        })}

        {!readOnly && (
          <CommentForm recipeId={recipeId} placeholder={t('comment.placeholder')} maxLength={maxLength} />
        )}
      </Card.Content>

      <ConfirmDialog
        visible={deleting != null}
        title={t('comment.delete_title')}
        message={t(
          deleting && repliesTo(deleting.id).length > 0 ? 'comment.delete_with_replies' : 'comment.delete_confirm',
        )}
        confirmLabel={t('common.delete')}
        destructive
        busy={remove.isPending}
        error={remove.isError ? t('common.error') : null}
        onConfirm={async () => {
          try {
            await remove.mutateAsync(deleting!.id);
            setDeleting(null);
          } catch {
            // The dialog shows the error.
          }
        }}
        onDismiss={closeDelete}
      />
    </Card>
  );
}

type FormProps = {
  recipeId: string;
  /** Set for a reply. */
  parentId?: string;
  placeholder: string;
  maxLength?: number;
  onSent?: () => void;
  onCancel?: () => void;
};

function CommentForm({ recipeId, parentId, placeholder, maxLength, onSent, onCancel }: FormProps) {
  const { t } = useI18n();
  const add = useAddComment(recipeId);
  const [body, setBody] = useState('');

  const send = async () => {
    try {
      await add.mutateAsync({ body: body.trim(), parentId });
      setBody('');
      onSent?.();
    } catch {
      // Shown under the field; the text stays for another try.
    }
  };

  return (
    <View style={styles.form}>
      <TextInput
        mode="outlined"
        placeholder={placeholder}
        accessibilityLabel={placeholder}
        value={body}
        onChangeText={setBody}
        autoFocus={!!parentId}
        multiline
        maxLength={maxLength}
      />
      {add.isError && <HelperText type="error">{t('common.error')}</HelperText>}
      <View style={styles.formActions}>
        {onCancel && (
          <Button onPress={onCancel} disabled={add.isPending}>
            {t('common.cancel')}
          </Button>
        )}
        <Button
          mode="contained"
          icon="send"
          onPress={send}
          loading={add.isPending}
          disabled={add.isPending || !body.trim()}>
          {t('comment.send')}
        </Button>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  // Card.Content only pads its bottom when it is the card's last child; here the dialog follows it.
  content: { gap: 12, paddingBottom: 16 },
  thread: { borderRadius: 12, padding: 12, gap: 8 },
  replies: { borderLeftWidth: 2, paddingLeft: 12, marginLeft: 4, gap: 12 },
  comment: { gap: 4 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  author: { flexShrink: 1 },
  noMargin: { margin: 0 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  form: { gap: 8 },
  formActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 8 },
});
