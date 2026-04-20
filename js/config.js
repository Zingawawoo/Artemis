export const MIN_SPEED = 0;
// Max cruise velocity. Balanced so a full-throttle leg takes a few minutes of
// travel when combined with chapter waypoint distances.
export const BOOST_SPEED = 260;
export const VISUAL_SPEED_SCALE = 7.6;
export const STARFIELD_MOTION_SCALE = 0.55;

export const STAR_COUNT = 1100;
export const STAR_NEAR_PLANE_Z = 96;
export const STAR_MIN_SPAWN_Z = STAR_NEAR_PLANE_Z + 14;
export const STAR_MAX_STREAK_PX = 24;

export const OVERLAY_STAR_COUNT = 170;

export const VIEW_STATE_STORAGE_KEY = "artemis.spaceview.dev.coords.v2";
export const BASE_VIEWPORT_WIDTH = 1920;
export const BASE_VIEWPORT_HEIGHT = 1080;

export const PLANET_COUNTER_SPIN_DPS = 0.02;
export const PLANET_START_DISTANCE_KM = 100000;
export const PLANET_RENDER_RADIUS_KM = 3200;
export const PLANET_MIN_SCALE = 0.55;
export const PLANET_MAX_SCALE = 36;
export const PLANET_ART_SCALE_BIAS = 1;

export const MAP_BASE_RANGE_KM = 8000;

export const PLAYER_YAW_RATE_RAD = 0.16;
export const PLAYER_PITCH_RATE_RAD = 0.09;
export const PLAYER_MAX_PITCH_RAD = 0.9;
