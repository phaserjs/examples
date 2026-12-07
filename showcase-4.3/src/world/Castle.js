import { W, H, COLORS } from '../config.js';
import { addSky } from './Sky.js';

//  The castle of the flyby: a fortress on a rock in a lake of lava, a bridge lit by torches,
//  a beacon above the keep, and a rocket which circles it. All of it is built here, in code,
//  from the shapes a World3D makes: boxes, cylinders, cones, lathes, extrudes and a terrain.

//  The height of the top of the rock, which the castle stands on.
export const G = 6;

//  Half the width of the yard.
const S = 22;

//  A random number generator which gives the same castle every time.
const seeded = seed => () =>
{
    seed |= 0;
    seed = seed + 0x6d2b79f5 | 0;

    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);

    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;

    return ((t ^ t >>> 14) >>> 0) / 4294967296;
};

export const buildCastle = scene =>
{
    //  The sky is a shader, under the world, which is see-through where it has nothing to draw.
    const sky = addSky(scene, W, H);
    const world = scene.add.world3D(W / 2, H / 2, W, H);

    sky.world = world;
    const random = seeded(43);
    const between = (min, max) => min + random() * (max - min);

    const fires = [];
    const flags = [];

    //  What the rocket and the courtyard reflect: a picture of a sky, which needn't be sharp.
    world.setEnvironment('sky');
    world.setAmbientColor(0x2c2238);
    world.setDirectionalLight(0.55, -0.62, 0.5, 0x9a8cff, 0.85);
    world.setFog(0x2a0e1c, 110, 560);
    world.setShadows(120, 2048, 0.65);
    world.setGlow(2.2, 1.5);
    world.setTiledLights(16);
    world.shadowTarget = { x: 0, y: G, z: 14 };
    world.camera.setPerspective(62, 0.3, 900);

    //  ------------------------------------------------------------------ The land

    //  The lava: one plane, which isn't lit, glows, and has its texture scrolled.
    const lava = world.addPlane(0, 0, 0, 900, 900, 'lava').setTextureRepeat(23).setLighting(false).setGlow(0.42).setTint(0xd8a878);

    //  A second layer of it, turned, at another scale, and added to the first, so the eye can't find the tiles.
    const lavaOver = world.addPlane(0, 0, 0, 1300, 1300, 'lava').setRotation(0, 0.62, 0).setTextureRepeat(11.3).setLighting(false)
        .setDecal(true).setBlendMode('ADD').setTint(0xa8451a).setCastShadow(false);

    //  The mountains around the lake: a terrain made from rows of heights.
    const rows = [];

    for (let j = 0; j <= 64; j++)
    {
        const row = [];

        for (let i = 0; i <= 64; i++)
        {
            const x = (i / 64 - 0.5) * 860;
            const z = (j / 64 - 0.5) * 860;
            const distance = Math.hypot(x, z);
            const rise = Math.min(1, Math.max(0, (distance - 200) / 110));
            const noise = 0.5 + 0.3 * Math.sin(x * 0.021 + 1.3) * Math.cos(z * 0.017 + 0.4) + 0.2 * Math.sin(x * 0.05 + z * 0.043);

            row.push(Math.min(1, rise * rise * (0.25 + 0.75 * noise)));
        }

        rows.push(row);
    }

    world.addTerrain(0, -4, 0, 860, 110, 860, rows, 'rock', null, 64).setTextureRepeat(26);

    //  The rock the castle stands on: an outline turned around an axis.
    world.createLathe('island', [ 0, -3, 66, -3, 61, 0.6, 55, 3.2, 51, 5.2, 48, G, 0, G ], 22, false);
    world.addMesh(0, 0, 0, 'island', 'rock').setTextureRepeat(12, 3);

    //  Spires of rock which stand in the lava, and boulders around the shore.
    for (let i = 0; i < 54; i++)
    {
        const angle = between(0, Math.PI * 2);
        const distance = between(78, 235);
        const x = Math.cos(angle) * distance;
        const z = Math.sin(angle) * distance;

        //  Keep the way along the bridge clear.
        if (Math.abs(x) < 20 && z > 0)
        {
            continue;
        }

        const height = between(12, 52);
        const radius = between(3, 9);

        world.addMesh(x, height / 2 - 2, z, 'cone6flat', 'rock')
            .setSize(radius * 2, height, radius * 2)
            .setRotation(between(-0.12, 0.12), between(0, 3), between(-0.12, 0.12))
            .setTextureRepeat(2, 3);
    }

    for (let i = 0; i < 30; i++)
    {
        const angle = i / 30 * Math.PI * 2 + between(-0.08, 0.08);
        const distance = between(54, 64);
        const size = between(3, 8);

        world.addMesh(Math.cos(angle) * distance, between(0, 1.5), Math.sin(angle) * distance, 'sphere6flat', 'rock')
            .setSize(size * between(0.8, 1.5), size, size * between(0.8, 1.5))
            .setRotation(between(0, 3), between(0, 3), 0);
    }

    //  ------------------------------------------------------------------ Fire

    world.createLathe('bowl', [ 0, 0, 0.35, 0, 0.3, 0.15, 0.9, 0.6, 1, 0.75, 0.85, 0.75, 0.3, 0.3, 0, 0.3 ], 12);

    //  A torch: a post, a flare which always faces the camera, and a light.
    const torch = (x, y, z, radius = 13, intensity = 2.3) =>
    {
        world.addCylinder(x, y + 0.8, z, 0.12, 1.6, 'wood', null, 6).setCastShadow(false);

        const corona = world.addBillboard(x, y + 1.9, z, 'flares', 'white').setOrigin(0.5, 0.5).setSize(1.7, 1.7)
            .setLighting(false).setBlendMode('ADD').setTint(0xffa040).setGlow(0.7);

        const fire = { light: world.addLight(x, y + 2.1, z, radius, 0xff7a28, intensity), corona, intensity, size: 1.7, phase: between(0, 20) };

        fires.push(fire);

        return fire;
    };

    //  A brazier: a bowl on a column, with a fire of particles which the GPU moves.
    const brazier = (x, y, z, scale = 1) =>
    {
        world.addCylinder(x, y + 0.9 * scale, z, 0.3 * scale, 1.8 * scale, 'rock', null, 8).setTextureRepeat(2, 2);
        world.addMesh(x, y + 1.8 * scale, z, 'bowl', 'rock').setScale(scale).setTextureRepeat(3, 1);

        world.addParticles(x, y + 2.5 * scale, z, 'flares', {
            frame: 'yellow',
            lifespan: { min: 450, max: 950 },
            frequency: 24,
            speed: { min: 1.2 * scale, max: 3 * scale },
            spread: 18,
            zone: { x: 0.9 * scale, y: 0, z: 0.9 * scale },
            size: { start: 1.3 * scale, end: 0.15 },
            alpha: { start: 0.9, end: 0 },
            tint: { start: 0xfff0b0, end: 0xff2000 },
            blendMode: 'ADD',
            glow: 0.7,
            maxParticles: 60
        });

        const corona = world.addBillboard(x, y + 3 * scale, z, 'flares', 'white').setOrigin(0.5, 0.5).setSize(2.6 * scale, 2.6 * scale)
            .setLighting(false).setBlendMode('ADD').setTint(0xffa040).setGlow(0.5);

        const fire = { light: world.addLight(x, y + 3.2 * scale, z, 17 * scale, 0xff7a28, 2.7), corona, intensity: 2.7, size: 2.6 * scale, phase: between(0, 20) };

        fires.push(fire);

        return fire;
    };

    //  ------------------------------------------------------------------ The walls

    const wallHeight = 9;
    const top = G + wallHeight;

    world.addPlane(0, G + 0.14, 0, S * 2, S * 2, 'flagstone').setTextureRepeat(7).setReflection(0.1);

    world.addBox(0, G + wallHeight / 2, -S, S * 2 + 2.4, wallHeight, 2.4, 'stone').setTextureRepeat(11, 2.2);
    world.addBox(-S, G + wallHeight / 2, 0, 2.4, wallHeight, S * 2, 'stone').setTextureRepeat(11, 2.2);
    world.addBox(S, G + wallHeight / 2, 0, 2.4, wallHeight, S * 2, 'stone').setTextureRepeat(11, 2.2);
    world.addBox(-13.6, G + wallHeight / 2, S, 19.2, wallHeight, 2.4, 'stone').setTextureRepeat(5, 2.2);
    world.addBox(13.6, G + wallHeight / 2, S, 19.2, wallHeight, 2.4, 'stone').setTextureRepeat(5, 2.2);

    //  The gate: the outline of a wall with an arch cut from it, given a depth.
    const arch = [ -4, 0, -2.6, 0 ];

    for (let i = 0; i <= 12; i++)
    {
        const angle = Math.PI - i / 12 * Math.PI;

        arch.push(Math.cos(angle) * 2.6, 4 + Math.sin(angle) * 2.6);
    }

    arch.push(2.6, 0, 4, 0, 4, wallHeight + 2.4, -4, wallHeight + 2.4);

    world.createExtrude('arch', arch, 3.2);
    world.addMesh(0, G, S, 'arch', 'stone').setTextureRepeat(2, 3);

    //  The battlements. Every merlon is the same box, so they are all one draw call.
    for (let i = -9; i <= 9; i++)
    {
        const at = i * 2.3;

        world.addBox(at, top + 0.6, -S - 0.7, 1.2, 1.2, 1, 'stone');
        world.addBox(-S - 0.7, top + 0.6, at, 1, 1.2, 1.2, 'stone');
        world.addBox(S + 0.7, top + 0.6, at, 1, 1.2, 1.2, 'stone');

        if (Math.abs(at) > 4.6)
        {
            world.addBox(at, top + 0.6, S + 0.7, 1.2, 1.2, 1, 'stone');
        }
    }

    //  A tower: a round wall, a crown, a roof like a witch's hat, windows which glow, and a flag.
    const tower = (x, z, radius, height, color, shape = 'cylinder16', roofShape = 'cone16') =>
    {
        world.addMesh(x, G + height / 2, z, shape, 'stone').setSize(radius * 2, height, radius * 2).setTextureRepeat(Math.round(radius * 2), Math.round(height / 4));
        world.addMesh(x, G + height + 0.7, z, shape, 'stone').setSize(radius * 2.36, 1.4, radius * 2.36).setTextureRepeat(Math.round(radius * 2.4), 0.5);

        const roof = radius * 2.3;

        world.addMesh(x, G + height + 1.4 + roof / 2, z, roofShape, 'roof').setSize(radius * 2.6, roof, radius * 2.6).setTextureRepeat(6, 2);

        const peak = G + height + 1.4 + roof;

        world.addCylinder(x, peak + 1.4, z, 0.06, 3.4, 'wood', null, 6);

        const flag = world.addContainer(x, peak + 2.5, z);

        flag.add(world.addQuad(1.2, 0, 0, 2.4, 1.3).setTint(color).setDoubleSided(true).setCastShadow(false));
        flags.push(flag);

        //  The windows: quads which aren't lit, each just off the middle of one of the flat faces of the wall,
        //  turned to face out from it. The wall is a polygon with as many sides as its shape says, so the
        //  middle of a face is nearer than the radius. Its corners are a quarter turn back from the x axis,
        //  and every 1 / sides of a turn from there.
        const sides = parseInt(shape.match(/\d+/)[0], 10);
        const out = radius * Math.cos(Math.PI / sides) + 0.05;
        const windows = Math.min(sides, Math.max(2, Math.round(radius)));

        for (let i = 0; i < windows; i++)
        {
            const face = Math.round(i * sides / windows + sides * 0.1) % sides;
            const angle = -Math.PI / 2 + (face + 0.5) / sides * Math.PI * 2;
            const y = G + height * (0.45 + 0.4 * ((i * 7) % 3) / 3);

            world.addQuad(x + Math.cos(angle) * out, y, z + Math.sin(angle) * out, 0.7, 1.5)
                .setRotation(0, Math.PI / 2 - angle, 0)
                .setLighting(false).setTint(0xffc050).setGlow(0.9).setCastShadow(false);
        }

        return peak;
    };

    [ [ -S, -S ], [ S, -S ], [ -S, S ], [ S, S ] ].forEach(([ x, z ], i) =>
    {
        tower(x, z, 4.2, 15, [ COLORS.pink, COLORS.cyan, COLORS.gold, COLORS.purple ][i]);
    });

    //  The keep: the great tower at the back of the yard.
    const keep = { x: 0, z: -11 };
    const keepPeak = tower(keep.x, keep.z, 7, 30, 0xffffff, 'cylinder8flat', 'cone8flat');

    world.addBox(keep.x, G + 2.6, keep.z + 6.5, 3.4, 5.2, 0.4, 'wood').setTextureRepeat(1, 1);

    //  The hall, with a roof made from a triangle given a depth.
    world.createExtrude('gable', [ -6.8, 0, 6.8, 0, 0, 5 ], 18.4);
    world.addBox(-12.5, G + 3.5, 4, 12, 7, 17, 'stone').setTextureRepeat(4, 2);
    world.addMesh(-12.5, G + 7, 4, 'gable', 'roof').setTextureRepeat(3, 1);

    for (let i = -1; i <= 1; i++)
    {
        world.addQuad(-6.44, G + 3.6, 4 + i * 5, 1.3, 2.6).setRotation(0, Math.PI / 2, 0).setLighting(false).setTint(0xffb040).setGlow(0.9).setCastShadow(false);
    }

    //  Crates and barrels in the yard.
    [ [ 12, 9, 1.6, 0.3 ], [ 14, 10.4, 1.3, -0.5 ], [ 12.6, 9.4, 1.1, 0.9 ], [ 15.5, -3, 1.5, 0.2 ], [ 9, -14, 1.4, 0.7 ] ].forEach(([ x, z, size, turn ], i) =>
    {
        world.addBox(x, G + 0.14 + size / 2 + (i === 2 ? 1.6 : 0), z, size, size, size, 'wood').setRotation(0, turn, 0);
    });

    //  The fire in the middle of the yard, and those around it.
    brazier(0, G + 0.14, 5, 1.7);

    [ [ -6, 15 ], [ 6, 15 ], [ 9, -2 ], [ -4, -1 ], [ 14, 16 ] ].forEach(([ x, z ]) => brazier(x, G + 0.14, z));

    //  Torches along the tops of the walls.
    for (let i = -2; i <= 2; i++)
    {
        torch(i * 8.6, top, -S + 0.2);
        torch(-S + 0.2, top, i * 8.6);
        torch(S - 0.2, top, i * 8.6);

        if (i !== 0)
        {
            torch(i * 8.6, top, S - 0.2);
        }
    }

    //  ------------------------------------------------------------------ The bridge

    const bridgeStart = S + 1.2;
    const bridgeEnd = 150;
    const bridgeLength = bridgeEnd - bridgeStart;
    const bridgeMiddle = (bridgeStart + bridgeEnd) / 2;

    //  The road of the bridge is a little above the top of the rock, which it runs over from the gate to the
    //  shore, and over the rock of the gatehouse at the far end. Level with it, the two would flicker.
    const road = G + 0.1;

    world.addBox(0, road - 0.5, bridgeMiddle, 7, 1, bridgeLength, 'flagstone').setTextureRepeat(2, 34);
    world.addBox(-3.8, road + 0.5, bridgeMiddle, 0.6, 1, bridgeLength, 'stone').setTextureRepeat(34, 0.4);
    world.addBox(3.8, road + 0.5, bridgeMiddle, 0.6, 1, bridgeLength, 'stone').setTextureRepeat(34, 0.4);

    for (let z = bridgeStart + 12; z < bridgeEnd; z += 14)
    {
        world.addBox(0, (G - 1) / 2 - 0.5, z, 5, G + 1, 4, 'stone').setTextureRepeat(2, 2);
    }

    for (let i = 0; i < 14; i++)
    {
        const z = bridgeStart + 5 + i * 9;

        torch((i % 2) ? 3.8 : -3.8, road + 1, z, 12, 2.4);
    }

    brazier(-5.6, G, bridgeStart + 1.5, 1.2);
    brazier(5.6, G, bridgeStart + 1.5, 1.2);

    //  The gatehouse at the far end of the bridge, on a rock of its own.
    world.addMesh(0, 0, 160, 'island', 'rock').setScale(0.22, 1, 0.22).setTextureRepeat(4, 2);
    tower(-7, 160, 2.6, 9, COLORS.pink);
    tower(7, 160, 2.6, 9, COLORS.cyan);
    brazier(0, G, 164, 1.3);

    //  ------------------------------------------------------------------ The beacon

    //  A crystal above the keep, inside three rings which turn. Each ring is a lathe: a small square, turned.
    world.createLathe('ring', [ 3.4, -0.12, 3.75, -0.12, 3.75, 0.12, 3.4, 0.12, 3.4, -0.12 ], 28);

    const beaconY = keepPeak + 9;
    const crystal = world.addMesh(keep.x, beaconY, keep.z, 'sphere4flat').setSize(3, 5.6, 3).setLighting(false).setTint(0x60d8ff).setGlow(1).setCastShadow(false);

    const rings = [ 1, 1.28, 1.56 ].map((scale, i) =>
        world.addMesh(keep.x, beaconY, keep.z, 'ring').setScale(scale).setLighting(false).setTint([ COLORS.gold, COLORS.pink, COLORS.cyan ][i]).setGlow(0.8).setCastShadow(false));

    const beacon = world.addLight(keep.x, beaconY, keep.z, 46, 0x60d8ff, 2.2);

    //  Low lights around the rock, the color of the lava, so that it is lit from below.
    for (let i = 0; i < 8; i++)
    {
        const angle = i / 8 * Math.PI * 2 + 0.3;

        world.addLight(Math.cos(angle) * 62, 2.5, Math.sin(angle) * 62, 44, 0xff4a12, 1.6);
    }

    //  ------------------------------------------------------------------ The rocket

    world.createLathe('rocketBody', [ 0, 0, 0.72, 0, 1.02, 0.5, 1.16, 1.6, 1.1, 2.8, 0.86, 3.9, 0.46, 4.8, 0, 5.2 ], 18);
    world.createLathe('drop', [ 0, 0, 0.34, 0.1, 0.42, 0.34, 0.3, 0.6, 0.1, 0.84, 0, 1.02 ], 12);

    const rocket = world.addContainer(0, G + 20, 30).setScale(1.5);

    //  A lathe stands upright, so the body is turned to point along the negative z axis, which is forward.
    rocket.add([
        world.addMesh(0, 0, 2.6, 'rocketBody').setRotation(-Math.PI / 2, 0, 0).setTint(0xf0c8f8).setReflection(0.35),
        world.addBox(1.35, 0, 2, 1.3, 0.1, 1.3).setTint(0xe01b7a),
        world.addBox(-1.35, 0, 2, 1.3, 0.1, 1.3).setTint(0xe01b7a),
        world.addBox(0, 1.3, 2.1, 0.1, 1.4, 1.3).setTint(0xe01b7a),
        world.addCylinder(0, 0, 2.75, 0.62, 0.5, null, null, 12).setRotation(Math.PI / 2, 0, 0).setTint(0x40364e),
        world.addSphere(0, 0, 2.95, 0.5, null, null, 10).setLighting(false).setTint(0xffb050).setGlow(1),
        world.addMesh(0, 0.42, -0.5, 'drop').setTint(0x8b3fd9),
        world.addSphere(0, 0.82, -0.82, 0.21, null, null, 10).setTint(0xffcf99),
        world.addSphere(0, 0.8, -0.45, 0.86, null, null, 14).setScale(1, 0.84, 1.3).setTint(0x8fe6ff).setAlpha(0.38).setReflection(0.6)
    ]);

    const flame = world.addParticles(0, 0, 0, 'flares', {
        frame: [ 'yellow', 'white' ],
        lifespan: { min: 500, max: 1100 },
        frequency: 10,
        quantity: 2,
        speed: { min: 0.2, max: 1.4 },
        spread: 180,
        size: { start: 1.7, end: 0.15 },
        alpha: { start: 0.9, end: 0 },
        tint: { start: 0xfff2b0, end: 0xff3ea5 },
        blendMode: 'ADD',
        glow: 0.8,
        maxParticles: 400
    });

    flame.startFollow(rocket, 0, 0, 3.1);

    world.addLight(0, 0, 0, 26, 0xff9a50, 2.4).startFollow(rocket, 0, 0, 3.4);

    const ahead = { x: 0, y: 0, z: 0 };

    const castle = {
        world,
        sky,
        keep,
        rocket,
        beaconY,
        fires,

        //  Where the rocket is at a time: a loop around the castle which rises and falls.
        //  It stays between 50 and 62 from the middle of it, which keeps it clear of the towers
        //  (the farthest is 36 away, and its roof 5.5 across) and of the spires in the lava.
        rocketAt (time, out)
        {
            const angle = time * 0.42;
            const radius = 56 + 6 * Math.sin(time * 0.27);

            out.x = Math.cos(angle) * radius;
            out.y = G + 24 + 11 * Math.sin(time * 0.53);
            out.z = 6 + Math.sin(angle) * radius;

            return out;
        },

        //  Shows or hides the world and the sky under it.
        setVisible (on)
        {
            world.setVisible(on);
            sky.shader.setVisible(on);
        },

        //  Puts the sky, then the world over it, in a layer.
        addTo (layer)
        {
            layer.add([ sky.shader, world ]);
        },

        update (time)
        {
            sky.time = time;

            lava.setTextureScroll(time * 0.006, time * 0.0035);
            lava.setGlow(0.42 + Math.sin(time * 0.7) * 0.05);
            lavaOver.setTextureScroll(-time * 0.004, time * 0.0052);

            fires.forEach(fire =>
            {
                //  Two sine waves which don't line up make a flicker.
                const flicker = 0.82 + Math.sin(time * 19 + fire.phase) * 0.11 + Math.sin(time * 7.6 + fire.phase * 3) * 0.09;

                fire.light.setIntensity(fire.intensity * flicker);
                fire.corona.setSize(fire.size * flicker, fire.size * flicker);
            });

            flags.forEach((flag, i) =>
            {
                flag.rotationY = 0.5 + Math.sin(time * 1.1 + i) * 0.3;
            });

            crystal.rotationY = time * 0.9;
            crystal.setGlow(0.8 + Math.sin(time * 3.2) * 0.2);
            beacon.setIntensity(2.2 + Math.sin(time * 3.2) * 0.5);

            rings[0].setRotation(time * 0.9, 0, time * 0.4);
            rings[1].setRotation(Math.PI / 2 + time * 0.5, time * 0.7, 0);
            rings[2].setRotation(time * 0.3, 0, Math.PI / 2 + time * 0.8);

            castle.rocketAt(time, rocket);
            castle.rocketAt(time + 0.12, ahead);

            rocket.lookAt(ahead.x, ahead.y, ahead.z);
        }
    };

    return castle;
};
