package com.deadair.gametest;

import com.deadair.DeadAir;
import com.deadair.infection.Infection;
import com.deadair.noise.NoiseSystem;
import com.deadair.zombie.ZombieLookControl;
import com.deadair.zombie.ZombieMind;
import com.deadair.zombie.ZombieSenses;
import com.deadair.zombie.goal.BreakBarricadeGoal;
import com.deadair.zombie.goal.HuntTargetGoal;
import com.mojang.authlib.GameProfile;
import java.util.List;
import java.util.UUID;
import javax.annotation.Nullable;
import net.minecraft.core.BlockPos;
import net.minecraft.gametest.framework.GameTest;
import net.minecraft.gametest.framework.GameTestAssertException;
import net.minecraft.gametest.framework.GameTestHelper;
import net.minecraft.network.Connection;
import net.minecraft.network.protocol.PacketFlow;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.server.network.ServerGamePacketListenerImpl;
import net.minecraft.util.RandomSource;
import net.minecraft.world.Difficulty;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.EquipmentSlot;
import net.minecraft.world.entity.Mob;
import net.minecraft.world.entity.ai.attributes.Attributes;
import net.minecraft.world.entity.ai.goal.GoalSelector;
import net.minecraft.world.entity.ai.goal.target.NearestAttackableTargetGoal;
import net.minecraft.world.entity.monster.Drowned;
import net.minecraft.world.entity.monster.Zombie;
import net.minecraft.world.entity.monster.ZombieVillager;
import net.minecraft.world.entity.npc.Villager;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.Items;
import net.minecraft.world.level.GameRules;
import net.minecraft.world.level.block.Block;
import net.minecraft.world.level.block.Blocks;
import net.minecraft.world.level.gameevent.GameEvent;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.Vec3;
import net.minecraftforge.gametest.GameTestHolder;
import net.minecraftforge.gametest.PrefixGameTestTemplate;

/**
 * Runs in a real server: ./gradlew runGameTestServer
 *
 * <p>Each test has its own batch, so they run one at a time. Coordinates are relative to the
 * test's structure block, which sits one block below the arena: y = 1 is the arena's stone
 * floor, so things stand at y = 2.
 */
@GameTestHolder(DeadAir.MOD_ID)
@PrefixGameTestTemplate(false)
public final class DeadAirTests {
    private static final String ARENA = "arena";
    private static final String SURVIVOR = "test-survivor";

    // ---- helpers ----

    private static void check(boolean condition, String message) {
        if (!condition) {
            throw new GameTestAssertException(message);
        }
    }

    /** Every test starts at noon on Normal, with nothing spawning on its own and nobody left over. */
    private static void setup(GameTestHelper helper) {
        ServerLevel level = helper.getLevel();
        MinecraftServer server = level.getServer();
        level.getGameRules().getRule(GameRules.RULE_DOMOBSPAWNING).set(false, server);
        level.getGameRules().getRule(GameRules.RULE_DAYLIGHT).set(false, server);
        level.getGameRules().getRule(GameRules.RULE_WEATHER_CYCLE).set(false, server);
        server.setDifficulty(Difficulty.NORMAL, true);
        level.setDayTime(6000);
        clearSurvivors(level);
    }

    /** Clears away what a test spawned so it can't wander into the next one. */
    private static void tidy(GameTestHelper helper) {
        ServerLevel level = helper.getLevel();
        AABB area = new AABB(helper.absolutePos(BlockPos.ZERO), helper.absolutePos(new BlockPos(15, 8, 15))).inflate(8.0);
        for (Entity entity : level.getEntitiesOfClass(Entity.class, area, e -> !(e instanceof Player))) {
            entity.discard();
        }
        clearSurvivors(level);
    }

