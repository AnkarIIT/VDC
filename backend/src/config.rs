use std::env;

#[derive(Clone, Debug)]
pub struct AppConfig {
    pub port: u16,
    pub database_url: String,
    pub allowed_origins: Vec<String>,
    pub supabase_jwt_secret: Option<String>,
    pub dev_auth_mode: bool,
}

impl AppConfig {
    pub fn from_env() -> Result<Self, String> {
        let port = env::var("PORT")
            .unwrap_or_else(|_| "8080".to_string())
            .parse::<u16>()
            .map_err(|_| "PORT must be a valid u16 integer".to_string())?;

        let database_url = env::var("DATABASE_URL")
            .map_err(|_| "DATABASE_URL environment variable is required".to_string())?;

        let allowed_origins = env::var("ALLOWED_ORIGINS")
            .unwrap_or_else(|_| "http://localhost:3000,http://localhost:5173".to_string())
            .split(',')
            .map(|origin| origin.trim().to_string())
            .filter(|origin| !origin.is_empty())
            .collect();

        let supabase_jwt_secret = env::var("SUPABASE_JWT_SECRET")
            .ok()
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty());

        let dev_auth_mode = env::var("DEV_AUTH_MODE")
            .map(|v| matches!(v.to_lowercase().as_str(), "1" | "true" | "yes"))
            .unwrap_or(false)
            && supabase_jwt_secret.is_none();

        if supabase_jwt_secret.is_none() && !dev_auth_mode {
            return Err(
                "Either SUPABASE_JWT_SECRET must be set, or DEV_AUTH_MODE=true for local testing"
                    .to_string(),
            );
        }

        Ok(Self {
            port,
            database_url,
            allowed_origins,
            supabase_jwt_secret,
            dev_auth_mode,
        })
    }
}
