package com.deadair;

import com.deadair.registry.ModSounds;
import com.mojang.logging.LogUtils;
import net.minecraftforge.eventbus.api.IEventBus;
import net.minecraftforge.fml.ModLoadingContext;
import net.minecraftforge.fml.common.Mod;
import net.minecraftforge.fml.config.ModConfig;
import net.minecraftforge.fml.javafmlmod.FMLJavaModLoadingContext;
import org.slf4j.Logger;

@Mod(DeadAir.MOD_ID)
public final class DeadAir {
    public static final String MOD_ID = "deadair";
    public static final Logger LOG = LogUtils.getLogger();

    public DeadAir() {
        IEventBus modBus = FMLJavaModLoadingContext.get().getModEventBus();
        ModSounds.SOUNDS.register(modBus);
        ModLoadingContext.get().registerConfig(ModConfig.Type.COMMON, DeadAirConfig.SPEC);
        ModLoadingContext.get().registerConfig(ModConfig.Type.CLIENT, DeadAirClientConfig.SPEC);
    }
}
