//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  Shape casting sweeps a full 3D volume (sphere or box) along a displacement
//  vector using crashcat.castShape and ClosestCastShapeCollector, stopping
//  flush against the first obstacle it contacts rather than testing a thin ray.
//
//  Press SPACE to switch between Sphere and Box probes, P to pause the sweep,
//  or LEFT / RIGHT to aim manually. Drag to orbit and wheel to zoom.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-day.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', 'tech-floor.png');
        this.load.image('crate', 'tech-crate.png');
        this.load.image('panel', 'tech-panel.png');
        this.load.image('hazard', 'tech-hazard.png');
        this.load.image('concrete', 'industrial-concrete.png');
        this.load.image('girder', 'industrial-girder.png');
        this.load.image('metal', 'tech-metal.png');
    }

    create ()
    {
        this.label = this.add.text(10, 10, 'Loading Crashcat...', { font: '16px Courier', fill: '#ffffff' })
            .setDepth(1)
            .setShadow(1, 1, '#000000', 2);

        import('./libs/crashcat/crashcat.min.js').then(crashcat =>
        {
            this.createWorld(crashcat);
        });
    }

    createWorld (crashcat)
    {
        //  Set up Crashcat world with static obstacle geometry for shape casting.
        crashcat.registerAll();

        const settings = crashcat.createWorldSettings();

        this.STATIC = crashcat.addObjectLayer(settings, crashcat.addBroadphaseLayer(settings));
        this.MOVING = crashcat.addObjectLayer(settings, crashcat.addBroadphaseLayer(settings));

        crashcat.enableCollision(settings, this.MOVING, this.STATIC);
        crashcat.enableCollision(settings, this.MOVING, this.MOVING);

        settings.gravity = [ 0, -9.81, 0 ];

        this.crashcat = crashcat;
        this.settings = settings;
        this.physicsWorld = crashcat.createWorld(settings);
        this.queryFilter = crashcat.filter.create(settings.layers);
        this.castSettings = crashcat.createDefaultCastShapeSettings();

        //  Build the World3D scene.
        const world = this.add.world3D(400, 300, 800, 600);

        world.setSky('sky');
        world.setAmbientColor(0x6c7a8e);
        world.setDirectionalLight(-0.45, -1, -0.5, 0xfff6e8, 1.0);
        world.setShadows(44, 1024);
        world.setGlow(2.0, 1.2, 0.25);

        world.camera.setPosition(0, 10.5, 16.5);

        this.control = world.createOrbitControl({
            target: { x: 0, y: 1.8, z: -0.5 },
            minPitch: 0.08,
            minDistance: 6,
            maxDistance: 36,
            lerp: 0.12
        });

        world.shadowTarget = this.control.target;

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.world = world;
        this.obstacles = new Map();
        this.lastHitBodyId = null;

        //  Arena floor (excluded from obstacle tinting).
        const floorMesh = world.addBox(0, -0.5, 0, 28, 1, 24, 'floor').setTextureRepeat(14, 12);

        floorMesh.body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 14, 0.5, 12 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ 0, -0.5, 0 ]
        });

        this.floorBodyId = floorMesh.body.id;

        //  Obstacle field: rotated crates, angled bunker walls, and cylindrical pillars.
        this.addStaticBox(-5.8, 1.3, -2.5, 2.2, 2.6, 2.2, 'crate', [ 0, 1, 0 ], 0.55);
        this.addStaticBox(-2.2, 1.6, 0.4, 1.8, 3.2, 1.8, 'panel', [ 0.25, 1, 0.15 ], 0.65);
        this.addStaticBox(0.3, 1.1, -3.4, 2.6, 2.2, 1.6, 'hazard', [ 0, 1, 0.2 ], -0.45);
        this.addStaticBox(3.4, 1.5, -0.4, 2.0, 3.0, 1.5, 'crate', [ -0.15, 1, 0.2 ], -0.6);
        this.addStaticBox(6.4, 1.3, -2.8, 2.1, 2.6, 2.1, 'panel', [ 0, 1, 0 ], -0.5);
        this.addStaticBox(-0.6, 1.8, -7.2, 7.2, 3.6, 1.0, 'concrete', [ 0, 1, 0 ], 0.12);

        this.addStaticCylinder(-4.2, 2.0, 2.0, 0.75, 4.0, 'girder');
        this.addStaticCylinder(1.8, 2.1, 2.2, 0.7, 4.2, 'concrete');
        this.addStaticCylinder(5.4, 1.9, 2.4, 0.8, 3.8, 'girder');
        this.addStaticCylinder(-7.2, 1.8, 1.2, 0.75, 3.6, 'concrete');

        //  Emitter pedestal at the front of the arena.
        this.origin = [ 0, 1.9, 8.2 ];
        this.maxDist = 17.5;

        world.addCylinder(this.origin[0], 0.9, this.origin[2], 0.55, 1.8, 'metal', null, 16);
        world.addBox(this.origin[0], 0.15, this.origin[2], 1.8, 0.3, 1.8, 'hazard');

        //  Crashcat probe shapes (sphere and box).
        this.sphereRadius = 0.65;
        this.boxSize = 1.1;

        this.sphereShape = crashcat.sphere.create({ radius: this.sphereRadius });
        this.boxShape = crashcat.box.create({ halfExtents: [ this.boxSize / 2, this.boxSize / 2, this.boxSize / 2 ] });

        this.useBox = false;
        this.paused = false;
        this.sweepTime = 0.45;
        this.manualYaw = null;

        //  Visual meshes for the origin probe, swept trajectory beam, corridor, ghost probe, and hit normal.
        this.startSphere = world.addSphere(0, 0, 0, this.sphereRadius, null, null, 18)
            .setTint(0x38d8ff)
            .setAlpha(0.75)
            .setLighting(false)
            .setGlow(0.65);

        this.startBox = world.addBox(0, 0, 0, this.boxSize, this.boxSize, this.boxSize)
            .setTint(0xffaa30)
            .setAlpha(0.75)
            .setLighting(false)
            .setGlow(0.65)
            .setVisible(false);

        this.ghostSphere = world.addSphere(0, 0, 0, this.sphereRadius, null, null, 18)
            .setTint(0x40ff80)
            .setAlpha(0.45)
            .setLighting(false)
            .setGlow(0.8);

        this.ghostBox = world.addBox(0, 0, 0, this.boxSize, this.boxSize, this.boxSize)
            .setTint(0x40ff80)
            .setAlpha(0.45)
            .setLighting(false)
            .setGlow(0.8)
            .setVisible(false);

        this.beam = world.addCylinder(0, 0, 0, 0.06, 1, null, null, 10)
            .setTint(0x60f8ff)
            .setLighting(false)
            .setGlow(1.0);

        this.corridor = world.addCylinder(0, 0, 0, this.sphereRadius, 1, null, null, 16)
            .setTint(0x38d8ff)
            .setAlpha(0.14)
            .setLighting(false);

        this.contactDot = world.addSphere(0, 0, 0, 0.16, null, null, 12)
            .setTint(0xff3838)
            .setLighting(false)
            .setGlow(1.3);

        this.normalPin = world.addCylinder(0, 0, 0, 0.045, 1, null, null, 8)
            .setTint(0xffee40)
            .setLighting(false)
            .setGlow(1.0);

        this.contactLight = world.addLight(0, 2, 0, 6, 0x40ff80, 1.8);

        //  Keyboard controls using scene-scoped key events.
        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.pauseKey = this.input.keyboard.addKey('P');
        this.leftKey = this.input.keyboard.addKey('LEFT');
        this.rightKey = this.input.keyboard.addKey('RIGHT');

        this.spaceKey.on('down', () =>
        {
            this.useBox = !this.useBox;
        });

        this.pauseKey.on('down', () =>
        {
            this.paused = !this.paused;

            if (!this.paused)
            {
                this.manualYaw = null;
            }
        });
    }

    addStaticBox (x, y, z, width, height, depth, texture, axis, angle)
    {
        const crashcat = this.crashcat;
        const quat = this.quatFromAxisAngle(axis[0], axis[1], axis[2], angle);

        const mesh = this.world.addBox(x, y, z, width, height, depth, texture);
        mesh.setTransform([ x, y, z ], quat);

        const body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ width / 2, height / 2, depth / 2 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ x, y, z ],
            quaternion: quat
        });

        mesh.body = body;
        this.obstacles.set(body.id, { mesh, name: `Box (${texture})` });

        return mesh;
    }

    addStaticCylinder (x, y, z, radius, height, texture)
    {
        const crashcat = this.crashcat;
        const mesh = this.world.addCylinder(x, y, z, radius, height, texture, null, 18).setTextureRepeat(2, 2);

        const body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.cylinder.create({ halfHeight: height / 2, radius }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ x, y, z ]
        });

        mesh.body = body;
        this.obstacles.set(body.id, { mesh, name: `Pillar (${texture})` });

        return mesh;
    }

    quatFromAxisAngle (ax, ay, az, angle)
    {
        const len = Math.hypot(ax, ay, az) || 1;
        const half = angle * 0.5;
        const s = Math.sin(half) / len;

        return [ ax * s, ay * s, az * s, Math.cos(half) ];
    }

    quatFromUnitYTo (dx, dy, dz)
    {
        if (dy > 0.9999)
        {
            return [ 0, 0, 0, 1 ];
        }

        if (dy < -0.9999)
        {
            return [ 1, 0, 0, 0 ];
        }

        const cx = dz;
        const cy = 0;
        const cz = -dx;
        const w = 1 + dy;
        const invLen = 1 / Math.hypot(cx, cy, cz, w);

        return [ cx * invLen, cy * invLen, cz * invLen, w * invLen ];
    }

    update (time, delta)
    {
        if (!this.physicsWorld)
        {
            return;
        }

        const dt = Math.min(delta, 33) / 1000;
        const crashcat = this.crashcat;

        //  Allow manual steering with LEFT / RIGHT, or run smooth automated sweep.
        if (this.leftKey.isDown || this.rightKey.isDown)
        {
            if (this.manualYaw === null)
            {
                this.manualYaw = Math.sin(this.sweepTime * 0.65) * 0.72;
            }

            if (this.leftKey.isDown)
            {
                this.manualYaw -= dt * 1.1;
            }

            if (this.rightKey.isDown)
            {
                this.manualYaw += dt * 1.1;
            }

            this.manualYaw = Phaser.Math.Clamp(this.manualYaw, -0.95, 0.95);
        }
        else if (!this.paused)
        {
            this.sweepTime += dt;
        }

        const yaw = (this.manualYaw !== null) ? this.manualYaw : Math.sin(this.sweepTime * 0.65) * 0.72;
        const pitch = Math.sin(this.sweepTime * 1.1) * 0.08;

        const cosPitch = Math.cos(pitch);
        const dirX = Math.sin(yaw) * cosPitch;
        const dirY = Math.sin(pitch);
        const dirZ = -Math.cos(yaw) * cosPitch;

        const disp = [ dirX * this.maxDist, dirY * this.maxDist, dirZ * this.maxDist ];
        const probeQuat = (this.useBox)
            ? this.quatFromAxisAngle(0.4, 1.0, 0.25, this.sweepTime * 0.9)
            : [ 0, 0, 0, 1 ];

        const shape = (this.useBox) ? this.boxShape : this.sphereShape;

        //  Cast the full 3D shape through the physics world.
        const collector = crashcat.createClosestCastShapeCollector();

        crashcat.castShape(
            this.physicsWorld,
            collector,
            this.castSettings,
            shape,
            this.origin,
            probeQuat,
            [ 1, 1, 1 ],
            disp,
            this.queryFilter
        );

        const hit = collector.hit;
        const isHit = (hit.status === crashcat.CastShapeStatus.COLLIDING);
        const fraction = (isHit) ? hit.fraction : 1;
        const travel = Math.max(0.05, fraction * this.maxDist);

        const endPos = [
            this.origin[0] + disp[0] * fraction,
            this.origin[1] + disp[1] * fraction,
            this.origin[2] + disp[2] * fraction
        ];

        const midPos = [
            (this.origin[0] + endPos[0]) * 0.5,
            (this.origin[1] + endPos[1]) * 0.5,
            (this.origin[2] + endPos[2]) * 0.5
        ];

        const beamQuat = this.quatFromUnitYTo(dirX, dirY, dirZ);

        //  Update start and ghost probe meshes.
        this.startSphere.setVisible(!this.useBox);
        this.startBox.setVisible(this.useBox);
        this.ghostSphere.setVisible(!this.useBox);
        this.ghostBox.setVisible(this.useBox);

        const activeStart = (this.useBox) ? this.startBox : this.startSphere;
        const activeGhost = (this.useBox) ? this.ghostBox : this.ghostSphere;

        activeStart.setTransform(this.origin, probeQuat);
        activeGhost.setTransform(endPos, probeQuat);
        activeGhost.setTint((isHit) ? 0x40ff80 : 0x40c8ff);

        //  Stretch the trajectory beam and translucent swept corridor from origin to contact.
        this.beam.setTransform(midPos, beamQuat);
        this.beam.setScale(1, travel, 1);
        this.beam.setTint((isHit) ? 0x50ff90 : 0x40d0ff);

        this.corridor.setTransform(midPos, beamQuat);
        this.corridor.setScale(1, travel, 1);
        this.corridor.setTint((isHit) ? 0x40ff80 : 0x38c8ff);

        //  Reset previous hit highlight.
        if (this.lastHitBodyId !== null && this.obstacles.has(this.lastHitBodyId))
        {
            this.obstacles.get(this.lastHitBodyId).mesh.setTint(0xffffff);
        }

        let hitLabel = 'None (clear path)';

        if (isHit)
        {
            const p = hit.pointB;
            const n = hit.normal;
            const nLen = Math.hypot(n[0], n[1], n[2]) || 1;
            const nx = n[0] / nLen;
            const ny = n[1] / nLen;
            const nz = n[2] / nLen;
            const pinLen = 1.1;

            this.contactDot.setPosition(p[0], p[1], p[2]).setVisible(true);

            this.normalPin.setTransform(
                [ p[0] + nx * pinLen * 0.5, p[1] + ny * pinLen * 0.5, p[2] + nz * pinLen * 0.5 ],
                this.quatFromUnitYTo(nx, ny, nz)
            );
            this.normalPin.setScale(1, pinLen, 1).setVisible(true);

            this.contactLight.setPosition(p[0] + nx * 0.5, p[1] + ny * 0.5, p[2] + nz * 0.5).setIntensity(2.0);

            if (this.obstacles.has(hit.bodyIdB))
            {
                const entry = this.obstacles.get(hit.bodyIdB);
                entry.mesh.setTint(0xffe070);
                hitLabel = entry.name;
                this.lastHitBodyId = hit.bodyIdB;
            }
            else if (hit.bodyIdB === this.floorBodyId)
            {
                hitLabel = 'Floor';
                this.lastHitBodyId = null;
            }
        }
        else
        {
            this.contactDot.setVisible(false);
            this.normalPin.setVisible(false);
            this.contactLight.setIntensity(0);
            this.lastHitBodyId = null;
        }

        this.label.setText([
            'Crashcat: Cast Shape (castShape + ClosestCastShapeCollector)',
            `Probe: ${(this.useBox) ? 'Rotated Box (1.1)' : 'Sphere (r=0.65)'} | Hit: ${hitLabel}`,
            `Fraction: ${fraction.toFixed(3)} | Distance: ${travel.toFixed(2)} m`,
            'SPACE: Switch Sphere/Box | P: Pause | LEFT/RIGHT: Aim | Drag: Orbit'
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    render: {
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR'
    },
    scene: Example
};

const game = new Phaser.Game(config);
