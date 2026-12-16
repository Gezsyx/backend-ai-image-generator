
import {
  Injectable,
  InternalServerErrorException,
  GatewayTimeoutException,
  ServiceUnavailableException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GenerateImageDto } from './dto/image-generator.dto.js';

@Injectable()
export class ImageGeneratorService {
  constructor(private readonly configService: ConfigService) {}

  async generate(
    dto: GenerateImageDto,
    references: Express.Multer.File[] = [],
  ): Promise<Buffer> {
    const workerUrl = this.configService.get<string>(
      'CLOUDFLARE_WORKER_URL',
    );

    const workerSecret = this.configService.get<string>(
      'CLOUDFLARE_WORKER_SECRET',
    );

    if (!workerUrl || !workerSecret) {
      throw new ServiceUnavailableException(
        'Cloudflare Worker configuration is incomplete',
      );
    }

    if (references.length > 4) {
      throw new BadRequestException(
        'Maximum 4 reference images allowed',
      );
    }

    const formData = new FormData();

    formData.append('prompt', dto.prompt);
    formData.append('width', String(dto.width ?? 1024));
    formData.append('height', String(dto.height ?? 1024));

    references.forEach((file, index) => {
      const imageBlob = new Blob(
        [new Uint8Array(file.buffer)],
        { type: file.mimetype },
      );

      formData.append(
        `references_${index}`,
        imageBlob,
        file.originalname,
      );
    });

    try {
      const response = await fetch(workerUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${workerSecret}`,
        },
        body: formData,
        signal: AbortSignal.timeout(180000),
      });

      if (!response.ok) {
        const error = await response.text();
        console.error('Cloudflare Worker:', error);

        if (response.status === 401) {
          throw new ServiceUnavailableException(
            'Cloudflare Worker authentication failed',
          );
        }

        if (response.status === 408 || response.status === 504) {
          throw new GatewayTimeoutException(
            'Image generation timed out',
          );
        }

        throw new ServiceUnavailableException(
          'Cloudflare image generation failed',
        );
      }

      const contentType = response.headers.get('content-type');

      if (!contentType?.startsWith('image/')) {
        throw new InternalServerErrorException(
          'Invalid image response from Cloudflare Worker',
        );
      }

      const arrayBuffer = await response.arrayBuffer();

      if (!arrayBuffer.byteLength) {
        throw new InternalServerErrorException(
          'Generated image is empty',
        );
      }

      return Buffer.from(arrayBuffer);
    } catch (error) {
      if (
        error instanceof ServiceUnavailableException ||
        error instanceof GatewayTimeoutException ||
        error instanceof InternalServerErrorException
      ) {
        throw error;
      }

      if (error instanceof Error && error.name === 'TimeoutError') {
        throw new GatewayTimeoutException(
          'Cloudflare Worker request timed out',
        );
      }

      console.error('Image generation error:', error);

      throw new ServiceUnavailableException(
        'Unable to connect to Cloudflare Worker',
      );
    }
  }
}
