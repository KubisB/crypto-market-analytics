using System.Net;
using System.Text.Json;
using CryptoMarketAnalytics.Api.Binance.Client;
using CryptoMarketAnalytics.Api.Domain;
using CryptoMarketAnalytics.Api.Synchronization;
using CryptoMarketAnalytics.Api.Tests.Binance;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Data.Sqlite;
using Microsoft.Extensions.DependencyInjection;

namespace CryptoMarketAnalytics.Api.Tests;

public class DataStatusEndpointTests : IDisposable
{
    private static readonly DailyCandle SampleCandle = new(
        new DateOnly(2026, 11, 2), 754.24m, 758.03m, 732.26m, 732.91m, 108635.607m, 81335469.84276m);

    // Yesterday, the last closed day, is 2026-11-02.
    private static readonly DateTimeOffset Now = new(2026, 11, 3, 12, 0, 0, TimeSpan.Zero);

    private readonly string _databasePath = Path.Combine(Path.GetTempPath(), $"crypto-market-analytics-tests-{Guid.NewGuid():N}.db");
    private WebApplicationFactory<Program>? _factory;

    [Fact]
    public async Task Get_ReturnsConfiguredDatesAndEmptySymbolsBeforeSync()
    {
        var client = CreateClient(new StubBinanceClient(() => []));

        var response = await client.GetAsync("/api/data-status");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var root = json.RootElement;

        Assert.Equal("2026-11-02", root.GetProperty("lastClosedDate").GetString());
        Assert.Equal("2023-01-01", root.GetProperty("analysisStartDate").GetString());
        Assert.Equal("2022-06-15", root.GetProperty("earliestDate").GetString());

        var symbols = root.GetProperty("symbols").EnumerateArray().ToList();
        Assert.Equal(2, symbols.Count);
        Assert.All(symbols, s => Assert.False(s.GetProperty("isUpToDate").GetBoolean()));
    }

    [Fact]
    public async Task Get_MarksSymbolsUpToDateAfterSynchronisation()
    {
        var client = CreateClient(new StubBinanceClient(() => [SampleCandle]));

        await using (var scope = _factory!.Services.CreateAsyncScope())
        {
            await scope.ServiceProvider.GetRequiredService<DailyCandleSynchronizer>().SyncAllAsync();
        }

        var response = await client.GetAsync("/api/data-status");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);

        using var json = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        var symbols = json.RootElement.GetProperty("symbols").EnumerateArray().ToList();

        Assert.Equal(2, symbols.Count);
        Assert.All(symbols, s =>
        {
            Assert.True(s.GetProperty("isUpToDate").GetBoolean());
            Assert.Equal("2026-11-02", s.GetProperty("lastDate").GetString());
            Assert.Equal("TRADING", s.GetProperty("exchangeStatus").GetString());
        });
    }

    public void Dispose()
    {
        _factory?.Dispose();
        SqliteConnection.ClearAllPools();
        if (File.Exists(_databasePath))
        {
            File.Delete(_databasePath);
        }
    }

    private HttpClient CreateClient(IBinanceClient binanceClient)
    {
        _factory = new WebApplicationFactory<Program>().WithWebHostBuilder(builder => builder
            .UseSetting("Storage:DatabasePath", _databasePath)
            .UseSetting("Synchronization:Enabled", "false")
            .ConfigureTestServices(services =>
            {
                services.AddSingleton(binanceClient);
                services.AddSingleton<TimeProvider>(new FixedTimeProvider(Now));
            }));
        return _factory.CreateClient();
    }

    private class StubBinanceClient(Func<IReadOnlyList<DailyCandle>> getCandles) : IBinanceClient
    {
        public Task<IReadOnlyList<DailyCandle>> GetDailyCandlesAsync(string symbol, DateOnly from, DateOnly to, CancellationToken cancellationToken = default) =>
            Task.FromResult(getCandles());

        public Task<string> GetSymbolStatusAsync(string symbol, CancellationToken cancellationToken = default) =>
            Task.FromResult("TRADING");
    }
}
