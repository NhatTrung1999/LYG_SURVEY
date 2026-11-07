BEGIN TRY

BEGIN TRAN;

-- AlterTable
ALTER TABLE [dbo].[Poll] ALTER COLUMN [surveyorInfoFields] NVARCHAR(max) NULL;

-- AlterTable
ALTER TABLE [dbo].[Survey] ALTER COLUMN [backgroundImageUrl] NVARCHAR(max) NULL;
ALTER TABLE [dbo].[Survey] ALTER COLUMN [surveyorInfoFields] NVARCHAR(max) NULL;

-- AlterTable
ALTER TABLE [dbo].[SurveyAnswer] ALTER COLUMN [value] NVARCHAR(max) NULL;

-- AlterTable
ALTER TABLE [dbo].[SurveyField] ALTER COLUMN [headingProps] NVARCHAR(max) NULL;
ALTER TABLE [dbo].[SurveyField] ALTER COLUMN [paragraphProps] NVARCHAR(max) NULL;
ALTER TABLE [dbo].[SurveyField] ALTER COLUMN [props] NVARCHAR(max) NULL;

-- AlterTable
ALTER TABLE [dbo].[SurveyResponse] ADD [surveyorInfo] NVARCHAR(max);

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