    /**
     * A real survival-mode player standing in the test, so zombies can hunt it. It skips the
     * login path (Forge's network setup needs a live channel) and joins the level directly,
     * with a connection that goes nowhere: packets for it just queue up.
     */
    private static ServerPlayer survivor(GameTestHelper helper, Vec3 at) {
        ServerLevel level = helper.getLevel();
        clearSurvivors(level);
        ServerPlayer player = new ServerPlayer(level.getServer(), level, new GameProfile(UUID.randomUUID(), SURVIVOR));
        Vec3 pos = helper.absoluteVec(at);
        player.moveTo(pos.x, pos.y, pos.z, 0.0F, 0.0F);
        new ServerGamePacketListenerImpl(level.getServer(), new Connection(PacketFlow.SERVERBOUND), player);
        level.addNewPlayer(player);
        check(!player.isCreative() && !player.isSpectator(), "survivor isn't in survival");
        return player;
    }

    private static void clearSurvivors(ServerLevel level) {
        for (ServerPlayer player : List.copyOf(level.players())) {
            if (SURVIVOR.equals(player.getGameProfile().getName())) {
                level.removePlayerImmediately(player, Entity.RemovalReason.DISCARDED);
            }
        }
    }

    private static Zombie zombie(GameTestHelper helper, Vec3 at) {
        Zombie zombie = helper.spawn(EntityType.ZOMBIE, at);
        ZombieMind mind = mind(zombie);
        mind.runner = false;
        mind.dormant = false;
        return zombie;
    }

    private static ZombieMind mind(Zombie zombie) {
        ZombieMind mind = ZombieMind.get(zombie);
        check(mind != null, "zombie has no mind");
        return mind;
    }

    private static void face(Mob mob, float yaw) {
        mob.setYRot(yaw);
        mob.yRotO = yaw;
        mob.setYBodyRot(yaw);
        mob.setYHeadRot(yaw);
        mob.yHeadRotO = yaw;
    }

    private static double speedFactor(Mob mob) {
        return mob.getAttributeValue(Attributes.MOVEMENT_SPEED) / mob.getAttributeBaseValue(Attributes.MOVEMENT_SPEED);
    }

    /**
     * The test server runs flat out, far faster than the light engine catches up with a freshly
     * placed arena, so tests that depend on light wait for it.
     */
    private static void waitForDaylight(GameTestHelper helper, BlockPos absolute) {
        check(helper.getLevel().getMaxLocalRawBrightness(absolute) >= 14, "waiting for daylight at " + absolute);
    }

    private static boolean hasGoal(GoalSelector selector, Class<?> type) {
        return selector.getAvailableGoals().stream().anyMatch(goal -> type.isInstance(goal.getGoal()));
    }

    /** A wall across the arena at the given z, three blocks high. */
    private static void wall(GameTestHelper helper, int z, Block block) {
        for (int x = 4; x <= 10; x++) {
            for (int y = 2; y <= 4; y++) {
                helper.setBlock(x, y, z, block);
            }
        }
    }

    /** A 5x5 stone hut around (7, 2, 11) with a two-high doorway at (7, 2..3, 9) made of the given block. */
    private static void buildHut(GameTestHelper helper, Block door) {
        for (int x = 5; x <= 9; x++) {
            for (int z = 9; z <= 13; z++) {
                for (int y = 2; y <= 5; y++) {
                    boolean shell = x == 5 || x == 9 || z == 9 || z == 13 || y == 5;
                    helper.setBlock(x, y, z, shell ? Blocks.STONE : Blocks.AIR);
                }
            }
        }
        helper.setBlock(7, 2, 9, door);
        helper.setBlock(7, 3, 9, door);
    }

    @Nullable
    private static Zombie findBody(GameTestHelper helper) {
        AABB area = new AABB(helper.absolutePos(BlockPos.ZERO)).inflate(24.0);
        List<Zombie> bodies = helper.getLevel().getEntitiesOfClass(Zombie.class, area,
                z -> z.hasCustomName() && SURVIVOR.equals(z.getCustomName().getString()));
        return bodies.isEmpty() ? null : bodies.get(0);
    }

