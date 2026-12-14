FORMATS = ("mp3", "aac", "ogg", "opus", "flac")
BITRATES = (96, 160, 320)

LOSSLESS = {"flac"}


def build_profiles():
    profiles = []
    for fmt in FORMATS:
        for kbps in BITRATES:
            if fmt in LOSSLESS and kbps != BITRATES[-1]:
                continue
            profiles.append({"format": fmt, "kbps": kbps, "name": f"{fmt}-{kbps}"})
    return profiles


PROFILES = build_profiles()
