package com.deadair.infection;

import com.deadair.DeadAir;
import com.deadair.DeadAirConfig;
import com.deadair.registry.ModDamage;
import com.deadair.zombie.ZombieAI;
import com.deadair.zombie.ZombieMind;
import com.deadair.zombie.ZombieTraits;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import net.minecraft.core.BlockPos;
import net.minecraft.nbt.NbtOps;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.tags.FluidTags;
import net.minecraft.world.Difficulty;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.entity.MobSpawnType;
import net.minecraft.world.entity.item.ItemEntity;
import net.minecraft.world.entity.monster.Zombie;
import net.minecraft.world.entity.monster.ZombieVillager;
import net.minecraft.world.entity.npc.Villager;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TieredItem;
import net.minecraft.world.item.TridentItem;
import net.minecraft.world.phys.Vec3;
import net.minecraftforge.event.ForgeEventFactory;
import net.minecraftforge.event.TickEvent;
import net.minecraftforge.event.entity.living.LivingDeathEvent;
import net.minecraftforge.event.entity.living.LivingDropsEvent;
import net.minecraftforge.event.server.ServerStoppingEvent;
import net.minecraftforge.eventbus.api.EventPriority;
import net.minecraftforge.eventbus.api.SubscribeEvent;
import net.minecraftforge.fml.common.Mod;

/**
 * Rule five: everyone turns. A dead player's body gets back up a few seconds later, wearing
 * their armour and holding their weapon, with their name. Villagers killed by the dead always
 * come back as zombie villagers.
 */
@Mod.EventBusSubscriber(modid = DeadAir.MOD_ID)
public final class TurningHandler {
    /** Delay between death and the body appearing, so the death animation plays out first. */
    private static final int BODY_DELAY = 30;

    private record Death(ServerLevel level, Vec3 pos, float yRot, String name, Map<EquipmentSlot, ItemStack> gear) {
    }

    private record Rise(Death death, Map<EquipmentSlot, ItemEntity> gear, long at) {
    }

    private static final Map<UUID, Death> DYING = new HashMap<>();
    private static final List<Rise> RISING = new ArrayList<>();

    @SubscribeEvent(priority = EventPriority.LOWEST)
    public static void onDeath(LivingDeathEvent event) {
        if (event.getEntity() instanceof ServerPlayer player) {
            onPlayerDeath(player, event.getSource());
        } else if (event.getEntity() instanceof Villager villager) {
            if (alwaysTurn(villager, event.getSource())) {
                event.setCanceled(true);
            }
        }
    }

    public static boolean shouldRise(boolean infected) {
        return switch (DeadAirConfig.RISE_ON_DEATH.get()) {
            case ALWAYS -> true;
            case BITTEN_ONLY -> infected;
            case NEVER -> false;
        };
    }

    private static void onPlayerDeath(ServerPlayer player, DamageSource source) {
        boolean infected = Infection.isInfected(player) || source.is(ModDamage.INFECTION);
        if (!shouldRise(infected) || player.isSpectator() || player.isCreative()) {
            return;
        }
        ServerLevel level = player.serverLevel();
        BlockPos pos = player.blockPosition();
        if (pos.getY() < level.getMinBuildHeight() || level.getFluidState(pos).is(FluidTags.LAVA)) {
            return; // nothing left to get up
        }
        // Remember what they were wearing; the items themselves are about to be dropped.
        Map<EquipmentSlot, ItemStack> gear = new EnumMap<>(EquipmentSlot.class);
        for (EquipmentSlot slot : EquipmentSlot.values()) {
            if (slot.getType() == EquipmentSlot.Type.ARMOR && !player.getItemBySlot(slot).isEmpty()) {
                gear.put(slot, player.getItemBySlot(slot));
            }
        }
        ItemStack hand = player.getMainHandItem();
        if (hand.getItem() instanceof TieredItem || hand.getItem() instanceof TridentItem) {
            gear.put(EquipmentSlot.MAINHAND, hand);
        }
        DYING.put(player.getUUID(), new Death(level, player.position(), player.getYRot(),
                player.getGameProfile().getName(), gear));
    }

    @SubscribeEvent(priority = EventPriority.LOWEST, receiveCanceled = true)
    public static void onDrops(LivingDropsEvent event) {
        if (!(event.getEntity() instanceof ServerPlayer player)) {
            return;
        }
        Death death = DYING.remove(player.getUUID());
        if (death == null) {
            return;
        }
        // The gear stays on the ground until the body gets up and puts it back on, so nothing is
        // lost if the server goes down in between.
        Map<EquipmentSlot, ItemEntity> claimed = new EnumMap<>(EquipmentSlot.class);
        if (!event.isCanceled()) {
            for (ItemEntity drop : event.getDrops()) {
                for (Map.Entry<EquipmentSlot, ItemStack> worn : death.gear().entrySet()) {
                    if (!claimed.containsKey(worn.getKey()) && !claimed.containsValue(drop)
                            && ItemStack.matches(drop.getItem(), worn.getValue())) {
                        claimed.put(worn.getKey(), drop);
                        drop.setPickUpDelay(BODY_DELAY + 40);
                    }
                }
            }
        }
        RISING.add(new Rise(death, claimed, death.level().getGameTime() + BODY_DELAY));
    }