    // ---- tests ----

    @GameTest(template = ARENA, batch = "deadair_rewired")
    public static void zombiesAreRewired(GameTestHelper helper) {
        setup(helper);
        Zombie zombie = helper.spawn(EntityType.ZOMBIE, new Vec3(7.5, 2, 7.5));
        check(ZombieMind.get(zombie) != null, "zombie has no mind");
        check(zombie.targetSelector.getAvailableGoals().stream().noneMatch(goal -> goal.getPriority() == 2
                && goal.getGoal().getClass() == NearestAttackableTargetGoal.class), "vanilla player targeting is still installed");
        check(hasGoal(zombie.targetSelector, HuntTargetGoal.class), "hunt goal missing");
        check(hasGoal(zombie.goalSelector, BreakBarricadeGoal.class), "barricade goal missing");
        check(zombie.getLookControl() instanceof ZombieLookControl, "look control not replaced");
        Drowned drowned = helper.spawn(EntityType.DROWNED, new Vec3(3.5, 2, 3.5));
        check(ZombieMind.get(drowned) == null, "drowned should be left alone");
        tidy(helper);
        helper.succeed();
    }

    // Rule one: they hear you.

    @GameTest(template = ARENA, batch = "deadair_quiet")
    public static void sneakingAndCarpetAreSilent(GameTestHelper helper) {
        setup(helper);
        ServerLevel level = helper.getLevel();
        ServerPlayer player = survivor(helper, new Vec3(7.5, 2, 9.5));
        Zombie zombie = zombie(helper, new Vec3(7.5, 2, 4.5));
        ZombieMind mind = mind(zombie);
        long now = level.getGameTime();

        player.setShiftKeyDown(true);
        level.gameEvent(GameEvent.STEP, player.position(), GameEvent.Context.of(player, Blocks.STONE.defaultBlockState()));
        check(!mind.hasInvestigation(now), "heard a sneaking footstep");

        player.setShiftKeyDown(false);
        level.gameEvent(GameEvent.STEP, player.position(), GameEvent.Context.of(player, Blocks.WHITE_CARPET.defaultBlockState()));
        check(!mind.hasInvestigation(now), "heard a footstep on carpet");

        level.gameEvent(GameEvent.STEP, player.position(), GameEvent.Context.of(player, Blocks.STONE.defaultBlockState()));
        check(mind.hasInvestigation(now), "didn't hear an ordinary footstep five blocks away");
        tidy(helper);
        helper.succeed();
    }

    @GameTest(template = ARENA, batch = "deadair_noise", timeoutTicks = 400)
    public static void noiseDrawsThem(GameTestHelper helper) {
        setup(helper);
        ServerLevel level = helper.getLevel();
        Zombie zombie = zombie(helper, new Vec3(2.5, 2, 2.5));
        ZombieMind mind = mind(zombie);
        Vec3 noise = helper.absoluteVec(new Vec3(12.5, 2, 12.5));
        double before = zombie.position().distanceTo(noise);
        NoiseSystem.emit(level, noise, 20.0, null);
        check(mind.hasInvestigation(level.getGameTime()), "didn't hear a loud noise 14 blocks away");
        helper.startSequence()
                .thenWaitUntil(() -> check(zombie.position().distanceTo(noise) < before - 4.0,
                        "didn't go to look (" + zombie.position().distanceTo(noise) + " away)"))
                .thenExecute(() -> tidy(helper))
                .thenSucceed();
    }

