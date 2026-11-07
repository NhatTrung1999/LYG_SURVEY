import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { HrisModule } from './hris/hris.module';
import { PrismaModule } from './prisma/prisma.module';
import { PublicSurveysModule } from './public-surveys/public-surveys.module';
import { SurveyResultsModule } from './survey-results/survey-results.module';
import { SurveysModule } from './surveys/surveys.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    HrisModule,
    AuthModule,
    SurveysModule,
    PublicSurveysModule,
    SurveyResultsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
