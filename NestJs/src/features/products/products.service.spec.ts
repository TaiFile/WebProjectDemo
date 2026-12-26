import { ForbiddenException } from '@nestjs/common';
import { ProductsService } from './products.service';

it('só o dono altera ou apaga o produto', async () => {
  const repository = {
    findById: jest.fn().mockResolvedValue({ id: 'p', createdById: 'dono' }),
    update: jest.fn().mockResolvedValue({}),
    delete: jest.fn(),
  };
  const service = new ProductsService(repository as any);

  await expect(service.update('p', 'outro', { price: 1 })).rejects.toThrow(ForbiddenException);
  await expect(service.delete('p', 'outro')).rejects.toThrow(ForbiddenException);
  expect(repository.update).not.toHaveBeenCalled();
  expect(repository.delete).not.toHaveBeenCalled();

  await service.update('p', 'dono', { description: '' });
  expect(repository.update).toHaveBeenCalledWith('p', { description: '' });
  await service.delete('p', 'dono');
  expect(repository.delete).toHaveBeenCalledWith('p');
});
