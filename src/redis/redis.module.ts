import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { RedisService } from './redis.service';
import { REDIS } from './redis.constants';

@Module({
  imports: [],
  providers: [
    {
      provide: REDIS,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const host = config.get<string>('REDIS_HOST', '127.0.0.1');
        const port = config.get<number>('REDIS_PORT', 6379);

        const r = new Redis({
          host,
          port,
          maxRetriesPerRequest: null,
          enableReadyCheck: false,
        });

        r.on('connect', () => console.log('[redis] connected'));
        r.on('error', (e) => console.error('[redis] error', e));

        return r;
      },
    },
    RedisService,
  ],
  exports: [REDIS, RedisService],
})
export class RedisModule {}
