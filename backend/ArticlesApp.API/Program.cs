using ArticlesApp.API.Configuration;
using ArticlesApp.API.Data;
using ArticlesApp.API.HealthChecks;
using ArticlesApp.API.Models;
using ArticlesApp.API.Middleware;
using ArticlesApp.API.Services;
using ArticlesApp.API.Services.AI;
using ArticlesApp.API.Services.AI.Providers;
using ArticlesApp.API.Services.AI.Llm;
using Microsoft.Extensions.DependencyInjection;

using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using System.Text;
using System.Text.Json;
using Ganss.Xss;

using System.Linq;
using System.IO;
using System.Net;
using System.Security.Claims;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.RateLimiting;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();

// Load .env from repo root to populate environment variables (e.g., GEMINI_API_KEY)
try
{
    var currentDir = Directory.GetCurrentDirectory();
    // Try project dir, solution root, and its parent
    var candidates = new[]
    {
        Path.Combine(currentDir, ".env"),
        Path.GetFullPath(Path.Combine(currentDir, "..", "..", ".env")),
        Path.GetFullPath(Path.Combine(currentDir, "..", ".env"))
    };
    var envPath = candidates.FirstOrDefault(File.Exists);
    if (envPath is not null)
    {
        foreach (var line in File.ReadAllLines(envPath))
        {
            var trimmed = line.Trim();
            if (string.IsNullOrWhiteSpace(trimmed) || trimmed.StartsWith("#")) continue;
            var idx = trimmed.IndexOf('=');
            if (idx <= 0) continue;
            var key = trimmed.Substring(0, idx).Trim();
            var value = trimmed.Substring(idx + 1).Trim().Trim('"');
            if (!string.IsNullOrWhiteSpace(key))
            {
                Environment.SetEnvironmentVariable(key, value);
            }
        }
    }
}
catch { /* ignore .env loading errors */ }

// Swagger configuration with JWT support
builder.Services.AddSwaggerGen(options =>
{
    options.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Articles Publishing API",
        Version = "v1",
        Description = "API for articles publishing platform with user management"
    });

    options.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        Description = "JWT Authorization header using the Bearer scheme.",
        Name = "Authorization",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Scheme = "bearer"
    });

    options.AddSecurityRequirement(document => new OpenApiSecurityRequirement
    {
        [new OpenApiSecuritySchemeReference("Bearer", document)] = new List<string>()
    });
});

// Database configuration
var connectionString = Environment.GetEnvironmentVariable("DB_CONNECTION")
    ?? builder.Configuration.GetConnectionString("DefaultConnection");

if (string.IsNullOrWhiteSpace(connectionString))
{
    if (!builder.Environment.IsDevelopment())
    {
        throw new InvalidOperationException(
            "Database connection string is not configured. Set DB_CONNECTION in .env " +
            "or ConnectionStrings__DefaultConnection in the environment.");
    }

    // Lets the app run locally without installing PostgreSQL.
    var localDatabase = Path.Combine(builder.Environment.ContentRootPath, "articles-local.db");
    builder.Services.AddDbContext<ApplicationDbContext>(options =>
        options.UseSqlite($"Data Source={localDatabase}"));
}
else
{
    builder.Services.AddDbContext<ApplicationDbContext>(options =>
        options.UseNpgsql(connectionString));
}

// Identity configuration
builder.Services.AddIdentity<ApplicationUser, IdentityRole>(options =>
{
    options.User.RequireUniqueEmail = true;
})
.AddEntityFrameworkStores<ApplicationDbContext>()
.AddDefaultTokenProviders();



// JWT Authentication
var jwtSettings = builder.Configuration.GetSection("JwtSettings");
var secretKey = Environment.GetEnvironmentVariable("JWT_SECRET_KEY") ?? jwtSettings["SecretKey"];
var issuer = Environment.GetEnvironmentVariable("JWT_ISSUER") ?? jwtSettings["Issuer"];
var audience = Environment.GetEnvironmentVariable("JWT_AUDIENCE") ?? jwtSettings["Audience"];

if (string.IsNullOrWhiteSpace(secretKey) || string.IsNullOrWhiteSpace(issuer) || string.IsNullOrWhiteSpace(audience))
{
    throw new InvalidOperationException("JWT settings are not fully configured. Set JWT_SECRET_KEY in .env or the environment.");
}

if (Encoding.UTF8.GetByteCount(secretKey) < 32)
{
    throw new InvalidOperationException("JWT secret key must be at least 32 bytes long.");
}

