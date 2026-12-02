package com.deadair;

import net.minecraftforge.common.ForgeConfigSpec;

/**
 * Gameplay settings. Lives in {@code config/deadair-common.toml}.
 */
public final class DeadAirConfig {
    public enum RiseMode { ALWAYS, BITTEN_ONLY, NEVER }

    public static final ForgeConfigSpec SPEC;

    // Senses
    public static final ForgeConfigSpec.DoubleValue SIGHT_RANGE;
    public static final ForgeConfigSpec.DoubleValue FIELD_OF_VIEW;
    public static final ForgeConfigSpec.DoubleValue HEARING;
    public static final ForgeConfigSpec.DoubleValue ALERT_RADIUS;

    // Behaviour
    public static final ForgeConfigSpec.BooleanValue BURN_IN_DAYLIGHT;
    public static final ForgeConfigSpec.BooleanValue BABY_ZOMBIES;
    public static final ForgeConfigSpec.DoubleValue DAYLIGHT_SLOWDOWN;
    public static final ForgeConfigSpec.DoubleValue RUNNER_CHANCE;
    public static final ForgeConfigSpec.DoubleValue RUNNER_SPEED_BONUS;
    public static final ForgeConfigSpec.DoubleValue SLEEPER_CHANCE_SHELTERED;
    public static final ForgeConfigSpec.DoubleValue SLEEPER_CHANCE_OPEN;

    // Barricades
    public static final ForgeConfigSpec.BooleanValue BREAK_BARRICADES;
    public static final ForgeConfigSpec.DoubleValue BARRICADE_TOUGHNESS;

    // Infection
    public static final ForgeConfigSpec.BooleanValue INFECTION;
    public static final ForgeConfigSpec.DoubleValue BITE_CHANCE;
    public static final ForgeConfigSpec.DoubleValue INFECTION_DAYS;
    public static final ForgeConfigSpec.IntValue GRAB_TICKS;
    public static final ForgeConfigSpec.BooleanValue BITE_MESSAGE;

    // Turning
    public static final ForgeConfigSpec.EnumValue<RiseMode> RISE_ON_DEATH;
    public static final ForgeConfigSpec.BooleanValue VILLAGERS_ALWAYS_TURN;

    // Director
    public static final ForgeConfigSpec.BooleanValue DUSK_CHORUS;
    public static final ForgeConfigSpec.BooleanValue HORDES;
    public static final ForgeConfigSpec.DoubleValue HORDE_CHANCE;
    public static final ForgeConfigSpec.IntValue HORDE_GUARANTEED_EVERY;
    public static final ForgeConfigSpec.IntValue HORDE_BASE_SIZE;
    public static final ForgeConfigSpec.DoubleValue HORDE_GROWTH;
    public static final ForgeConfigSpec.IntValue HORDE_MAX_SIZE;
    public static final ForgeConfigSpec.BooleanValue NO_SLEEP_ON_HORDE_NIGHTS;
    public static final ForgeConfigSpec.BooleanValue DAY_WALKERS;
    public static final ForgeConfigSpec.IntValue DAY_WALKER_CAP;

