import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';

import { RegisterDto } from 'src/aplication/dtos/app/auth/register.dto';
import { RegisterUseCase } from 'src/aplication/use-cases/app/auth/register.use-case';

/**
 * Registro heredado de conductor.
 *
 * Solo queda el alta de la cuenta de usuario (paso 1, público como cualquier
 * registro). El resto de pasos (perfil, vehículo, documentos, fotos, asientos,
 * rutas) se retiraron: aceptaban IDs en el body sin autenticación. La app usa
 * el flujo autenticado de `register-driver-account-guard`.
 */
@ApiTags('Aplication -  Register - Driver')
@Controller('register-driver')
export class RegisterDriverController {
  constructor(private readonly registerUseCase: RegisterUseCase) {}

  @ApiOperation({ summary: 'Crear cuenta de usuario para el conductor 1step' })
  @ApiBody({ type: RegisterDto })
  @Throttle({ default: { limit: 3, ttl: 60_000 } })
  @Post('create/user')
  async createuser(@Body() data: RegisterDto) {
    return this.registerUseCase.execute(data);
  }
}
