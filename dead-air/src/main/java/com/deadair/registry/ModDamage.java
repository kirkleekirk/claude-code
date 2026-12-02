package com.deadair.registry;

import com.deadair.DeadAir;
import net.minecraft.core.registries.Registries;
import net.minecraft.resources.ResourceKey;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.damagesource.DamageType;
import net.minecraft.world.level.Level;

public final class ModDamage {
    /** Defined in data/deadair/damage_type/infection.json. Death message: "<player> turned". */
    public static final ResourceKey<DamageType> INFECTION =
            ResourceKey.create(Registries.DAMAGE_TYPE, new ResourceLocation(DeadAir.MOD_ID, "infection"));

    public static DamageSource infection(Level level) {
        return new DamageSource(level.registryAccess().registryOrThrow(Registries.DAMAGE_TYPE).getHolderOrThrow(INFECTION));
    }

    private ModDamage() {
    }
}