    static {
        ForgeConfigSpec.Builder b = new ForgeConfigSpec.Builder();

        b.comment("How the dead find you.").push("senses");
        SIGHT_RANGE = b
                .comment("How far (blocks) a zombie can spot a player standing in full light.",
                        "Darkness, sneaking and standing outside its field of view all shrink this.")
                .defineInRange("sightRange", 24.0, 4.0, 64.0);
        FIELD_OF_VIEW = b
                .comment("Zombie field of view in degrees. Outside it (and further than 4 blocks) they can't see you,",
                        "but they can still hear you.")
                .defineInRange("fieldOfView", 120.0, 30.0, 360.0);
        HEARING = b
                .comment("Multiplier for how far noise carries (footsteps, mining, doors, combat, explosions...).")
                .defineInRange("hearingMultiplier", 1.0, 0.0, 4.0);
        ALERT_RADIUS = b
                .comment("When a zombie spots you it cries out. Zombies within this many blocks come to look.")
                .defineInRange("alertRadius", 20.0, 0.0, 64.0);
        b.pop();

        b.comment("How the dead behave.").push("behaviour");
        BURN_IN_DAYLIGHT = b
                .comment("Vanilla zombies burn in sunlight. In an apocalypse they don't.")
                .define("burnInDaylight", false);
        BABY_ZOMBIES = b
                .comment("Baby zombies and chicken jockeys. Off by default: they break the tone.")
                .define("babyZombies", false);
        DAYLIGHT_SLOWDOWN = b
                .comment("How much slower zombies move in bright light (0.15 = 15% slower).")
                .defineInRange("daylightSlowdown", 0.15, 0.0, 0.9);
        RUNNER_CHANCE = b
                .comment("Chance that a zombie is a runner. Runners sprint when they chase you in the dark.")
                .defineInRange("runnerChance", 0.2, 0.0, 1.0);
        RUNNER_SPEED_BONUS = b
                .comment("Speed bonus for runners in the dark. 0.45 is faster than you walk, a bit slower than you sprint.")
                .defineInRange("runnerSpeedBonus", 0.45, 0.0, 2.0);
        SLEEPER_CHANCE_SHELTERED = b
                .comment("Chance a naturally spawned zombie under cover (caves, buildings) is a sleeper:",
                        "it stands perfectly still and silent, head down, until something wakes it.")
                .defineInRange("sleeperChanceSheltered", 0.3, 0.0, 1.0);
        SLEEPER_CHANCE_OPEN = b
                .comment("Chance a naturally spawned zombie under open sky is a sleeper.")
                .defineInRange("sleeperChanceOpen", 0.12, 0.0, 1.0);
        b.pop();

        b.comment("Wood and glass won't hold. Edit the block tag deadair:barricade_breakable to change what breaks.").push("barricades");
        BREAK_BARRICADES = b
                .comment("Zombies break through blocks in the deadair:barricade_breakable tag (doors, trapdoors,",
                        "fence gates, glass). Everything else they just pound on. Respects the mobGriefing gamerule.")
                .define("breakBarricades", true);
        BARRICADE_TOUGHNESS = b
                .comment("Multiplier for how many hits a barricade takes. A wooden door takes ~9 hits from one zombie.")
                .defineInRange("barricadeToughness", 1.0, 0.1, 10.0);
        b.pop();

        b.comment("Don't let them touch you.").push("infection");
        INFECTION = b.comment("Zombie hits can bite and infect players.").define("enabled", true);
        BITE_CHANCE = b
                .comment("Chance that a landed zombie hit is a bite, with no armor. Armor lowers it",
                        "(full diamond cuts it to a fifth). Blocking with a shield stops bites entirely.")
                .defineInRange("biteChance", 0.25, 0.0, 1.0);
        INFECTION_DAYS = b
                .comment("In-game days from the bite until you turn. Eat a golden apple to stop it",
                        "(an enchanted golden apple works even at the end).")
                .defineInRange("daysUntilTurning", 3.0, 0.05, 30.0);
        GRAB_TICKS = b
                .comment("When a zombie hits you it grabs you: you are slowed heavily for this many ticks.")
                .defineInRange("grabTicks", 20, 0, 100);
        BITE_MESSAGE = b
                .comment("Show a short line when you are bitten (otherwise the only warning is the sound).")
                .define("biteMessage", true);
        b.pop();

        b.comment("Everyone turns.").push("turning");
        RISE_ON_DEATH = b
                .comment("When a player dies, their body gets back up as a zombie with their name that takes their gear.",
                        "ALWAYS = any death (except lava, the void and /kill); BITTEN_ONLY = infected or killed by a zombie.")
                .defineEnum("riseOnDeath", RiseMode.ALWAYS);
        VILLAGERS_ALWAYS_TURN = b
                .comment("Villagers killed by zombies always become zombie villagers, on every difficulty.")
                .define("villagersAlwaysTurn", true);
        b.pop();

        b.comment("The rhythm of the world.").push("director");
        DUSK_CHORUS = b
                .comment("At dusk the dead wake: distant moaning from all around.")
                .define("duskChorus", true);
        HORDES = b.comment("Horde nights. You'll hear them before you see them.").define("hordes", true);
        HORDE_CHANCE = b
                .comment("Chance that any given night (after the first) is a horde night.")
                .defineInRange("hordeChance", 0.2, 0.0, 1.0);
        HORDE_GUARANTEED_EVERY = b
                .comment("A horde is guaranteed if there hasn't been one for this many nights. 0 disables.")
                .defineInRange("hordeGuaranteedEvery", 7, 0, 100);
        HORDE_BASE_SIZE = b.defineInRange("hordeBaseSize", 8, 1, 100);
        HORDE_GROWTH = b
                .comment("Extra horde members per in-game day the world has survived.")
                .defineInRange("hordeGrowthPerDay", 0.5, 0.0, 10.0);
        HORDE_MAX_SIZE = b.defineInRange("hordeMaxSize", 24, 1, 200);
        NO_SLEEP_ON_HORDE_NIGHTS = b
                .comment("You can't sleep through a horde night.")
                .define("noSleepOnHordeNights", true);
        DAY_WALKERS = b
                .comment("During the day, stragglers wander in from out of sight so the world never feels empty.")
                .define("dayWalkers", true);
        DAY_WALKER_CAP = b
                .comment("Day walkers stop appearing when this many zombies are already within 48 blocks.")
                .defineInRange("dayWalkerCap", 6, 0, 64);
        b.pop();

        SPEC = b.build();
    }

    private DeadAirConfig() {
    }
}
