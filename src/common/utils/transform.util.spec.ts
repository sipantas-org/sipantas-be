import 'reflect-metadata';
import { Expose } from 'class-transformer';
import { toResponseDto } from './transform.util.js';

class SampleResponseDto {
  @Expose()
  id!: number;

  @Expose({ name: 'fullName' })
  name!: string;
}

describe('toResponseDto', () => {
  it('hanya mengekspos properti yang memiliki dekorator @Expose', () => {
    const raw = {
      id: 1,
      fullName: 'Budi',
      password: 'secret',
      extra: 'ignored',
    };

    const dto = toResponseDto(SampleResponseDto, raw);

    expect(dto).toBeInstanceOf(SampleResponseDto);
    expect(dto).toEqual({ id: 1, name: 'Budi' });
    expect(dto).not.toHaveProperty('password');
    expect(dto).not.toHaveProperty('extra');
  });
});
