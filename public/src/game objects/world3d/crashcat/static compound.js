//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  A single staticCompound BVH rigid body combines dozens of cylindrical pegs,
//  angled chutes, side bumpers and containment walls into one static collider.
//  Forty coloured spheres cascade continuously through the multi-tier pachinko
//  pegboard and recycle back to the top funnel.
//
//  Drag to orbit, wheel to zoom, SPACE to jolt the spheres, R to reset.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-dusk.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('metal', 'tech-metal.png');
        this.load.image('hazard', 'tech-hazard.png');
        this.load.image('panel', 'tech-panel.png');
        this.load.image('girder', 'industrial-girder.png');
        this.load.image('marble', 'office-marble.png');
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

    quatFromAxisAngle (ax, ay, az, angle)
    {
        const half = angle * 0.5;
        const s = Math.sin(half);

        return [ ax * s, ay * s, az * s, Math.cos(half) ];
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

        //  Set up World3D with 2x supersampling, dusk sky and soft shadows.
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setSky('sky');
        world.setAmbientColor(0x68748c);
        world.setDirectionalLight(-0.45, -1, -0.5, 0xfff0dc, 1.05);
        world.setShadows(32, 1024);

        world.camera.setPosition(0, 1.5, 22);

        this.control = world.createOrbitControl({
            target: { x: 0, y: 0.5, z: 0 },
            minPitch: -0.6,
            maxPitch: 0.9,
            minDistance: 10,
            maxDistance: 36,
            lerp: 0.12
        });

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.world = world;

        //  Build the entire multi-tier pachinko pegboard and chutes as one staticCompound BVH.
        const children = [];
        const laneDepth = 1.5;

        const addCompoundBox = (x, y, z, w, h, d, angleZ, texture, tint, visible = true) =>
        {
            const position = [ x, y, z ];
            const quaternion = this.quatFromAxisAngle(0, 0, 1, angleZ);

            children.push({
                position,
                quaternion,
                shape: crashcat.box.create({ halfExtents: [ w / 2, h / 2, d / 2 ] })
            });

            if (visible)
            {
                const mesh = world.addBox(x, y, z, w, h, d, texture);

                mesh.setTransform(position, quaternion);

                if (tint !== undefined)
                {
                    mesh.setTint(tint);
                }

                if (w > 2)
                {
                    mesh.setTextureRepeat(Math.max(1, Math.round(w / 2)), 1);
                }
            }
        };

        const addCompoundPeg = (x, y, radius, length, tint) =>
        {
            const position = [ x, y, 0 ];
            //  Rotate upright cylinder 90 deg around X so it projects toward the camera along Z.
            const quaternion = this.quatFromAxisAngle(1, 0, 0, Math.PI / 2);

            children.push({
                position,
                quaternion,
                shape: crashcat.cylinder.create({ halfHeight: length / 2, radius })
            });

            const mesh = world.addCylinder(x, y, 0, radius, length, 'metal', null, 14);

            mesh.setTransform(position, quaternion);
            mesh.setTint(tint);
        };

        //  Rear backboard and invisible front glass keep spheres inside the pachinko plane.
        addCompoundBox(0, 0.5, -0.95, 16.4, 19.5, 0.4, 0, 'panel', 0x3b4860, true);
        addCompoundBox(0, 0.5, 0.95, 16.4, 19.5, 0.4, 0, 'panel', 0xffffff, false);

        //  Outer frame side rails.
        addCompoundBox(-7.9, 0.5, 0, 0.6, 19.5, laneDepth + 0.4, 0, 'girder', 0xb8c4d8, true);
        addCompoundBox(7.9, 0.5, 0, 0.6, 19.5, laneDepth + 0.4, 0, 'girder', 0xb8c4d8, true);

        //  Top entry funnel chutes.
        addCompoundBox(-4.8, 8.2, 0, 5.6, 0.35, laneDepth, -0.32, 'hazard', 0xffd27a, true);
        addCompoundBox(4.8, 8.2, 0, 5.6, 0.35, laneDepth, 0.32, 'hazard', 0xffd27a, true);

        //  Upper pegboard: 3 staggered rows of cylindrical pins.
        const upperTints = [ 0xff6b6b, 0xffd93d, 0x6bcb77 ];

        for (let row = 0; row < 3; row++)
        {
            const y = 5.9 - row * 1.45;
            const cols = (row % 2 === 0) ? 7 : 6;
            const spacing = 1.95;
            const startX = -((cols - 1) * spacing) * 0.5;

            for (let col = 0; col < cols; col++)
            {
                addCompoundPeg(startX + col * spacing, y, 0.24, laneDepth, upperTints[row]);
            }
        }

        //  Mid-tier angled zig-zag chutes splitting and redirecting traffic.
        addCompoundBox(-4.4, 1.35, 0, 5.8, 0.32, laneDepth, -0.26, 'hazard', 0x70d6ff, true);
        addCompoundBox(4.4, 1.35, 0, 5.8, 0.32, laneDepth, 0.26, 'hazard', 0x70d6ff, true);
        addCompoundBox(0, -0.35, 0, 4.6, 0.32, laneDepth, 0.22, 'hazard', 0xff9f43, true);
        addCompoundBox(-5.2, -1.85, 0, 4.8, 0.32, laneDepth, -0.28, 'hazard', 0xff9f43, true);
        addCompoundBox(5.2, -1.85, 0, 4.8, 0.32, laneDepth, 0.28, 'hazard', 0xff9f43, true);

        //  Lower pegboard: 3 staggered rows below the chutes.
        const lowerTints = [ 0x4d96ff, 0xc77dff, 0xff6b9d ];

        for (let row = 0; row < 3; row++)
        {
            const y = -3.4 - row * 1.35;
            const cols = (row % 2 === 0) ? 7 : 6;
            const spacing = 1.95;
            const startX = -((cols - 1) * spacing) * 0.5;

            for (let col = 0; col < cols; col++)
            {
                addCompoundPeg(startX + col * spacing, y, 0.22, laneDepth, lowerTints[row]);
            }
        }

        //  Bottom funnel wings guiding balls into the central exit drop.
        addCompoundBox(-4.5, -7.8, 0, 6.2, 0.35, laneDepth, -0.28, 'girder', 0x90e0ef, true);
        addCompoundBox(4.5, -7.8, 0, 6.2, 0.35, laneDepth, 0.28, 'girder', 0x90e0ef, true);

        this.compoundChildCount = children.length;

        const compoundShape = crashcat.staticCompound.create({ children });

        crashcat.rigidBody.create(this.physicsWorld, {
            shape: compoundShape,
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ 0, 0, 0 ],
            friction: 0.25,
            restitution: 0.45
        });

        //  Create 40 colourful cascading spheres spread across the board so action is immediate.
        const palette = [
            0xff595e, 0xff924c, 0xffca3a, 0x8ac926,
            0x36c9c6, 0x1982c4, 0x6a4c93, 0xff6b9d
        ];

        this.spheres = [];
        this.recycledCount = 0;
        this.sphereRadius = 0.34;
        this.sphereShape = crashcat.sphere.create({ radius: this.sphereRadius, density: 1000 });

        for (let i = 0; i < 40; i++)
        {
            const tint = palette[i % palette.length];
            const mesh = world.addSphere(0, 0, 0, this.sphereRadius, 'marble', null, 14).setTint(tint);
            const pos = this.getInitialBallPosition(i);

            const body = crashcat.rigidBody.create(this.physicsWorld, {
                shape: this.sphereShape,
                motionType: crashcat.MotionType.DYNAMIC,
                objectLayer: this.MOVING,
                position: pos,
                friction: 0.2,
                restitution: 0.48,
                linearDamping: 0.04,
                angularDamping: 0.04
            });

            mesh.setTransform(body.position, body.quaternion);
            mesh.body = body;

            this.spheres.push(mesh);
        }

        //  Pre-step briefly so spheres are actively bouncing through pegs on frame 1.
        for (let i = 0; i < 20; i++)
        {
            crashcat.updateWorld(this.physicsWorld, undefined, 1 / 60);
        }

        this.syncSpheres();

        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.joltSpheres();
        });

        this.resetKey = this.input.keyboard.addKey('R');
        this.resetKey.on('down', () =>
        {
            this.resetSpheres();
        });
    }

    getInitialBallPosition (index)
    {
        const tier = index % 4;
        const col = Math.floor(index / 4);
        const x = -5.4 + col * 1.2 + ((tier % 2) ? 0.35 : -0.35);
        const y = 9.4 - tier * 3.1 + ((col % 3) * 0.28);
        const z = ((index % 3) - 1) * 0.16;

        return [ x, y, z ];
    }

    recycleSphere (body)
    {
        const x = (Math.random() - 0.5) * 11.2;
        const y = 9.6 + Math.random() * 1.4;
        const z = (Math.random() - 0.5) * 0.35;

        this.crashcat.rigidBody.setPosition(this.physicsWorld, body, [ x, y, z ], true);
        this.crashcat.rigidBody.setLinearVelocity(this.physicsWorld, body, [ (Math.random() - 0.5) * 1.5, -1.2, 0 ]);
        this.crashcat.rigidBody.setAngularVelocity(this.physicsWorld, body, [ 0, 0, 0 ]);

        this.recycledCount++;
    }

    joltSpheres ()
    {
        const crashcat = this.crashcat;

        for (let i = 0; i < this.spheres.length; i++)
        {
            const body = this.spheres[i].body;

            crashcat.rigidBody.wake(this.physicsWorld, body);
            crashcat.rigidBody.addImpulse(this.physicsWorld, body, [
                (Math.random() - 0.5) * 900,
                550 + Math.random() * 500,
                0
            ]);
        }
    }

    resetSpheres ()
    {
        const crashcat = this.crashcat;

        for (let i = 0; i < this.spheres.length; i++)
        {
            const body = this.spheres[i].body;
            const pos = this.getInitialBallPosition(i);

            crashcat.rigidBody.setPosition(this.physicsWorld, body, pos, true);
            crashcat.rigidBody.setLinearVelocity(this.physicsWorld, body, [ (Math.random() - 0.5) * 0.8, 0, 0 ]);
            crashcat.rigidBody.setAngularVelocity(this.physicsWorld, body, [ 0, 0, 0 ]);
        }

        this.recycledCount = 0;
    }

    syncSpheres ()
    {
        let awake = 0;

        for (let i = 0; i < this.spheres.length; i++)
        {
            const mesh = this.spheres[i];
            const body = mesh.body;

            if (body.position[1] < -9.5)
            {
                this.recycleSphere(body);
            }

            if (!body.sleeping)
            {
                mesh.setTransform(body.position, body.quaternion);
                awake++;
            }
        }

        return awake;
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

        const stepMs = performance.now() - start;
        const awake = this.syncSpheres();

        this.label.setText([
            'Crashcat: Static Compound BVH Pegboard',
            `1 staticCompound (${this.compoundChildCount} sub-shapes) | Spheres: ${this.spheres.length} (${awake} awake)`,
            `Recycled: ${this.recycledCount} | Step: ${stepMs.toFixed(2)} ms`,
            'Drag: orbit | SPACE: jolt spheres | R: reset'
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    render: { mipmapFilter: 'LINEAR_MIPMAP_LINEAR' },
    scene: Example
};

const game = new Phaser.Game(config);
