#include <math.h>
#include <stdio.h>
#include <stdlib.h>

static double parse_clamped(const char *arg, double min_val, double max_val, double fallback) {
    char *end = NULL;
    double v = strtod(arg, &end);
    if (end == arg || *end != '\0' || !isfinite(v)) {
        return fallback;
    }
    if (v < min_val) return min_val;
    if (v > max_val) return max_val;
    return v;
}

int main(int argc, char **argv) {
    if (argc < 6) {
        fprintf(stderr, "missing args\n");
        return 1;
    }

    const double air_density = 1.225;
    const double gravity = 9.81;

    double speed_kmh = parse_clamped(argv[1], 0.0, 750.0, 0.0);
    double mass_kg = parse_clamped(argv[2], 600.0, 4000.0, 1450.0);
    double drag_coeff = parse_clamped(argv[3], 0.15, 2.5, 0.62);
    double downforce_coeff = parse_clamped(argv[4], 0.0, 4.0, 0.85);
    double brake_decel = parse_clamped(argv[5], 3.0, 25.0, 11.5);

    double speed_ms = speed_kmh / 3.6;
    double kinetic_kj = (0.5 * mass_kg * speed_ms * speed_ms) / 1000.0;
    double aero_drag_n = 0.5 * air_density * drag_coeff * speed_ms * speed_ms;
    double drag_power_kw = (aero_drag_n * speed_ms) / 1000.0;
    double downforce_n = 0.5 * air_density * downforce_coeff * speed_ms * speed_ms;
    double braking_dist_m = (speed_ms * speed_ms) / (2.0 * brake_decel);
    double static_weight_n = mass_kg * gravity;
    double grip_load_factor = (static_weight_n + downforce_n) / static_weight_n;

    printf(
        "{\"engine\":\"c11\",\"speedMs\":%.2f,\"kineticEnergyKJ\":%.2f,\"aeroDragN\":%.2f,\"dragPowerKW\":%.2f,\"downforceN\":%.2f,\"brakingDistM\":%.2f,\"gripLoadFactor\":%.3f}\n",
        speed_ms,
        kinetic_kj,
        aero_drag_n,
        drag_power_kw,
        downforce_n,
        braking_dist_m,
        grip_load_factor
    );
    return 0;
}
