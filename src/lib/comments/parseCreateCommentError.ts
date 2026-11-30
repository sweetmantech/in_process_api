import COMMENT_HOLDER_ERROR_MESSAGE from '@/lib/comments/commentHolderErrorMessage';
import hasNotTokenHolderOrAdminError from '@/lib/comments/hasNotTokenHolderOrAdminError';
import isCdpPrepareGasRevert from '@/lib/comments/isCdpPrepareGasRevert';

function parseCreateCommentError(error: unknown): {
  message: string;
  status: number;
} {
  const message =
    (error as Error)?.message ?? 'Failed to create comment';

  if (
    hasNotTokenHolderOrAdminError(error) ||
    message === COMMENT_HOLDER_ERROR_MESSAGE ||
    isCdpPrepareGasRevert(message)
  ) {
    return {
      message: COMMENT_HOLDER_ERROR_MESSAGE,
      status: 403,
    };
  }

  return {
    message,
    status: 500,
  };
}

export default parseCreateCommentError;
