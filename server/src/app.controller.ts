import { Controller, Get } from '@nestjs/common';
import { UNITS } from './constants.js';

@Controller()
export class AppController {
  constructor() {}

  @Get('health')
  getHealth(): string {
    return 'OK';
  }

  @Get('units')
  getUnits(): string[] {
    return Object.keys(UNITS);
  }
}
