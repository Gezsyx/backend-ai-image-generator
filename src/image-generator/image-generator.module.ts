
import { Module } from '@nestjs/common';
import { ImageGeneratorController } from './image-generator.controller.js'
import { ImageGeneratorService } from './image-generator.service.js';

@Module({
  controllers: [ImageGeneratorController],
  providers: [ImageGeneratorService],
})
export class ImageGeneratorModule {}
