type ErrorRecord = Record<string, unknown>;

const asRecord = (value: unknown): ErrorRecord | null =>
  value !== null && typeof value === "object" ? value as ErrorRecord : null;

const asText = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim() : undefined;

export class RepositoryError extends Error {
  readonly source: string;
  readonly code?: string;
  readonly details?: string;
  readonly hint?: string;
  readonly originalError: unknown;

  constructor({ source, message, code, details, hint, originalError }: {
    source: string;
    message: string;
    code?: string;
    details?: string;
    hint?: string;
    originalError: unknown;
  }) {
    super(message);
    this.name = "RepositoryError";
    this.source = source;
    this.code = code;
    this.details = details;
    this.hint = hint;
    this.originalError = originalError;
  }
}

export function normalizeRepositoryError(error: unknown, source: string, fallbackMessage?: string): RepositoryError {
  if (error instanceof RepositoryError) return error;

  const record = asRecord(error);
  const message = error instanceof Error
    ? asText(error.message)
    : asText(record?.message) ?? asText(record?.error_description) ?? asText(error);

  return new RepositoryError({
    source,
    message: message ?? fallbackMessage ?? `Não foi possível concluir a operação em ${source}.`,
    code: asText(record?.code) ?? asText(record?.status),
    details: asText(record?.details),
    hint: asText(record?.hint),
    originalError: error,
  });
}

export function repositoryErrorDiagnostic(error: unknown, source: string) {
  const normalized = normalizeRepositoryError(error, source);
  return {
    source: normalized.source,
    code: normalized.code,
    message: normalized.message,
    details: normalized.details,
    hint: normalized.hint,
  };
}

export function repositoryErrorRecoveryGuidance(error: unknown, source: string) {
  const normalized = normalizeRepositoryError(error, source);
  if (normalized.code === "PGRST200") {
    return "A estrutura de dados está sendo atualizada. Tente novamente em alguns instantes; se o problema continuar, informe a referência técnica ao suporte.";
  }
  if (normalized.code === "CRM_ACCESS_UNASSIGNED") {
    return "Seu usuário existe, mas ainda precisa ser configurado por um administrador antes do primeiro acesso.";
  }
  if (normalized.code === "CRM_ACCESS_INACTIVE") {
    return "O acesso deste usuário foi desativado. Procure um administrador caso precise reativá-lo.";
  }
  return "Verifique a conexão e tente novamente. Se o problema continuar, informe a referência técnica ao suporte.";
}

export async function runRepositoryOperation<T>(source: string, operation: () => Promise<T>): Promise<T> {
  try {
    return await operation();
  } catch (error) {
    throw normalizeRepositoryError(error, source);
  }
}
