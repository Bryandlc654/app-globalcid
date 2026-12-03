import { Module } from "@nestjs/common";
import { AccessAdminController } from "./access.controller";
import { CompanyRolesAdminController } from "./company-roles.admin.controller";
import { AccessUseCase } from "src/aplication/use-cases/admin/access/access.use-case";
import { PrismaAccessRepository } from "src/infrastructure/persistence/prisma/admin/access/prismaaccess.repository";
import { PrismaCompanyRolesAdminRepository } from "src/infrastructure/persistence/prisma/admin/access/company-roles.admin.repository";

@Module({
    controllers: [AccessAdminController, CompanyRolesAdminController],
    providers: [AccessUseCase, PrismaAccessRepository, PrismaCompanyRolesAdminRepository]
})
export class AdminAccessModule { }
