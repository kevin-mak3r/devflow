$ErrorActionPreference = "Stop"
Push-Location $PSScriptRoot
$previous = @{}
try {
    $entries = Get-Content -LiteralPath .env
    foreach ($key in "ConnectionStrings__DefaultConnection", "Jwt__SecretKey") {
        $entry = @($entries | Where-Object { $_.StartsWith("$key=") })
        if ($entry.Count -ne 1) { throw "Configura $key en .env" }
        $previous[$key] = [Environment]::GetEnvironmentVariable($key)
        $value = $entry[0].Substring($key.Length + 1).Trim().Trim("'").Trim('"')
        [Environment]::SetEnvironmentVariable($key, $value)
    }
    dotnet run --project src/DevFlow.Api --launch-profile http
    if ($LASTEXITCODE) { throw "Error de arranque de DevFlow" }
} finally {
    foreach ($key in $previous.Keys) {
        [Environment]::SetEnvironmentVariable($key, $previous[$key])
    }
    Pop-Location
}