export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public fieldErrors?: Record<string, string>,
    public raw?: unknown,
    public messageKey?: string,
    public messageParams?: Record<string, unknown>,
    public fields?: string[]
  ) {
    super(message);
    this.name = "ApiError";
  }
}
