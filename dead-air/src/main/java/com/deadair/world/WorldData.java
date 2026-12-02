package com.deadair.world;

import net.minecraft.nbt.CompoundTag;
import net.minecraft.server.MinecraftServer;
import net.minecraft.world.level.saveddata.SavedData;

/** The night director's memory, saved with the overworld. */
public final class WorldData extends SavedData {
    private static final String NAME = "deadair";

    /** The last day a horde came. Hordes are guaranteed every few days after this. */
    public long lastHordeDay;
    /** The day tonight's dice were rolled for. */
    public long rolledDay = -1;
    public boolean hordeTonight;
    /** Time of day (0-23999) the horde arrives. */
    public long hordeAt = 15000;
    public long telegraphedDay = -1;
    public long hordeSpawnedDay = -1;
    public long chorusDay = -1;

    public static WorldData get(MinecraftServer server) {
        return server.overworld().getDataStorage().computeIfAbsent(WorldData::load, WorldData::new, NAME);
    }

    private static WorldData load(CompoundTag tag) {
        WorldData data = new WorldData();
        data.lastHordeDay = tag.getLong("last_horde_day");
        data.rolledDay = tag.getLong("rolled_day");
        data.hordeTonight = tag.getBoolean("horde_tonight");
        data.hordeAt = tag.getLong("horde_at");
        data.telegraphedDay = tag.getLong("telegraphed_day");
        data.hordeSpawnedDay = tag.getLong("horde_spawned_day");
        data.chorusDay = tag.getLong("chorus_day");
        return data;
    }

    @Override
    public CompoundTag save(CompoundTag tag) {
        tag.putLong("last_horde_day", lastHordeDay);
        tag.putLong("rolled_day", rolledDay);
        tag.putBoolean("horde_tonight", hordeTonight);
        tag.putLong("horde_at", hordeAt);
        tag.putLong("telegraphed_day", telegraphedDay);
        tag.putLong("horde_spawned_day", hordeSpawnedDay);
        tag.putLong("chorus_day", chorusDay);
        return tag;
    }

    /** True from dusk until dawn on a night the horde comes (or came). */
    public boolean isHordeNight(long day, boolean night) {
        return night && hordeTonight && rolledDay == day;
    }
}
