BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[Survey] (
    [id] NVARCHAR(1000) NOT NULL,
    [title] NVARCHAR(1000) NOT NULL,
    [status] NVARCHAR(1000) NOT NULL CONSTRAINT [Survey_status_df] DEFAULT 'draft',
    [visibility] NVARCHAR(1000) NOT NULL CONSTRAINT [Survey_visibility_df] DEFAULT 'private',
    [responsesCount] INT NOT NULL CONSTRAINT [Survey_responsesCount_df] DEFAULT 0,
    [usedCount] INT NOT NULL CONSTRAINT [Survey_usedCount_df] DEFAULT 0,
    [backgroundImageUrl] NVARCHAR(1000),
    [transparent] BIT NOT NULL CONSTRAINT [Survey_transparent_df] DEFAULT 0,
    [layout] NVARCHAR(1000) NOT NULL CONSTRAINT [Survey_layout_df] DEFAULT 'classic',
    [checkInOutEnabled] BIT NOT NULL CONSTRAINT [Survey_checkInOutEnabled_df] DEFAULT 0,
    [whoFillOut] NVARCHAR(1000) NOT NULL CONSTRAINT [Survey_whoFillOut_df] DEFAULT 'lyGroup',
    [surveyorInfoFields] NVARCHAR(1000),
    [displayElapsedTime] BIT NOT NULL CONSTRAINT [Survey_displayElapsedTime_df] DEFAULT 1,
    [showEndTime] BIT NOT NULL CONSTRAINT [Survey_showEndTime_df] DEFAULT 0,
    [endDate] DATETIME2,
    [createdByUserId] NVARCHAR(1000) NOT NULL,
    [createdByFactory] NVARCHAR(1000) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Survey_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [Survey_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[SurveyField] (
    [id] NVARCHAR(1000) NOT NULL,
    [surveyId] NVARCHAR(1000) NOT NULL,
    [type] NVARCHAR(1000) NOT NULL,
    [order] INT NOT NULL,
    [label] NVARCHAR(1000) NOT NULL CONSTRAINT [SurveyField_label_df] DEFAULT '',
    [subtitle] NVARCHAR(1000),
    [required] BIT NOT NULL CONSTRAINT [SurveyField_required_df] DEFAULT 0,
    [disabled] BIT NOT NULL CONSTRAINT [SurveyField_disabled_df] DEFAULT 0,
    [titleBold] BIT NOT NULL CONSTRAINT [SurveyField_titleBold_df] DEFAULT 0,
    [titleItalic] BIT NOT NULL CONSTRAINT [SurveyField_titleItalic_df] DEFAULT 0,
    [titleUnderline] BIT NOT NULL CONSTRAINT [SurveyField_titleUnderline_df] DEFAULT 0,
    [headingProps] NVARCHAR(1000),
    [paragraphProps] NVARCHAR(1000),
    [props] NVARCHAR(1000),
    CONSTRAINT [SurveyField_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[SurveyCollaborator] (
    [id] NVARCHAR(1000) NOT NULL,
    [surveyId] NVARCHAR(1000) NOT NULL,
    [userId] NVARCHAR(1000) NOT NULL,
    [factory] NVARCHAR(1000) NOT NULL,
    [addedAt] DATETIME2 NOT NULL CONSTRAINT [SurveyCollaborator_addedAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [SurveyCollaborator_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [SurveyCollaborator_surveyId_userId_factory_key] UNIQUE NONCLUSTERED ([surveyId],[userId],[factory])
);

-- CreateTable
CREATE TABLE [dbo].[SurveyResponse] (
    [id] NVARCHAR(1000) NOT NULL,
    [surveyId] NVARCHAR(1000) NOT NULL,
    [submittedByUserId] NVARCHAR(1000),
    [submittedByFactory] NVARCHAR(1000),
    [submittedAt] DATETIME2 NOT NULL CONSTRAINT [SurveyResponse_submittedAt_df] DEFAULT CURRENT_TIMESTAMP,
    [elapsedSeconds] INT,
    CONSTRAINT [SurveyResponse_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[SurveyAnswer] (
    [id] NVARCHAR(1000) NOT NULL,
    [responseId] NVARCHAR(1000) NOT NULL,
    [fieldId] NVARCHAR(1000) NOT NULL,
    [value] NVARCHAR(1000),
    CONSTRAINT [SurveyAnswer_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[SurveyCheckIn] (
    [id] NVARCHAR(1000) NOT NULL,
    [surveyId] NVARCHAR(1000) NOT NULL,
    [userId] NVARCHAR(1000) NOT NULL,
    [factory] NVARCHAR(1000) NOT NULL,
    [checkInAt] DATETIME2,
    [checkOutAt] DATETIME2,
    CONSTRAINT [SurveyCheckIn_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Poll] (
    [id] NVARCHAR(1000) NOT NULL,
    [title] NVARCHAR(1000) NOT NULL,
    [status] NVARCHAR(1000) NOT NULL CONSTRAINT [Poll_status_df] DEFAULT 'draft',
    [isLive] BIT NOT NULL CONSTRAINT [Poll_isLive_df] DEFAULT 0,
    [startedAt] DATETIME2,
    [whoFillOut] NVARCHAR(1000) NOT NULL CONSTRAINT [Poll_whoFillOut_df] DEFAULT 'lyGroup',
    [surveyorInfoFields] NVARCHAR(1000),
    [createdByUserId] NVARCHAR(1000) NOT NULL,
    [createdByFactory] NVARCHAR(1000) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Poll_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [Poll_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[PollQuestion] (
    [id] NVARCHAR(1000) NOT NULL,
    [pollId] NVARCHAR(1000) NOT NULL,
    [type] NVARCHAR(1000) NOT NULL,
    [label] NVARCHAR(1000) NOT NULL CONSTRAINT [PollQuestion_label_df] DEFAULT '',
    [order] INT NOT NULL,
    CONSTRAINT [PollQuestion_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[PollOption] (
    [id] NVARCHAR(1000) NOT NULL,
    [questionId] NVARCHAR(1000) NOT NULL,
    [label] NVARCHAR(1000) NOT NULL,
    [order] INT NOT NULL,
    CONSTRAINT [PollOption_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[PollVote] (
    [id] NVARCHAR(1000) NOT NULL,
    [questionId] NVARCHAR(1000) NOT NULL,
    [optionId] NVARCHAR(1000) NOT NULL,
    [votedByUserId] NVARCHAR(1000),
    [votedByFactory] NVARCHAR(1000),
    [votedAt] DATETIME2 NOT NULL CONSTRAINT [PollVote_votedAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [PollVote_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateTable
CREATE TABLE [dbo].[Guide] (
    [id] NVARCHAR(1000) NOT NULL,
    [title] NVARCHAR(1000) NOT NULL,
    [category] NVARCHAR(1000) NOT NULL,
    [readMinutes] INT NOT NULL,
    [pdfUrl] NVARCHAR(1000) NOT NULL,
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [Guide_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [updatedAt] DATETIME2 NOT NULL,
    CONSTRAINT [Guide_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Survey_status_idx] ON [dbo].[Survey]([status]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Survey_visibility_idx] ON [dbo].[Survey]([visibility]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [SurveyField_surveyId_order_idx] ON [dbo].[SurveyField]([surveyId], [order]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [SurveyResponse_surveyId_idx] ON [dbo].[SurveyResponse]([surveyId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [SurveyAnswer_responseId_idx] ON [dbo].[SurveyAnswer]([responseId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [SurveyAnswer_fieldId_idx] ON [dbo].[SurveyAnswer]([fieldId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [SurveyCheckIn_surveyId_idx] ON [dbo].[SurveyCheckIn]([surveyId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [Poll_status_idx] ON [dbo].[Poll]([status]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [PollQuestion_pollId_order_idx] ON [dbo].[PollQuestion]([pollId], [order]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [PollOption_questionId_order_idx] ON [dbo].[PollOption]([questionId], [order]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [PollVote_questionId_idx] ON [dbo].[PollVote]([questionId]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [PollVote_optionId_idx] ON [dbo].[PollVote]([optionId]);

-- AddForeignKey
ALTER TABLE [dbo].[SurveyField] ADD CONSTRAINT [SurveyField_surveyId_fkey] FOREIGN KEY ([surveyId]) REFERENCES [dbo].[Survey]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[SurveyCollaborator] ADD CONSTRAINT [SurveyCollaborator_surveyId_fkey] FOREIGN KEY ([surveyId]) REFERENCES [dbo].[Survey]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[SurveyResponse] ADD CONSTRAINT [SurveyResponse_surveyId_fkey] FOREIGN KEY ([surveyId]) REFERENCES [dbo].[Survey]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[SurveyAnswer] ADD CONSTRAINT [SurveyAnswer_responseId_fkey] FOREIGN KEY ([responseId]) REFERENCES [dbo].[SurveyResponse]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[SurveyAnswer] ADD CONSTRAINT [SurveyAnswer_fieldId_fkey] FOREIGN KEY ([fieldId]) REFERENCES [dbo].[SurveyField]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[SurveyCheckIn] ADD CONSTRAINT [SurveyCheckIn_surveyId_fkey] FOREIGN KEY ([surveyId]) REFERENCES [dbo].[Survey]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[PollQuestion] ADD CONSTRAINT [PollQuestion_pollId_fkey] FOREIGN KEY ([pollId]) REFERENCES [dbo].[Poll]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[PollOption] ADD CONSTRAINT [PollOption_questionId_fkey] FOREIGN KEY ([questionId]) REFERENCES [dbo].[PollQuestion]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE [dbo].[PollVote] ADD CONSTRAINT [PollVote_questionId_fkey] FOREIGN KEY ([questionId]) REFERENCES [dbo].[PollQuestion]([id]) ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE [dbo].[PollVote] ADD CONSTRAINT [PollVote_optionId_fkey] FOREIGN KEY ([optionId]) REFERENCES [dbo].[PollOption]([id]) ON DELETE CASCADE ON UPDATE CASCADE;

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
