use chrono::{DateTime, Utc};
use sqlx::{PgPool, Row};
use uuid::Uuid;

use crate::models::{
    Announcement, BafbInterest, EventRow, Profile, PublicEventPreview, RegisteredEvent,
};

pub async fn get_or_create_profile(
    pool: &PgPool,
    user_id: Uuid,
    email: &str,
) -> Result<Profile, sqlx::Error> {
    sqlx::query(
        r#"
        INSERT INTO profiles (user_id, email)
        VALUES ($1, $2)
        ON CONFLICT (user_id) DO NOTHING
        "#,
    )
    .bind(user_id)
    .bind(email)
    .execute(pool)
    .await?;

    sqlx::query_as::<_, Profile>(
        r#"
        SELECT user_id, email, full_name, institution, interests, onboarding_completed, updated_at
        FROM profiles
        WHERE user_id = $1
        "#,
    )
    .bind(user_id)
    .fetch_one(pool)
    .await
}

pub async fn update_profile(
    pool: &PgPool,
    user_id: Uuid,
    email: &str,
    full_name: &str,
    institution: &str,
    interests: &[String],
    onboarding_completed: bool,
) -> Result<Profile, sqlx::Error> {
    sqlx::query_as::<_, Profile>(
        r#"
        INSERT INTO profiles (user_id, email, full_name, institution, interests, onboarding_completed, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, NOW())
        ON CONFLICT (user_id) DO UPDATE SET
            full_name = EXCLUDED.full_name,
            institution = EXCLUDED.institution,
            interests = EXCLUDED.interests,
            onboarding_completed = EXCLUDED.onboarding_completed,
            updated_at = NOW()
        RETURNING user_id, email, full_name, institution, interests, onboarding_completed, updated_at
        "#,
    )
    .bind(user_id)
    .bind(email)
    .bind(full_name)
    .bind(institution)
    .bind(interests)
    .bind(onboarding_completed)
    .fetch_one(pool)
    .await
}

pub async fn list_announcements(pool: &PgPool) -> Result<Vec<Announcement>, sqlx::Error> {
    sqlx::query_as::<_, Announcement>(
        r#"
        SELECT id, title, body, tag, published_at
        FROM announcements
        ORDER BY published_at DESC
        "#,
    )
    .fetch_all(pool)
    .await
}

pub async fn list_public_event_previews(
    pool: &PgPool,
) -> Result<Vec<PublicEventPreview>, sqlx::Error> {
    sqlx::query_as::<_, PublicEventPreview>(
        r#"
        SELECT id, slug, title, month_label, date_time, mode, location, summary
        FROM events
        ORDER BY date_time ASC
        LIMIT 3
        "#,
    )
    .fetch_all(pool)
    .await
}

pub async fn list_events(pool: &PgPool, user_id: Uuid) -> Result<Vec<EventRow>, sqlx::Error> {
    sqlx::query_as::<_, EventRow>(
        r#"
        SELECT
            e.id,
            e.slug,
            e.title,
            e.month_label,
            e.date_time,
            e.mode,
            e.location,
            e.summary,
            e.description,
            e.agenda,
            e.capacity,
            COUNT(r.id) AS registered_count,
            COALESCE(BOOL_OR(r.user_id = $1), FALSE) AS is_registered,
            e.live_url
        FROM events e
        LEFT JOIN event_registrations r ON r.event_id = e.id
        GROUP BY e.id
        ORDER BY e.date_time ASC
        "#,
    )
    .bind(user_id)
    .fetch_all(pool)
    .await
}

pub async fn get_event_by_id(
    pool: &PgPool,
    event_id: Uuid,
    user_id: Uuid,
) -> Result<Option<EventRow>, sqlx::Error> {
    sqlx::query_as::<_, EventRow>(
        r#"
        SELECT
            e.id,
            e.slug,
            e.title,
            e.month_label,
            e.date_time,
            e.mode,
            e.location,
            e.summary,
            e.description,
            e.agenda,
            e.capacity,
            COUNT(r.id) AS registered_count,
            COALESCE(BOOL_OR(r.user_id = $2), FALSE) AS is_registered,
            e.live_url
        FROM events e
        LEFT JOIN event_registrations r ON r.event_id = e.id
        WHERE e.id = $1
        GROUP BY e.id
        "#,
    )
    .bind(event_id)
    .bind(user_id)
    .fetch_optional(pool)
    .await
}

