import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Survey, SurveyField } from '../generated/prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SurveyFilesService } from '../uploads/survey-files.service';
import type { JwtPayload } from '../auth/types/jwt-payload.interface';
import { CreateSurveyFieldDto } from './dto/create-survey-field.dto';
import { CreateSurveyDto } from './dto/create-survey.dto';
import { UpdateLiveSettingsDto } from './dto/update-live-settings.dto';

/**
 * Survey đang mở hoặc đã có người trả lời thì không được sửa nội dung nữa
 * (câu hỏi, đáp án, giao diện, ai được điền...), để mọi người trả lời cùng
 * một bộ câu hỏi và không câu trả lời nào bị xóa / sai nghĩa. Muốn sửa thì
 * clone ra bản mới. Chỉ UpdateLiveSettingsDto là vẫn sửa được.
 */
export function isContentLocked(survey: {
  status: string;
  responsesCount: number;
}) {
  return survey.status === 'open' || survey.responsesCount > 0;
}

const toJson = (v: unknown) =>
  v === undefined ? undefined : JSON.stringify(v);

const parseJson = (v: string | null): unknown => (v ? JSON.parse(v) : null);

/** DTO field -> dữ liệu cột SurveyField (bỏ id của client, stringify các cột JSON) */
function toFieldData(field: CreateSurveyFieldDto, index: number) {
  return {
    type: field.type,
    order: field.order ?? index,
    label: field.label,
    subtitle: field.subtitle,
    required: field.required,
    disabled: field.disabled,
    titleBold: field.titleBold,
    titleItalic: field.titleItalic,
    titleUnderline: field.titleUnderline,
    headingProps: toJson(field.headingProps),
    paragraphProps: toJson(field.paragraphProps),
    props: toJson(field.props),
  };
}

/** Các cột của SurveyField được chép sang bản clone (mọi cột trừ id, surveyId). */
function copyFieldData(field: SurveyField) {
  return {
    type: field.type,
    order: field.order,
    label: field.label,
    subtitle: field.subtitle,
    required: field.required,
    disabled: field.disabled,
    titleBold: field.titleBold,
    titleItalic: field.titleItalic,
    titleUnderline: field.titleUnderline,
    headingProps: field.headingProps,
    paragraphProps: field.paragraphProps,
    props: field.props,
  };
}

