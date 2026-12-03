package com.deadair.registry;

import com.deadair.DeadAir;
import net.minecraft.core.registries.Registries;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.tags.TagKey;
import net.minecraft.world.item.Item;
import net.minecraft.world.level.block.Block;

public final class ModTags {
    /** Blocks zombies can break through. Everything else they only pound on. */
    public static final TagKey<Block> BARRICADE_BREAKABLE = TagKey.create(Registries.BLOCK, id("barricade_breakable"));
    /** Food that stops an infection before its final stage. */
    public static final TagKey<Item> CURES_INFECTION = TagKey.create(Registries.ITEM, id("cures_infection"));
    /** Food that stops an infection even at the very end. */
    public static final TagKey<Item> CURES_LATE_INFECTION = TagKey.create(Registries.ITEM, id("cures_late_infection"));

    private static ResourceLocation id(String path) {
        return new ResourceLocation(DeadAir.MOD_ID, path);
    }

    private ModTags() {
    }
}
