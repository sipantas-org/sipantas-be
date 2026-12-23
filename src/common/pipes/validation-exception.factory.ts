import { BadRequestException } from '@nestjs/common';
import type { ValidationError } from 'class-validator';
import { DISPLAY_NAME_KEY } from '../decorators/display-name.decorator.js';

/**
 * Mengubah error class-validator menjadi BadRequestException.
 * Nama field memakai `@DisplayName` di DTO kalau ada.
 */
export function validationExceptionFactory(
  validationErrors: ValidationError[] = [],
): BadRequestException {
  const detailedErrors = validationErrors.map((error) => {
    const customDisplayName =
      error.target &&
      Reflect.getMetadata(DISPLAY_NAME_KEY, error.target, error.property);
    const fieldName = customDisplayName || error.property;
    const messages = error.constraints
      ? Object.values(error.constraints).map((msg) =>
          msg.replace(error.property, fieldName),
        )
      : [];
    return {
      field: fieldName,
      messages,
    };
  });

  return new BadRequestException({
    statusCode: 400,
    success: false,
    message: detailedErrors.flatMap((e) => e.messages),
    errors: detailedErrors,
  });
}
