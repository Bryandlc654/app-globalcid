import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayNotEmpty, ArrayUnique, IsArray, IsString, IsUUID } from 'class-validator';

export class CompanyRolePermissionsDto {
  @ApiProperty({ description: 'Rol de empresa (CompanyRole.id)' })
  @IsUUID()
  roleId!: string;

  @ApiProperty({ type: [String], description: 'Permisos de empresa (CompanyPermission.id)' })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @ArrayMaxSize(500)
  @IsString({ each: true })
  permissionIds!: string[];
}
