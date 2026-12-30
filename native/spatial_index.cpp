#include <algorithm>
#include <cmath>
#include <cstdlib>
#include <iostream>
#include <iomanip>
#include <limits>
#include <vector>

static double parseClamped(const char* arg, double minVal, double maxVal, double fallback) {
    char* end = nullptr;
    double val = std::strtod(arg, &end);
    if (end == arg || *end != '\0' || !std::isfinite(val)) {
        return fallback;
    }
    return std::max(minVal, std::min(maxVal, val));
}

int main(int argc, char** argv) {
    if (argc < 4) {
        std::cerr << "missing args\n";
        return 1;
    }

    const double trackLengthM = parseClamped(argv[1], 100.0, 2000000.0, 4000.0);
    const double playerProgressM = parseClamped(argv[2], 0.0, 2000000.0, 0.0);
    const double speedKmh = parseClamped(argv[3], 0.0, 750.0, 0.0);

    std::vector<double> rivals;
    const int maxRivals = std::min(argc - 4, 32);
    rivals.reserve(static_cast<size_t>(std::max(0, maxRivals)));
    for (int i = 0; i < maxRivals; ++i) {
        rivals.push_back(parseClamped(argv[4 + i], 0.0, 2000000.0, 0.0));
    }

    int rank = 1;
    double nearestAheadM = -1.0;
    double nearestBehindM = -1.0;
    bool inSlipstream = false;

    for (double rivalPos : rivals) {
        double delta = rivalPos - playerProgressM;
        if (delta > 0.0) {
            ++rank;
            if (nearestAheadM < 0.0 || delta < nearestAheadM) {
                nearestAheadM = delta;
            }
            if (delta <= 32.0 && speedKmh >= 90.0) {
                inSlipstream = true;
            }
        } else if (delta < 0.0) {
            double behind = -delta;
            if (nearestBehindM < 0.0 || behind < nearestBehindM) {
                nearestBehindM = behind;
            }
        }
    }

    const double remainingM = std::max(0.0, trackLengthM - playerProgressM);
    const double progressPct = std::min(100.0, (playerProgressM / trackLengthM) * 100.0);

    std::cout << std::fixed << std::setprecision(2)
              << "{\"engine\":\"cpp17\""
              << ",\"rank\":" << rank
              << ",\"totalRacers\":" << (rivals.size() + 1)
              << ",\"progressPct\":" << progressPct
              << ",\"remainingM\":" << remainingM
              << ",\"nearestAheadM\":" << nearestAheadM
              << ",\"nearestBehindM\":" << nearestBehindM
              << ",\"inSlipstream\":" << (inSlipstream ? "true" : "false")
              << "}\n";
    return 0;
}
