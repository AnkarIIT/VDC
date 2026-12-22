mod auth;
mod config;
mod db;
mod error;
mod models;
mod routes;

use std::net::SocketAddr;

use axum::{
    http::{header, HeaderValue, Method},
    routing::{get, post, put},
    Router,
};
use sqlx::{postgres::PgPoolOptions, PgPool};
use tower_http::{cors::CorsLayer, trace::TraceLayer};
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

use crate::config::AppConfig;

#[derive(Clone)]
pub struct AppState {
    pub pool: PgPool,
    pub config: AppConfig,
}

#[tokio::main]
async fn main() {
    let _ = dotenvy::dotenv();

    tracing_subscriber::registry()
        .with(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "vdc_backend=info,tower_http=info".into()),
        )
        .with(tracing_subscriber::fmt::layer())
        .init();

    let config = match AppConfig::from_env() {
        Ok(cfg) => cfg,
        Err(err) => {
            tracing::error!("Configuration error: {}", err);
            std::process::exit(1);
        }
    };

    if config.dev_auth_mode {
        tracing::warn!(
            "DEV_AUTH_MODE is enabled because SUPABASE_JWT_SECRET is unset. Do not use in production."
        );
    }

    let pool = match PgPoolOptions::new()
        .max_connections(10)
        .connect(&config.database_url)
        .await
    {
        Ok(pool) => pool,
        Err(err) => {
            tracing::error!("Failed to connect to PostgreSQL: {}", err);
            std::process::exit(1);
        }
    };

    let allowed_origins: Vec<HeaderValue> = config
        .allowed_origins
        .iter()
        .filter_map(|origin| HeaderValue::from_str(origin).ok())
        .collect();

    let cors = CorsLayer::new()
        .allow_origin(allowed_origins)
        .allow_methods([Method::GET, Method::POST, Method::PUT, Method::OPTIONS])
        .allow_headers([
            header::AUTHORIZATION,
            header::CONTENT_TYPE,
            header::ACCEPT,
            header::HeaderName::from_static("x-dev-user-id"),
            header::HeaderName::from_static("x-dev-user-email"),
        ]);

    let state = AppState {
        pool,
        config: config.clone(),
    };

    let app = Router::new()
        .route("/api/health", get(routes::health))
        .route("/api/public/preview", get(routes::get_public_preview))
        .route("/api/me", get(routes::get_me))
        .route("/api/profile", put(routes::put_profile))
        .route("/api/announcements", get(routes::get_announcements))
        .route("/api/events", get(routes::get_events))
        .route("/api/events/:id", get(routes::get_event))
        .route("/api/events/:id/register", post(routes::register_event))
        .route("/api/my-events", get(routes::get_my_events))
        .route(
            "/api/bafb-interest",
            get(routes::get_bafb_interest).post(routes::post_bafb_interest),
        )
        .layer(cors)
        .layer(TraceLayer::new_for_http())
        .with_state(state);

    let addr = SocketAddr::from(([0, 0, 0, 0], config.port));
    tracing::info!("VDC API listening on {}", addr);

    let listener = match tokio::net::TcpListener::bind(addr).await {
        Ok(l) => l,
        Err(err) => {
            tracing::error!("Failed to bind address {}: {}", addr, err);
            std::process::exit(1);
        }
    };

    if let Err(err) = axum::serve(listener, app).await {
        tracing::error!("Server error: {}", err);
        std::process::exit(1);
    }
}
