import type { AppointmentAcceptResponseDto } from '../models/doctor.models';

/**
 * Port of ClinicHub.Services.Utilities.AcceptResponseParser.
 * Handles both the new payment envelope object and legacy `data: true` / `null` responses.
 */
export function parseAcceptResponse(body: unknown): AppointmentAcceptResponseDto {
  try {
    const obj: unknown = typeof body === 'string' ? JSON.parse(body) : body;
    if (!obj || typeof obj !== 'object') {
      return {};
    }

    const record = obj as Record<string, unknown>;
    const dataToken = record['data'] ?? record['Data'];

    if (dataToken === null || dataToken === undefined || typeof dataToken === 'boolean') {
      return {};
    }

    if (typeof dataToken === 'object') {
      return dataToken as AppointmentAcceptResponseDto;
    }

    return {};
  } catch {
    return {};
  }
}