    @SubscribeEvent
    public static void onServerTick(TickEvent.ServerTickEvent event) {
        if (event.phase != TickEvent.Phase.END || RISING.isEmpty()) {
            return;
        }
        Iterator<Rise> it = RISING.iterator();
        while (it.hasNext()) {
            Rise rise = it.next();
            if (rise.death().level().getGameTime() >= rise.at()) {
                it.remove();
                spawnBody(rise);
            }
        }
    }

    @SubscribeEvent
    public static void onServerStopping(ServerStoppingEvent event) {
        RISING.clear();
        DYING.clear();
    }

    private static void spawnBody(Rise rise) {
        Death death = rise.death();
        ServerLevel level = death.level();
        BlockPos pos = BlockPos.containing(death.pos());
        if (!level.isLoaded(pos)) {
            return; // the gear stays where it fell
        }
        Zombie body = spawnRisen(level, death.pos(), death.yRot(), death.name());
        if (body == null) {
            return;
        }
        for (Map.Entry<EquipmentSlot, ItemEntity> entry : rise.gear().entrySet()) {
            ItemEntity drop = entry.getValue();
            if (drop.isAlive()) {
                body.setItemSlot(entry.getKey(), drop.getItem().copy());
                body.setDropChance(entry.getKey(), 2.0F); // always dropped, undamaged
                drop.discard();
            }
        }
    }

    /** Spawns a fresh corpse that will stand up in a few seconds. */
    public static Zombie spawnRisen(ServerLevel level, Vec3 pos, float yRot, String name) {
        Zombie body = EntityType.ZOMBIE.create(level);
        if (body == null) {
            return null;
        }
        BlockPos blockPos = BlockPos.containing(pos);
        body.moveTo(pos.x, pos.y, pos.z, yRot, 0.0F);
        ForgeEventFactory.onFinalizeSpawn(body, level, level.getCurrentDifficultyAt(blockPos), MobSpawnType.EVENT,
                new Zombie.ZombieGroupData(false, false), null);
        for (EquipmentSlot slot : EquipmentSlot.values()) {
            body.setItemSlot(slot, ItemStack.EMPTY);
        }
        body.setCustomName(Component.literal(name));
        body.setPersistenceRequired();
        body.setCanPickUpLoot(false);
        if (!level.addFreshEntity(body)) {
            return null;
        }
        ZombieMind mind = ZombieMind.get(body);
        if (mind != null) {
            mind.risen = true;
            mind.runner = true; // the fresh ones are fast
            mind.dormant = true;
            mind.riseAt = level.getGameTime() + 50 + level.getRandom().nextInt(60);
            ZombieTraits.save(body, mind);
        }
        return body;
    }

    /**
     * Vanilla only converts villagers half the time on Normal and never on Easy. Here they always
     * come back. Returns true if the villager was converted (and its death should be cancelled).
     */
    private static boolean alwaysTurn(Villager villager, DamageSource source) {
        if (!DeadAirConfig.VILLAGERS_ALWAYS_TURN.get() || !ZombieAI.isAffected(source.getEntity())
                || !(villager.level() instanceof ServerLevel level)) {
            return false;
        }
        if (level.getDifficulty() == Difficulty.HARD || level.getDifficulty() == Difficulty.PEACEFUL) {
            return false; // vanilla already converts every time on Hard
        }
        if (villager.isBaby() && !DeadAirConfig.BABY_ZOMBIES.get()) {
            return false;
        }
        if (!ForgeEventFactory.canLivingConvert(villager, EntityType.ZOMBIE_VILLAGER, timer -> {
        })) {
            return false;
        }
        ZombieVillager zombie = villager.convertTo(EntityType.ZOMBIE_VILLAGER, false);
        if (zombie == null) {
            return false;
        }
        zombie.finalizeSpawn(level, level.getCurrentDifficultyAt(zombie.blockPosition()), MobSpawnType.CONVERSION,
                new Zombie.ZombieGroupData(false, true), null);
        zombie.setVillagerData(villager.getVillagerData());
        zombie.setGossips(villager.getGossips().store(NbtOps.INSTANCE));
        zombie.setTradeOffers(villager.getOffers().createTag());
        zombie.setVillagerXp(villager.getVillagerXp());
        ForgeEventFactory.onLivingConvert(villager, zombie);
        if (!source.getEntity().isSilent()) {
            level.levelEvent(null, 1026, zombie.blockPosition(), 0);
        }
        return true;
    }

    private TurningHandler() {
    }
}
