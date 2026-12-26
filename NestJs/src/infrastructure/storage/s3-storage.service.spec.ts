import { S3Client } from '@aws-sdk/client-s3';
import { S3StorageService } from './s3-storage.service';

it('download lê o stream do S3', async () => {
  const Body = { transformToByteArray: async () => new Uint8Array([111, 105]) };
  jest.spyOn(S3Client.prototype, 'send').mockResolvedValue({ Body } as never);
  const service = new S3StorageService({ get: () => 'x' } as any);

  expect((await service.download('k')).toString()).toBe('oi');
});

it('não sobrescreve uploads com o mesmo nome', async () => {
  jest.spyOn(S3Client.prototype, 'send').mockResolvedValue({} as never);
  jest.spyOn(Date, 'now').mockReturnValue(1);
  const service = new S3StorageService({ get: () => 'x' } as any);
  const file = { originalname: 'a.txt', buffer: Buffer.from('') } as Express.Multer.File;

  expect((await service.upload(file)).key).not.toBe((await service.upload(file)).key);
});
