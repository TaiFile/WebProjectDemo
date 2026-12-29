import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';

const LIMIT = 10;
const WINDOW_MS = 60_000;

// shortcut: contagem na memória e por IP da conexão; com várias instâncias, use um armazenamento
// compartilhado, e atrás de proxy, configure o "trust proxy" do Express.
@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly hits = new Map<string, number>();
  private windowEnd = 0;

  canActivate(context: ExecutionContext): boolean {
    const now = Date.now();
    if (now >= this.windowEnd) {
      this.hits.clear();
      this.windowEnd = now + WINDOW_MS;
    }

    // pelo handler, não pela URL: variações como /Login/ contam juntas
    const http = context.switchToHttp();
    const key = `${context.getHandler().name} ${http.getRequest().ip}`;
    const count = (this.hits.get(key) ?? 0) + 1;
    this.hits.set(key, count);

    if (count > LIMIT) {
      http.getResponse().set('Retry-After', String(Math.ceil((this.windowEnd - now) / 1000)));
      throw new HttpException(
        'Muitas tentativas. Tente novamente em instantes.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    return true;
  }
}
