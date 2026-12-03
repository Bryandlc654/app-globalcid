import {
    BadRequestException,
    HttpException,
    HttpStatus,
    Injectable
} from '@nestjs/common';

import { CreateProvisorDto } from 'src/aplication/dtos/panelbus/facturador-provisor/facturadorprovisor.dto';
import { VoucherDto } from 'src/aplication/dtos/panelbus/facturador-provisor/voucher.dto';
import { prisma } from 'src/lib/prisma';
// implements FacturadorprovisorRepository

@Injectable()
export class PrismaFacturadorprovisorRepository {


    async domain(account: any, data: CreateProvisorDto) {
        const company = await prisma.companyUser.update({
            where: { id: account.id },
            data: {
                company: {
                    update: {
                        domain: `http://${data.subdomain}.test`,
                        facturador_interno: true,
                        key_facturador: process.env.UPDATE_KEY!
                    }
                }
            }
        })

        return { message: `registro correcto del sub-dominio ${data.subdomain}` }
    }


    async validation(account: any) {
        const company = await prisma.companyUser.findUnique({
            where: { id: account.id, company: { facturador_interno: true } },

        })
        if (!company) {
            return { status: true, validation: false }
        }
        return { status: true, validation: true }

    }

    async myApi(account: any) {
        // Los llamadores pasan el usuario ({ id }) o directamente su id. Antes,
        // con un string, account.id era undefined, Prisma ignoraba el filtro y
        // se usaba el facturador de OTRA empresa.
        const companyUserId = typeof account === 'string' ? account : account?.id;
        if (!companyUserId) {
            throw new BadRequestException('Usuario de empresa no identificado.');
        }
        const company = await prisma.companyUser.findFirst({
            where: { id: companyUserId, company: { facturador_interno: true } },
            select: {
                company: {
                    select: {
                        domain: true,
                        key_facturador: true
                    }
                }
            }
        })
        if (!company?.company.domain) {
            throw new BadRequestException('La empresa no tiene configurado el facturador interno.');
        }
        const baseurl = `${company.company.domain}/api/external/`;
        //const baseurlLocal = 'http://localhost/companypa/api/external/';
        const apiKey = company.company.key_facturador;
        return { baseurl, apiKey };
    }

    async newkey(account: any, key: string) {

        const company = await prisma.companyUser.update({
            where: { id: account.id },
            data: {
                company: {
                    update: {
                        key_facturador: key

                    }
                }
            }
        })
        return true
    }

    async IssueVoucher(
        account: string,
        data: VoucherDto,
    ) {


    }
}