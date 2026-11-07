import {
  Controller,
  Delete,
  Get,
  Param,
  Query,
  Req,
  StreamableFile,
} from '@nestjs/common';
import type { Request } from 'express';
import type { JwtPayload } from '../auth/types/jwt-payload.interface';
import {
  ListResponsesQueryDto,
  TimezoneQueryDto,
} from './dto/results-query.dto';
import { SurveyResultsService } from './survey-results.service';

type AuthRequest = Request & { user: JwtPayload };

/** Report endpoints under /surveys/:id — owner / collaborator only. */
@Controller('surveys/:id')
export class SurveyResultsController {
  constructor(private readonly results: SurveyResultsService) {}

  @Get('stats')
  getStats(
    @Param('id') id: string,
    @Query() query: TimezoneQueryDto,
    @Req() req: AuthRequest,
  ) {
    return this.results.getStats(id, query.tzOffset, req.user);
  }

  @Get('responses')
  listResponses(
    @Param('id') id: string,
    @Query() query: ListResponsesQueryDto,
    @Req() req: AuthRequest,
  ) {
    return this.results.listResponses(id, query, req.user);
  }

  @Get('responses/:responseId')
  getResponse(
    @Param('id') id: string,
    @Param('responseId') responseId: string,
    @Req() req: AuthRequest,
  ) {
    return this.results.getResponse(id, responseId, req.user);
  }

  @Delete('responses/:responseId')
  deleteResponse(
    @Param('id') id: string,
    @Param('responseId') responseId: string,
    @Req() req: AuthRequest,
  ) {
    return this.results.deleteResponse(id, responseId, req.user);
  }

  @Get('export')
  async exportExcel(
    @Param('id') id: string,
    @Query() query: TimezoneQueryDto,
    @Req() req: AuthRequest,
  ) {
    const { buffer, title } = await this.results.exportExcel(
      id,
      query.tzOffset,
      req.user,
    );
    const fileName = encodeURIComponent(`${title || 'survey'}.xlsx`);
    return new StreamableFile(buffer, {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      disposition: `attachment; filename*=UTF-8''${fileName}`,
    });
  }
}
