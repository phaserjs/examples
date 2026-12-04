//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  Six Crashcat constraint stations side by side:
//  1. pointConstraint     — swinging pendulum
//  2. distanceConstraint  — bouncy spring crate
//  3. hingeConstraint     — western saloon door
//  4. sliderConstraint    — motorized bobbing rail block
//  5. coneConstraint      — glowing hanging lantern
//  6. fixedConstraint     — rigidly welded L-beam
//
//  Press SPACE to kick all six stations at once. Drag to orbit and wheel to zoom.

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
        this.load.image('girder', 'industrial-girder.png');
        this.load.image('metal', 'tech-metal.png');
        this.load.image('wood', 'castle-wood.png');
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

        const world = this.add.world3D(400, 300, 800, 600);

        world.setSky('sky');
        world.setAmbientColor(0x6e788e);
        world.setDirectionalLight(-0.35, -1, -0.5, 0xfff4e0, 1.0);
        world.setShadows(48, 1024);
        world.setGlow(2.0, 1.2, 0.25);

        world.camera.setPosition(0, 5.6, 18.2);

        this.control = world.createOrbitControl({
            target: { x: 0, y: 2.5, z: 0 },
            minPitch: 0.05,
            minDistance: 6,
            maxDistance: 40,
            lerp: 0.12
        });

        world.shadowTarget = this.control.target;

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.world = world;
        this.dynamicMeshes = [];
        this.tethers = [];
        this.kickCount = 0;

        //  Main showroom floor.
        this.addStaticBox(0, -0.5, 0, 34, 1, 16, 'floor', 17, 8);

        //  Six evenly spaced stations along X.
        const stations = [
            { x: -10, title: 'POINT', subtitle: 'Pendulum', accent: '#ffd040' },
            { x: -6, title: 'DISTANCE', subtitle: 'Spring Crate', accent: '#40e8ff' },
            { x: -2, title: 'HINGE', subtitle: 'Saloon Door', accent: '#ff9040' },
            { x: 2, title: 'SLIDER', subtitle: 'Rail Block', accent: '#60ff70' },
            { x: 6, title: 'CONE', subtitle: 'Lantern', accent: '#ffdd60' },
            { x: 10, title: 'FIXED', subtitle: 'Welded L-Beam', accent: '#ff50a0' }
        ];

        stations.forEach((st, idx) =>
        {
            this.buildStationFrame(st.x, st.title, st.subtitle, st.accent, idx);
        });

        //  Station 1: pointConstraint — Swinging Pendulum.
        this.buildPendulum(-10);

        //  Station 2: distanceConstraint — Bouncy Spring Crate.
        this.buildSpringCrate(-6);

        //  Station 3: hingeConstraint — Saloon Door.
        this.buildSaloonDoor(-2);

        //  Station 4: sliderConstraint — Bobbing Rail Block.
        this.buildRailBlock(2);

        //  Station 5: coneConstraint — Hanging Lantern.
        this.buildHangingLantern(6);

        //  Station 6: fixedConstraint — Welded L-Beam.
        this.buildWeldedLBeam(10);

        //  Kick all stations on SPACE.
        this.input.keyboard.addKey('SPACE').on('down', () => this.kickAll());
    }

    createSignTexture (key, title, subtitle, accent)
    {
        if (this.textures.exists(key))
        {
            return;
        }

        const canvasTex = this.textures.createCanvas(key, 256, 104);
        const ctx = canvasTex.getContext();

        ctx.fillStyle = '#141a26';
        ctx.fillRect(0, 0, 256, 104);

        ctx.strokeStyle = accent;
        ctx.lineWidth = 6;
        ctx.strokeRect(4, 4, 248, 96);

        ctx.fillStyle = accent;
        ctx.font = 'bold 36px Courier New, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(title, 128, 38);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 24px Courier New, monospace';
        ctx.fillText(subtitle, 128, 76);

        canvasTex.refresh();
    }

    buildStationFrame (x, title, subtitle, accent, idx)
    {
        const world = this.world;

        //  Raised pedestal (static physics base).
        this.addStaticBox(x, 0.15, 0, 3.4, 0.3, 3.4, 'panel', 2, 2);

        //  Back gantry posts and overhead crossbar (visual frame behind Z = -1.25).
        world.addBox(x - 1.45, 2.7, -1.25, 0.22, 4.9, 0.22, 'girder').setTextureRepeat(1, 5);
        world.addBox(x + 1.45, 2.7, -1.25, 0.22, 4.9, 0.22, 'girder').setTextureRepeat(1, 5);
        world.addBox(x, 5.05, -1.25, 3.12, 0.26, 0.26, 'girder').setTextureRepeat(3, 1);

        //  Cantilever arm reaching forward to Z = 0 at height 5.05.
        world.addBox(x, 5.05, -0.55, 0.26, 0.24, 1.5, 'metal');

        //  Crisp 3D station signboard mounted across the overhead gantry.
        const signKey = 'station-sign-' + idx;
        this.createSignTexture(signKey, title, subtitle, accent);

        world.addQuad(x, 5.75, -1.1, 3.0, 1.12, signKey).setLighting(false).setDoubleSided();
    }

    addStaticBox (x, y, z, w, h, d, texture, repX, repY)
    {
        const mesh = this.world.addBox(x, y, z, w, h, d, texture).setTextureRepeat(repX || 1, repY || 1);

        mesh.body = this.crashcat.rigidBody.create(this.physicsWorld, {
            shape: this.crashcat.box.create({ halfExtents: [ w / 2, h / 2, d / 2 ] }),
            motionType: this.crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ x, y, z ],
            friction: 0.5,
            restitution: 0.3
        });

        return mesh;
    }

    addDynamicMesh (mesh, body)
    {
        mesh.body = body;
        this.dynamicMeshes.push(mesh);

        return mesh;
    }

    buildPendulum (x)
    {
        const crashcat = this.crashcat;
        const pivot = [ x, 4.85, 0 ];

        const anchor = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 0.16, 0.16, 0.16 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: pivot
        });

        this.world.addSphere(pivot[0], pivot[1], pivot[2], 0.18, 'metal', null, 12).setTint(0xffd040);

        //  Start swung out to the side so it swings briskly from frame 1.
        const bobPos = [ x + 1.55, 3.35, 0.35 ];
        const bobMesh = this.world.addSphere(bobPos[0], bobPos[1], bobPos[2], 0.48, 'marble', null, 16).setTint(0xffe050);

        const bobBody = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.sphere.create({ radius: 0.48, density: 1500 }),
            motionType: crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: bobPos,
            linearDamping: 0.01,
            angularDamping: 0.02
        });

        crashcat.pointConstraint.create(this.physicsWorld, {
            bodyIdA: anchor.id,
            bodyIdB: bobBody.id,
            pointA: pivot,
            pointB: pivot
        });

        this.pendulumBody = bobBody;
        this.addDynamicMesh(bobMesh, bobBody);

        const rod = this.world.addCylinder(0, 0, 0, 0.055, 1, null, null, 8).setTint(0xd8e0f0);
        this.tethers.push({ mesh: rod, from: pivot, body: bobBody });
    }

    buildSpringCrate (x)
    {
        const crashcat = this.crashcat;
        const anchorPos = [ x, 4.85, 0 ];

        const anchor = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 0.16, 0.16, 0.16 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: anchorPos
        });

        this.world.addBox(anchorPos[0], anchorPos[1], anchorPos[2], 0.34, 0.24, 0.34, 'metal').setTint(0x40e8ff);

        const cratePos = [ x, 2.0, 0 ];
        const crateMesh = this.world.addBox(cratePos[0], cratePos[1], cratePos[2], 0.95, 0.95, 0.95, 'crate').setTint(0x90f4ff);

        const crateBody = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 0.475, 0.475, 0.475 ], density: 900 }),
            motionType: crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: cratePos,
            linearDamping: 0.03,
            angularDamping: 0.15
        });

        const springSettings = crashcat.springSettings.create();
        springSettings.frequencyOrStiffness = 2.0;
        springSettings.damping = 0.08;

        crashcat.distanceConstraint.create(this.physicsWorld, {
            bodyIdA: anchor.id,
            bodyIdB: crateBody.id,
            pointA: anchorPos,
            pointB: [ x, 2.475, 0 ],
            minDistance: 1.7,
            maxDistance: 1.7,
            springSettings
        });

        crashcat.rigidBody.setLinearVelocity(this.physicsWorld, crateBody, [ 0.4, -3.5, 0.3 ]);

        this.springBody = crateBody;
        this.addDynamicMesh(crateMesh, crateBody);

        const cord = this.world.addCylinder(0, 0, 0, 0.07, 1, null, null, 8)
            .setTint(0x40e8ff)
            .setLighting(false)
            .setGlow(0.7);

        this.tethers.push({ mesh: cord, from: anchorPos, body: crateBody });
    }

    buildSaloonDoor (x)
    {
        const crashcat = this.crashcat;

        //  Static wooden jamb post.
        const postPos = [ x - 0.95, 2.55, 0 ];
        const postMesh = this.world.addBox(postPos[0], postPos[1], postPos[2], 0.26, 4.5, 0.26, 'wood').setTextureRepeat(1, 5);

        const postBody = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 0.13, 2.25, 0.13 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: postPos
        });

        postMesh.body = postBody;

        //  Swinging wooden saloon door leaf.
        const doorPos = [ x + 0.02, 2.45, 0 ];
        const doorMesh = this.world.addBox(doorPos[0], doorPos[1], doorPos[2], 1.55, 2.2, 0.18, 'wood').setTint(0xffb868);

        const doorBody = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 0.775, 1.1, 0.09 ], density: 450 }),
            motionType: crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: doorPos,
            angularDamping: 0.12
        });

        const motorSettings = crashcat.motorSettings.create();
        crashcat.motorSettings.setTorqueLimit(motorSettings, 350);
        motorSettings.springSettings.frequencyOrStiffness = 1.1;
        motorSettings.springSettings.damping = 0.08;

        const hingePoint = [ x - 0.78, 2.45, 0 ];

        const hinge = crashcat.hingeConstraint.create(this.physicsWorld, {
            bodyIdA: postBody.id,
            bodyIdB: doorBody.id,
            pointA: hingePoint,
            pointB: hingePoint,
            hingeAxisA: [ 0, 1, 0 ],
            hingeAxisB: [ 0, 1, 0 ],
            normalAxisA: [ 1, 0, 0 ],
            normalAxisB: [ 1, 0, 0 ],
            limitsMin: -1.35,
            limitsMax: 1.35,
            motorSettings
        });

        crashcat.hingeConstraint.setMotorState(hinge, crashcat.MotorState.POSITION);
        crashcat.hingeConstraint.setTargetAngle(hinge, 0);
        crashcat.rigidBody.setAngularVelocity(this.physicsWorld, doorBody, [ 0, 7.5, 0 ]);

        //  Visual hinge pins.
        this.world.addCylinder(x - 0.8, 3.1, 0, 0.09, 0.25, 'metal', null, 10);
        this.world.addCylinder(x - 0.8, 1.8, 0, 0.09, 0.25, 'metal', null, 10);

        this.doorBody = doorBody;
        this.addDynamicMesh(doorMesh, doorBody);
    }

    buildRailBlock (x)
    {
        const crashcat = this.crashcat;

        //  Vertical steel guide rail (visual) plus top static anchor.
        this.world.addCylinder(x, 2.6, 0, 0.11, 4.5, 'metal', null, 12);
        this.world.addBox(x, 4.85, 0, 0.55, 0.2, 0.55, 'girder');
        this.world.addBox(x, 0.4, 0, 0.55, 0.2, 0.55, 'girder');

        const anchor = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 0.16, 0.16, 0.16 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ x, 4.85, 0 ]
        });

        const blockPos = [ x, 2.65, 0 ];
        const blockMesh = this.world.addBox(blockPos[0], blockPos[1], blockPos[2], 1.0, 0.85, 1.0, 'hazard').setTint(0x98ff98);

        const blockBody = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 0.5, 0.425, 0.5 ], density: 300 }),
            motionType: crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: blockPos,
            linearDamping: 0.05
        });

        const motorSettings = crashcat.motorSettings.create();
        crashcat.motorSettings.setForceLimit(motorSettings, 5000);
        motorSettings.springSettings.frequencyOrStiffness = 4.0;
        motorSettings.springSettings.damping = 0.65;

        const slider = crashcat.sliderConstraint.create(this.physicsWorld, {
            bodyIdA: anchor.id,
            bodyIdB: blockBody.id,
            pointA: [ x, 2.65, 0 ],
            pointB: [ x, 2.65, 0 ],
            sliderAxisA: [ 0, 1, 0 ],
            sliderAxisB: [ 0, 1, 0 ],
            normalAxisA: [ 1, 0, 0 ],
            normalAxisB: [ 1, 0, 0 ],
            limitsMin: -1.45,
            limitsMax: 1.45,
            motorSettings
        });

        crashcat.sliderConstraint.setMotorState(slider, crashcat.MotorState.POSITION);
        crashcat.sliderConstraint.setTargetPosition(slider, 0);

        this.sliderConstraint = slider;
        this.sliderBody = blockBody;
        this.addDynamicMesh(blockMesh, blockBody);
    }

    buildHangingLantern (x)
    {
        const crashcat = this.crashcat;
        const hookPos = [ x, 4.85, 0 ];

        const anchor = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 0.16, 0.16, 0.16 ] }),
            motionType: crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: hookPos
        });

        this.world.addSphere(hookPos[0], hookPos[1], hookPos[2], 0.16, 'metal', null, 10);

        //  Glowing lantern assembled in a World3D container matching the cylinder body.
        const lanternPos = [ x, 2.85, 0 ];
        const lantern = this.world.addContainer(lanternPos[0], lanternPos[1], lanternPos[2]);

        const capTop = this.world.addCylinder(0, 0.45, 0, 0.42, 0.16, 'metal', null, 12);
        const capBot = this.world.addCylinder(0, -0.45, 0, 0.38, 0.16, 'metal', null, 12);
        const glassCore = this.world.addCylinder(0, 0, 0, 0.34, 0.78, null, null, 12)
            .setTint(0xffd850)
            .setLighting(false)
            .setGlow(1.1);

        lantern.add([ capTop, capBot, glassCore ]);

        this.world.addLight(lanternPos[0], lanternPos[1], lanternPos[2], 8, 0xffc840, 2.0).startFollow(lantern);

        const lanternBody = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.cylinder.create({ halfHeight: 0.52, radius: 0.4, density: 850 }),
            motionType: crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: lanternPos,
            linearDamping: 0.02,
            angularDamping: 0.05
        });

        //  Cone constraint keeps the lantern swinging within a 30-degree half-cone.
        crashcat.coneConstraint.create(this.physicsWorld, {
            bodyIdA: anchor.id,
            bodyIdB: lanternBody.id,
            pointA: [ x, 4.75, 0 ],
            pointB: [ x, 4.75, 0 ],
            twistAxisA: [ 0, -1, 0 ],
            twistAxisB: [ 0, -1, 0 ],
            halfConeAngle: 0.52
        });

        crashcat.rigidBody.setLinearVelocity(this.physicsWorld, lanternBody, [ 2.6, 0, 1.9 ]);

        this.lanternBody = lanternBody;
        this.addDynamicMesh(lantern, lanternBody);

        const chain = this.world.addCylinder(0, 0, 0, 0.045, 1, null, null, 8).setTint(0xc8b070);
        this.tethers.push({ mesh: chain, from: hookPos, body: lanternBody });
    }

    buildWeldedLBeam (x)
    {
        const crashcat = this.crashcat;

        //  Low retaining tray edges on Station 6 so the welded L-beam stays on its pedestal when kicked.
        this.addStaticBox(x, 0.42, -1.62, 3.4, 0.25, 0.16, 'girder');
        this.addStaticBox(x, 0.42, 1.62, 3.4, 0.25, 0.16, 'girder');
        this.addStaticBox(x - 1.62, 0.42, 0, 0.16, 0.25, 3.1, 'girder');
        this.addStaticBox(x + 1.62, 0.42, 0, 0.16, 0.25, 3.1, 'girder');

        //  Two independent dynamic beams rigidly joined via fixedConstraint.
        const posA = [ x - 0.35, 1.45, 0 ];
        const posB = [ x + 0.3, 2.1, 0 ];

        const meshA = this.world.addBox(posA[0], posA[1], posA[2], 0.48, 1.75, 0.48, 'girder').setTint(0xff70b0);
        const meshB = this.world.addBox(posB[0], posB[1], posB[2], 1.25, 0.48, 0.48, 'panel').setTint(0xff98d0);

        const bodyA = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 0.24, 0.875, 0.24 ], density: 900 }),
            motionType: crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: posA,
            friction: 0.5,
            restitution: 0.35
        });

        const bodyB = crashcat.rigidBody.create(this.physicsWorld, {
            shape: crashcat.box.create({ halfExtents: [ 0.625, 0.24, 0.24 ], density: 900 }),
            motionType: crashcat.MotionType.DYNAMIC,
            objectLayer: this.MOVING,
            position: posB,
            friction: 0.5,
            restitution: 0.35
        });

        crashcat.fixedConstraint.create(this.physicsWorld, {
            bodyIdA: bodyA.id,
            bodyIdB: bodyB.id,
            autoDetectPoint: true
        });

        //  Give the welded L-beam a gentle initial hop and spin so the rigid joint is obvious.
        crashcat.rigidBody.setLinearVelocity(this.physicsWorld, bodyA, [ 0.2, 2.2, 0.1 ]);
        crashcat.rigidBody.setAngularVelocity(this.physicsWorld, bodyA, [ 0.6, 2.4, -0.8 ]);

        this.weldBodyA = bodyA;
        this.weldBodyB = bodyB;

        this.addDynamicMesh(meshA, bodyA);
        this.addDynamicMesh(meshB, bodyB);
    }

    kickAll ()
    {
        const crashcat = this.crashcat;
        const w = this.physicsWorld;

        this.kickCount++;

        //  1. Swing the pendulum strongly.
        crashcat.rigidBody.wake(w, this.pendulumBody);
        crashcat.rigidBody.setLinearVelocity(w, this.pendulumBody, [ 4.5, 1.5, (Math.random() - 0.5) * 2.5 ]);

        //  2. Yank the spring crate downward and sideways.
        crashcat.rigidBody.wake(w, this.springBody);
        crashcat.rigidBody.setLinearVelocity(w, this.springBody, [ (Math.random() - 0.5) * 2.5, -5.5, (Math.random() - 0.5) * 2.5 ]);

        //  3. Slam open the saloon door.
        crashcat.rigidBody.wake(w, this.doorBody);
        crashcat.rigidBody.setAngularVelocity(w, this.doorBody, [ 0, (this.kickCount % 2 === 0) ? 9.0 : -9.0, 0 ]);

        //  4. Jolt the slider rail block.
        crashcat.rigidBody.wake(w, this.sliderBody);
        crashcat.rigidBody.setLinearVelocity(w, this.sliderBody, [ 0, 5.5, 0 ]);

        //  5. Swirl the hanging lantern around its cone limit.
        crashcat.rigidBody.wake(w, this.lanternBody);
        crashcat.rigidBody.setLinearVelocity(w, this.lanternBody, [ 3.4, 0.6, -2.8 ]);

        //  6. Hop and spin the welded L-beam (both parts stay locked as one rigid shape).
        crashcat.rigidBody.wake(w, this.weldBodyA);
        crashcat.rigidBody.wake(w, this.weldBodyB);
        crashcat.rigidBody.setLinearVelocity(w, this.weldBodyA, [ 0, 4.4, 0 ]);
        crashcat.rigidBody.setLinearVelocity(w, this.weldBodyB, [ 0, 4.4, 0 ]);
        crashcat.rigidBody.setAngularVelocity(w, this.weldBodyA, [ 1.8, 3.6, -2.0 ]);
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
        const t = time / 1000;
        const crashcat = this.crashcat;

        //  Drive the slider rail block smoothly up and down via its position motor.
        const sliderTarget = Math.sin(t * 2.2) * 1.15;

        crashcat.rigidBody.wake(this.physicsWorld, this.sliderBody);
        crashcat.sliderConstraint.setTargetPosition(this.sliderConstraint, sliderTarget);

        crashcat.updateWorld(this.physicsWorld, undefined, dt);

        //  Sync all dynamic constraint bodies to their World3D meshes.
        for (let i = 0; i < this.dynamicMeshes.length; i++)
        {
            const mesh = this.dynamicMeshes[i];
            mesh.setTransform(mesh.body.position, mesh.body.quaternion);
        }

        //  Update visual rods/cords connecting anchors to swinging/bouncing bodies.
        for (let i = 0; i < this.tethers.length; i++)
        {
            const tether = this.tethers[i];
            const a = tether.from;
            const b = tether.body.position;
            const dx = b[0] - a[0];
            const dy = b[1] - a[1];
            const dz = b[2] - a[2];
            const len = Math.hypot(dx, dy, dz) || 0.001;

            tether.mesh.setTransform(
                [ (a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5, (a[2] + b[2]) * 0.5 ],
                this.quatFromUnitYTo(dx / len, dy / len, dz / len)
            );
            tether.mesh.setScale(1, len, 1);
        }

        this.label.setText([
            'Crashcat: Constraints Showcase (Point, Distance, Hinge, Slider, Cone, Fixed)',
            `Stations: 6 | Kicks: ${this.kickCount} | Draw calls: ${this.world.drawCalls}`,
            'SPACE: Kick all 6 stations | Drag: Orbit | Wheel: Zoom'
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