// AuthService signs tokens from configuration, so it must use the same values validated here.
builder.Configuration["JwtSettings:SecretKey"] = secretKey;
builder.Configuration["JwtSettings:Issuer"] = issuer;
builder.Configuration["JwtSettings:Audience"] = audience;

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidIssuer = issuer,
        ValidAudience = audience,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secretKey)),
        ClockSkew = TimeSpan.Zero
    };

    // A JWT outlives account changes, so check the current account state on every request.
    options.Events = new JwtBearerEvents
    {
        OnTokenValidated = async context =>
        {
            var userId = context.Principal?.FindFirstValue(ClaimTypes.NameIdentifier);
            var userManager = context.HttpContext.RequestServices.GetRequiredService<UserManager<ApplicationUser>>();
            var user = userId is null ? null : await userManager.FindByIdAsync(userId);

            if (user is null || !user.IsActive)
            {
                context.Fail("The account no longer exists or has been deactivated.");
                return;
            }

            if (context.Principal!.Identity is ClaimsIdentity identity)
            {
                foreach (var roleClaim in identity.FindAll(ClaimTypes.Role).ToList())
                {
                    identity.RemoveClaim(roleClaim);
                }

                foreach (var role in await userManager.GetRolesAsync(user))
                {
                    identity.AddClaim(new Claim(ClaimTypes.Role, role));
                }
            }
        }
    };
});

// Authorization policies
builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("AdminOnly", policy => policy.RequireRole("Admin"));
    options.AddPolicy("AuthorOrAdmin", policy => policy.RequireRole("Author", "Admin"));
});

// Configuration Settings
builder.Services.Configure<AISettings>(builder.Configuration.GetSection("AISettings"));
builder.Services.PostConfigure<AISettings>(settings =>
{
    // API keys come from the environment / .env (OPENAI_API_KEY, GEMINI_API_KEY).
    static string? Env(string name) => Environment.GetEnvironmentVariable(name) is { Length: > 0 } v ? v : null;
    settings.OpenAIApiKey = Env("OPENAI_API_KEY") ?? settings.OpenAIApiKey;
    settings.OpenAIModel = Env("OPENAI_MODEL") ?? settings.OpenAIModel;
    settings.OpenAIBaseUrl = Env("OPENAI_BASE_URL") ?? settings.OpenAIBaseUrl;
    settings.GeminiApiKey = Env("GEMINI_API_KEY") ?? settings.GeminiApiKey;
    settings.GeminiModel = Env("GEMINI_MODEL") ?? settings.GeminiModel;
    settings.DefaultProvider = Env("AI_PROVIDER") ?? settings.DefaultProvider;
});

// Google sign-in
builder.Services.Configure<GoogleAuthSettings>(builder.Configuration.GetSection("GoogleAuth"));
builder.Services.PostConfigure<GoogleAuthSettings>(settings =>
{
    settings.ClientId = Environment.GetEnvironmentVariable("GOOGLE_CLIENT_ID") ?? settings.ClientId;
    settings.BootstrapAdminEmail = Environment.GetEnvironmentVariable("ADMIN_EMAIL") ?? settings.BootstrapAdminEmail;
});
builder.Services.AddScoped<IGoogleTokenValidator, GoogleTokenValidator>();

// Rate limiting (per client IP)
static string ClientKey(HttpContext context) => context.Connection.RemoteIpAddress?.ToString() ?? "unknown";
static FixedWindowRateLimiterOptions PerMinute(int permitLimit) => new()
{
    PermitLimit = permitLimit,
    Window = TimeSpan.FromMinutes(1),
    QueueLimit = 0
};

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(context =>
        RateLimitPartition.GetFixedWindowLimiter(ClientKey(context), _ => PerMinute(300)));
    options.AddPolicy("auth", context =>
        RateLimitPartition.GetFixedWindowLimiter(ClientKey(context), _ => PerMinute(10)));
    options.AddPolicy("ai", context =>
        RateLimitPartition.GetFixedWindowLimiter(ClientKey(context), _ => PerMinute(60)));
    // LLM calls cost money: limit them per signed-in user (falling back to IP).
    options.AddPolicy("llm", context =>
        RateLimitPartition.GetFixedWindowLimiter(
            context.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? ClientKey(context),
            _ => PerMinute(builder.Configuration.GetValue("AISettings:RequestsPerMinute", 20))));
});

// The API is only reachable through the Caddy proxy, which sets X-Forwarded-For.
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.ForwardLimit = 1;
    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
});

// HTML Sanitizer
builder.Services.AddSingleton<IHtmlSanitizer>(_ => ArticleHtmlSanitizer.Create());

// Health Checks
builder.Services.AddHealthChecks()
    .AddCheck<DatabaseHealthCheck>("database", tags: new[] { "db", "sql" });



