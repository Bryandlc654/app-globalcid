import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

/** Reserva que hace el conductor para un pasajero que sube en ruta (sin cuenta). */
export class DriverReservationDto {
  @ApiProperty({ type: [String], description: 'IDs de los asientos del vehículo del conductor' })
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @ArrayMaxSize(100)
  @IsString({ each: true })
  id!: string[];

  @ApiPropertyOptional({ example: 'Pasajero externo', description: 'Nombre del pasajero' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  externalName?: string;
}
