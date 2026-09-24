BEGIN TRY

BEGIN TRAN;

-- CreateTable
CREATE TABLE [dbo].[UserSession] (
    [id] NVARCHAR(1000) NOT NULL,
    [userId] NVARCHAR(1000) NOT NULL,
    [factory] NVARCHAR(1000) NOT NULL,
    [refreshTokenHash] NVARCHAR(1000) NOT NULL,
    [loginMethod] NVARCHAR(1000) NOT NULL,
    [userAgent] NVARCHAR(1000),
    [ipAddress] NVARCHAR(1000),
    [createdAt] DATETIME2 NOT NULL CONSTRAINT [UserSession_createdAt_df] DEFAULT CURRENT_TIMESTAMP,
    [lastUsedAt] DATETIME2 NOT NULL CONSTRAINT [UserSession_lastUsedAt_df] DEFAULT CURRENT_TIMESTAMP,
    [expiresAt] DATETIME2 NOT NULL,
    [revokedAt] DATETIME2,
    CONSTRAINT [UserSession_pkey] PRIMARY KEY CLUSTERED ([id]),
    CONSTRAINT [UserSession_refreshTokenHash_key] UNIQUE NONCLUSTERED ([refreshTokenHash])
);

-- CreateIndex
CREATE NONCLUSTERED INDEX [UserSession_userId_factory_idx] ON [dbo].[UserSession]([userId], [factory]);

COMMIT TRAN;

END TRY
BEGIN CATCH

IF @@TRANCOUNT > 0
BEGIN
    ROLLBACK TRAN;
END;
THROW

END CATCH
