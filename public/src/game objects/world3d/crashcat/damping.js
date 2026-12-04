//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  Demonstrates linearDamping and angularDamping in zero-friction space.
//  Left side: 6 sliding boxes launched simultaneously down frictionless lanes
//  with linearDamping from 0.0 (glides endlessly to the bumper) to 2.0 (stops
//  rapidly). Right side: 6 suspended spinning cylinders with angularDamping
//  from 0.0 (spins indefinitely) to 2.5 (brakes swiftly to a halt).
//
//  Drag to orbit, wheel to zoom. Press R (or SPACE) to relaunch.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-day.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', 'tech-floor.png');
        this.load.image('panel', 'tech-panel.png');
        this.load.image('crate', 'tech-crate.png');
        this.load.image('hazard', 'tech-hazard.png');
        this.load.image('metal', 'tech-metal.png');
        this.load.image('girder', 'industrial-girder.png');
        this.load.image('concrete', 'industrial-concrete.png');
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
        world.setAmbientColor(0x707c8e);
        world.setDirectionalLight(-0.45, -1, -0.35, 0xfff8ec, 1.15);
        world.setFog(0xa8cce6, 42, 130);
        world.setShadows(38, 1024);

        this.world = world;

        //  Zero-friction test deck floor so ONLY linearDamping slows the sliding boxes.
        world.addPlane(0, 0, 0, 140, 140, 'floor').setTextureRepeat(48);

        crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 70, 0.5, 70 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ 0, -0.5, 0 ],
            friction: 0.0,
            restitution: 0.5
        });

        //  Visual lane markings and far bumper for the sliding boxes (left side: x = -10.5 .. -1.5).
        world.addBox(-6.0, 0.02, -7.2, 11.4, 0.04, 0.35, 'hazard').setTextureRepeat(8, 1);

        for (let m = -4; m <= 8; m += 3)
        {
            world.addBox(-6.0, 0.015, m, 11.2, 0.03, 0.14, 'panel').setTint(0x607890).setTextureRepeat(8, 1);
        }

        //  Front bumper wall so the 0.0-damping box bounces back neatly instead of leaving the arena.
        this.addStaticBox(-6.0, 0.55, 9.2, 11.8, 1.1, 0.5, 'girder', 10, 1);
        this.addStaticBox(-6.0, 0.55, -8.8, 11.8, 1.1, 0.5, 'girder', 10, 1);

        //  Center divider between the linearDamping lanes and the angularDamping spinner row.
        world.addBox(0.1, 0.2, 0.2, 0.35, 0.4, 18.2, 'concrete').setTextureRepeat(1, 12);

        const tints = [ 0x55e8ff, 0x66f099, 0xd8f058, 0xffbe50, 0xff8048, 0xff4c64 ];

        //  Left row: 6 sliding boxes with linearDamping from 0.0 to 2.0.
        this.linearValues = [ 0.0, 0.2, 0.5, 1.0, 1.5, 2.0 ];
        this.sliders = [];

        this.linearValues.forEach((damping, i) =>
        {
            const x = -10.5 + i * 1.8;
            const startZ = -7.2;
            const mesh = world.addBox(x, 0.55, startZ, 1.05, 1.05, 1.05, 'crate').setTint(tints[i]);

            const body = crashcat.rigidBody.create(this.physicsWorld, {
                shape: crashcat.box.create({ halfExtents: [ 0.525, 0.525, 0.525 ], density: 800 }),
                motionType: crashcat.MotionType.DYNAMIC,
                objectLayer: this.MOVING,
                position: [ x, 0.55, startZ ],
                friction: 0.0,
                restitution: 0.65,
                linearDamping: damping,
                angularDamping: 2.0
            });

            mesh.body = body;
            this.sliders.push({ mesh, body, damping, startPos: [ x, 0.55, startZ ] });
        });

        //  Right row: 6 spinning cylinders with angularDamping from 0.0 to 2.5 on display pedestals.
        this.angularValues = [ 0.0, 0.25, 0.6, 1.1, 1.8, 2.5 ];
        this.spinners = [];

        this.angularValues.forEach((damping, i) =>
        {
            const col = i % 2;
            const row = Math.floor(i / 2);
            const x = 3.2 + col * 4.4;
            const z = -5.0 + row * 4.8;

            //  Static pedestal under each suspended spinning cylinder.
            world.addCylinder(x, 0.45, z, 0.95, 0.9, 'concrete', null, 18).setTextureRepeat(4, 1);
            world.addCylinder(x, 0.96, z, 0.65, 0.14, 'metal', null, 18).setTint(tints[i]);

            //  Container holds the cylinder plus a crossbar fin so spin rate is unmistakably clear.
            const container = world.addContainer(x, 2.25, z);
            const cylMesh = world.addCylinder(0, 0, 0, 0.72, 1.25, 'hazard', null, 20).setTint(tints[i]);
            const finMesh = world.addBox(0, 0.72, 0, 1.9, 0.2, 0.28, 'metal').setTint(tints[i]);
            const capMesh = world.addBox(0, 0, 0, 1.75, 0.22, 0.24, 'panel').setTint(0xffffff);

            container.add([ cylMesh, finMesh, capMesh ]);

            //  Zero gravity and high linear damping keep each spinner hovering cleanly above its pedestal.
            const body = crashcat.rigidBody.create(this.physicsWorld, {
                shape: crashcat.cylinder.create({ halfHeight: 0.625, radius: 0.72, density: 800 }),
                motionType: crashcat.MotionType.DYNAMIC,
                objectLayer: this.MOVING,
                position: [ x, 2.25, z ],
                gravityFactor: 0.0,
                linearDamping: 12.0,
                angularDamping: damping,
                friction: 0.0
            });

            container.body = body;
            this.spinners.push({ mesh: container, body, damping, startPos: [ x, 2.25, z ] });
        });

        this.launchAll();

        world.camera.setPosition(1.5, 11.5, 18.5);

        this.control = world.createOrbitControl({
            target: { x: -0.6, y: 1.0, z: 0.4 },
            minPitch: 0.12,
            minDistance: 8,
            maxDistance: 44,
            lerp: 0.12
        });

        world.shadowTarget = this.control.target;

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        const resetKey = this.input.keyboard.addKey('R');
        resetKey.on('down', () => this.launchAll());

        const spaceKey = this.input.keyboard.addKey('SPACE');
        spaceKey.on('down', () => this.launchAll());
    }

    addStaticBox (x, y, z, w, h, d, key, repX, repY)
    {
        const mesh = this.world.addBox(x, y, z, w, h, d, key).setTextureRepeat(repX, repY);

        mesh.body = this.crashcat.rigidBody.create(this.physicsWorld, {
            shape: this.crashcat.box.create({ halfExtents: [ w / 2, h / 2, d / 2 ] }),
            motionType: this.crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ x, y, z ],
            friction: 0.0,
            restitution: 0.65
        });

        return mesh;
    }

    launchAll ()
    {
        const rb = this.crashcat.rigidBody;
        const pw = this.physicsWorld;

        for (let i = 0; i < this.sliders.length; i++)
        {
            const s = this.sliders[i];

            rb.setPosition(pw, s.body, s.startPos, true);
            rb.setQuaternion(pw, s.body, [ 0, 0, 0, 1 ], true);
            rb.setLinearVelocity(pw, s.body, [ 0, 0, 11.5 ]);
            rb.setAngularVelocity(pw, s.body, [ 0, 0, 0 ]);
            rb.wake(pw, s.body);
            s.mesh.setTransform(s.body.position, s.body.quaternion);
        }

        for (let i = 0; i < this.spinners.length; i++)
        {
            const sp = this.spinners[i];

            rb.setPosition(pw, sp.body, sp.startPos, true);
            rb.setQuaternion(pw, sp.body, [ 0, 0, 0, 1 ], true);
            rb.setLinearVelocity(pw, sp.body, [ 0, 0, 0 ]);
            rb.setAngularVelocity(pw, sp.body, [ 0, 15.0, 0 ]);
            rb.wake(pw, sp.body);
            sp.mesh.setTransform(sp.body.position, sp.body.quaternion);
        }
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

        const linSpeeds = [];

        for (let i = 0; i < this.sliders.length; i++)
        {
            const s = this.sliders[i];
            const v = s.body.motionProperties.linearVelocity;

            if (!s.body.sleeping)
            {
                s.mesh.setTransform(s.body.position, s.body.quaternion);
            }

            linSpeeds.push(Math.hypot(v[0], v[2]).toFixed(1));
        }

        const angSpeeds = [];

        for (let i = 0; i < this.spinners.length; i++)
        {
            const sp = this.spinners[i];
            const w = sp.body.motionProperties.angularVelocity;

            if (!sp.body.sleeping)
            {
                sp.mesh.setTransform(sp.body.position, sp.body.quaternion);
            }

            angSpeeds.push(Math.abs(w[1]).toFixed(1));
        }

        this.label.setText([
            'Crashcat: Linear & Angular Damping',
            `Linear  [0.0..2.0]: ${linSpeeds.join(' | ')} m/s`,
            `Angular [0.0..2.5]: ${angSpeeds.join(' | ')} rad/s`,
            `Physics: ${physicsMs.toFixed(2)} ms | R or SPACE: Relaunch | Drag: Orbit`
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
