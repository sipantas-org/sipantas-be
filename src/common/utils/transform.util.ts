import { type ClassConstructor, plainToInstance } from 'class-transformer';

/** Mengubah data mentah menjadi response DTO; hanya field `@Expose()` yang dikirim. */
export function toResponseDto<T>(cls: ClassConstructor<T>, data: object): T {
  return plainToInstance(cls, data, { excludeExtraneousValues: true });
}
