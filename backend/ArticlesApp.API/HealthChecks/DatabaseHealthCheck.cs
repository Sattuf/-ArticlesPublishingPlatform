using ArticlesApp.API.Data;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace ArticlesApp.API.HealthChecks;

/// <summary>
/// Veritabanı bağlantısının sağlık kontrolü
/// </summary>
public class DatabaseHealthCheck : IHealthCheck
{
    private readonly ApplicationDbContext _context;
    private readonly ILogger<DatabaseHealthCheck> _logger;

    public DatabaseHealthCheck(ApplicationDbContext context, ILogger<DatabaseHealthCheck> logger)
    {
        _context = context;
        _logger = logger;
    }

    public async Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context,
        CancellationToken cancellationToken = default)
    {
        try
        {
            // Veritabanına bağlanmayı dene
            await _context.Database.CanConnectAsync(cancellationToken);

            return HealthCheckResult.Healthy("Veritabanı bağlantısı sağlıklı");
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Database health check failed");
            return HealthCheckResult.Unhealthy(
                "Veritabanı bağlantısı başarısız",
                ex);
        }
    }
}
