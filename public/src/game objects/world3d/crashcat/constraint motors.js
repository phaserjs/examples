//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  A motorized slider constraint hydraulic ram (MotorState.POSITION) pushes
//  crates off a loading deck onto a motorized hinge constraint catapult
//  flipper that flings them across a pit onto the far landing pad.
//
//  Drag to orbit, scroll to zoom. Press SPACE to drop crates, R to reset.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-dusk.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', 'industrial-floor.png');
        this.load.image('concrete', 'industrial-concrete.png');
        this.load.image('crate', 'tech-crate.png');
        this.load.image('wood', 'castle-wood.png');
        this.load.image('hazard', 'tech-hazard.png');
        this.load.image('metal', 'tech-metal.png');
        this.load.image('panel', 'tech-panel.png');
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

        //  Set up World3D with dusk sky, warm sun, shadows, and orbit camera.
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setSky('sky');
        world.setAmbientColor(0x645c72);
        world.setDirectionalLight(0.45, -1, -0.35, 0xffd6a8, 1.15);
        world.setShadows(44, 1024);

        world.camera.setPosition(3.5, 10.2, 22.5);

        this.control = world.createOrbitControl({
            target: { x: 3.5, y: 1.5, z: 0 },
            minPitch: 0.08,
            maxPitch: 1.4,
            minDistance: 8,
            maxDistance: 42,
            lerp: 0.12
        });

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.world = world;
        this.moving = [];
        this.crates = [];
        this.cycleTime = 1.45;
        this.lastCycleIndex = -1;

        this.buildArena();
        this.buildHydraulicRam();
        this.buildCatapultFlipper();
        this.spawnInitialCrates();

        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            this.dropCrateBatch();
        });

        this.resetKey = this.input.keyboard.addKey('R');
        this.resetKey.on('down', () =>
        {
            this.resetCrates();
        });
    }

    buildArena ()
    {
        //  Left loading deck (x: -13.5 to -1.5, top surface at y = 0).
        this.addStaticBox(-7.5, -0.5, 0, 12, 1, 7.6, 'concrete').setTextureRepeat(6, 4);

        //  Side guide rails along the ram lane so crates stay centered.
        this.addStaticBox(-7.0, 0.65, -2.35, 11, 1.3, 0.45, 'concrete').setTextureRepeat(6, 1);
        this.addStaticBox(-7.0, 0.65, 2.35, 11, 1.3, 0.45, 'concrete').setTextureRepeat(6, 1);

        //  Pit floor and hazard pit walls (gap x: -1.5 to 9.5).
        this.addStaticBox(4.0, -6.5, 0, 13, 1, 11, 'floor').setTextureRepeat(7, 6);
        this.addStaticBox(-1.75, -3.5, 0, 0.5, 6, 7.6, 'hazard').setTextureRepeat(4, 3);
        this.addStaticBox(9.75, -3.5, 0, 0.5, 6, 11, 'hazard').setTextureRepeat(5, 3);

        //  Right landing pad (x: 9.5 to 21.5, top surface at y = 0) with backstop wall.
        this.addStaticBox(15.5, -0.5, 0, 12, 1, 11, 'floor').setTextureRepeat(6, 5);
        this.addStaticBox(21.2, 2.2, 0, 0.6, 5.4, 11, 'concrete').setTextureRepeat(5, 3);
        this.addStaticBox(15.5, 0.6, -5.25, 12, 1.2, 0.5, 'concrete').setTextureRepeat(6, 1);
        this.addStaticBox(15.5, 0.6, 5.25, 12, 1.2, 0.5, 'concrete').setTextureRepeat(6, 1);
    }

    buildHydraulicRam ()
    {
        const crashcat = this.crashcat;
        const world = this.world;

        //  Static rear anchor housing for the hydraulic ram.
        const anchor = this.addStaticBox(-12.6, 1.0, 0, 1.2, 2.0, 4.0, 'metal');
        anchor.setTextureRepeat(1, 2);

        //  Dynamic pusher head with a visual piston shaft extending behind it.
        const ramStartX = -9.6;
        const ramY = 0.88;

        const ramMesh = world.addContainer(ramStartX, ramY, 0);

        ramMesh.add(world.addBox(0, 0, 0, 1.4, 1.5, 3.8, 'hazard').setTextureRepeat(2, 1));
        ramMesh.add(world.addBox(-2.8, 0, 0, 4.6, 0.45, 0.45, 'metal').setTextureRepeat(4, 1));

        ramMesh.body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 0.7, 0.75, 1.9 ], density: 2800 }),
            motionType: crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: [ ramStartX, ramY, 0 ],
            friction: 0.15,
            restitution: 0.1,
            linearDamping: 0.05,
            angularDamping: 0.1
        });

        this.moving.push(ramMesh);
        this.ramBody = ramMesh.body;

        //  Slider constraint driving the ram back and forth along +X with MotorState.POSITION.
        const ms = crashcat.motorSettings.create();
        crashcat.motorSettings.setForceLimit(ms, 320000);
        ms.springSettings.frequencyOrStiffness = 3.2;
        ms.springSettings.damping = 0.88;

        this.ramSlider = crashcat.sliderConstraint.create(this.physicsWorld, {
            bodyIdA: anchor.body.id,
            bodyIdB: ramMesh.body.id,
            pointA: [ ramStartX, ramY, 0 ],
            pointB: [ ramStartX, ramY, 0 ],
            sliderAxisA: [ 1, 0, 0 ],
            sliderAxisB: [ 1, 0, 0 ],
            normalAxisA: [ 0, 1, 0 ],
            normalAxisB: [ 0, 1, 0 ],
            limitsMin: -0.4,
            limitsMax: 7.4,
            motorSettings: ms
        });

        crashcat.sliderConstraint.setMotorState(this.ramSlider, crashcat.MotorState.POSITION);
        crashcat.sliderConstraint.setTargetPosition(this.ramSlider, 6.8);
    }

    buildCatapultFlipper ()
    {
        const crashcat = this.crashcat;
        const world = this.world;

        //  Pivot beam spanning under the right edge of the catapult tray so clockwise
        //  rotation (-Z angle) whips the tray up and flings crates across the pit to +X.
        const pivotX = 2.6;
        const pivotY = -0.2;

        const pivotMount = this.addStaticBox(pivotX, -1.25, 0, 0.9, 1.1, 4.8, 'metal');
        pivotMount.setTextureRepeat(3, 1);

        //  Dynamic catapult tray (spans x: -1.3 to +2.9, top flush at y = 0).
        const trayX = 0.8;
        const trayY = -0.2;

        const trayMesh = world.addContainer(trayX, trayY, 0);

        trayMesh.add(world.addBox(0, 0, 0, 4.2, 0.4, 4.0, 'panel').setTextureRepeat(3, 3));
        trayMesh.add(world.addCylinder(pivotX - trayX, 0, 0, 0.28, 4.3, 'hazard', null, 14).setRotation(Math.PI / 2, 0, 0));

        trayMesh.body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 2.1, 0.2, 2.0 ], density: 1800 }),
            motionType: crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: [ trayX, trayY, 0 ],
            friction: 0.45,
            restitution: 0.15,
            linearDamping: 0.02,
            angularDamping: 0.05
        });

        this.moving.push(trayMesh);
        this.flipperBody = trayMesh.body;

        const ms = crashcat.motorSettings.create();
        crashcat.motorSettings.setTorqueLimit(ms, 700000);
        ms.springSettings.frequencyOrStiffness = 9.0;
        ms.springSettings.damping = 0.6;

        this.flipperHinge = crashcat.hingeConstraint.create(this.physicsWorld, {
            bodyIdA: pivotMount.body.id,
            bodyIdB: trayMesh.body.id,
            pointA: [ pivotX, pivotY, 0 ],
            pointB: [ pivotX, pivotY, 0 ],
            hingeAxisA: [ 0, 0, 1 ],
            hingeAxisB: [ 0, 0, 1 ],
            normalAxisA: [ 1, 0, 0 ],
            normalAxisB: [ 1, 0, 0 ],
            limitsMin: -1.25,
            limitsMax: 0.15,
            motorSettings: ms
        });

        crashcat.hingeConstraint.setMotorState(this.flipperHinge, crashcat.MotorState.POSITION);
        crashcat.hingeConstraint.setTargetAngle(this.flipperHinge, 0);
    }

    spawnInitialCrates ()
    {
        //  Crates already perched on the catapult tray so the first launch happens immediately.
        this.addCrate(-0.2, 0.55, -0.7, 'crate');
        this.addCrate(0.8, 0.55, 0.6, 'wood');

        //  Crates staged in front of the hydraulic ram on the loading deck.
        this.addCrate(-6.2, 0.55, -0.75, 'crate');
        this.addCrate(-6.2, 0.55, 0.75, 'wood');
        this.addCrate(-4.6, 0.55, 0.0, 'crate');
        this.addCrate(-5.4, 1.5, 0.0, 'wood');

        //  Target stack on the far landing pad across the pit.
        for (let y = 0; y < 3; y++)
        {
            for (let z = -1; z <= 1; z++)
            {
                this.addCrate(14.5, 0.52 + y * 0.96, z * 1.15, ((y + z) % 2 === 0) ? 'crate' : 'wood');
            }
        }
    }

    addCrate (x, y, z, key)
    {
        const crashcat = this.crashcat;
        const size = 0.92;
        const mesh = this.world.addBox(x, y, z, size, size, size, key);

        mesh.body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ size / 2, size / 2, size / 2 ], density: 260 }),
            motionType: crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: [ x, y, z ],
            friction: 0.4,
            restitution: 0.22,
            linearDamping: 0.03,
            angularDamping: 0.04
        });

        this.moving.push(mesh);
        this.crates.push(mesh);

        return mesh;
    }

    dropCrateBatch ()
    {
        const crashcat = this.crashcat;
        const maxCrates = 28;
        const spots = [
            [ -6.8, 3.2, -0.8 ],
            [ -5.6, 3.6, 0.8 ],
            [ -4.8, 4.1, 0.0 ]
        ];

        for (let i = 0; i < spots.length; i++)
        {
            const p = spots[i];

            if (this.crates.length < maxCrates)
            {
                this.addCrate(p[0], p[1], p[2], (this.crates.length % 2 === 0) ? 'crate' : 'wood');
            }
            else
            {
                //  Recycle a crate from the pit or landing zone back onto the loading deck.
                const crate = this.crates.shift();
                this.crates.push(crate);

                crashcat.rigidBody.setPosition(this.physicsWorld, crate.body, p, true);
                crashcat.rigidBody.setQuaternion(this.physicsWorld, crate.body, [ 0, 0, 0, 1 ], true);
                crashcat.rigidBody.setLinearVelocity(this.physicsWorld, crate.body, [ 0, 0, 0 ]);
                crashcat.rigidBody.setAngularVelocity(this.physicsWorld, crate.body, [ 0, 0, 0 ]);
            }
        }
    }

    resetCrates ()
    {
        const crashcat = this.crashcat;

        //  Re-stage crates into the loading lane and target stack.
        this.crates.forEach((mesh, idx) =>
        {
            let pos;

            if (idx < 2)
            {
                pos = [ -0.2 + idx * 1.0, 0.6, (idx === 0) ? -0.7 : 0.7 ];
            }
            else if (idx < 6)
            {
                const k = idx - 2;
                pos = [ -6.6 + (k % 2) * 1.3, 0.6 + Math.floor(k / 2) * 1.0, (k % 2 === 0) ? -0.6 : 0.6 ];
            }
            else
            {
                const k = idx - 6;
                pos = [ 14.5 + Math.floor(k / 9) * 1.2, 0.55 + Math.floor((k % 9) / 3) * 0.96, ((k % 3) - 1) * 1.15 ];
            }

            crashcat.rigidBody.setPosition(this.physicsWorld, mesh.body, pos, true);
            crashcat.rigidBody.setQuaternion(this.physicsWorld, mesh.body, [ 0, 0, 0, 1 ], true);
            crashcat.rigidBody.setLinearVelocity(this.physicsWorld, mesh.body, [ 0, 0, 0 ]);
            crashcat.rigidBody.setAngularVelocity(this.physicsWorld, mesh.body, [ 0, 0, 0 ]);
        });

        this.cycleTime = 1.45;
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
            friction: 0.45
        });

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

        this.cycleTime += dt;

        const period = 4.2;
        const cycleIndex = Math.floor(this.cycleTime / period);
        const phase = this.cycleTime % period;

        let ramTarget = 0;
        let flipperTarget = 0;
        let phaseLabel = 'LOADING';

        if (phase < 1.8)
        {
            //  Extend hydraulic ram to push crates onto the flat catapult tray.
            ramTarget = 6.9;
            flipperTarget = 0;
            phaseLabel = 'RAM PUSHING';
        }
        else if (phase < 2.65)
        {
            //  Retract ram and snap the catapult flipper upward to launch across the pit.
            ramTarget = 0;
            flipperTarget = -1.12;
            phaseLabel = 'CATAPULT LAUNCH';
        }
        else
        {
            //  Lower flipper back down and prepare for the next batch.
            ramTarget = 0;
            flipperTarget = 0;
            phaseLabel = 'RESETTING';
        }

        //  Automatically replenish crates onto the loading deck at the start of a new cycle.
        if (cycleIndex !== this.lastCycleIndex)
        {
            this.lastCycleIndex = cycleIndex;

            let inLane = 0;

            for (let i = 0; i < this.crates.length; i++)
            {
                const p = this.crates[i].body.position;

                if (p[0] > -9.0 && p[0] < -1.5 && p[1] > -0.5)
                {
                    inLane++;
                }
            }

            if (inLane < 2 && cycleIndex > 0)
            {
                this.dropCrateBatch();
            }
        }

        crashcat.sliderConstraint.setTargetPosition(this.ramSlider, ramTarget);
        crashcat.hingeConstraint.setTargetAngle(this.flipperHinge, flipperTarget);

        crashcat.rigidBody.wake(this.physicsWorld, this.ramBody);
        crashcat.rigidBody.wake(this.physicsWorld, this.flipperBody);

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

        const ramExt = (this.ramBody.position[0] + 9.6).toFixed(2);
        const flipDeg = Phaser.Math.RadToDeg(-crashcat.hingeConstraint.getCurrentAngle(this.flipperHinge)).toFixed(0);

        this.label.setText([
            'Crashcat Constraint Motors (Slider Ram + Hinge Catapult)',
            `Phase: ${phaseLabel}  |  Ram: ${ramExt}m  |  Flipper: ${flipDeg} deg  |  Step: ${physicsTime.toFixed(2)} ms`,
            `Crates: ${this.crates.length} (${awake} awake)  |  SPACE: Drop Crates  |  R: Reset`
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
