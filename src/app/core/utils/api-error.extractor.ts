/**
 * Port of ClinicHub.Services.Utilities.ApiErrorExtractor.
 * Extracts `message`/`Message` and flattened `errors`/`Errors` arrays from backend error payloads.
 */
export function extractApiErrors(body: unknown): string[] {
  const errors: string[] = [];

  try {
    const obj: unknown =
      typeof body === 'string' ? JSON.parse(body) : body;

    if (!obj || typeof obj !== 'object') {
      return errors;
    }

    const record = obj as Record<string, unknown>;
    const rawMessage = record['message'] ?? record['Message'];
    const message = typeof rawMessage === 'string' ? rawMessage : '';

    const errorsToken = record['errors'] ?? record['Errors'];
    if (errorsToken && typeof errorsToken === 'object' && !Array.isArray(errorsToken)) {
      for (const value of Object.values(errorsToken as Record<string, unknown>)) {
        if (Array.isArray(value)) {
          for (const item of value) {
            if (typeof item === 'string' && item.trim()) {
              errors.push(item);
            }
          }
        } else if (typeof value === 'string' && value.trim()) {
          errors.push(value);
        }
      }
    }

    if (message.trim()) {
      errors.unshift(message);
    }
  } catch {
    // Non-JSON payload — return empty list.
  }

  return errors;
}

export function extractApiErrorMessage(body: unknown, fallback: string): string {
  const list = extractApiErrors(body);
  return list.length > 0 ? list.join(' ') : fallback;
}
