using ArticlesApp.API.Configuration;
using Microsoft.Extensions.Options;

namespace ArticlesApp.API.Services.AI.Llm;

public class LlmClientResolver : ILlmClientResolver
{
    private readonly IReadOnlyList<ILlmClient> _clients;
    private readonly AISettings _settings;

    public LlmClientResolver(IEnumerable<ILlmClient> clients, IOptions<AISettings> settings)
    {
        _clients = clients.ToList();
        _settings = settings.Value;
    }

    public IReadOnlyList<ILlmClient> All => _clients;

    public ILlmClient? Resolve(string? preferredProvider = null)
    {
        var wanted = string.IsNullOrWhiteSpace(preferredProvider) ? _settings.DefaultProvider : preferredProvider;

        if (string.Equals(wanted, "Local", StringComparison.OrdinalIgnoreCase))
        {
            return null;
        }

        if (!string.IsNullOrWhiteSpace(wanted))
        {
            var match = _clients.FirstOrDefault(c =>
                c.IsConfigured && string.Equals(c.ProviderName, wanted, StringComparison.OrdinalIgnoreCase));
            if (match != null) return match;
        }

        return _clients.FirstOrDefault(c => c.IsConfigured);
    }
}