    /**
     * A jukebox with a hopper feeding it is heard across the arena: a block's noise starts on its top
     * face, and whatever sits there mustn't muffle it. The same noise is lost behind a stone wall.
     */
    @GameTest(template = ARENA, batch = "deadair_muffle")
    public static void wallsMuffleNoise(GameTestHelper helper) {
        setup(helper);
        ServerLevel level = helper.getLevel();
        helper.setBlock(2, 2, 7, Blocks.JUKEBOX);
        helper.setBlock(2, 3, 7, Blocks.HOPPER);
        for (int z = 1; z <= 5; z++) {
            for (int y = 2; y <= 4; y++) {
                helper.setBlock(8, y, z, Blocks.STONE);
            }
        }
        Zombie inTheOpen = zombie(helper, new Vec3(13.5, 2, 7.5));
        Zombie behindTheWall = zombie(helper, new Vec3(12.5, 2, 2.5));
        long now = level.getGameTime();
        // Both are 11 blocks away. Muffled, this noise only carries 8.4.
        NoiseSystem.emit(level, Vec3.atCenterOf(helper.absolutePos(new BlockPos(2, 2, 7))), 14.0, null);
        check(mind(inTheOpen).hasInvestigation(now), "the hopper on the jukebox muffled it");
        check(!mind(behindTheWall).hasInvestigation(now), "heard it through a stone wall");
        tidy(helper);
        helper.succeed();
    }

    @GameTest(template = ARENA, batch = "deadair_sleeper", timeoutTicks = 200)
    public static void sleepersStayPutUntilHurt(GameTestHelper helper) {
        setup(helper);
        Zombie zombie = zombie(helper, new Vec3(7.5, 2, 7.5));
        ZombieMind mind = mind(zombie);
        mind.dormant = true;
        Vec3 start = zombie.position();
        helper.startSequence()
                .thenIdle(60)
                .thenExecute(() -> {
                    check(mind.dormant, "woke up on its own");
                    check(zombie.getXRot() > 30.0F, "head isn't hanging (pitch " + zombie.getXRot() + ")");
                    check(zombie.position().distanceTo(start) < 0.3, "wandered off while asleep");
                    zombie.hurt(helper.getLevel().damageSources().generic(), 1.0F);
                })
                .thenIdle(10)
                .thenExecute(() -> {
                    check(!mind.dormant, "didn't wake when hurt");
                    tidy(helper);
                })
                .thenSucceed();
    }

    // Rule two: darkness makes them fast.

    @GameTest(template = ARENA, batch = "deadair_sight", timeoutTicks = 200)
    public static void theyCannotSeeBehindThemselves(GameTestHelper helper) {
        setup(helper);
        ServerPlayer player = survivor(helper, new Vec3(7.5, 2, 2.5));
        Zombie zombie = zombie(helper, new Vec3(7.5, 2, 10.5));
        helper.startSequence()
                .thenWaitUntil(() -> {
                    waitForDaylight(helper, player.blockPosition().above());
                    waitForDaylight(helper, zombie.blockPosition().above());
                })
                .thenExecute(() -> {
                    face(zombie, 0.0F); // facing +Z, away from the player
                    check(ZombieSenses.findVisiblePlayer(zombie) == null, "saw a player standing behind it");
                    face(zombie, 180.0F); // facing -Z, toward the player
                    check(ZombieSenses.findVisiblePlayer(zombie) == player, "didn't see a player right in front of it");
                    tidy(helper);
                })
                .thenSucceed();
    }