// Application services
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IUserService, UserService>();
builder.Services.AddScoped<IArticleService, ArticleService>();
builder.Services.AddScoped<ICommentService, CommentService>();
builder.Services.AddScoped<IUploadService, UploadService>();
builder.Services.AddScoped<IAuditLogService, AuditLogService>();

// AI Provider Factory and Providers
builder.Services.AddScoped<AIProviderFactory>();
builder.Services.AddScoped<LocalSummarizationProvider>();
builder.Services.AddScoped<GeminiSummarizationProvider>();

// AI Services - Existing
builder.Services.AddScoped<IAISearchService, AISearchService>();
builder.Services.AddScoped<IAIWritingAssistantService, AIWritingAssistantService>();
builder.Services.AddScoped<IRecommendationService, RecommendationService>();

// AI Services - New (Free)
builder.Services.AddScoped<IContentModerationService, ContentModerationService>();
builder.Services.AddScoped<IAnalyticsService, AnalyticsService>();
builder.Services.AddScoped<IPlagiarismService, PlagiarismService>();
builder.Services.AddScoped<ISummarizationService, SummarizationService>();

// Academic LLM tools (OpenAI / Gemini with local fallback)
builder.Services.AddMemoryCache();
builder.Services.AddSingleton<ILlmClient, OpenAILlmClient>();
builder.Services.AddSingleton<ILlmClient, GeminiLlmClient>();
builder.Services.AddSingleton<ILlmClientResolver, LlmClientResolver>();
builder.Services.AddScoped<IAcademicAssistantService, AcademicAssistantService>();

// Books
builder.Services.AddScoped<IBookService, BookService>();

// Admin Services
builder.Services.AddScoped<IAdminAnalyticsService, AdminAnalyticsService>();

builder.Services.AddHttpClient();

// CORS
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? Array.Empty<string>();
builder.Services.AddCors(options =>
{
    options.AddPolicy("ConfiguredCors", policy =>
    {
        if (allowedOrigins.Length == 0)
        {
            // WARNING: AllowAnyOrigin should only be used in development
            if (builder.Environment.IsProduction())
            {
                throw new InvalidOperationException(
                    "CORS AllowAnyOrigin is not allowed in production. " +
                    "Please configure Cors:AllowedOrigins in appsettings.json or environment variables.");
            }
            
            Console.WriteLine("⚠️  WARNING: CORS is configured to allow ANY origin. This should only be used in development!");
            policy.AllowAnyOrigin();
        }
        else
        {
            policy.WithOrigins(allowedOrigins)
                  .AllowCredentials();
        }

        policy.AllowAnyHeader()
              .AllowAnyMethod();
    });
});

var app = builder.Build();

// Configure the HTTP request pipeline
app.UseForwardedHeaders();
app.Use(async (context, next) =>
{
    var headers = context.Response.Headers;
    headers["X-Content-Type-Options"] = "nosniff";
    headers["X-Frame-Options"] = "DENY";
    headers["Referrer-Policy"] = "no-referrer";
    await next();
});

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "Articles API v1");
    });
}

app.UseGlobalExceptionHandler();
app.UseHttpsRedirection();
app.UseCors("ConfiguredCors");
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.UseStaticFiles(); // For serving uploaded files

// Health Check Endpoints
app.MapHealthChecks("/health", new HealthCheckOptions
{
    ResponseWriter = async (context, report) =>
    {
        context.Response.ContentType = "application/json";
        var result = JsonSerializer.Serialize(new
        {
            status = report.Status.ToString(),
            checks = report.Entries.Select(e => new
            {
                name = e.Key,
                status = e.Value.Status.ToString(),
                description = e.Value.Description,
                duration = e.Value.Duration.ToString()
            }),
            totalDuration = report.TotalDuration.ToString()
        });
        await context.Response.WriteAsync(result);
    }
});

app.MapHealthChecks("/health/ready", new HealthCheckOptions
{
    Predicate = check => check.Tags.Contains("ready")
});

app.MapGet("/health/live", () => Results.Ok(new { status = "Healthy" }));

app.MapControllers();

// Apply migrations and seed roles. A failure here must stop startup: the app cannot run without its schema.
using (var scope = app.Services.CreateScope())
{
    var services = scope.ServiceProvider;
    var context = services.GetRequiredService<ApplicationDbContext>();
    if (context.Database.IsNpgsql())
    {
        await context.Database.MigrateAsync();
    }
    else
    {
        // The migrations are PostgreSQL-specific; the local SQLite file is built from the model.
        await context.Database.EnsureCreatedAsync();
    }

    await SeedData.Initialize(services);

    if (app.Environment.IsDevelopment() && app.Configuration.GetValue<bool>("DevTools:SeedSampleData"))
    {
        await DevDataSeeder.SeedAsync(services);
    }
}

app.Run();
