BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[LoginHistory] (
    [id] NVARCHAR(1000) NOT NULL,
    [userId] NVARCHAR(1000) NOT NULL,
    [factory] NVARCHAR(1000) NOT NULL,
    [loginMethod] NVARCHAR(1000) NOT NULL,
    [success] BIT NOT NULL,
    [failureReason] NVARCHAR(1000),
    [userAgent] NVARCHAR(1000),
    [ipAddress] NVARCHAR(1000),
    [loggedInAt] DATETIME2 NOT NULL CONSTRAINT [LoginHistory_loggedInAt_df] DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT [LoginHistory_pkey] PRIMARY KEY CLUSTERED ([id])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [LoginHistory_userId_factory_idx] ON [dbo].[LoginHistory]([userId], [factory]);

-- CreateIndex
CREATE NONCLUSTERED INDEX [LoginHistory_loggedInAt_idx] ON [dbo].[LoginHistory]([loggedInAt]);

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
