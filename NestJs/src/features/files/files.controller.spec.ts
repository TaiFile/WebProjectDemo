import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import * as fs from 'fs/promises';
import * as os from 'os';
import * as path from 'path';
import * as request from 'supertest';
import { JwtAuthGuard } from '@common/guards/jwt-auth.guard';
import { LocalStorageService } from '@infrastructure/storage/local-storage.service';
import { StorageService } from '@infrastructure/storage/storage.service';
import { FilesController } from './files.controller';
import { FilesService } from './files.service';
import { FilesRepository } from './repositories/files.repository';

let app: INestApplication;
let dir: string;
let storage: LocalStorageService & { getStorageType: () => string };
let userId = 'dono';
const rows = new Map<string, any>();

beforeAll(async () => {
  dir = await fs.mkdtemp(path.join(os.tmpdir(), 'files-'));
  storage = Object.assign(new LocalStorageService(new ConfigService({ UPLOAD_PATH: dir })), {
    getStorageType: () => 'local',
  });
  const repository = {
    create: async (data: any) => {
      const row = { ...data, id: String(rows.size + 1) };
      rows.set(row.id, row);
      return row;
    },
    findById: async (id: string) => rows.get(id) ?? null,
  };
  const module = await Test.createTestingModule({
    controllers: [FilesController],
    providers: [
      FilesService,
      { provide: FilesRepository, useValue: repository },
      { provide: StorageService, useValue: storage },
    ],
  })
    .overrideGuard(JwtAuthGuard)
    .useValue({
      canActivate: (context: any) => {
        context.switchToHttp().getRequest().user = { sub: userId };
        return true;
      },
    })
    .compile();
  app = module.createNestApplication();
  await app.init();
});

beforeEach(() => (userId = 'dono'));
afterEach(() => jest.restoreAllMocks());
afterAll(async () => {
  await app.close();
  await fs.rm(dir, { recursive: true });
});

const upload = (content: Buffer, name: string) =>
  request(app.getHttpServer()).post('/files/upload').attach('file', content, name);

it('preserva acentos no nome do arquivo', async () => {
  const { body } = await upload(Buffer.from('oi'), 'relatório.txt').expect(201);
  expect(body.originalName).toBe('relatório.txt');

  const download = await request(app.getHttpServer()).get(`/files/${body.id}/download`).expect(200);
  expect(download.text).toBe('oi');
  expect(download.headers['content-type']).toContain('text/plain');
});

it('aceita baixar arquivo com nome fora do latin1', async () => {
  const { body } = await upload(Buffer.from('oi'), '日本.txt').expect(201);
  const { headers } = await request(app.getHttpServer())
    .get(`/files/${body.id}/download`)
    .expect(200);
  expect(headers['content-disposition']).toContain("filename*=UTF-8''%E6%97%A5%E6%9C%AC.txt");
});

it('recusa arquivo maior que 10 MB', async () => {
  await upload(Buffer.alloc(10 * 1024 * 1024 + 1), 'grande.bin').expect(413);
});

it('recusa requisição sem arquivo', async () => {
  await request(app.getHttpServer()).post('/files/upload').expect(400);
});

it('não sobrescreve uploads com o mesmo nome no mesmo instante', async () => {
  jest.spyOn(Date, 'now').mockReturnValue(1);
  const file = (text: string) =>
    ({ originalname: 'a.txt', buffer: Buffer.from(text) }) as Express.Multer.File;
  const first = await storage.upload(file('um'));
  await storage.upload(file('dois'));
  expect((await storage.download(first.key)).toString()).toBe('um');
});

it('repassa expiresIn ao gerar a URL', async () => {
  const { body } = await upload(Buffer.from('oi'), 'a.txt').expect(201);
  const getUrl = jest.spyOn(storage, 'getUrl');
  await app.get(FilesService).getUrl(body.id, 'dono', 60);
  expect(getUrl).toHaveBeenCalledWith(expect.any(String), 60);
});

it('nega acesso ao arquivo de outro usuário', async () => {
  const { body } = await upload(Buffer.from('oi'), 'a.txt').expect(201);
  userId = 'outro';
  await request(app.getHttpServer()).get(`/files/${body.id}/download`).expect(403);
  await request(app.getHttpServer()).delete(`/files/${body.id}`).expect(403);
});
