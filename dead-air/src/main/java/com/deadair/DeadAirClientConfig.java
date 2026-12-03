package com.deadair;

import net.minecraftforge.common.ForgeConfigSpec;

/**
 * Atmosphere settings that only affect your own screen and speakers.
 * Lives in {@code config/deadair-client.toml}.
 */
public final class DeadAirClientConfig {
    public static final ForgeConfigSpec SPEC;

    public static final ForgeConfigSpec.BooleanValue NIGHT_FOG;
    public static final ForgeConfigSpec.DoubleValue NIGHT_FOG_DISTANCE;
    public static final ForgeConfigSpec.BooleanValue FEAR_VIGNETTE;
    public static final ForgeConfigSpec.DoubleValue VIGNETTE_STRENGTH;
    public static final ForgeConfigSpec.BooleanValue HEARTBEAT;
    public static final ForgeConfigSpec.BooleanValue SILENCE_MUSIC_AT_NIGHT;

    static {
        ForgeConfigSpec.Builder b = new ForgeConfigSpec.Builder();
        b.push("atmosphere");
        NIGHT_FOG = b
                .comment("A dark fog rolls in as the sun goes down (and in heavy rain), so things come out of the dark.")
                .define("nightFog", true);
        NIGHT_FOG_DISTANCE = b
                .comment("How far you can see at the darkest part of the night, in blocks.")
                .defineInRange("nightFogDistance", 40.0, 12.0, 256.0);
        FEAR_VIGNETTE = b
                .comment("The edges of your vision close in when something is near that you can't see.")
                .define("fearVignette", true);
        VIGNETTE_STRENGTH = b.defineInRange("vignetteStrength", 0.85, 0.0, 1.0);
        HEARTBEAT = b
                .comment("Hear your heartbeat when the dead are close and out of sight.")
                .define("heartbeat", true);
        SILENCE_MUSIC_AT_NIGHT = b
                .comment("Background music stops at night. Silence is worse.")
                .define("silenceMusicAtNight", true);
        b.pop();
        SPEC = b.build();
    }

    private DeadAirClientConfig() {
    }
}
