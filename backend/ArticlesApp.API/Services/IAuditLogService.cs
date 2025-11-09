namespace ArticlesApp.API.Services;

public interface IAuditLogService
{
    Task LogAsync(string actorId, string actionType, string resourceType, string? resourceId = null, string? data = null);
}
