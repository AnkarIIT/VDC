use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

pub const ALLOWED_INTERESTS: &[&str] = &[
    "Software Dev",
    "AI & ML",
    "Open Source",
    "Projects & Innovation",
    "Learning & Knowledge Sharing",
    "Community & Collaboration",
];

pub const ALLOWED_BAFB_TRACKS: &[&str] = &["Builder", "Student", "Researcher", "Mentor"];

#[derive(Debug, Clone, Serialize, FromRow)]
pub struct Profile {
    pub user_id: Uuid,
    pub email: String,
    pub full_name: String,
    pub institution: String,
    pub interests: Vec<String>,
    pub onboarding_completed: bool,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Deserialize)]
pub struct UpdateProfileRequest {
    pub full_name: String,
    pub institution: String,
    pub interests: Vec<String>,
    pub onboarding_completed: Option<bool>,
}

#[derive(Debug, Clone, Serialize, FromRow)]
pub struct Announcement {
    pub id: Uuid,
    pub title: String,
    pub body: String,
    pub tag: String,
    pub published_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, FromRow)]
pub struct EventRow {
    pub id: Uuid,
    pub slug: String,
    pub title: String,
    pub month_label: String,
    pub date_time: DateTime<Utc>,
    pub mode: String,
    pub location: String,
    pub summary: String,
    pub description: String,
    pub agenda: Vec<String>,
    pub capacity: i32,
    pub registered_count: i64,
    pub is_registered: bool,
    /// Working live website for the featured (next/spotlight) event, else None.
    pub live_url: Option<String>,
}

#[derive(Debug, Clone, Serialize, FromRow)]
pub struct RegisteredEvent {
    pub registration_id: Uuid,
    pub event_id: Uuid,
    pub slug: String,
    pub title: String,
    pub month_label: String,
    pub date_time: DateTime<Utc>,
    pub mode: String,
    pub location: String,
    pub summary: String,
    pub registered_at: DateTime<Utc>,
}

#[derive(Debug, Serialize)]
pub struct RegisterEventResponse {
    pub status: &'static str,
    pub already_registered: bool,
    pub registration_id: Uuid,
    pub event_id: Uuid,
    pub registered_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, FromRow)]
pub struct BafbInterest {
    pub id: Uuid,
    pub user_id: Uuid,
    pub track: String,
    pub note: String,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Deserialize)]
pub struct UpsertBafbInterestRequest {
    pub track: String,
    #[serde(default)]
    pub note: String,
}

#[derive(Debug, Serialize)]
pub struct HealthResponse {
    pub status: &'static str,
    pub service: &'static str,
    pub dev_auth_mode: bool,
}

#[derive(Debug, Clone, Serialize, FromRow)]
pub struct PublicEventPreview {
    pub id: Uuid,
    pub slug: String,
    pub title: String,
    pub month_label: String,
    pub date_time: DateTime<Utc>,
    pub mode: String,
    pub location: String,
    pub summary: String,
}

#[derive(Debug, Serialize)]
pub struct PublicPreviewResponse {
    pub events: Vec<PublicEventPreview>,
    pub announcements: Vec<Announcement>,
}