/// Idempotent event registration using PostgreSQL UNIQUE(user_id, event_id)
/// with `ON CONFLICT DO NOTHING`. Returns `(registration_id, registered_at, already_registered)`.
pub async fn register_for_event(
    pool: &PgPool,
    user_id: Uuid,
    email: &str,
    event_id: Uuid,
) -> Result<Option<(Uuid, DateTime<Utc>, bool)>, sqlx::Error> {
    let mut tx = pool.begin().await?;

    // Ensure parent profile exists so FK constraint always succeeds on first touch.
    sqlx::query(
        r#"
        INSERT INTO profiles (user_id, email)
        VALUES ($1, $2)
        ON CONFLICT (user_id) DO NOTHING
        "#,
    )
    .bind(user_id)
    .bind(email)
    .execute(&mut *tx)
    .await?;

    let event_exists: Option<i32> = sqlx::query_scalar("SELECT capacity FROM events WHERE id = $1")
        .bind(event_id)
        .fetch_optional(&mut *tx)
        .await?;

    if event_exists.is_none() {
        return Ok(None);
    }

    let inserted = sqlx::query(
        r#"
        INSERT INTO event_registrations (user_id, event_id)
        VALUES ($1, $2)
        ON CONFLICT (user_id, event_id) DO NOTHING
        RETURNING id, registered_at
        "#,
    )
    .bind(user_id)
    .bind(event_id)
    .fetch_optional(&mut *tx)
    .await?;

    let result = if let Some(row) = inserted {
        (row.get("id"), row.get("registered_at"), false)
    } else {
        let existing = sqlx::query(
            r#"
            SELECT id, registered_at
            FROM event_registrations
            WHERE user_id = $1 AND event_id = $2
            "#,
        )
        .bind(user_id)
        .bind(event_id)
        .fetch_one(&mut *tx)
        .await?;

        (existing.get("id"), existing.get("registered_at"), true)
    };

    tx.commit().await?;
    Ok(Some(result))
}

/// Strictly queries ONLY `event_registrations` joined with `events`.
/// BAFB 2027 early interest is never included here.
pub async fn list_my_events(
    pool: &PgPool,
    user_id: Uuid,
) -> Result<Vec<RegisteredEvent>, sqlx::Error> {
    sqlx::query_as::<_, RegisteredEvent>(
        r#"
        SELECT
            r.id AS registration_id,
            e.id AS event_id,
            e.slug,
            e.title,
            e.month_label,
            e.date_time,
            e.mode,
            e.location,
            e.summary,
            r.registered_at
        FROM event_registrations r
        INNER JOIN events e ON e.id = r.event_id
        WHERE r.user_id = $1
        ORDER BY e.date_time ASC
        "#,
    )
    .bind(user_id)
    .fetch_all(pool)
    .await
}

pub async fn get_bafb_interest(
    pool: &PgPool,
    user_id: Uuid,
) -> Result<Option<BafbInterest>, sqlx::Error> {
    sqlx::query_as::<_, BafbInterest>(
        r#"
        SELECT id, user_id, track, note, created_at, updated_at
        FROM bafb_early_interest
        WHERE user_id = $1
        "#,
    )
    .bind(user_id)
    .fetch_optional(pool)
    .await
}

pub async fn upsert_bafb_interest(
    pool: &PgPool,
    user_id: Uuid,
    email: &str,
    track: &str,
    note: &str,
) -> Result<BafbInterest, sqlx::Error> {
    sqlx::query(
        r#"
        INSERT INTO profiles (user_id, email)
        VALUES ($1, $2)
        ON CONFLICT (user_id) DO NOTHING
        "#,
    )
    .bind(user_id)
    .bind(email)
    .execute(pool)
    .await?;

    sqlx::query_as::<_, BafbInterest>(
        r#"
        INSERT INTO bafb_early_interest (user_id, track, note, created_at, updated_at)
        VALUES ($1, $2, $3, NOW(), NOW())
        ON CONFLICT (user_id) DO UPDATE SET
            track = EXCLUDED.track,
            note = EXCLUDED.note,
            updated_at = NOW()
        RETURNING id, user_id, track, note, created_at, updated_at
        "#,
    )
    .bind(user_id)
    .bind(track)
    .bind(note)
    .fetch_one(pool)
    .await
}
