import { HttpModule } from '@nestjs/axios';
import { Module } from '@nestjs/common';
import { FleetNotificationsUseCase } from 'src/aplication/use-cases/panelbus/notifications/fleet-notifications.use-case';
import { DashboardAdminUseCase } from 'src/aplication/use-cases/admin/dashboard/dashboard.admin.use-case';

import { InfrastructureModule } from 'src/infrastructure/infrastructure.module';
import { PayrollService } from 'src/infrastructure/services/payroll/payroll.service';
import { PresenceModule } from '../websocket/presence/presence.module';




@Module({
  imports: [InfrastructureModule, PresenceModule, HttpModule],
  // PayrollController retirado: permitía enviar lotes de pago sin autenticación.
  // El servicio se conserva para un futuro flujo de "Pagar conductor" protegido.
  controllers: [],
  providers: [
    
    DashboardAdminUseCase,
    PayrollService,
    FleetNotificationsUseCase,
  ],
  exports: [
    
    DashboardAdminUseCase,
    FleetNotificationsUseCase,
  ],
})
export class AuthModule { }