    @GameTest(template = ARENA, batch = "deadair_dark", timeoutTicks = 200)
    public static void darknessMakesThemFast(GameTestHelper helper) {
        setup(helper);
        // A sealed stone box: pitch black inside, even at noon.
        for (int x = 8; x <= 13; x++) {
            for (int z = 8; z <= 13; z++) {
                for (int y = 2; y <= 5; y++) {
                    boolean shell = x == 8 || x == 13 || z == 8 || z == 13 || y == 5;
                    helper.setBlock(x, y, z, shell ? Blocks.STONE : Blocks.AIR);
                }
            }
        }
        ServerPlayer player = survivor(helper, new Vec3(9.5, 2, 9.5));
        Zombie inLight = zombie(helper, new Vec3(2.5, 2, 2.5));
        face(inLight, 180.0F);
        Zombie walkerInDark = zombie(helper, new Vec3(9.5, 2, 12.5));
        Zombie runnerInDark = zombie(helper, new Vec3(12.5, 2, 12.5));
        mind(runnerInDark).runner = true;
        mind(runnerInDark).pendingTarget = player;
        ServerLevel level = helper.getLevel();
        helper.startSequence()
                .thenWaitUntil(() -> {
                    waitForDaylight(helper, inLight.blockPosition());
                    check(level.getMaxLocalRawBrightness(runnerInDark.blockPosition()) <= 7, "the box isn't dark yet");
                    check(level.getMaxLocalRawBrightness(walkerInDark.blockPosition()) <= 7, "the box isn't dark yet");
                })
                .thenIdle(4) // the senses update speed every other tick
                .thenExecute(() -> {
                    double light = speedFactor(inLight);
                    double walker = speedFactor(walkerInDark);
                    double runner = speedFactor(runnerInDark);
                    check(light < 0.95, "a zombie in daylight isn't slowed (x" + light + ")");
                    check(walker > 0.99, "a zombie in the dark is still slowed (x" + walker + ")");
                    check(runnerInDark.getTarget() == player, "the runner isn't hunting");
                    check(runner > 1.3, "a runner hunting in the dark isn't fast (x" + runner + ")");
                    tidy(helper);
                })
                .thenSucceed();
    }

    @GameTest(template = ARENA, batch = "deadair_glass")
    public static void theyCanSeeThroughGlassButNotStone(GameTestHelper helper) {
        setup(helper);
        ServerPlayer player = survivor(helper, new Vec3(7.5, 2, 11.5));
        Zombie zombie = zombie(helper, new Vec3(7.5, 2, 3.5));
        wall(helper, 7, Blocks.GLASS);
        check(ZombieSenses.canSee(zombie, player), "couldn't see through a glass wall");
        wall(helper, 7, Blocks.STONE);
        check(!ZombieSenses.canSee(zombie, player), "saw through a stone wall");
        tidy(helper);
        helper.succeed();
    }

    // Rule three: wood and glass won't hold.

    @GameTest(template = ARENA, batch = "deadair_wood", timeoutTicks = 1400)
    public static void woodGivesWay(GameTestHelper helper) {
        setup(helper);
        buildHut(helper, Blocks.OAK_PLANKS);
        ServerPlayer player = survivor(helper, new Vec3(7.5, 2, 11.5));
        Zombie zombie = zombie(helper, new Vec3(7.5, 2, 4.5));
        mind(zombie).pendingTarget = player;
        ServerLevel level = helper.getLevel();
        helper.startSequence()
                .thenWaitUntil(() -> {
                    if (level.getGameTime() % 60 == 0) {
                        // The survivor inside can't keep perfectly still.
                        NoiseSystem.emit(level, player.position(), 8.0, player);
                    }
                    helper.assertBlockNotPresent(Blocks.OAK_PLANKS, new BlockPos(7, 2, 9));
                    helper.assertBlockNotPresent(Blocks.OAK_PLANKS, new BlockPos(7, 3, 9));
                })
                .thenExecute(() -> tidy(helper))
                .thenSucceed();
    }

    @GameTest(template = ARENA, batch = "deadair_stone", timeoutTicks = 700)
    public static void stoneHolds(GameTestHelper helper) {
        setup(helper);
        buildHut(helper, Blocks.STONE);
        ServerPlayer player = survivor(helper, new Vec3(7.5, 2, 11.5));
        Zombie zombie = zombie(helper, new Vec3(7.5, 2, 4.5));
        mind(zombie).pendingTarget = player;
        helper.startSequence()
                .thenIdle(600)
                .thenExecute(() -> {
                    for (int x = 5; x <= 9; x++) {
                        for (int y = 2; y <= 4; y++) {
                            helper.assertBlockPresent(Blocks.STONE, new BlockPos(x, y, 9));
                        }
                    }
                    BlockPos at = zombie.blockPosition().subtract(helper.absolutePos(BlockPos.ZERO));
                    boolean inside = at.getX() >= 6 && at.getX() <= 8 && at.getZ() >= 10 && at.getZ() <= 12;
                    check(!inside, "got inside a sealed stone hut (at " + at + ")");
                    tidy(helper);
                })
                .thenSucceed();
    }

