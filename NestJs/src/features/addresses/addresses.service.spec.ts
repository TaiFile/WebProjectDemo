import { AddressesService } from './addresses.service';

const dto = {
  street: 'Rua A',
  number: '1',
  neighborhood: 'Centro',
  city: 'Macapá',
  state: 'AP',
  country: 'Brasil',
  zipCode: '68900000',
  isDefault: true,
};
const saved = { id: 'a1', ...dto, latitude: 0, longitude: 0 };

function setup() {
  const repository = {
    clearDefaultForUser: jest.fn(),
    create: jest.fn().mockResolvedValue({ ...saved }),
    update: jest.fn().mockResolvedValue({ ...saved }),
    countByUser: jest.fn().mockResolvedValue(2),
    findByIdAndUser: jest.fn().mockResolvedValue({ ...saved }),
    findNearby: jest.fn().mockResolvedValue([{ ...saved }]),
  };
  const maps = {
    geocode: jest.fn().mockResolvedValue(null),
    calculateDistance: jest.fn().mockResolvedValue({}),
    calculateStraightLineDistance: jest.fn().mockReturnValue(0),
  };
  return { repository, maps, service: new AddressesService(repository as any, maps as any) };
}

it('mantém o endereço padrão se a geocodificação falhar', async () => {
  const { repository, maps, service } = setup();
  maps.geocode.mockRejectedValue(new Error('rede'));

  await expect(service.create('u1', dto)).rejects.toThrow('rede');
  await expect(service.update('u1', 'a1', { street: 'B', isDefault: true })).rejects.toThrow(
    'rede',
  );
  expect(repository.clearDefaultForUser).not.toHaveBeenCalled();
});

it('troca o padrão anterior ao criar um novo', async () => {
  const { repository, service } = setup();
  await service.create('u1', dto);
  expect(repository.clearDefaultForUser).toHaveBeenCalledWith('u1');
});

it('não geocodifica quando recebe coordenadas zero', async () => {
  const { maps, repository, service } = setup();
  await service.create('u1', { ...dto, latitude: 0, longitude: 0 });
  await service.update('u1', 'a1', { street: 'B', latitude: 0, longitude: 0 });
  expect(maps.geocode).not.toHaveBeenCalled();
  expect(repository.create.mock.calls[0][0]).toMatchObject({ latitude: 0, longitude: 0 });
});

it('aceita endereços com coordenadas zero em distância e proximidade', async () => {
  const { maps, service } = setup();
  await service.calculateDistance('u1', 'a1', undefined, 'a1');
  expect(maps.calculateDistance).toHaveBeenCalledWith(
    { latitude: 0, longitude: 0 },
    { latitude: 0, longitude: 0 },
  );
  expect(await service.findNearby('u1', 0, 0, 10)).toHaveLength(1);
});
