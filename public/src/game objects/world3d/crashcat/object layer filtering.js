//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  Object layer filtering separates collision rules cleanly in Crashcat:
//  RED_BALL collides only with RED_PLAT, RED_BALL, and GROUND — passing straight
//  through blue glass platforms. BLUE_BALL collides only with BLUE_PLAT,
//  BLUE_BALL, and GROUND — passing straight through red glass platforms.
//
//  Press SPACE to drop a wave of red and blue spheres, R to reset. Drag to orbit.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-day.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', 'tech-floor.png');
        this.load.image('girder', 'industrial-girder.png');
        this.load.image('marble', 'office-marble.png');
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
        crashcat.registerAll();

        const settings = crashcat.createWorldSettings();

        //  Broadphase layers for static geometry and moving spheres.
        const BP_STATIC = crashcat.addBroadphaseLayer(settings);
        const BP_DYNAMIC = crashcat.addBroadphaseLayer(settings);

        //  Separate Crashcat object layers for red/blue balls and red/blue platforms.
        this.GROUND = crashcat.addObjectLayer(settings, BP_STATIC);
        this.RED_PLAT = crashcat.addObjectLayer(settings, BP_STATIC);
        this.BLUE_PLAT = crashcat.addObjectLayer(settings, BP_STATIC);
        this.RED_BALL = crashcat.addObjectLayer(settings, BP_DYNAMIC);
        this.BLUE_BALL = crashcat.addObjectLayer(settings, BP_DYNAMIC);

        //  Red spheres land on red glass platforms and pass cleanly through blue ones.
        crashcat.enableCollision(settings, this.RED_BALL, this.RED_PLAT);
        crashcat.enableCollision(settings, this.RED_BALL, this.RED_BALL);
        crashcat.enableCollision(settings, this.RED_BALL, this.GROUND);

        //  Blue spheres land on blue glass platforms and pass cleanly through red ones.
        crashcat.enableCollision(settings, this.BLUE_BALL, this.BLUE_PLAT);
        crashcat.enableCollision(settings, this.BLUE_BALL, this.BLUE_BALL);
        crashcat.enableCollision(settings, this.BLUE_BALL, this.GROUND);

        settings.gravity = [ 0, -9.81, 0 ];

        this.crashcat = crashcat;
        this.settings = settings;
        this.physicsWorld = crashcat.createWorld(settings);

        const world = this.add.world3D(400, 300, 800, 600);

        world.setSky('sky');
        world.setAmbientColor(0x6e788e);
        world.setDirectionalLight(-0.4, -1, -0.5, 0xfff8ec, 1.0);
        world.setShadows(40, 1024);
        world.setGlow(1.6, 1.0, 0.25);

        world.camera.setPosition(0, 7.6, 16.5);

        this.control = world.createOrbitControl({
            target: { x: 0, y: 4.5, z: 0 },
            minPitch: 0.05,
            minDistance: 6,
            maxDistance: 36,
            lerp: 0.12
        });

        world.shadowTarget = this.control.target;

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.world = world;
        this.balls = [];
        this.redCount = 0;
        this.blueCount = 0;
        this.spawnTimer = 0;
        this.nextIsRed = true;

        //  Base floor catching all balls that roll off the tower.
        const floorMesh = world.addBox(0, -0.5, 0, 26, 1, 26, 'floor').setTextureRepeat(13, 13);

        floorMesh.body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 13, 0.5, 13 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.GROUND,
            position: [ 0, -0.5, 0 ],
            friction: 0.5,
            restitution: 0.35
        });

        //  Four corner structural girders framing the glass sorting tower (outside drop zone).
        [ -4.3, 4.3 ].forEach(x =>
        {
            [ -2.9, 2.9 ].forEach(z =>
            {
                world.addBox(x, 4.8, z, 0.28, 9.6, 0.28, 'girder').setTextureRepeat(1, 8);
            });
        });

        //  Stacked alternating red and blue glass platforms with gentle opposing tilts.
        //  Upper shelves gently guide balls across and down through the opposite-color shelf below.
        this.addGlassPlatform(0, 8.2, 0, 7.8, 0.22, 5.2, -0.09, false, true);
        this.addGlassPlatform(0, 6.1, 0, 7.8, 0.22, 5.2, 0.09, true, true);
        this.addGlassPlatform(0, 4.0, 0, 7.8, 0.22, 5.2, -0.07, false, true);
        this.addGlassPlatform(0, 1.9, 0, 8.2, 0.22, 5.4, 0, true, false);

        //  Pre-populate 16 alternating red & blue spheres already cascading through the glass tower.
        for (let i = 0; i < 16; i++)
        {
            const isRed = (i % 2 === 0);
            const x = -2.8 + ((i * 1.37) % 5.6);
            const y = 3.2 + (i % 8) * 1.15;
            const z = -1.6 + ((i * 0.93) % 3.2);

            this.spawnBall(isRed, x, y, z);
        }

        //  Controls.
        this.input.keyboard.addKey('SPACE').on('down', () => this.dropWave());
        this.input.keyboard.addKey('R').on('down', () => this.resetBalls());
    }

    addGlassPlatform (x, y, z, width, height, depth, tiltZ, isRed, openEnds)
    {
        const crashcat = this.crashcat;
        const color = (isRed) ? 0xff3848 : 0x3088ff;
        const glowColor = (isRed) ? 0xff5060 : 0x48a8ff;
        const layer = (isRed) ? this.RED_PLAT : this.BLUE_PLAT;
        const quat = [ 0, 0, Math.sin(tiltZ * 0.5), Math.cos(tiltZ * 0.5) ];

        //  Translucent tinted glass deck.
        const glass = this.world.addBox(x, y, z, width, height, depth)
            .setTint(color)
            .setAlpha(0.38)
            .setDoubleSided()
            .setGlow(0.35);

        glass.setTransform([ x, y, z ], quat);

        crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ width / 2, height / 2, depth / 2 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: layer,
            position: [ x, y, z ],
            quaternion: quat,
            friction: 0.2,
            restitution: 0.35
        });

        //  Glowing color-coded side rails so matching balls stay centered along Z.
        const railOffsetZ = depth / 2 - 0.1;
        const railHeight = 0.32;
        const cos = Math.cos(tiltZ);
        const sin = Math.sin(tiltZ);
        const railY = y + cos * (height / 2 + railHeight / 2);
        const railX = x - sin * (height / 2 + railHeight / 2);

        [ -railOffsetZ, railOffsetZ ].forEach(dz =>
        {
            const rail = this.world.addBox(railX, railY, z + dz, width, railHeight, 0.16)
                .setTint(glowColor)
                .setLighting(false)
                .setGlow(0.8);

            rail.setTransform([ railX, railY, z + dz ], quat);

            crashcat.rigidBody.create(this.physicsWorld, {
                shape: crashcat.box.create({ halfExtents: [ width / 2, railHeight / 2, 0.08 ] }),
                motionType: crashcat.MotionType.STATIC,
                objectLayer: layer,
                position: [ railX, railY, z + dz ],
                quaternion: quat
            });
        });

        //  Bottom shelf gets low end lips too so red balls visibly gather on the bottom red glass.
        if (!openEnds)
        {
            [ -(width / 2 - 0.1), width / 2 - 0.1 ].forEach(dx =>
            {
                const lip = this.world.addBox(x + dx, y + 0.25, z, 0.16, 0.32, depth)
                    .setTint(glowColor)
                    .setLighting(false)
                    .setGlow(0.8);

                lip.setTransform([ x + dx, y + 0.25, z ], quat);

                crashcat.rigidBody.create(this.physicsWorld, {
                    shape: crashcat.box.create({ halfExtents: [ 0.08, 0.16, depth / 2 ] }),
                    motionType: crashcat.MotionType.STATIC,
                    objectLayer: layer,
                    position: [ x + dx, y + 0.25, z ],
                    quaternion: quat
                });
            });
        }
    }

    spawnBall (isRed, x, y, z)
    {
        const crashcat = this.crashcat;
        const radius = 0.42;
        const tint = (isRed) ? 0xff4050 : 0x40a0ff;
        const layer = (isRed) ? this.RED_BALL : this.BLUE_BALL;

        //  Recycle oldest ball of matching color once total reaches 44.
        if (this.balls.length >= 44)
        {
            const idx = this.balls.findIndex(b => b.isRed === isRed);

            if (idx !== -1)
            {
                const recycled = this.balls.splice(idx, 1)[0];
                this.balls.push(recycled);

                crashcat.rigidBody.setPosition(this.physicsWorld, recycled.body, [ x, y, z ], true);
                crashcat.rigidBody.setLinearVelocity(this.physicsWorld, recycled.body, [ (Math.random() - 0.5) * 1.2, 0, (Math.random() - 0.5) * 0.8 ]);
                crashcat.rigidBody.setAngularVelocity(this.physicsWorld, recycled.body, [ 0, 0, 0 ]);

                return recycled;
            }
        }

        const mesh = this.world.addSphere(x, y, z, radius, 'marble', null, 14).setTint(tint);

        const body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.sphere.create({ radius, density: 1000 }),
            motionType: crashcat.MotionType.DYNAMIC,
            objectLayer: layer,
            position: [ x, y, z ],
            friction: 0.25,
            restitution: 0.45
        });

        const entry = { mesh, body, isRed };
        this.balls.push(entry);

        if (isRed)
        {
            this.redCount++;
        }
        else
        {
            this.blueCount++;
        }

        return entry;
    }

    dropWave ()
    {
        for (let i = 0; i < 6; i++)
        {
            const isRed = (i % 2 === 0);
            const x = -2.5 + i * 1.0 + (Math.random() - 0.5) * 0.3;
            const y = 10.6 + (i % 2) * 0.7;
            const z = (Math.random() - 0.5) * 2.8;

            this.spawnBall(isRed, x, y, z);
        }
    }

    resetBalls ()
    {
        const crashcat = this.crashcat;

        this.balls.forEach((entry, i) =>
        {
            const x = -2.8 + ((i * 1.37) % 5.6);
            const y = 9.5 + Math.floor(i / 4) * 1.1;
            const z = -1.5 + ((i * 0.93) % 3.0);

            crashcat.rigidBody.setPosition(this.physicsWorld, entry.body, [ x, y, z ], true);
            crashcat.rigidBody.setLinearVelocity(this.physicsWorld, entry.body, [ 0, 0, 0 ]);
            crashcat.rigidBody.setAngularVelocity(this.physicsWorld, entry.body, [ 0, 0, 0 ]);
        });
    }

    update (time, delta)
    {
        if (!this.physicsWorld)
        {
            return;
        }

        const dt = Math.min(delta, 33) / 1000;
        const crashcat = this.crashcat;

        //  Continuously drip alternating red and blue spheres from the top.
        this.spawnTimer += dt;

        if (this.spawnTimer >= 0.85)
        {
            this.spawnTimer = 0;
            this.spawnBall(
                this.nextIsRed,
                (Math.random() - 0.5) * 4.4,
                10.5,
                (Math.random() - 0.5) * 2.4
            );
            this.nextIsRed = !this.nextIsRed;
        }

        crashcat.updateWorld(this.physicsWorld, undefined, dt);

        //  Sync spheres and recycle any that roll far off the floor.
        for (let i = 0; i < this.balls.length; i++)
        {
            const entry = this.balls[i];
            const p = entry.body.position;

            if (p[1] < -4 || Math.abs(p[0]) > 14 || Math.abs(p[2]) > 14)
            {
                crashcat.rigidBody.setPosition(this.physicsWorld, entry.body, [ (Math.random() - 0.5) * 4.0, 10.5, (Math.random() - 0.5) * 2.4 ], true);
                crashcat.rigidBody.setLinearVelocity(this.physicsWorld, entry.body, [ 0, 0, 0 ]);
            }

            entry.mesh.setTransform(entry.body.position, entry.body.quaternion);
        }

        this.label.setText([
            'Crashcat: Object Layer Filtering (RED_BALL/RED_PLAT vs BLUE_BALL/BLUE_PLAT)',
            `Active Spheres: ${this.balls.length} (Red: ${this.redCount} | Blue: ${this.blueCount})`,
            'SPACE: Drop 6 spheres | R: Reset | Drag: Orbit'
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
