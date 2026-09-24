import { Module } from '@nestjs/common';
import { HrisService } from './hris.service';

@Module({
  providers: [HrisService],
  exports: [HrisService],
})
export class HrisModule {}
