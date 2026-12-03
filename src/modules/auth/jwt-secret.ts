import { ConfigService } from "@nestjs/config";

const developmentSecret = "chabondhu_dev_secret_key_change_in_production";

export function jwtSecret(config: ConfigService): string {
  const secret = config.get<string>("JWT_BEARER_SECRET");
  const production =
    config.get("NODE_ENV") === "production" || config.get("APP_ENV") === "prod";
  if (
    production &&
    (!secret || secret.trim().length < 32 || secret === developmentSecret)
  ) {
    throw new Error(
      "Production requires a private JWT_BEARER_SECRET of at least 32 characters.",
    );
  }
  return secret || developmentSecret;
}
