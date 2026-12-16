using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;

namespace DevFlow.Infrastructure.Persistence;

public class DevFlowDbContextFactory : IDesignTimeDbContextFactory<DevFlowDbContext>
{
    public DevFlowDbContext CreateDbContext(string[] args)
    {
        var optionsBuilder = new DbContextOptionsBuilder<DevFlowDbContext>();
        
        // Cadena de diseño para migraciones locales por defecto
        var connectionString = System.Environment.GetEnvironmentVariable("ConnectionStrings__DefaultConnection") ?? throw new System.InvalidOperationException("Missing DB configuration");

        optionsBuilder.UseNpgsql(connectionString, b =>
        {
            b.MigrationsAssembly("DevFlow.Infrastructure");
        });

        return new DevFlowDbContext(optionsBuilder.Options);
    }
}
