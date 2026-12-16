using DevFlow.Application.Interfaces;
using DevFlow.Infrastructure.Persistence;
using DevFlow.Infrastructure.Security;
using DevFlow.Infrastructure.Services;
using DevFlow.Api.Middleware;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

// Logging
builder.Logging.ClearProviders();
builder.Logging.AddConsole();
if (builder.Environment.IsDevelopment()) builder.Logging.AddDebug();
if (builder.Environment.IsProduction())
{
    builder.WebHost.ConfigureKestrel(server => server.AddServerHeader = false);
    builder.Logging.AddFilter("Microsoft.EntityFrameworkCore.Database.Command", LogLevel.Warning);
    if (int.TryParse(builder.Configuration["PORT"], out var port) && port is > 0 and <= 65535)
        builder.WebHost.UseUrls($"http://0.0.0.0:{port}");
}

// Configuración de PostgreSQL (Local o Supabase) - Se omite si está en entorno de Testing y ya se configuró InMemory
if (builder.Environment.EnvironmentName != "Testing")
{
    var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
    ArgumentException.ThrowIfNullOrWhiteSpace(connectionString);

    builder.Services.AddDbContextPool<DevFlowDbContext>(options =>
    {
        options.UseNpgsql(connectionString, npgsqlOptions =>
        {
            npgsqlOptions.MigrationsAssembly("DevFlow.Infrastructure");
            npgsqlOptions.EnableRetryOnFailure(maxRetryCount: 3, maxRetryDelay: TimeSpan.FromSeconds(5), errorCodesToAdd: null);
        });
    }, poolSize: 16);
}

// Inyección de Dependencias
builder.Services.AddSingleton<IPasswordHasher, PasswordHasher>();

var jwtSecret = builder.Configuration["Jwt:SecretKey"] ?? throw new System.InvalidOperationException("Missing JWT configuration");
if (string.IsNullOrWhiteSpace(jwtSecret) || Encoding.UTF8.GetByteCount(jwtSecret) < 32)
    throw new InvalidOperationException("Jwt__SecretKey debe contener al menos 32 bytes.");
var jwtIssuer = builder.Configuration["Jwt:Issuer"] ?? "DevFlowApi";
var jwtAudience = builder.Configuration["Jwt:Audience"] ?? "DevFlowClient";

builder.Services.AddSingleton<IJwtTokenGenerator>(new JwtTokenGenerator(jwtSecret, jwtIssuer, jwtAudience));

builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IOrganizationService, OrganizationService>();
builder.Services.AddScoped<IProjectService, ProjectService>();
builder.Services.AddScoped<ITaskService, TaskService>();
builder.Services.AddScoped<IDashboardService, DashboardService>();

// CORS para Frontend React
builder.Services.AddCors(options =>
{
    options.AddPolicy("DevFlowCorsPolicy", policy =>
    {
        if (builder.Environment.IsProduction())
        {
            var origin = builder.Configuration["FrontendOrigin"];
            if (string.IsNullOrWhiteSpace(origin)) return;
            if (!Uri.TryCreate(origin, UriKind.Absolute, out var uri) ||
                uri.Scheme != Uri.UriSchemeHttps || uri.GetLeftPart(UriPartial.Authority) != origin ||
                uri.UserInfo.Length != 0 || origin.Contains('*'))
                throw new InvalidOperationException("FrontendOrigin debe ser un origen HTTPS exacto.");
            policy.WithOrigins(origin);
        }
        else
        {
            policy.WithOrigins("http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173");
        }
        policy.WithHeaders("Authorization", "Content-Type")
              .WithMethods("GET", "POST", "PATCH", "DELETE");
    });
});

// Autenticación JWT Bearer
builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(options =>
{
    options.RequireHttpsMetadata = false;
    options.SaveToken = true;
    options.Events = new JwtBearerEvents
    {
        OnTokenValidated = async context =>
        {
            var id = context.Principal?.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value
                ?? context.Principal?.FindFirst("sub")?.Value;
            var db = context.HttpContext.RequestServices.GetRequiredService<DevFlowDbContext>();
            if (!Guid.TryParse(id, out var userId) ||
                !await db.Users.AnyAsync(u => u.Id == userId && u.IsActive, context.HttpContext.RequestAborted))
                context.Fail("Sesión no válida.");
        }
    };
    options.TokenValidationParameters = new TokenValidationParameters
    {
        ValidateIssuerSigningKey = true,
        IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtSecret)),
        ValidateIssuer = true,
        ValidIssuer = jwtIssuer,
        ValidateAudience = true,
        ValidAudience = jwtAudience,
        ValidateLifetime = true,
        ClockSkew = TimeSpan.FromMinutes(1)
    };
});

builder.Services.AddAuthorization();
builder.Services.AddControllers();
if (builder.Environment.IsDevelopment())
{
    builder.Services.AddEndpointsApiExplorer();

    // Swagger / OpenAPI con soporte para Token Bearer
    builder.Services.AddSwaggerGen(c =>
    {
        c.SwaggerDoc("v1", new OpenApiInfo
        {
            Title = "DevFlow Enterprise Management API",
            Version = "v1",
            Description = "API REST empresarial para gestión de proyectos, tableros Kanban, equipos y productividad."
        });

        c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
        {
            Description = "Encabezado de autorización JWT. Ejemplo: \"Authorization: Bearer {token}\"",
            Name = "Authorization",
            In = ParameterLocation.Header,
            Type = SecuritySchemeType.Http,
            Scheme = "Bearer"
        });

        c.AddSecurityRequirement(new OpenApiSecurityRequirement
        {
            {
                new OpenApiSecurityScheme
                {
                    Reference = new OpenApiReference
                    {
                        Type = ReferenceType.SecurityScheme,
                        Id = "Bearer"
                    }
                },
                Array.Empty<string>()
            }
        });
    });
}

var app = builder.Build();

// Middleware Global de Excepciones
app.UseMiddleware<ExceptionHandlingMiddleware>();

if (app.Environment.IsDevelopment())
{
    // Swagger habilitado
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "DevFlow API v1");
        c.RoutePrefix = "swagger";
    });
}

app.UseCors("DevFlowCorsPolicy");

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

// Health Check Endpoint
app.MapGet("/health", () => Results.Ok(new
{
    Status = "Healthy",
    Application = "DevFlow API",
    Timestamp = DateTime.UtcNow
}));

// Auto-migración en arranque si la base de datos está accesible
if (app.Environment.EnvironmentName != "Testing")
{
    using var scope = app.Services.CreateScope();
    var db = scope.ServiceProvider.GetRequiredService<DevFlowDbContext>();
    db.Database.Migrate();
}

app.Run();

public partial class Program { }
