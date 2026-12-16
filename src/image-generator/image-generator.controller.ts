
import {
  BadRequestException,
  Body,
  Controller,
  Post,
  Res,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';

import { GenerateImageDto } from './dto/image-generator.dto.js';
import { ImageGeneratorService } from './image-generator.service.js';

@ApiTags('Image Generator')
@Controller('image-generator')
export class ImageGeneratorController {
  constructor(
    private readonly imageGeneratorService: ImageGeneratorService,
  ) {}

  @Post('generate')
  @ApiOperation({
    summary: 'Generate AI image using Cloudflare Workers AI',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        prompt: { type: 'string', example: 'A futuristic anime character' },
        width: { type: 'integer', example: 1024 },
        height: { type: 'integer', example: 1024 },
        references: {
          type: 'array',
          items: {
            type: 'string',
            format: 'binary',
          },
        },
      },
      required: ['prompt'],
    },
  })
  @UseInterceptors(
    FilesInterceptor('references', 4, {
      limits: {
        fileSize: 10 * 1024 * 1024,
        files: 4,
      },
      fileFilter: (_req, file, callback) => {
        const allowedTypes = [
          'image/jpeg',
          'image/png',
          'image/webp',
        ];

        if (!allowedTypes.includes(file.mimetype)) {
          return callback(
            new BadRequestException(
              'Only JPG, PNG, and WEBP are allowed',
            ),
            false,
          );
        }

        callback(null, true);
      },
    }),
  )
  async generate(
    @Body() dto: GenerateImageDto,
    @UploadedFiles() references: Express.Multer.File[],
    @Res() res: Response,
  ) {
    const image = await this.imageGeneratorService.generate(
      dto,
      references ?? [],
    );

    res.set({
      'Content-Type': 'image/png',
      'Content-Disposition': 'inline; filename="generated-image.png"',
      'Content-Length': image.length,
      'Cache-Control': 'no-store',
    });

    return res.send(image);
  }
}
