import { Module, forwardRef } from '@nestjs/common';
import { TwoFactorController } from './controller/two-factor.controller';
import { TwoFactorService } from './services/two-factor.service';
import { TwoFactorRepo } from './repos/two-factor.repo';
import { PrismaModule } from 'src/prisma/prisma.module';
import { RedisModule } from 'src/redis/redis.module';

@Module({
  imports: [PrismaModule, RedisModule],
  controllers: [TwoFactorController],
  providers: [TwoFactorService, TwoFactorRepo],
  exports: [TwoFactorService, TwoFactorRepo],
})
export class TwoFactorModule {}
