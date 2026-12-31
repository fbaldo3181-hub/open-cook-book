import { Test, TestingModule } from '@nestjs/testing';
import { ImageToTextService } from './image-to-text.service.js';

describe('ImageToTextService', () => {
  let service: ImageToTextService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ImageToTextService],
    }).compile();

    service = module.get<ImageToTextService>(ImageToTextService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
