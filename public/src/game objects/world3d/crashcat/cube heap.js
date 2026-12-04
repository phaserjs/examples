//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  A tall 7-layer stepped pyramid of 140 dynamic crates resting on a tech-floor,
//  tracking live sleeping and awake body counts alongside physics step time.
//
//  Drag to orbit, wheel to zoom, SPACE or click (without dragging) to fire
//  heavy wrecking spheres through the heap, R to rebuild.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-dusk.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', 'tech-floor.png');
        this.load.image('crate', 'tech-crate.png');
        this.load.image('wood', 'castle-wood.png');
        this.load.image('hazard', 'tech-hazard.png');
        this.load.image('concrete', 'industrial-concrete.png');
    }

    create ()
    {
        this.label = this.add.text(10, 10, 'Loading Crashcat...', { font: '16px Courier', fill: '#ffffff' }).setDepth(1).setShadow(1, 1, '#000000', 2);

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

        //  The World3D scene with dusk skybox and directional shadows.
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setSky('sky');
        world.setAmbientColor(0x5a5870);
        world.setDirectionalLight(-0.55, -1, -0.35, 0xffdfb8, 1.15);
        world.setFog(0x6e5472, 48, 140);
        world.setShadows(38, 1024);

        world.camera.setPosition(11, 8.5, 14);

        this.control = world.createOrbitControl({
            target: { x: 0, y: 2.8, z: 0 },
            minPitch: 0.06,
            maxPitch: 1.45,
            minDistance: 7,
            maxDistance: 42,
            lerp: 0.12
        });

        world.shadowTarget = this.control.target;

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.world = world;
        this.moving = [];
        this.ballsFired = 0;

        //  Wide tech-floor and a distant backstop wall.
        this.addStaticBox(0, -0.5, 0, 48, 1, 48, 'floor').setTextureRepeat(24, 24);
        this.addStaticBox(0, 3, -16, 36, 6, 1, 'concrete').setTextureRepeat(18, 3);

        this.buildHeap();

        //  Distinguish quick clicks from camera orbit drags.
        let downX = 0;
        let downY = 0;

        this.input.on('pointerdown', pointer =>
        {
            downX = pointer.x;
            downY = pointer.y;
        });

        this.input.on('pointerup', pointer =>
        {
            if (pointer.button !== 0)
            {
                return;
            }

            const dist = Math.hypot(pointer.x - downX, pointer.y - downY);

            if (dist < 6)
            {
                this.fireFromPointer(pointer);
            }
        });

        const keyboard = this.input.keyboard;

        keyboard.on('keydown-SPACE', () =>
        {
            this.fireAtCenter();
        });

        keyboard.on('keydown-R', () =>
        {
            this.rebuildHeap();
        });
    }

    addStaticBox (x, y, z, w, h, d, texture)
    {
        const crashcat = this.crashcat;
        const mesh = this.world.addBox(x, y, z, w, h, d, texture);

        mesh.body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ w / 2, h / 2, d / 2 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ x, y, z ],
            friction: 0.65,
            restitution: 0.15
        });

        return mesh;
    }

    buildHeap ()
    {
        const crashcat = this.crashcat;
        const crateSize = 1.0;
        const spacing = 1.04;
        const layers = 7;

        //  7x7 + 6x6 + 5x5 + 4x4 + 3x3 + 2x2 + 1x1 = 140 dynamic crates.
        for (let layer = 0; layer < layers; layer++)
        {
            const side = layers - layer;
            const half = (side - 1) * 0.5;
            const y = 0.5 + layer * 1.001;
            const texture = (layer === layers - 1) ? 'hazard' : ((layer % 2 === 0) ? 'crate' : 'wood');

            for (let gx = 0; gx < side; gx++)
            {
                for (let gz = 0; gz < side; gz++)
                {
                    const x = (gx - half) * spacing;
                    const z = (gz - half) * spacing;

                    const mesh = this.world.addBox(x, y, z, crateSize, crateSize, crateSize, texture);

                    mesh.body = crashcat.rigidBody.create(this.physicsWorld, {
                        shape: crashcat.box.create({ halfExtents: [ 0.5, 0.5, 0.5 ], density: 900 }),
                        motionType: crashcat.MotionType.DYNAMIC,
                        objectLayer: this.MOVING,
                        position: [ x, y, z ],
                        friction: 0.65,
                        restitution: 0.1,
                        linearDamping: 0.05,
                        angularDamping: 0.05
                    });

                    this.moving.push(mesh);
                }
            }
        }
    }

    spawnWreckingSphere (ox, oy, oz, vx, vy, vz)
    {
        const crashcat = this.crashcat;
        const radius = 0.72;

        const mesh = this.world.addSphere(ox, oy, oz, radius, 'hazard', null, 16).setTint(0xffd080);

        mesh.body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.sphere.create({ radius, density: 8000 }),
            motionType: crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: [ ox, oy, oz ],
            friction: 0.4,
            restitution: 0.35,
            motionQuality: crashcat.MotionQuality.LINEAR_CAST
        });

        crashcat.rigidBody.setLinearVelocity(this.physicsWorld, mesh.body, [ vx, vy, vz ]);

        this.moving.push(mesh);
        this.ballsFired++;
    }

    fireFromPointer (pointer)
    {
        const ray = this.world.getPointerRay(pointer);
        const o = ray.origin;
        const d = ray.direction;
        const speed = 36;

        this.spawnWreckingSphere(o.x, o.y, o.z, d.x * speed, d.y * speed, d.z * speed);
    }

    fireAtCenter ()
    {
        const cam = this.world.camera;
        const tx = Phaser.Math.FloatBetween(-1.2, 1.2);
        const ty = Phaser.Math.FloatBetween(2.0, 4.5);
        const tz = Phaser.Math.FloatBetween(-1.2, 1.2);

        const dx = tx - cam.x;
        const dy = ty - cam.y;
        const dz = tz - cam.z;
        const len = Math.hypot(dx, dy, dz) || 1;
        const speed = 36;

        this.spawnWreckingSphere(
            cam.x + (dx / len) * 1.5,
            cam.y + (dy / len) * 1.5,
            cam.z + (dz / len) * 1.5,
            (dx / len) * speed,
            (dy / len) * speed,
            (dz / len) * speed
        );
    }

    rebuildHeap ()
    {
        for (let i = 0; i < this.moving.length; i++)
        {
            const mesh = this.moving[i];

            this.crashcat.rigidBody.remove(this.physicsWorld, mesh.body);
            mesh.destroy();
        }

        this.moving.length = 0;
        this.ballsFired = 0;

        this.buildHeap();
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

        for (let i = 0; i < this.moving.length; i++)
        {
            const mesh = this.moving[i];
            const body = mesh.body;

            if (!body.sleeping)
            {
                mesh.setTransform(body.position, body.quaternion);
                awake++;
            }
        }

        const sleeping = this.moving.length - awake;

        this.label.setText([
            'Crashcat Cube Heap (140 Dynamic Crates)',
            `Bodies: ${this.moving.length} | Awake: ${awake} | Sleeping: ${sleeping} | Spheres: ${this.ballsFired}`,
            `Physics step: ${physicsMs.toFixed(2)} ms | Draw calls: ${this.world.drawCalls}`,
            'Click or SPACE: fire wrecking sphere | Drag: orbit | R: rebuild'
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
