import {
  Controller,
  Get,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

import { CurrentAdminCompany } from 'src/common/decorators/current-admin-company.decorator';
import { AdmincompanyTenantJwtGuard } from 'src/presentation/rest/common/guards/pabelbus/admin.companytenant.guard';
import { Response } from 'express';
import { OauthMercadoPagoUseCase } from 'src/aplication/use-cases/app/OAuth/oauth.mercado.pago.use-case';



ApiTags('Panel - Bus - PIf')
@ApiBearerAuth()
@Controller('oauht/mercadopago')
export class AuhMercadoPagoController {
  constructor(private readonly oauthmercadopagousecase: OauthMercadoPagoUseCase) { }


  @UseGuards(AdmincompanyTenantJwtGuard)
  @Get('connect')
  async redirectToMP(@CurrentAdminCompany() account: any) {
    const url = await this.oauthmercadopagousecase.getAuthorizationUrl(account.id);

    return { url };
  }


  @Get('callback')
  async callback(
    @Query('code') code: string,
    @Query('state') state: string,
    @Res() res: Response,
  ) {
    try {
      const result = await this.oauthmercadopagousecase.handleCallback(code, state);

      const html = `
        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="UTF-8" />
            <title>Mercado Pago conectado</title>
            <style>body { font-family: sans-serif; padding: 40px; text-align: center; }</style>
        </head>
        <body>
            <h2>${result.connected ? 'Cuenta de Mercado Pago conectada' : 'No se pudo conectar la cuenta'}</h2>
            <p>Ya puedes cerrar esta ventana y volver al panel.</p>
        </body>
        </html>
        `;

      res.type('text/html');
      return res.send(html);

    } catch (error: any) {
      console.error(error);
      return res
        .status(500)
        .json({ message: 'Error al conectar la cuenta de Mercado Pago' });
    }
  }

}