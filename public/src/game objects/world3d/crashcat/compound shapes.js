//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  Dynamic compound shapes built with crashcat.compound.create and rendered
//  with matching World3D addContainer child meshes: dumbbells (bar + 2 heavy
//  weights), T-tetrominoes (4 blocks), and 4-legged wooden tables tumbling onto
//  a raised factory platform.
//
//  Drag to orbit, wheel to zoom. Press SPACE to drop more shapes, R to reset.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-day.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', 'tech-floor.png');
        this.load.image('concrete', 'industrial-concrete.png');
        this.load.image('hazard', 'tech-hazard.png');
        this.load.image('metal', 'tech-metal.png');
        this.load.image('crate', 'tech-crate.png');
        this.load.image('wood', 'castle-wood.png');
        this.load.image('panel', 'tech-panel.png');
    }

    create ()
    {
        this.label = this.add.text(10, 10, 'Loading Crashcat...', {
            font: '16px Courier',
            fill: '#ffffff'
        }).setDepth(1).setShadow(1, 1, '#000000', 2);

        import('./libs/crashcat/crashcat.min.js').then(crashcat =>
        {
            this.createWorld(crashcat);
        });
    }

    createWorld (crashcat)
    {
        crashcat.registerAll();

        const settings = crashcat.createWorldSettings();

        this.MOVING = crashcat.addObjectLayer(settings, crashcat.addBroadphaseLayer(settings));
        this.STATIC = crashcat.addObjectLayer(settings, crashcat.addBroadphaseLayer(settings));

        crashcat.enableCollision(settings, this.MOVING, this.MOVING);
        crashcat.enableCollision(settings, this.MOVING, this.STATIC);

        settings.gravity = [ 0, -9.81, 0 ];

        this.crashcat = crashcat;
        this.settings = settings;
        this.physicsWorld = crashcat.createWorld(settings);

        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setSky('sky');
        world.setAmbientColor(0x6e788a);
        world.setDirectionalLight(-0.45, -1, -0.35, 0xfff5e4, 1.15);
        world.setFog(0xa8cce6, 40, 130);
        world.setShadows(34, 1024);

        this.world = world;
        this.bodies = [];
        this.maxBodies = 36;
        this.dropCount = 0;

        //  Ground plane.
        world.addPlane(0, 0, 0, 140, 140, 'floor').setTextureRepeat(44);

        crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 70, 0.5, 70 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ 0, -0.5, 0 ],
            friction: 0.6,
            restitution: 0.2
        });

        //  Raised central platform (11 x 1.2 x 11, top at y = 1.2) with hazard edge trim.
        this.addStaticBox(0, 0.6, 0, 11.0, 1.2, 11.0, 'concrete', 5, 1);
        world.addBox(0, 1.12, 5.56, 11.2, 0.22, 0.14, 'hazard').setTextureRepeat(10, 1);
        world.addBox(0, 1.12, -5.56, 11.2, 0.22, 0.14, 'hazard').setTextureRepeat(10, 1);
        world.addBox(5.56, 1.12, 0, 0.14, 0.22, 11.0, 'hazard').setTextureRepeat(10, 1);
        world.addBox(-5.56, 1.12, 0, 0.14, 0.22, 11.0, 'hazard').setTextureRepeat(10, 1);

        //  Pre-build shared compound shapes so every instance reuses the same physics geometry.
        this.dumbbellShape = this.buildDumbbellShape();
        this.tetrominoShape = this.buildTetrominoShape();
        this.tableShape = this.buildTableShape();

        this.spawnInitialWave();

        world.camera.setPosition(11.5, 9.2, 13.5);

        this.control = world.createOrbitControl({
            target: { x: 0, y: 2.3, z: 0 },
            minPitch: 0.1,
            minDistance: 6,
            maxDistance: 38,
            lerp: 0.12
        });

        world.shadowTarget = this.control.target;

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        const spaceKey = this.input.keyboard.addKey('SPACE');
        spaceKey.on('down', () => this.dropTrio());

        const resetKey = this.input.keyboard.addKey('R');
        resetKey.on('down', () => this.resetAll());
    }

    addStaticBox (x, y, z, w, h, d, key, repX, repY)
    {
        const mesh = this.world.addBox(x, y, z, w, h, d, key).setTextureRepeat(repX, repY);

        mesh.body = this.crashcat.rigidBody.create(this.physicsWorld, {
            shape: this.crashcat.box.create({ halfExtents: [ w / 2, h / 2, d / 2 ] }),
            motionType: this.crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ x, y, z ],
            friction: 0.65,
            restitution: 0.2
        });

        return mesh;
    }

    buildDumbbellShape ()
    {
        const crashcat = this.crashcat;
        const rotZ90 = [ 0, 0, Math.sin(Math.PI / 4), Math.cos(Math.PI / 4) ];

        return crashcat.compound.create({
            children: [
                {
                    position: [ 0, 0, 0 ],
                    quaternion: rotZ90,
                    shape: crashcat.cylinder.create({ halfHeight: 0.72, radius: 0.14, density: 1200 })
                },
                {
                    position: [ -0.82, 0, 0 ],
                    quaternion: [ 0, 0, 0, 1 ],
                    shape: crashcat.sphere.create({ radius: 0.44, density: 2400 })
                },
                {
                    position: [ 0.82, 0, 0 ],
                    quaternion: [ 0, 0, 0, 1 ],
                    shape: crashcat.sphere.create({ radius: 0.44, density: 2400 })
                }
            ]
        });
    }

    buildTetrominoShape ()
    {
        const crashcat = this.crashcat;

        //  T-tetromino built from a 3-block top bar + 1-block bottom stem (unit block = 0.62).
        return crashcat.compound.create({
            children: [
                {
                    position: [ 0, 0.31, 0 ],
                    quaternion: [ 0, 0, 0, 1 ],
                    shape: crashcat.box.create({ halfExtents: [ 0.93, 0.31, 0.31 ], density: 900 })
                },
                {
                    position: [ 0, -0.31, 0 ],
                    quaternion: [ 0, 0, 0, 1 ],
                    shape: crashcat.box.create({ halfExtents: [ 0.31, 0.31, 0.31 ], density: 900 })
                }
            ]
        });
    }

    buildTableShape ()
    {
        const crashcat = this.crashcat;
        const legShape = crashcat.box.create({ halfExtents: [ 0.1, 0.46, 0.1 ], density: 700 });

        return crashcat.compound.create({
            children: [
                {
                    position: [ 0, 0.46, 0 ],
                    quaternion: [ 0, 0, 0, 1 ],
                    shape: crashcat.box.create({ halfExtents: [ 1.05, 0.11, 0.72 ], density: 700 })
                },
                { position: [ -0.86, -0.11, -0.54 ], quaternion: [ 0, 0, 0, 1 ], shape: legShape },
                { position: [ 0.86, -0.11, -0.54 ], quaternion: [ 0, 0, 0, 1 ], shape: legShape },
                { position: [ -0.86, -0.11, 0.54 ], quaternion: [ 0, 0, 0, 1 ], shape: legShape },
                { position: [ 0.86, -0.11, 0.54 ], quaternion: [ 0, 0, 0, 1 ], shape: legShape }
            ]
        });
    }

    registerDynamic (container, shape, kind, x, y, z, yaw, pitch)
    {
        if (this.bodies.length >= this.maxBodies)
        {
            const oldest = this.bodies.shift();
            this.crashcat.rigidBody.remove(this.physicsWorld, oldest.body);
            oldest.mesh.destroy();
        }

        //  Build an initial orientation quaternion from yaw (Y) and pitch (X).
        const cy = Math.cos(yaw / 2);
        const sy = Math.sin(yaw / 2);
        const cp = Math.cos(pitch / 2);
        const sp = Math.sin(pitch / 2);
        const quat = [ sp * cy, sy * cp, -sp * sy, cp * cy ];

        const body = this.crashcat.rigidBody.create(this.physicsWorld, {
            shape,
            motionType: this.crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: [ x, y, z ],
            quaternion: quat,
            friction: 0.58,
            restitution: 0.25,
            linearDamping: 0.04,
            angularDamping: 0.08
        });

        container.body = body;
        container.setTransform(body.position, body.quaternion);
        this.bodies.push({ mesh: container, body, kind });

        return container;
    }

    spawnDumbbell (x, y, z, yaw, pitch, tint)
    {
        const world = this.world;
        const container = world.addContainer(x, y, z);

        const bar = world.addCylinder(0, 0, 0, 0.14, 1.44, 'panel', null, 12).setRotation(0, 0, Math.PI / 2);
        const leftBall = world.addSphere(-0.82, 0, 0, 0.44, 'metal', null, 16).setTint(tint);
        const rightBall = world.addSphere(0.82, 0, 0, 0.44, 'metal', null, 16).setTint(tint);

        container.add([ bar, leftBall, rightBall ]);

        return this.registerDynamic(container, this.dumbbellShape, 'dumbbell', x, y, z, yaw, pitch);
    }

    spawnTetromino (x, y, z, yaw, pitch, tint)
    {
        const world = this.world;
        const container = world.addContainer(x, y, z);
        const s = 0.62;

        //  4 visual cubes matching the compound T-tetromino collider.
        container.add([
            world.addBox(-s, s / 2, 0, s, s, s, 'crate').setTint(tint),
            world.addBox(0, s / 2, 0, s, s, s, 'crate').setTint(tint),
            world.addBox(s, s / 2, 0, s, s, s, 'crate').setTint(tint),
            world.addBox(0, -s / 2, 0, s, s, s, 'crate').setTint(tint)
        ]);

        return this.registerDynamic(container, this.tetrominoShape, 'tetromino', x, y, z, yaw, pitch);
    }

    spawnTable (x, y, z, yaw, pitch, tint)
    {
        const world = this.world;
        const container = world.addContainer(x, y, z);

        const top = world.addBox(0, 0.46, 0, 2.1, 0.22, 1.44, 'wood').setTint(tint).setTextureRepeat(2, 1);
        const legTint = 0xc8b49c;

        container.add([
            top,
            world.addBox(-0.86, -0.11, -0.54, 0.2, 0.92, 0.2, 'wood').setTint(legTint),
            world.addBox(0.86, -0.11, -0.54, 0.2, 0.92, 0.2, 'wood').setTint(legTint),
            world.addBox(-0.86, -0.11, 0.54, 0.2, 0.92, 0.2, 'wood').setTint(legTint),
            world.addBox(0.86, -0.11, 0.54, 0.2, 0.92, 0.2, 'wood').setTint(legTint)
        ]);

        return this.registerDynamic(container, this.tableShape, 'table', x, y, z, yaw, pitch);
    }

    spawnInitialWave ()
    {
        //  Four 4-legged tables resting near the platform corners & center.
        this.spawnTable(-2.6, 2.1, -2.1, 0.15, 0.05, 0xffe4c4);
        this.spawnTable(2.6, 2.3, -1.9, -0.25, 0.04, 0xffd8b0);
        this.spawnTable(-2.1, 2.4, 2.4, 0.4, 0.06, 0xffe8cc);
        this.spawnTable(2.4, 2.2, 2.2, -0.1, 0.05, 0xf6d4a8);

        //  Four T-tetrominoes dropping onto and between the tables.
        this.spawnTetromino(-0.2, 3.8, -2.2, 0.5, 0.45, 0x58e4ff);
        this.spawnTetromino(0.1, 4.4, 0.3, -0.7, 0.35, 0xe074ff);
        this.spawnTetromino(-2.4, 5.2, 0.1, 1.1, 0.5, 0x70f090);
        this.spawnTetromino(2.4, 5.6, 0.2, -1.2, 0.4, 0xffc850);

        //  Four heavy dumbbells tumbling down onto the stack.
        this.spawnDumbbell(-2.5, 6.2, -2.0, 0.4, 0.3, 0x6090b8);
        this.spawnDumbbell(2.5, 6.8, -1.8, -0.6, 0.25, 0xd86858);
        this.spawnDumbbell(-1.8, 7.4, 2.2, 0.9, 0.35, 0x78a880);
        this.spawnDumbbell(1.9, 8.0, 2.1, -0.3, 0.3, 0xb888d0);
    }

    dropTrio ()
    {
        const n = this.dropCount++;
        const angle = n * 1.15;
        const r = 2.2;
        const tints = [ 0x58e4ff, 0x70f090, 0xffc850, 0xff7868, 0xe074ff ];

        this.spawnTable(
            Math.cos(angle) * r,
            7.2,
            Math.sin(angle) * r,
            angle,
            0.22,
            0xffe4c4
        );

        this.spawnTetromino(
            Math.cos(angle + 2.1) * r,
            8.4,
            Math.sin(angle + 2.1) * r,
            angle + 0.8,
            0.55,
            tints[n % tints.length]
        );

        this.spawnDumbbell(
            Math.cos(angle + 4.2) * r,
            9.4,
            Math.sin(angle + 4.2) * r,
            angle + 1.4,
            0.35,
            tints[(n + 2) % tints.length]
        );
    }

    resetAll ()
    {
        for (let i = 0; i < this.bodies.length; i++)
        {
            const item = this.bodies[i];
            this.crashcat.rigidBody.remove(this.physicsWorld, item.body);
            item.mesh.destroy();
        }

        this.bodies = [];
        this.dropCount = 0;
        this.spawnInitialWave();
    }

    update (time, delta)
    {
        if (!this.physicsWorld)
        {
            return;
        }

        const dt = Math.min(delta, 33) / 1000;
        const start = performance.now();

        this.crashcat.updateWorld(this.physicsWorld, undefined, dt);

        const physicsMs = performance.now() - start;

        let awake = 0;
        let tables = 0;
        let tetros = 0;
        let dumbbells = 0;

        for (let i = 0; i < this.bodies.length; i++)
        {
            const item = this.bodies[i];

            if (!item.body.sleeping)
            {
                item.mesh.setTransform(item.body.position, item.body.quaternion);
                awake++;
            }

            if (item.kind === 'table')
            {
                tables++;
            }
            else if (item.kind === 'tetromino')
            {
                tetros++;
            }
            else
            {
                dumbbells++;
            }
        }

        this.label.setText([
            'Crashcat: Compound Shapes (Dumbbells, T-Tetrominoes, Tables)',
            `Tables: ${tables} | T-Tetrominoes: ${tetros} | Dumbbells: ${dumbbells} (${awake} awake)`,
            `Physics step: ${physicsMs.toFixed(2)} ms | Draw calls: ${this.world.drawCalls}`,
            'SPACE: Drop more | R: Reset | Drag: Orbit'
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#000000',
    parent: 'phaser-example',
    render: {
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR'
    },
    scene: Example
};

const game = new Phaser.Game(config);
