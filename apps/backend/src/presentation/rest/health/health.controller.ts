import { Controller, Get, HttpCode, Logger, Res } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import type { Response } from 'express';
import { ObjectStorageService } from 'src/infrastructure/object-storage/object-storage.service';
import { prisma } from 'src/lib/prisma';

type Check = 'ok' | 'error';

const withTimeout = <T>(promise: Promise<T>, ms: number) =>
  Promise.race([
    promise,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), ms)),
  ]);

/**
 * Salud del servicio para el balanceador y el monitoreo.
 * - GET /health/live: el proceso responde (no toca dependencias).
 * - GET /health: base de datos y almacenamiento; 503 si alguno falla.
 * No devuelve detalles de error (solo ok/error); el detalle va al log.
 */
@ApiTags('System - Health')
@SkipThrottle()
@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(private readonly storage: ObjectStorageService) {}

  @ApiOperation({ summary: 'Liveness: el proceso responde' })
  @Get('live')
  @HttpCode(200)
  live() {
    return { status: 'ok' };
  }

  @ApiOperation({ summary: 'Readiness: base de datos y almacenamiento' })
  @Get()
  async ready(@Res({ passthrough: true }) res: Response) {
    const [database, storage] = await Promise.all([
      this.check('database', () => prisma.$queryRaw`SELECT 1`),
      this.check('storage', () => this.storage.ping()),
    ]);
    const healthy = database === 'ok' && storage === 'ok';
    res.status(healthy ? 200 : 503);
    return { status: healthy ? 'ok' : 'error', checks: { database, storage } };
  }

  private async check(name: string, run: () => Promise<unknown>): Promise<Check> {
    try {
      await withTimeout(run(), 3000);
      return 'ok';
    } catch (error) {
      this.logger.warn(`Health ${name}: ${error instanceof Error ? error.message : error}`);
      return 'error';
    }
  }
}
