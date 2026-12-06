import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty } from 'class-validator';

export class ConnectDriveDto {
  @ApiProperty({ description: 'Authorization code from Google OAuth' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({ description: 'Redirect URI used in the OAuth flow' })
  @IsString()
  @IsNotEmpty()
  redirectUri: string;
}
