import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Req,
  StreamableFile,
} from '@nestjs/common';
import type { Request } from 'express';
import type { JwtPayload } from '../auth/types/jwt-payload.interface';
import { CloneSurveyDto } from './dto/clone-survey.dto';
import { CreateSurveyDto } from './dto/create-survey.dto';
import { UpdateLiveSettingsDto } from './dto/update-live-settings.dto';
import { UpdateSurveyStatusDto } from './dto/update-survey-status.dto';
import { SurveysService } from './surveys.service';

type AuthRequest = Request & { user: JwtPayload };

@Controller('surveys')
export class SurveysController {
  constructor(private readonly surveysService: SurveysService) {}

  @Get()
  findAll(@Req() req: AuthRequest) {
    return this.surveysService.findAll(req.user);
  }

  @Post()
  create(@Body() dto: CreateSurveyDto, @Req() req: AuthRequest) {
    return this.surveysService.create(dto, req.user);
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body() dto: CreateSurveyDto,
    @Req() req: AuthRequest,
  ) {
    return this.surveysService.update(id, dto, req.user);
  }

  /** Cài đặt vẫn sửa được khi survey đã khóa (ngày kết thúc, công khai...). */
  @Patch(':id/settings')
  updateLiveSettings(
    @Param('id') id: string,
    @Body() dto: UpdateLiveSettingsDto,
    @Req() req: AuthRequest,
  ) {
    return this.surveysService.updateLiveSettings(id, dto, req.user);
  }

  @Patch(':id/status')
  updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateSurveyStatusDto,
    @Req() req: AuthRequest,
  ) {
    return this.surveysService.updateStatus(id, dto.status, req.user);
  }

  @Post(':id/clone')
  clone(
    @Param('id') id: string,
    @Body() dto: CloneSurveyDto,
    @Req() req: AuthRequest,
  ) {
    return this.surveysService.clone(id, dto.title, req.user);
  }

  /** Tải một file người dùng đã upload; `name` = tên file gốc khi lưu về máy. */
  @Get(':id/files/:fileId')
  async downloadFile(
    @Param('id') id: string,
    @Param('fileId') fileId: string,
    @Query('name') name: string | undefined,
    @Req() req: AuthRequest,
  ) {
    const stream = await this.surveysService.openFile(id, fileId, req.user);
    const fileName = encodeURIComponent(name || fileId);
    return new StreamableFile(stream, {
      type: 'application/octet-stream',
      disposition: `attachment; filename*=UTF-8''${fileName}`,
    });
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Req() req: AuthRequest) {
    return this.surveysService.remove(id, req.user);
  }
}
