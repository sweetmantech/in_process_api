import { describe, expect, it } from 'vitest';
import COMMENT_HOLDER_ERROR_MESSAGE from '../commentHolderErrorMessage';
import parseCreateCommentError from '../parseCreateCommentError';

describe('parseCreateCommentError', () => {
  it('maps NotTokenHolderOrAdmin to a 403 user-facing message', () => {
    const result = parseCreateCommentError({
      message: 'User operation failed',
      cause: {
        shortMessage: 'Execution reverted: NotTokenHolderOrAdmin()',
      },
    });

    expect(result).toEqual({
      message: COMMENT_HOLDER_ERROR_MESSAGE,
      status: 403,
    });
  });

  it('maps the preflight holder message to a 403', () => {
    const result = parseCreateCommentError(
      new Error(COMMENT_HOLDER_ERROR_MESSAGE)
    );

    expect(result).toEqual({
      message: COMMENT_HOLDER_ERROR_MESSAGE,
      status: 403,
    });
  });

  it('maps CDP prepare/gas execution reverted to a 403 holder message', () => {
    const result = parseCreateCommentError(
      new Error(
        'failed to prepare calls: failed to estimate gas for user operation: useroperation reverted: execution reverted'
      )
    );

    expect(result).toEqual({
      message: COMMENT_HOLDER_ERROR_MESSAGE,
      status: 403,
    });
  });

  it('does not map bare execution reverted without CDP context', () => {
    const result = parseCreateCommentError(new Error('execution reverted'));

    expect(result).toEqual({
      message: 'execution reverted',
      status: 500,
    });
  });

  it('falls back to a 500 with the original message', () => {
    const result = parseCreateCommentError(new Error('boom'));

    expect(result).toEqual({
      message: 'boom',
      status: 500,
    });
  });
});
