//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  A giant motorized windmill and a low sweeping bar driven by Crashcat
//  hinge constraints with MotorState.VELOCITY, batting tumbling crates
//  across the arena floor.
//
//  Drag to orbit, scroll to zoom. Press SPACE to reverse motor direction, R to reset.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-day.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', 'tech-floor.png');
        this.load.image('crate', 'tech-crate.png');
        this.load.image('wood', 'castle-wood.png');
        this.load.image('hazard', 'tech-hazard.png');
        this.load.image('concrete', 'industrial-concrete.png');
        this.load.image('metal', 'tech-metal.png');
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
        //  Set up the Crashcat physics world.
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

        //  Set up World3D with sky, shadows, and orbit camera.
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setSky('sky');
        world.setAmbientColor(0x708094);
        world.setDirectionalLight(-0.5, -1, -0.4, 0xfff4dc, 1.1);
        world.setShadows(38, 1024);

        world.camera.setPosition(11.5, 10.5, 16.5);

        this.control = world.createOrbitControl({
            target: { x: 0, y: 2.5, z: 0 },
            minPitch: 0.08,
            maxPitch: 1.4,
            minDistance: 6,
            maxDistance: 36,
            lerp: 0.12
        });

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.world = world;
        this.moving = [];
        this.crates = [];
        this.motorDirection = 1;

        //  Arena floor and low perimeter curbs so crates keep tumbling in view.
        this.addStaticBox(0, -0.5, 0, 30, 1, 30, 'floor').setTextureRepeat(15);
        this.addStaticBox(0, 0.5, -14.6, 30, 1, 0.8, 'concrete').setTextureRepeat(15, 1);
        this.addStaticBox(0, 0.5, 14.6, 30, 1, 0.8, 'concrete').setTextureRepeat(15, 1);
        this.addStaticBox(-14.6, 0.5, 0, 0.8, 1, 28.4, 'concrete').setTextureRepeat(14, 1);
        this.addStaticBox(14.6, 0.5, 0, 0.8, 1, 28.4, 'concrete').setTextureRepeat(14, 1);

        //  Build the giant vertical windmill and the low horizontal sweeper bar.
        this.buildWindmill();
        this.buildSweeper();

        //  Spawn crates in the sweep zones of both motorized rotors.
        this.spawnCrates();

        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.reverseMotors();
        });

        this.resetKey = this.input.keyboard.addKey('R');
        this.resetKey.on('down', () =>
        {
            this.resetCrates();
        });
    }

    buildWindmill ()
    {
        const crashcat = this.crashcat;
        const world = this.world;

        //  Static concrete tower standing behind the rotor blades.
        const tower = this.addStaticBox(0, 3.25, -4.8, 2.0, 6.5, 2.0, 'concrete');
        tower.setTextureRepeat(1, 3);

        //  Compound cross-shaped rotor with a clean clearance gap in front of the tower.
        const hubY = 5.5;
        const hubZ = -3.1;

        const rotorMesh = world.addContainer(0, hubY, hubZ);

        rotorMesh.add(world.addBox(0, 0, 0, 9.6, 0.84, 0.5, 'hazard').setTextureRepeat(6, 1));
        rotorMesh.add(world.addBox(0, 0, 0, 0.84, 9.6, 0.5, 'hazard').setTextureRepeat(1, 6));
        rotorMesh.add(world.addCylinder(0, 0, 0, 0.78, 0.75, 'metal', null, 16).setRotation(Math.PI / 2, 0, 0));

        const rotorShape = crashcat.compound.create({
            children: [
                {
                    position: [ 0, 0, 0 ],
                    quaternion: [ 0, 0, 0, 1 ],
                    shape: crashcat.box.create({ halfExtents: [ 4.8, 0.42, 0.25 ], density: 1000 })
                },
                {
                    position: [ 0, 0, 0 ],
                    quaternion: [ 0, 0, 0, 1 ],
                    shape: crashcat.box.create({ halfExtents: [ 0.42, 4.8, 0.25 ], density: 1000 })
                }
            ]
        });

        rotorMesh.body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: rotorShape,
            motionType: crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: [ 0, hubY, hubZ ],
            friction: 0.4,
            restitution: 0.3,
            linearDamping: 0,
            angularDamping: 0.02
        });

        this.moving.push(rotorMesh);
        this.windmillBody = rotorMesh.body;

        //  Motorized hinge around the Z axis.
        const ms = crashcat.motorSettings.create();
        crashcat.motorSettings.setTorqueLimit(ms, 450000);

        this.windmillHinge = crashcat.hingeConstraint.create(this.physicsWorld, {
            bodyIdA: tower.body.id,
            bodyIdB: rotorMesh.body.id,
            pointA: [ 0, hubY, hubZ ],
            pointB: [ 0, hubY, hubZ ],
            hingeAxisA: [ 0, 0, 1 ],
            hingeAxisB: [ 0, 0, 1 ],
            normalAxisA: [ 1, 0, 0 ],
            normalAxisB: [ 1, 0, 0 ],
            motorSettings: ms
        });

        crashcat.hingeConstraint.setMotorState(this.windmillHinge, crashcat.MotorState.VELOCITY);
        crashcat.hingeConstraint.setTargetAngularVelocity(this.windmillHinge, 2.0);
    }

    buildSweeper ()
    {
        const crashcat = this.crashcat;
        const world = this.world;

        //  Static floor pedestal sitting cleanly below the sweeping bar.
        const postZ = 2.4;
        const postMesh = world.addCylinder(0, 0.2, postZ, 0.8, 0.4, 'metal', null, 18);

        postMesh.body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.cylinder.create({ halfHeight: 0.2, radius: 0.8 }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ 0, 0.2, postZ ]
        });

        //  Dynamic sweeping bar spinning around the Y axis.
        const barY = 0.85;
        const barMesh = world.addContainer(0, barY, postZ);

        barMesh.add(world.addBox(0, 0, 0, 11.4, 0.72, 0.56, 'hazard').setTextureRepeat(7, 1));
        barMesh.add(world.addCylinder(0, 0, 0, 0.65, 0.9, 'metal', null, 16));

        barMesh.body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 5.7, 0.36, 0.28 ], density: 1400 }),
            motionType: crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: [ 0, barY, postZ ],
            friction: 0.35,
            restitution: 0.35,
            linearDamping: 0,
            angularDamping: 0.02
        });

        this.moving.push(barMesh);
        this.sweeperBody = barMesh.body;

        const ms = crashcat.motorSettings.create();
        crashcat.motorSettings.setTorqueLimit(ms, 450000);

        this.sweeperHinge = crashcat.hingeConstraint.create(this.physicsWorld, {
            bodyIdA: postMesh.body.id,
            bodyIdB: barMesh.body.id,
            pointA: [ 0, barY, postZ ],
            pointB: [ 0, barY, postZ ],
            hingeAxisA: [ 0, 1, 0 ],
            hingeAxisB: [ 0, 1, 0 ],
            normalAxisA: [ 1, 0, 0 ],
            normalAxisB: [ 1, 0, 0 ],
            motorSettings: ms
        });

        crashcat.hingeConstraint.setMotorState(this.sweeperHinge, crashcat.MotorState.VELOCITY);
        crashcat.hingeConstraint.setTargetAngularVelocity(this.sweeperHinge, -1.9);
    }

    spawnCrates ()
    {
        this.crateSpawns = [];

        //  Two stacks positioned right under the giant windmill's lower sweep arc.
        for (let row = 0; row < 3; row++)
        {
            for (let col = -1; col <= 1; col++)
            {
                if (col === 0 && row === 2)
                {
                    continue;
                }

                this.crateSpawns.push([ col * 1.15 - 1.3, 0.46 + row * 0.92, -3.1 ]);
            }
        }

        //  Clusters placed around both sides of the horizontal sweeper bar.
        const clusters = [
            { x: -3.2, z: 0.4 },
            { x: 3.2, z: 4.4 },
            { x: -3.4, z: 4.5 },
            { x: 3.4, z: 0.3 }
        ];

        clusters.forEach(c =>
        {
            for (let y = 0; y < 3; y++)
            {
                for (let dx = -1; dx <= 0; dx++)
                {
                    this.crateSpawns.push([ c.x + dx * 0.96, 0.46 + y * 0.92, c.z ]);
                }
            }
        });

        //  Extra ring of single crates for the sweeper to scatter.
        for (let i = 0; i < 6; i++)
        {
            const a = (i / 6) * Math.PI * 2 + 0.45;
            this.crateSpawns.push([ Math.cos(a) * 4.7, 0.46, 2.4 + Math.sin(a) * 4.7 ]);
        }

        this.crateSpawns.forEach((pos, idx) =>
        {
            const tex = (idx % 2 === 0) ? 'crate' : 'wood';
            const mesh = this.addDynamicBox(pos[0], pos[1], pos[2], 0.88, 0.88, 0.88, tex, 240);

            this.crates.push(mesh);
        });
    }

    reverseMotors ()
    {
        const crashcat = this.crashcat;

        this.motorDirection *= -1;

        crashcat.hingeConstraint.setTargetAngularVelocity(this.windmillHinge, 2.0 * this.motorDirection);
        crashcat.hingeConstraint.setTargetAngularVelocity(this.sweeperHinge, -1.9 * this.motorDirection);

        crashcat.rigidBody.wake(this.physicsWorld, this.windmillBody);
        crashcat.rigidBody.wake(this.physicsWorld, this.sweeperBody);
    }

    resetCrates ()
    {
        const crashcat = this.crashcat;

        this.crates.forEach((mesh, i) =>
        {
            const pos = this.crateSpawns[i];

            crashcat.rigidBody.setPosition(this.physicsWorld, mesh.body, pos, true);
            crashcat.rigidBody.setQuaternion(this.physicsWorld, mesh.body, [ 0, 0, 0, 1 ], true);
            crashcat.rigidBody.setLinearVelocity(this.physicsWorld, mesh.body, [ 0, 0, 0 ]);
            crashcat.rigidBody.setAngularVelocity(this.physicsWorld, mesh.body, [ 0, 0, 0 ]);
        });
    }

    addStaticBox (x, y, z, w, h, d, key)
    {
        const crashcat = this.crashcat;
        const mesh = this.world.addBox(x, y, z, w, h, d, key);

        mesh.body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ w / 2, h / 2, d / 2 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ x, y, z ],
            friction: 0.55
        });

        return mesh;
    }

    addDynamicBox (x, y, z, w, h, d, key, density)
    {
        const crashcat = this.crashcat;
        const mesh = this.world.addBox(x, y, z, w, h, d, key);

        mesh.body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ w / 2, h / 2, d / 2 ], density }),
            motionType: crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: [ x, y, z ],
            friction: 0.45,
            restitution: 0.25,
            linearDamping: 0.04,
            angularDamping: 0.05
        });

        this.moving.push(mesh);

        return mesh;
    }

    update (time, delta)
    {
        if (!this.physicsWorld)
        {
            return;
        }

        const crashcat = this.crashcat;
        const dt = Math.min(delta, 33) / 1000;

        //  Keep motors awake so they continue driving cleanly.
        crashcat.rigidBody.wake(this.physicsWorld, this.windmillBody);
        crashcat.rigidBody.wake(this.physicsWorld, this.sweeperBody);

        const start = performance.now();

        crashcat.updateWorld(this.physicsWorld, undefined, dt);

        const physicsTime = performance.now() - start;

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

        //  Recycle any crate knocked outside the arena back onto the windmill sweep.
        for (let i = 0; i < this.crates.length; i++)
        {
            const body = this.crates[i].body;

            if (body.position[1] < -4)
            {
                const rx = ((i % 5) - 2) * 1.1;

                crashcat.rigidBody.setPosition(this.physicsWorld, body, [ rx, 8.5, -3.1 ], true);
                crashcat.rigidBody.setLinearVelocity(this.physicsWorld, body, [ 0, 0, 0 ]);
                crashcat.rigidBody.setAngularVelocity(this.physicsWorld, body, [ 0, 0, 0 ]);
            }
        }

        const dirText = (this.motorDirection > 0) ? 'FORWARD' : 'REVERSED';

        this.label.setText([
            'Crashcat Hinge Motors (Windmill + Sweeper)',
            `Direction: ${dirText}  |  Bodies: ${this.moving.length} (${awake} awake)  |  Step: ${physicsTime.toFixed(2)} ms`,
            'Drag: Orbit  |  SPACE: Reverse Motors  |  R: Reset Crates'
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
