const tx = {
  seat: { updateMany: jest.fn() },
  reservation: { create: jest.fn() },
};
const prismaMock = {
  user: { findUnique: jest.fn() },
  $transaction: jest.fn((fn: (t: typeof tx) => unknown) => fn(tx)),
};
jest.mock('src/lib/prisma', () => ({ prisma: prismaMock }));

import { BadRequestException, ConflictException } from '@nestjs/common';
import { PrismaDrivertripsRepository } from './drivertrips.repository';

describe('reservationDriver: el conductor ocupa asientos de su vehículo', () => {
  const repo = new (PrismaDrivertripsRepository as any)();

  beforeEach(() => {
    jest.clearAllMocks();
    prismaMock.user.findUnique.mockResolvedValue({
      driverProfile: { id: 'drv-1', vehicles: [{ id: 'veh-1' }], routes: [{ routeId: 'route-1' }] },
    });
    jest
      .spyOn(repo, 'createAndFindAvailableTrip')
      .mockResolvedValue({ id: 'trip-1', reservations: [] });
    tx.reservation.create.mockResolvedValue({ id: 'res-1' });
  });

  it('reserva solo asientos libres del propio vehículo', async () => {
    tx.seat.updateMany.mockResolvedValue({ count: 2 });
    await expect(repo.reservationDriver('acc-1', { id: ['s1', 's2'] })).resolves.toEqual({ id: 'res-1' });
    expect(tx.seat.updateMany).toHaveBeenCalledWith({
      where: { id: { in: ['s1', 's2'] }, vehicleId: 'veh-1', isAvailable: true },
      data: { isAvailable: false },
    });
    expect(tx.reservation.create.mock.calls[0][0].data).toMatchObject({
      tripId: 'trip-1',
      routeId: 'route-1',
      externalName: 'Pasajero externo',
      seatsReserved: 2,
    });
  });

  it('no reserva nada si algún asiento está ocupado o es de otro vehículo', async () => {
    tx.seat.updateMany.mockResolvedValue({ count: 1 });
    await expect(repo.reservationDriver('acc-1', { id: ['s1', 'ajeno'] })).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(tx.reservation.create).not.toHaveBeenCalled();
  });

  it('valida la entrada', async () => {
    await expect(repo.reservationDriver('acc-1', { id: [] })).rejects.toBeInstanceOf(BadRequestException);
  });
});
