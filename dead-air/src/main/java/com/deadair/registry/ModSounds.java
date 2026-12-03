package com.deadair.registry;

import com.deadair.DeadAir;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.sounds.SoundEvent;
import net.minecraftforge.registries.DeferredRegister;
import net.minecraftforge.registries.ForgeRegistries;
import net.minecraftforge.registries.RegistryObject;

/**
 * Sound events. Every one of them is assembled in sounds.json from Minecraft's own audio
 * (re-pitched), so resource packs can replace them individually.
 */
public final class ModSounds {
    public static final DeferredRegister<SoundEvent> SOUNDS = DeferredRegister.create(ForgeRegistries.SOUND_EVENTS, DeadAir.MOD_ID);

    /** A zombie that has just spotted you. */
    public static final RegistryObject<SoundEvent> ZOMBIE_ALERT = register("zombie.alert");
    /** A sleeper waking up. */
    public static final RegistryObject<SoundEvent> ZOMBIE_WAKE = register("zombie.wake");
    /** Moaning from far away. */
    public static final RegistryObject<SoundEvent> ZOMBIE_DISTANT = register("zombie.distant");
    /** A body getting back up. */
    public static final RegistryObject<SoundEvent> ZOMBIE_RISE = register("zombie.rise");
    public static final RegistryObject<SoundEvent> HEARTBEAT = register("heartbeat");
    public static final RegistryObject<SoundEvent> BITE = register("bite");

    private static RegistryObject<SoundEvent> register(String name) {
        return SOUNDS.register(name, () -> SoundEvent.createVariableRangeEvent(new ResourceLocation(DeadAir.MOD_ID, name)));
    }

    private ModSounds() {
    }
}
