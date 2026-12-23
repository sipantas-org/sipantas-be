import 'reflect-metadata';
import { BadRequestException } from '@nestjs/common';
import { DisplayName } from '../decorators/display-name.decorator.js';
import { validationExceptionFactory } from './validation-exception.factory.js';

class DummyDto {
  @DisplayName('Nomor HP')
  phoneNumber!: string;

  email!: string;
}

describe('validationExceptionFactory', () => {
  it('memetakan ValidationError dengan @DisplayName dan tanpa @DisplayName', () => {
    const target = new DummyDto();
    const exception = validationExceptionFactory([
      {
        target,
        property: 'phoneNumber',
        constraints: {
          isNotEmpty: 'phoneNumber should not be empty',
        },
      },
      {
        target,
        property: 'email',
        constraints: {
          isEmail: 'email must be an email',
        },
      },
      {
        target,
        property: 'nested',
      },
    ]);

    expect(exception).toBeInstanceOf(BadRequestException);
    expect(exception.getResponse()).toEqual({
      statusCode: 400,
      success: false,
      message: [
        'Nomor HP should not be empty',
        'email must be an email',
      ],
      errors: [
        {
          field: 'Nomor HP',
          messages: ['Nomor HP should not be empty'],
        },
        {
          field: 'email',
          messages: ['email must be an email'],
        },
        {
          field: 'nested',
          messages: [],
        },
      ],
    });
  });

  it('menangani array kosong dengan aman', () => {
    const exception = validationExceptionFactory();
    expect(exception.getResponse()).toEqual({
      statusCode: 400,
      success: false,
      message: [],
      errors: [],
    });
  });
});
