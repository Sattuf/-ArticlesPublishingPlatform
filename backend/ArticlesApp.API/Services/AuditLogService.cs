using ArticlesApp.API.Data;
using ArticlesApp.API.Models;

namespace ArticlesApp.API.Services;

public class AuditLogService : IAuditLogService
{
    private readonly ApplicationDbContext _context;

    public AuditLogService(ApplicationDbContext context)
    {
        _context = context;
    }

    public async Task LogAsync(string actorId, string actionType, string resourceType, string? resourceId = null, string? data = null)
    {
        var log = new AuditLog
        {
            ActorId = actorId,
            ActionType = actionType,
            ResourceType = resourceType,
            ResourceId = resourceId,
            Data = data
        };

        _context.AuditLogs.Add(log);
        await _context.SaveChangesAsync();
    }
}
