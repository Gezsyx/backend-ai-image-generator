
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class GenerateImageDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(3000)
  prompt: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(256)
  @Max(1920)
  width?: number = 1024;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(256)
  @Max(1920)
  height?: number = 1024;
}
