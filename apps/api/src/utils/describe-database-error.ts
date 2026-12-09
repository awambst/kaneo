/**
 * Loggable details of a failed query. Database errors repeat the query
 * parameters, which can hold identity provider claims, so only the error
 * class and SQLSTATE code are kept.
 */
export function describeDatabaseError(error: unknown) {
  const cause = (error as { cause?: unknown } | null)?.cause ?? error;
  const code = (cause as { code?: unknown } | null)?.code;
  return {
    error: error instanceof Error ? error.name : typeof error,
    code: typeof code === "string" ? code : undefined,
  };
}