@Injectable()
export class SurveysService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly files: SurveyFilesService,
  ) { }

  async create(dto: CreateSurveyDto, user: JwtPayload) {
    const { fields = [], surveyorInfoFields, endDate, ...rest } = dto;

    const survey = await this.prisma.survey.create({
      data: {
        ...rest,
        surveyorInfoFields: toJson(surveyorInfoFields),
        endDate: endDate ? new Date(endDate) : undefined,
        createdByUserId: user.sub,
        createdByFactory: user.factory,
        fields: {
          create: fields.map(toFieldData),
        },
      },
      include: { fields: { orderBy: { order: 'asc' } } },
    });

    return this.serialize(survey);
  }

  /**
   * Survey của user (tự tạo hoặc là collaborator) + các survey public đã
   * archive của mọi người (hiện ở Survey Bank). Frontend tự lọc theo trang.
   */
  async findAll(user: JwtPayload) {
    const surveys = await this.prisma.survey.findMany({
      where: {
        OR: [
          { createdByUserId: user.sub, createdByFactory: user.factory },
          {
            collaborators: {
              some: { userId: user.sub, factory: user.factory },
            },
          },
          { status: 'archived', visibility: 'public' },
        ],
      },
      include: { fields: { orderBy: { order: 'asc' } } },
      orderBy: { updatedAt: 'desc' },
    });

    return surveys.map((s) => this.serialize(s));
  }

  /**
   * Ghi đè survey. Nếu có gửi `fields` thì danh sách đó là trạng thái cuối cùng:
   * field có id đã tồn tại -> update, field chưa có -> create, field cũ không
   * còn trong danh sách -> xóa (kèm các câu trả lời của field đó).
   */
  async update(id: string, dto: CreateSurveyDto, user: JwtPayload) {
    const existing = await this.assertCanEdit(id, user);
    if (isContentLocked(existing)) {
      throw new ConflictException(
        'This survey is open or already has responses, so its content can no longer be edited. Clone it to make changes.',
      );
    }

    const { fields, surveyorInfoFields, endDate, ...rest } = dto;
    const existingIds = new Set(existing.fields.map((f) => f.id));

    await this.prisma.$transaction(
      async (tx) => {
        await tx.survey.update({
          where: { id },
          data: {
            ...rest,
            surveyorInfoFields: toJson(surveyorInfoFields),
            // undefined = không đổi, null = bỏ ngày kết thúc
            endDate:
              endDate === undefined ? undefined : endDate && new Date(endDate),
          },
        });

        if (!fields) return;

        const incomingIds = new Set(fields.map((f) => f.id));
        const removedIds = [...existingIds].filter(
          (fid) => !incomingIds.has(fid),
        );
        if (removedIds.length) {
          // SurveyAnswer -> SurveyField là NoAction nên phải xóa answer trước
          await tx.surveyAnswer.deleteMany({
            where: { fieldId: { in: removedIds } },
          });
          await tx.surveyField.deleteMany({
            where: { id: { in: removedIds } },
          });
        }

        for (const [index, field] of fields.entries()) {
          const data = toFieldData(field, index);
          if (field.id && existingIds.has(field.id)) {
            await tx.surveyField.update({ where: { id: field.id }, data });
          } else {
            await tx.surveyField.create({ data: { ...data, surveyId: id } });
          }
        }
      },
      { timeout: 20_000 },
    );

    return this.findOneSerialized(id);
  }

  /** Sửa các cài đặt được phép kể cả khi survey đã khóa (xem isContentLocked). */
  async updateLiveSettings(
    id: string,
    dto: UpdateLiveSettingsDto,
    user: JwtPayload,
  ) {
    await this.assertCanEdit(id, user);
    const { endDate, ...rest } = dto;
    await this.prisma.survey.update({
      where: { id },
      data: {
        ...rest,
        // undefined = không đổi, null = bỏ ngày kết thúc
        endDate:
          endDate === undefined ? undefined : endDate && new Date(endDate),
      },
    });
    return this.findOneSerialized(id);
  }

  /** Đổi trạng thái (Archive, Publish, Close...). Owner hoặc collaborator. */
  async updateStatus(id: string, status: string, user: JwtPayload) {
    await this.assertCanEdit(id, user);
    await this.prisma.survey.update({ where: { id }, data: { status } });
    return this.findOneSerialized(id);
  }

  /** Xóa hẳn survey cùng field, response, answer... Chỉ người tạo được xóa. */
  async remove(id: string, user: JwtPayload) {
    const access = await this.getAccess(id, user);
    if (!access.isOwner)
      throw new ForbiddenException('Only the owner can delete this survey');

    await this.prisma.$transaction(async (tx) => {
      // SurveyAnswer -> SurveyField là NoAction: xóa answer trước để cascade
      // Survey -> SurveyField không bị FK chặn.
      await tx.surveyAnswer.deleteMany({
        where: { response: { surveyId: id } },
      });
      await tx.survey.delete({ where: { id } });
    });
    // Files uploaded by respondents live on disk, not in the database.
    await this.files.removeSurvey(id);
    return { id };
  }

  /**
   * Stream một file người dùng đã upload (field `upload`). Chỉ owner /
   * collaborator; file không bao giờ được phục vụ công khai.
   */
  async openFile(id: string, fileId: string, user: JwtPayload) {
    await this.assertCanEdit(id, user);
    return this.files.open(id, fileId);
  }

  /**
   * Nhân bản survey + toàn bộ field thành một bản nháp mới của user hiện tại.
   * Được clone survey của mình, survey mình là collaborator, hoặc survey public
   * đã archive (Survey Bank — khi đó tăng usedCount của bản gốc).
   */
  async clone(id: string, title: string | undefined, user: JwtPayload) {
    const access = await this.getAccess(id, user);
    const isTemplate =
      access.survey.status === 'archived' &&
      access.survey.visibility === 'public';
    if (!access.isOwner && !access.isCollaborator && !isTemplate) {
      throw new ForbiddenException('You cannot clone this survey');
    }

    const source = await this.prisma.survey.findUniqueOrThrow({
      where: { id },
      include: { fields: { orderBy: { order: 'asc' } } },
    });
    const cloned = await this.prisma.$transaction(async (tx) => {
      const created = await tx.survey.create({
        data: {
          // Chép cài đặt giao diện + publish; status/visibility/đếm thì reset
          title: title ?? source.title,
          backgroundImageUrl: source.backgroundImageUrl,
          transparent: source.transparent,
          layout: source.layout,
          checkInOutEnabled: source.checkInOutEnabled,
          whoFillOut: source.whoFillOut,
          surveyorInfoFields: source.surveyorInfoFields,
          displayElapsedTime: source.displayElapsedTime,
          showEndTime: source.showEndTime,
          endDate: source.endDate,
          status: 'draft',
          visibility: 'private',
          createdByUserId: user.sub,
          createdByFactory: user.factory,
          fields: { create: source.fields.map(copyFieldData) },
        },
        include: { fields: { orderBy: { order: 'asc' } } },
      });
      if (isTemplate && !access.isOwner) {
        await tx.survey.update({
          where: { id },
          data: { usedCount: { increment: 1 } },
        });
      }
      return created;
    });

    return this.serialize(cloned);
  }

  private async findOneSerialized(id: string) {
    const survey = await this.prisma.survey.findUniqueOrThrow({
      where: { id },
      include: { fields: { orderBy: { order: 'asc' } } },
    });
    return this.serialize(survey);
  }

  /** Lấy survey + cho biết user là owner / collaborator. 404 nếu không có. */
  private async getAccess(id: string, user: JwtPayload) {
    const survey = await this.prisma.survey.findUnique({
      where: { id },
      select: {
        status: true,
        visibility: true,
        responsesCount: true,
        createdByUserId: true,
        createdByFactory: true,
        collaborators: { select: { userId: true, factory: true } },
        fields: { select: { id: true } },
      },
    });
    if (!survey) throw new NotFoundException('Survey not found');

    const isOwner =
      survey.createdByUserId === user.sub &&
      survey.createdByFactory === user.factory;
    const isCollaborator = survey.collaborators.some(
      (c) => c.userId === user.sub && c.factory === user.factory,
    );
    return { survey, isOwner, isCollaborator };
  }

  /** Owner hoặc collaborator mới được sửa; trả về survey để dùng tiếp. */
  async assertCanEdit(id: string, user: JwtPayload) {
    const { survey, isOwner, isCollaborator } = await this.getAccess(id, user);
    if (!isOwner && !isCollaborator) {
      throw new ForbiddenException('You cannot edit this survey');
    }
    return survey;
  }

  /** Parse các cột JSON-string về object trước khi trả cho client */
  private serialize(s: Survey & { fields: SurveyField[] }) {
    return {
      ...s,
      surveyorInfoFields: parseJson(s.surveyorInfoFields),
      fields: s.fields.map((f) => ({
        ...f,
        headingProps: parseJson(f.headingProps),
        paragraphProps: parseJson(f.paragraphProps),
        props: parseJson(f.props),
      })),
    };
  }
}
