use axum::{
    extract::{Path, State},
    Json,
};
use uuid::Uuid;

use crate::{
    auth::AuthUser,
    db,
    error::ApiError,
    models::{
        Announcement, BafbInterest, EventRow, HealthResponse, Profile, PublicPreviewResponse,
        RegisterEventResponse, RegisteredEvent, UpdateProfileRequest, UpsertBafbInterestRequest,
        ALLOWED_BAFB_TRACKS, ALLOWED_INTERESTS,
    },
    AppState,
};

pub async fn health(State(state): State<AppState>) -> Json<HealthResponse> {
    Json(HealthResponse {
        status: "ok",
        service: "vdc-backend",
        dev_auth_mode: state.config.dev_auth_mode,
    })
}

pub async fn get_public_preview(
    State(state): State<AppState>,
) -> Result<Json<PublicPreviewResponse>, ApiError> {
    let events = db::list_public_event_previews(&state.pool).await?;
    let mut announcements = db::list_announcements(&state.pool).await?;
    announcements.truncate(3);
    Ok(Json(PublicPreviewResponse {
        events,
        announcements,
    }))
}

pub async fn get_me(
    State(state): State<AppState>,
    user: AuthUser,
) -> Result<Json<Profile>, ApiError> {
    let profile = db::get_or_create_profile(&state.pool, user.user_id, &user.email).await?;
    Ok(Json(profile))
}

pub async fn put_profile(
    State(state): State<AppState>,
    user: AuthUser,
    Json(payload): Json<UpdateProfileRequest>,
) -> Result<Json<Profile>, ApiError> {
    let full_name = payload.full_name.trim();
    let institution = payload.institution.trim();

    if full_name.is_empty() || full_name.len() > 120 {
        return Err(ApiError::BadRequest(
            "full_name must be between 1 and 120 characters".to_string(),
        ));
    }

    if institution.is_empty() || institution.len() > 160 {
        return Err(ApiError::BadRequest(
            "institution must be between 1 and 160 characters".to_string(),
        ));
    }

    let mut clean_interests: Vec<String> = Vec::new();
    for item in payload.interests {
        let trimmed = item.trim();
        if !ALLOWED_INTERESTS.contains(&trimmed) {
            return Err(ApiError::BadRequest(format!(
                "Unsupported interest value: {}",
                trimmed
            )));
        }
        if !clean_interests.iter().any(|existing| existing == trimmed) {
            clean_interests.push(trimmed.to_string());
        }
    }

    if clean_interests.is_empty() {
        return Err(ApiError::BadRequest(
            "Select at least one community interest".to_string(),
        ));
    }

    let onboarding_completed = payload.onboarding_completed.unwrap_or(true);
    let updated = db::update_profile(
        &state.pool,
        user.user_id,
        &user.email,
        full_name,
        institution,
        &clean_interests,
        onboarding_completed,
    )
    .await?;

    Ok(Json(updated))
}

pub async fn get_announcements(
    State(state): State<AppState>,
    _user: AuthUser,
) -> Result<Json<Vec<Announcement>>, ApiError> {
    let items = db::list_announcements(&state.pool).await?;
    Ok(Json(items))
}

pub async fn get_events(
    State(state): State<AppState>,
    user: AuthUser,
) -> Result<Json<Vec<EventRow>>, ApiError> {
    let events = db::list_events(&state.pool, user.user_id).await?;
    Ok(Json(events))
}

pub async fn get_event(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<Uuid>,
) -> Result<Json<EventRow>, ApiError> {
    let event = db::get_event_by_id(&state.pool, id, user.user_id)
        .await?
        .ok_or_else(|| ApiError::NotFound("Event not found".to_string()))?;

    Ok(Json(event))
}

pub async fn register_event(
    State(state): State<AppState>,
    user: AuthUser,
    Path(id): Path<Uuid>,
) -> Result<Json<RegisterEventResponse>, ApiError> {
    let (registration_id, registered_at, already_registered) =
        db::register_for_event(&state.pool, user.user_id, &user.email, id)
            .await?
            .ok_or_else(|| ApiError::NotFound("Event not found".to_string()))?;

    Ok(Json(RegisterEventResponse {
        status: "confirmed",
        already_registered,
        registration_id,
        event_id: id,
        registered_at,
    }))
}

pub async fn get_my_events(
    State(state): State<AppState>,
    user: AuthUser,
) -> Result<Json<Vec<RegisteredEvent>>, ApiError> {
    let events = db::list_my_events(&state.pool, user.user_id).await?;
    Ok(Json(events))
}

pub async fn get_bafb_interest(
    State(state): State<AppState>,
    user: AuthUser,
) -> Result<Json<Option<BafbInterest>>, ApiError> {
    let record = db::get_bafb_interest(&state.pool, user.user_id).await?;
    Ok(Json(record))
}

pub async fn post_bafb_interest(
    State(state): State<AppState>,
    user: AuthUser,
    Json(payload): Json<UpsertBafbInterestRequest>,
) -> Result<Json<BafbInterest>, ApiError> {
    let track = payload.track.trim();
    if !ALLOWED_BAFB_TRACKS.contains(&track) {
        return Err(ApiError::BadRequest(format!(
            "track must be one of: {}",
            ALLOWED_BAFB_TRACKS.join(", ")
        )));
    }

    let note = payload.note.trim();
    if note.len() > 600 {
        return Err(ApiError::BadRequest(
            "note must be 600 characters or fewer".to_string(),
        ));
    }

    let record =
        db::upsert_bafb_interest(&state.pool, user.user_id, &user.email, track, note).await?;
    Ok(Json(record))
}
