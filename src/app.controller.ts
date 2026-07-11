import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { AppService } from './app.service';
import { Public } from './auth/decorators/public.decorator';

@ApiTags('App')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @Public()
  @ApiOperation({
    summary: 'Health check',
    description: 'Returns a greeting message to verify the API is running.',
  })
  @ApiResponse({
    status: 200,
    description: 'API is running successfully.',
    content: {
      'text/plain': {
        schema: {
          type: 'string',
          example: 'Hello World!',
        },
      },
    },
  })
  getHello(): string {
    return this.appService.getHello();
  }
}
