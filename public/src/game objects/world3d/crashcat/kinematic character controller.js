//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  A playable 3D capsule character driven by Crashcat's Kinematic Character
//  Controller (kcc): walking up stairs, sticking to slopes, jumping, pushing
//  dynamic crates, and riding a kinematic moving platform.
//
//  WASD or Arrows to move, SPACE to jump, R to reset. Auto-walks until you press a key.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-day.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', 'office-marble.png');
        this.load.image('stone', 'castle-stone.png');
        this.load.image('crate', 'tech-crate.png');
        this.load.image('wood', 'castle-wood.png');
        this.load.image('hazard', 'tech-hazard.png');
        this.load.image('panel', 'tech-panel.png');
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
        crashcat.registerAll();

        const settings = crashcat.createWorldSettings();

        this.MOVING = crashcat.addObjectLayer(settings, crashcat.addBroadphaseLayer(settings));
        this.STATIC = crashcat.addObjectLayer(settings, crashcat.addBroadphaseLayer(settings));

        crashcat.enableCollision(settings, this.MOVING, this.MOVING);
        crashcat.enableCollision(settings, this.MOVING, this.STATIC);

        settings.gravity = [ 0, -14, 0 ];

        this.crashcat = crashcat;
        this.settings = settings;
        this.physicsWorld = crashcat.createWorld(settings);
        this.queryFilter = crashcat.filter.create(settings.layers);

        //  Set up World3D with sky, sunlight, shadows, and FollowControl3D.
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setSky('sky');
        world.setAmbientColor(0x748294);
        world.setDirectionalLight(-0.5, -1, -0.35, 0xfff5e0, 1.1);
        world.setShadows(34, 1024);

        this.world = world;
        this.moving = [];
        this.crates = [];
        this.playerControlled = false;
        this.facingYaw = 0;
        this.verticalVelocity = 0;
        this.jumpRequested = false;
        this.platformTime = 0;
        this.demoWaypoint = 0;
        this.demoTimer = 0;

        this.buildPlayground();
        this.buildCharacter();

        //  FollowControl3D smoothly tracks behind the capsule character.
        this.follow = world.createFollowControl({
            target: this.characterMesh,
            distance: 9.0,
            height: 4.4,
            lookHeight: 1.0,
            lerp: 0.08,
            minY: 1.5
        });

        world.shadowTarget = this.characterMesh;

        this.cursors = this.input.keyboard.createCursorKeys();
        this.wasd = this.input.keyboard.addKeys('W,A,S,D');
        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.resetKey = this.input.keyboard.addKey('R');

        this.spaceKey.on('down', () =>
        {
            this.playerControlled = true;
            this.jumpRequested = true;
        });

        this.resetKey.on('down', () =>
        {
            this.resetPlayground();
        });
    }

    buildPlayground ()
    {
        const crashcat = this.crashcat;

        //  Main courtyard floor and perimeter curb walls.
        this.addStaticBox(0, -0.5, 0, 44, 1, 44, 'floor').setTextureRepeat(22);
        this.addStaticBox(0, 0.8, -21.6, 44, 1.6, 0.8, 'stone').setTextureRepeat(22, 1);
        this.addStaticBox(0, 0.8, 21.6, 44, 1.6, 0.8, 'stone').setTextureRepeat(22, 1);
        this.addStaticBox(-21.6, 0.8, 0, 0.8, 1.6, 42.4, 'stone').setTextureRepeat(21, 1);
        this.addStaticBox(21.6, 0.8, 0, 0.8, 1.6, 42.4, 'stone').setTextureRepeat(21, 1);

        //  8-step staircase (rise 0.28m, run 0.68m) testing kcc.walkStairs.
        const stepCount = 8;
        const stepRise = 0.28;
        const stepRun = 0.68;
        const deckTopY = stepCount * stepRise;

        for (let i = 0; i < stepCount; i++)
        {
            const h = (i + 1) * stepRise;
            const z = 5.4 - i * stepRun;

            this.addStaticBox(-2.8, h / 2, z, 3.8, h, stepRun + 0.04, 'stone').setTextureRepeat(3, 1);
        }

        //  Elevated Deck A at top of stairs (top flush at y = 2.24).
        this.addStaticBox(-2.8, deckTopY - 0.25, -2.5, 6.2, 0.5, 5.4, 'panel').setTextureRepeat(3, 3);
        this.addStaticBox(-5.6, (deckTopY - 0.5) / 2, -4.8, 0.6, deckTopY - 0.5, 0.6, 'metal');
        this.addStaticBox(0.0, (deckTopY - 0.5) / 2, -4.8, 0.6, deckTopY - 0.5, 0.6, 'metal');

        //  Walkable gentle slope ramp (21 deg) descending from Deck A to courtyard floor.
        const rampAngle = 0.36;
        const rampQuat = [ 0, 0, Math.sin(rampAngle / 2), Math.cos(rampAngle / 2) ];
        const rampMesh = this.world.addBox(-8.7, 0.96, -2.5, 6.6, 0.4, 3.6, 'panel').setTextureRepeat(4, 2);

        rampMesh.setTransform([ -8.7, 0.96, -2.5 ], rampQuat);

        rampMesh.body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 3.3, 0.2, 1.8 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ -8.7, 0.96, -2.5 ],
            quaternion: rampQuat,
            friction: 0.6
        });

        //  Elevated Deck B on the right side (connected by the kinematic moving platform).
        this.addStaticBox(10.6, deckTopY - 0.25, -2.5, 5.6, 0.5, 5.4, 'panel').setTextureRepeat(3, 3);
        this.addStaticBox(13.0, (deckTopY - 0.5) / 2, -4.8, 0.6, deckTopY - 0.5, 0.6, 'metal');
        this.addStaticBox(13.0, (deckTopY - 0.5) / 2, -0.2, 0.6, deckTopY - 0.5, 0.6, 'metal');

        //  Steep slope ramp (56 deg > maxSlopeAngle) on the right courtyard demonstrating steep rejection.
        const steepAngle = -0.98;
        const steepQuat = [ 0, 0, Math.sin(steepAngle / 2), Math.cos(steepAngle / 2) ];
        const steepMesh = this.world.addBox(9.2, 1.5, 6.0, 4.4, 0.4, 3.8, 'hazard').setTint(0xff9988).setTextureRepeat(3, 2);

        steepMesh.setTransform([ 9.2, 1.5, 6.0 ], steepQuat);

        steepMesh.body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 2.2, 0.2, 1.9 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ 9.2, 1.5, 6.0 ],
            quaternion: steepQuat,
            friction: 0.3
        });

        //  Kinematic moving platform shuttling between Deck A (x = 2.0) and Deck B (x = 6.0).
        const platY = deckTopY - 0.22;
        const platMesh = this.world.addBox(4.0, platY, -2.5, 3.4, 0.44, 3.6, 'hazard').setTextureRepeat(2, 2);

        platMesh.body = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 1.7, 0.22, 1.8 ] }),
            motionType: crashcat.MotionType.KINEMATIC,
            objectLayer: this.MOVING,
            position: [ 4.0, platY, -2.5 ],
            friction: 0.8
        });

        this.platform = platMesh;
        this.platformBaseY = platY;
        this.moving.push(platMesh);

        //  Dynamic pushable crates in the courtyard and along the demo path.
        this.crateSpawns = [
            [ -2.8, 0.45, 8.2 ],
            [ -1.8, 0.45, 7.6 ],
            [ -3.8, 0.45, 7.4 ],
            [ -2.3, 1.35, 7.8 ],
            [ 2.2, 0.45, 6.2 ],
            [ 3.3, 0.45, 6.2 ],
            [ 2.75, 1.35, 6.2 ],
            [ -7.2, 0.45, 4.5 ],
            [ -8.2, 0.45, 3.6 ],
            [ 10.6, deckTopY + 0.45, -2.5 ]
        ];

        this.crateSpawns.forEach((p, idx) =>
        {
            const mesh = this.world.addBox(p[0], p[1], p[2], 0.85, 0.85, 0.85, (idx % 2 === 0) ? 'crate' : 'wood');

            mesh.body = crashcat.rigidBody.create(this.physicsWorld, {
                shape: crashcat.box.create({ halfExtents: [ 0.425, 0.425, 0.425 ], density: 85 }),
                motionType: crashcat.MotionType.DYNAMIC,
                objectLayer: this.MOVING,
                position: p,
                friction: 0.45,
                restitution: 0.15,
                linearDamping: 0.15,
                angularDamping: 0.2
            });

            this.moving.push(mesh);
            this.crates.push(mesh);
        });

        //  Auto-walk waypoint loop: push crates -> climb stairs -> cross Deck A -> descend ramp -> loop.
        this.demoWaypoints = [
            { x: -2.8, z: 6.2, jump: false },
            { x: -2.8, z: -2.4, jump: false },
            { x: -6.2, z: -2.5, jump: false },
            { x: -12.8, z: -2.5, jump: false },
            { x: -11.5, z: 7.8, jump: true },
            { x: -2.8, z: 10.5, jump: false }
        ];
    }

    buildCharacter ()
    {
        const crashcat = this.crashcat;
        const radius = 0.36;
        const cylH = 0.88;
        const startPos = [ -2.8, 1.1, 10.2 ];

        //  Render capsule as container with cylinder + two end spheres + front visor on -Z.
        const mesh = this.world.addContainer(startPos[0], startPos[1], startPos[2]);

        mesh.add(this.world.addCylinder(0, 0, 0, radius, cylH, 'panel', null, 14).setTint(0x3ba4f0));
        mesh.add(this.world.addSphere(0, cylH / 2, 0, radius, 'panel', null, 14).setTint(0x70c4ff));
        mesh.add(this.world.addSphere(0, -cylH / 2, 0, radius, 'panel', null, 14).setTint(0x286fa8));
        mesh.add(this.world.addBox(0, 0.38, -radius * 0.82, 0.42, 0.18, 0.18, 'hazard').setTint(0xfff080));

        this.characterMesh = mesh;

        this.character = crashcat.kcc.create({
            shape: crashcat.capsule.create({ halfHeightOfCylinder: cylH / 2, radius }),
            mass: 75,
            maxStrength: 240,
            maxSlopeAngle: Math.PI / 4
        }, startPos, [ 0, 0, 0, 1 ]);

        crashcat.kcc.add(this.physicsWorld, this.character);

        this.kccUpdateSettings = crashcat.kcc.createDefaultUpdateSettings();
        this.kccUpdateSettings.walkStairsStepUp = [ 0, 0.44, 0 ];
        this.kccUpdateSettings.stickToFloorStepDown = [ 0, -0.5, 0 ];
    }

    resetPlayground ()
    {
        const crashcat = this.crashcat;

        crashcat.kcc.setPosition(this.physicsWorld, this.character, [ -2.8, 1.1, 10.2 ]);
        this.character.linearVelocity = [ 0, 0, 0 ];
        this.verticalVelocity = 0;
        this.facingYaw = 0;
        this.demoWaypoint = 0;
        this.playerControlled = false;

        this.crates.forEach((mesh, i) =>
        {
            const p = this.crateSpawns[i];

            crashcat.rigidBody.setPosition(this.physicsWorld, mesh.body, p, true);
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
            friction: 0.6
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

        //  Move the kinematic shuttle platform smoothly between Deck A and Deck B.
        this.platformTime += dt;
        const platX = 4.0 + Math.sin(this.platformTime * 0.85) * 2.15;

        crashcat.rigidBody.moveKinematic(this.platform.body, [ platX, this.platformBaseY, -2.5 ], [ 0, 0, 0, 1 ], dt);

        const start = performance.now();

        crashcat.updateWorld(this.physicsWorld, undefined, dt);

        //  Check player input; any movement key switches seamlessly from auto-walk to player control.
        const cursors = this.cursors;
        const wasd = this.wasd;

        const keyForward = cursors.up.isDown || wasd.W.isDown;
        const keyBack = cursors.down.isDown || wasd.S.isDown;
        const keyLeft = cursors.left.isDown || wasd.A.isDown;
        const keyRight = cursors.right.isDown || wasd.D.isDown;

        if (keyForward || keyBack || keyLeft || keyRight)
        {
            this.playerControlled = true;
        }

        let moveX = 0;
        let moveZ = 0;
        const walkSpeed = 5.8;

        if (this.playerControlled)
        {
            const turnInput = (keyLeft ? 1 : 0) - (keyRight ? 1 : 0);
            const fwdInput = (keyForward ? 1 : 0) - (keyBack ? 1 : 0);

            this.facingYaw += turnInput * 2.4 * dt;

            //  Mesh forward is -Z, so rotate (0, -1) by facingYaw.
            const fx = -Math.sin(this.facingYaw);
            const fz = -Math.cos(this.facingYaw);

            moveX = fx * fwdInput * walkSpeed;
            moveZ = fz * fwdInput * walkSpeed;
        }
        else
        {
            //  Auto-walk waypoint loop showcasing crate pushing, stairs, ramp, and jumping.
            const wp = this.demoWaypoints[this.demoWaypoint];
            const pos = this.character.position;
            const dx = wp.x - pos[0];
            const dz = wp.z - pos[2];
            const dist = Math.hypot(dx, dz);

            if (dist < 0.75)
            {
                if (wp.jump)
                {
                    this.jumpRequested = true;
                }

                this.demoWaypoint = (this.demoWaypoint + 1) % this.demoWaypoints.length;
            }
            else
            {
                const dirX = dx / dist;
                const dirZ = dz / dist;

                moveX = dirX * (walkSpeed * 0.85);
                moveZ = dirZ * (walkSpeed * 0.85);

                const targetYaw = Math.atan2(-dirX, -dirZ);
                const diff = Phaser.Math.Angle.Wrap(targetYaw - this.facingYaw);
                this.facingYaw += diff * Math.min(1, dt * 6);
            }
        }

        //  Sync ground velocity so the KCC rides the kinematic platform cleanly.
        crashcat.kcc.updateGroundVelocity(this.physicsWorld, this.character);

        const grounded = this.character.ground.state === crashcat.kcc.GroundState.ON_GROUND;
        const groundVel = this.character.ground.velocity;
        let stickDown = -0.5;

        if (grounded)
        {
            this.verticalVelocity = 0;

            if (this.jumpRequested)
            {
                this.verticalVelocity = 7.4;
                stickDown = 0;
            }
        }
        else
        {
            this.verticalVelocity += this.settings.gravity[1] * dt;
        }

        this.jumpRequested = false;

        this.character.linearVelocity = [
            moveX + (grounded ? groundVel[0] : 0),
            this.verticalVelocity + (grounded ? groundVel[1] : 0),
            moveZ + (grounded ? groundVel[2] : 0)
        ];

        this.kccUpdateSettings.stickToFloorStepDown = [ 0, stickDown, 0 ];

        crashcat.kcc.update(
            this.physicsWorld,
            this.character,
            dt,
            this.settings.gravity,
            this.kccUpdateSettings,
            undefined,
            this.queryFilter
        );

        //  Keep internal vertical velocity in sync after landing or ceiling hits.
        if (this.character.ground.state === crashcat.kcc.GroundState.ON_GROUND && this.verticalVelocity < 0)
        {
            this.verticalVelocity = 0;
        }

        const physicsTime = performance.now() - start;

        //  Sync KCC visual mesh and all dynamic/kinematic bodies.
        const cPos = this.character.position;
        this.characterMesh.setPosition(cPos[0], cPos[1], cPos[2]);
        this.characterMesh.setRotation(0, this.facingYaw, 0);

        for (let i = 0; i < this.moving.length; i++)
        {
            const mesh = this.moving[i];
            const body = mesh.body;

            if (!body.sleeping || body.motionType === crashcat.MotionType.KINEMATIC)
            {
                mesh.setTransform(body.position, body.quaternion);
            }
        }

        const stateNames = [ 'ON_GROUND', 'ON_STEEP_GROUND', 'NOT_SUPPORTED', 'IN_AIR' ];
        const groundName = stateNames[this.character.ground.state] || 'UNKNOWN';
        const modeText = (this.playerControlled) ? 'PLAYER' : 'AUTO-DEMO';

        this.label.setText([
            'Crashcat Kinematic Character Controller (KCC)',
            `Mode: ${modeText}  |  Ground: ${groundName}  |  Y: ${cPos[1].toFixed(2)}m  |  Step: ${physicsTime.toFixed(2)} ms`,
            'WASD / Arrows: Move & Turn  |  SPACE: Jump  |  R: Reset'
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
