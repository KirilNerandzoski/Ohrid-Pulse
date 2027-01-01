namespace OhridPulse.Api.Services;

public enum ServiceErrorType
{
    None,
    Validation,
    NotFound,
    Conflict,
    Unauthorized,
    Forbidden
}

public sealed record ServiceResult<T>(
    T? Value,
    ServiceErrorType ErrorType,
    string? ErrorMessage)
{
    public bool IsSuccess => ErrorType == ServiceErrorType.None;

    public static ServiceResult<T> Ok(T value) =>
        new(value, ServiceErrorType.None, null);

    public static ServiceResult<T> ValidationError(string message) =>
        new(default, ServiceErrorType.Validation, message);

    public static ServiceResult<T> NotFound(string message) =>
        new(default, ServiceErrorType.NotFound, message);

    public static ServiceResult<T> Conflict(string message) =>
        new(default, ServiceErrorType.Conflict, message);

    public static ServiceResult<T> Unauthorized(string message) =>
        new(default, ServiceErrorType.Unauthorized, message);

    public static ServiceResult<T> Forbidden(string message) =>
        new(default, ServiceErrorType.Forbidden, message);
}
