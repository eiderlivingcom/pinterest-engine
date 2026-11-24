import { IsString, MinLength, MaxLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateWorkspaceDto {
  @ApiProperty({ example: 'My Pinterest Business' })
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  name: string;
}