    // Rule five: everyone turns.

    @GameTest(template = ARENA, batch = "deadair_turning", timeoutTicks = 400)
    public static void theInfectedGetBackUpWithTheirGear(GameTestHelper helper) {
        setup(helper);
        ServerPlayer player = survivor(helper, new Vec3(7.5, 2, 7.5));
        player.setItemSlot(EquipmentSlot.HEAD, new ItemStack(Items.IRON_HELMET));
        player.setItemSlot(EquipmentSlot.MAINHAND, new ItemStack(Items.IRON_SWORD));
        Infection.infect(player);
        Infection.setProgress(player, 1.0);
        helper.startSequence()
                .thenIdle(70) // freshly joined players can't be hurt for three seconds
                .thenExecute(() -> {
                    Infection.tick(player);
                    check(player.isDeadOrDying(), "the infection didn't finish them");
                })
                .thenWaitUntil(() -> check(findBody(helper) != null, "the body hasn't got up"))
                .thenExecute(() -> {
                    Zombie body = findBody(helper);
                    check(body.getItemBySlot(EquipmentSlot.HEAD).is(Items.IRON_HELMET), "the body isn't wearing their helmet");
                    check(body.getMainHandItem().is(Items.IRON_SWORD), "the body isn't holding their sword");
                    ZombieMind mind = mind(body);
                    check(mind.risen && mind.runner, "the body isn't marked as a risen runner");
                    tidy(helper);
                })
                .thenSucceed();
    }

    @GameTest(template = ARENA, batch = "deadair_villager")
    public static void villagersAlwaysTurn(GameTestHelper helper) {
        setup(helper);
        Villager villager = helper.spawn(EntityType.VILLAGER, new Vec3(7.5, 2, 7.5));
        Zombie zombie = zombie(helper, new Vec3(7.5, 2, 9.5));
        villager.hurt(helper.getLevel().damageSources().mobAttack(zombie), 1000.0F);
        AABB area = new AABB(helper.absolutePos(BlockPos.ZERO)).inflate(20.0);
        helper.startSequence()
                .thenWaitUntil(() -> {
                    check(!helper.getLevel().getEntitiesOfClass(ZombieVillager.class, area).isEmpty(), "the villager didn't turn");
                    check(villager.isRemoved(), "the villager is still around");
                })
                .thenExecute(() -> tidy(helper))
                .thenSucceed();
    }

    // Nothing corny.

    @GameTest(template = ARENA, batch = "deadair_babies")
    public static void noBabyZombies(GameTestHelper helper) {
        setup(helper);
        RandomSource random = RandomSource.create(42L);
        for (int i = 0; i < 2000; i++) {
            check(!Zombie.getSpawnAsBabyOdds(random), "baby zombie odds came up");
        }
        helper.succeed();
    }

    @GameTest(template = ARENA, batch = "deadair_sun", timeoutTicks = 300)
    public static void theDeadDontBurn(GameTestHelper helper) {
        setup(helper);
        Zombie zombie = zombie(helper, new Vec3(7.5, 2, 7.5));
        helper.startSequence()
                .thenWaitUntil(() -> waitForDaylight(helper, zombie.blockPosition().above()))
                .thenIdle(140)
                .thenExecute(() -> {
                    check(!zombie.isOnFire(), "zombie caught fire in daylight");
                    tidy(helper);
                })
                .thenSucceed();
    }

    private DeadAirTests() {
    }
}
