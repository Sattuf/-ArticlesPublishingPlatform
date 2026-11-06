namespace ArticlesApp.API.Configuration;

public class GoogleAuthSettings
{
    /// <summary>
    /// The OAuth client ID that Google ID tokens must be issued for.
    /// </summary>
    public string ClientId { get; set; } = string.Empty;

    /// <summary>
    /// The Google account that becomes Admin when it signs in, so a new
    /// installation has a first administrator without any stored password.
    /// </summary>
    public string BootstrapAdminEmail { get; set; } = string.Empty;
}
