import json
import sys


def clamp_num(value, min_val, max_val, fallback):
    try:
        n = float(value)
    except (TypeError, ValueError):
        return fallback
    if n != n or n == float("inf") or n == float("-inf"):
        return fallback
    return max(min_val, min(max_val, n))


def main():
    raw = sys.stdin.read(65536)
    try:
        payload = json.loads(raw) if raw.strip() else {}
    except json.JSONDecodeError:
        payload = {}

    if not isinstance(payload, dict):
        payload = {}

    track_length_m = clamp_num(payload.get("trackLengthM"), 100.0, 2000000.0, 4000.0)
    lap_time_sec = clamp_num(payload.get("lapTimeSec"), 1.0, 3600.0, 60.0)
    top_speed_kmh = clamp_num(payload.get("speedKmh"), 0.0, 750.0, 220.0)
    boost_ratio = clamp_num(payload.get("boostRatio"), 0.0, 1.0, 0.2)

    avg_speed_kmh = (track_length_m / lap_time_sec) * 3.6
    target_speed_kmh = max(140.0, top_speed_kmh * 0.78)
    pace_ratio = min(1.25, avg_speed_kmh / target_speed_kmh)
    efficiency_score = round(min(100.0, max(0.0, pace_ratio * 78.0 + boost_ratio * 22.0)), 1)
    pace_delta_pct = round((pace_ratio - 1.0) * 100.0, 2)
    consistency_score = round(min(100.0, max(35.0, 100.0 - abs(pace_delta_pct) * 1.4)), 1)

    if efficiency_score >= 92.0:
        tier = "S+"
    elif efficiency_score >= 82.0:
        tier = "S"
    elif efficiency_score >= 70.0:
        tier = "A"
    elif efficiency_score >= 56.0:
        tier = "B"
    else:
        tier = "C"

    result = {
        "engine": "python3",
        "avgSpeedKmh": round(avg_speed_kmh, 2),
        "efficiencyScore": efficiency_score,
        "paceDeltaPct": pace_delta_pct,
        "boostUtilizationPct": round(boost_ratio * 100.0, 1),
        "consistencyScore": consistency_score,
        "tier": tier,
    }
    sys.stdout.write(json.dumps(result) + "\n")


if __name__ == "__main__":
    main()
