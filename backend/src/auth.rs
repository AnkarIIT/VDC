use axum::{
    async_trait,
    extract::FromRequestParts,
    http::{header::AUTHORIZATION, request::Parts},
};
use jsonwebtoken::{decode, Algorithm, DecodingKey, Validation};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::{error::ApiError, AppState};

#[derive(Debug, Clone)]
pub struct AuthUser {
    pub user_id: Uuid,
    pub email: String,
}

#[derive(Debug, Serialize, Deserialize)]
struct SupabaseClaims {
    sub: String,
    email: Option<String>,
    exp: Option<usize>,
    aud: Option<serde_json::Value>,
}

/// Validates bearer JWT tokens against Supabase Auth (HS256) in production.
/// When `DEV_AUTH_MODE=true` and `SUPABASE_JWT_SECRET` is unset, reviewers may
/// authenticate using `Authorization: Bearer dev:<uuid>:<email>` or the
/// `x-dev-user-id` / `x-dev-user-email` headers for immediate local testing.
#[async_trait]
impl FromRequestParts<AppState> for AuthUser {
    type Rejection = ApiError;

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> Result<Self, Self::Rejection> {
        let auth_header = parts
            .headers
            .get(AUTHORIZATION)
            .and_then(|value| value.to_str().ok());

        if let Some(secret) = &state.config.supabase_jwt_secret {
            let header = auth_header.ok_or_else(|| {
                ApiError::Unauthorized("Missing Authorization Bearer token".to_string())
            })?;

            let token = header.strip_prefix("Bearer ").ok_or_else(|| {
                ApiError::Unauthorized("Authorization header must use Bearer scheme".to_string())
            })?;

            let mut validation = Validation::new(Algorithm::HS256);
            // Supabase sets aud="authenticated" for logged-in member tokens.
            validation.set_audience(&["authenticated"]);

            let token_data = decode::<SupabaseClaims>(
                token,
                &DecodingKey::from_secret(secret.as_bytes()),
                &validation,
            )
            .map_err(|_| ApiError::Unauthorized("Invalid or expired session token".to_string()))?;

            let user_id = Uuid::parse_str(&token_data.claims.sub).map_err(|_| {
                ApiError::Unauthorized("Token subject claim is not a valid UUID".to_string())
            })?;

            let email = token_data
                .claims
                .email
                .filter(|e| !e.trim().is_empty())
                .ok_or_else(|| {
                    ApiError::Unauthorized("Token missing required email claim".to_string())
                })?;

            return Ok(AuthUser { user_id, email });
        }

        // Explicitly gated local reviewer fallback when Supabase env vars are absent.
        if state.config.dev_auth_mode {
            if let Some(token) = auth_header.and_then(|h| h.strip_prefix("Bearer ")) {
                if let Some(rest) = token.strip_prefix("dev:") {
                    let mut segments = rest.splitn(2, ':');
                    if let (Some(id_str), Some(email_str)) = (segments.next(), segments.next()) {
                        let user_id = Uuid::parse_str(id_str.trim()).map_err(|_| {
                            ApiError::Unauthorized("Invalid dev user UUID".to_string())
                        })?;
                        let email = email_str.trim().to_lowercase();
                        if !email.contains('@') {
                            return Err(ApiError::Unauthorized(
                                "Invalid dev user email".to_string(),
                            ));
                        }
                        return Ok(AuthUser { user_id, email });
                    }
                }
            }

            let dev_id = parts
                .headers
                .get("x-dev-user-id")
                .and_then(|v| v.to_str().ok());
            let dev_email = parts
                .headers
                .get("x-dev-user-email")
                .and_then(|v| v.to_str().ok());

            if let (Some(id_str), Some(email_str)) = (dev_id, dev_email) {
                let user_id = Uuid::parse_str(id_str.trim())
                    .map_err(|_| ApiError::Unauthorized("Invalid x-dev-user-id".to_string()))?;
                return Ok(AuthUser {
                    user_id,
                    email: email_str.trim().to_lowercase(),
                });
            }
        }

        Err(ApiError::Unauthorized(
            "Valid authentication credentials are required".to_string(),
        ))
    }
}
