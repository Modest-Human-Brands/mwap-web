import type { StandardSchemaV1 } from '@standard-schema/spec'

/**
 * Wraps one of the domain's `…Errors()` validators as a Standard Schema, so notform
 * validates with the same rules and messages the rest of the app (and its tests) use.
 * Error keys are dot paths, such as `bank.ifscCode`.
 */
export function schemaFrom<T>(
  errorsOf: (value: T) => Partial<Record<string, string>>,
): StandardSchemaV1<T, T> {
  return {
    '~standard': {
      version: 1,
      vendor: 'mwap',
      validate(value) {
        const issues = Object.entries(errorsOf(value as T)).flatMap(([path, message]) =>
          message ? [{ message, path: path.split('.') }] : [],
        )
        return issues.length ? { issues } : { value: value as T }
      },
    },
  }
}

/** The first message for each path, keyed like the domain validators' results. */
export function errorsByPath(issues: readonly StandardSchemaV1.Issue[]) {
  const out: Record<string, string> = {}
  for (const issue of issues) {
    const path = (issue.path ?? [])
      .map((part) => String(typeof part === 'object' ? part.key : part))
      .join('.')
    out[path] ??= issue.message
  }
  return out
}