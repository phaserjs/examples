//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  Articulated ragdoll figures built from capsules, boxes, and spheres joined
//  by Crashcat swing-twist and hinge constraints, tumbling down a wide stone
//  staircase.
//
//  Drag to orbit, scroll to zoom. Click to fire a ball, SPACE to drop a ragdoll, R to reset.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-day.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('stone', 'castle-stone.png');
        this.load.image('brick', 'castle-brick.png');
        this.load.image('flagstone', 'castle-flagstone.png');
        this.load.image('marble', 'office-marble.png');
        this.load.image('panel', 'tech-panel.png');
        this.load.image('hazard', 'tech-hazard.png');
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

        //  Set up World3D with sky, shadows, and orbit camera.
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setSky('sky');
        world.setAmbientColor(0x748090);
        world.setDirectionalLight(-0.55, -1, -0.35, 0xfff3dc, 1.1);
        world.setShadows(42, 1024);

        world.camera.setPosition(7.8, 10.2, 16.8);

        this.control = world.createOrbitControl({
            target: { x: 0, y: 2.8, z: 0.5 },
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
        this.ragdolls = [];
        this.balls = [];
        this.colorIndex = 0;

        this.outfits = [
            { shirt: 0xe24a42, pants: 0x334d6e, limb: 0xf0c4a0 },
            { shirt: 0x3d8ed0, pants: 0x2f3b4a, limb: 0xeab996 },
            { shirt: 0x43b56c, pants: 0x4a3d33, limb: 0xf2c8a8 },
            { shirt: 0xe6a632, pants: 0x3a324d, limb: 0xdfa985 },
            { shirt: 0xa266db, pants: 0x2f4844, limb: 0xf0c4a0 }
        ];

        this.buildStaircase();

        //  Spawn 3 ragdolls staggered along the upper steps so action begins immediately.
        this.spawnRagdoll(-2.2, 8.6, -7.2, 3.0);
        this.spawnRagdoll(0.2, 7.6, -5.0, 3.4);
        this.spawnRagdoll(2.3, 6.4, -2.8, 3.2);

        //  Distinguish quick clicks (fire ball) from orbit drags.
        this.pointerDownPos = { x: 0, y: 0 };

        this.input.on('pointerdown', pointer =>
        {
            this.pointerDownPos.x = pointer.x;
            this.pointerDownPos.y = pointer.y;
        });

        this.input.on('pointerup', pointer =>
        {
            if (pointer.rightButtonReleased())
            {
                return;
            }

            const dx = pointer.x - this.pointerDownPos.x;
            const dy = pointer.y - this.pointerDownPos.y;

            if (dx * dx + dy * dy < 36)
            {
                this.fireBall(pointer);
            }
        });

        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            const rx = Phaser.Math.FloatBetween(-3.2, 3.2);
            this.spawnRagdoll(rx, 8.8, -7.2, 3.2);
        });

        this.resetKey = this.input.keyboard.addKey('R');
        this.resetKey.on('down', () =>
        {
            this.resetScene();
        });
    }

    buildStaircase ()
    {
        const width = 14;
        const stepCount = 13;
        const stepDepth = 0.96;
        const stepRise = 0.48;
        const topY = stepCount * stepRise;
        const startZ = -7.0;

        //  Upper stone landing platform.
        this.addStaticBox(0, topY / 2, startZ - 2.2, width, topY, 4.4, 'stone').setTextureRepeat(6, 3);

        //  Wide descending stone steps.
        for (let i = 0; i < stepCount; i++)
        {
            const h = (stepCount - i) * stepRise;
            const z = startZ + i * stepDepth + stepDepth / 2;

            this.addStaticBox(0, h / 2, z, width, h, stepDepth + 0.04, (i % 2 === 0) ? 'stone' : 'flagstone').setTextureRepeat(7, 1);
        }

        //  Stepped stone curbs framing each side of the staircase without blocking the view.
        const curbTopZ = startZ - 2.2;
        this.addStaticBox(-width / 2 - 0.45, (topY + 0.9) / 2, curbTopZ, 0.9, topY + 0.9, 4.4, 'brick').setTextureRepeat(3, 4);
        this.addStaticBox(width / 2 + 0.45, (topY + 0.9) / 2, curbTopZ, 0.9, topY + 0.9, 4.4, 'brick').setTextureRepeat(3, 4);

        for (let i = 0; i < stepCount; i++)
        {
            const ch = (stepCount - i) * stepRise + 0.85;
            const z = startZ + i * stepDepth + stepDepth / 2;

            this.addStaticBox(-width / 2 - 0.45, ch / 2, z, 0.9, ch, stepDepth + 0.04, 'brick').setTextureRepeat(1, 2);
            this.addStaticBox(width / 2 + 0.45, ch / 2, z, 0.9, ch, stepDepth + 0.04, 'brick').setTextureRepeat(1, 2);
        }

        //  Tiled courtyard landing at the bottom of the stairs.
        this.addStaticBox(0, -0.5, 8.0, 28, 1, 24, 'flagstone').setTextureRepeat(14, 12);
        this.addStaticBox(0, 0.75, 19.6, 28, 1.5, 0.8, 'brick').setTextureRepeat(14, 1);
    }

    spawnRagdoll (rx, ry, rz, forwardSpeed)
    {
        const crashcat = this.crashcat;
        const maxRagdolls = 7;

        if (this.ragdolls.length >= maxRagdolls)
        {
            this.removeRagdoll(this.ragdolls.shift());
        }

        const palette = this.outfits[this.colorIndex % this.outfits.length];
        this.colorIndex++;

        const parts = [];
        const swingConstraints = [];
        const hingeConstraints = [];

        const addPartBox = (ox, oy, oz, w, h, d, tint, density) =>
        {
            const mesh = this.world.addBox(rx + ox, ry + oy, rz + oz, w, h, d, 'panel').setTint(tint);

            mesh.body = crashcat.rigidBody.create(this.physicsWorld, {
                shape: crashcat.box.create({ halfExtents: [ w / 2, h / 2, d / 2 ], density }),
                motionType: crashcat.MotionType.DYNAMIC,
                objectLayer: this.MOVING,
                position: [ rx + ox, ry + oy, rz + oz ],
                friction: 0.55,
                restitution: 0.15,
                linearDamping: 0.06,
                angularDamping: 0.18
            });

            parts.push(mesh);
            this.moving.push(mesh);

            return mesh;
        };

        const addPartCapsule = (ox, oy, oz, radius, cylH, tint, density) =>
        {
            const mesh = this.world.addContainer(rx + ox, ry + oy, rz + oz);

            mesh.add(this.world.addCylinder(0, 0, 0, radius, cylH, 'panel', null, 10).setTint(tint));
            mesh.add(this.world.addSphere(0, cylH / 2, 0, radius, 'panel', null, 10).setTint(tint));
            mesh.add(this.world.addSphere(0, -cylH / 2, 0, radius, 'panel', null, 10).setTint(tint));

            mesh.body = crashcat.rigidBody.create(this.physicsWorld, {
                shape: crashcat.capsule.create({ halfHeightOfCylinder: cylH / 2, radius, density }),
                motionType: crashcat.MotionType.DYNAMIC,
                objectLayer: this.MOVING,
                position: [ rx + ox, ry + oy, rz + oz ],
                friction: 0.55,
                restitution: 0.15,
                linearDamping: 0.06,
                angularDamping: 0.18
            });

            parts.push(mesh);
            this.moving.push(mesh);

            return mesh;
        };

        const addPartSphere = (ox, oy, oz, radius, tint, density) =>
        {
            const mesh = this.world.addSphere(rx + ox, ry + oy, rz + oz, radius, 'marble', null, 12).setTint(tint);

            mesh.body = crashcat.rigidBody.create(this.physicsWorld, {
                shape: crashcat.sphere.create({ radius, density }),
                motionType: crashcat.MotionType.DYNAMIC,
                objectLayer: this.MOVING,
                position: [ rx + ox, ry + oy, rz + oz ],
                friction: 0.5,
                restitution: 0.2,
                linearDamping: 0.06,
                angularDamping: 0.18
            });

            parts.push(mesh);
            this.moving.push(mesh);

            return mesh;
        };

        //  11 articulated limbs (head, torso, pelvis, upper/lower arms & legs) joined by 10 constraints.
        const pelvis = addPartBox(0, 0, 0, 0.38, 0.22, 0.24, palette.pants, 950);
        const torso = addPartBox(0, 0.40, 0, 0.44, 0.50, 0.26, palette.shirt, 1000);
        const head = addPartSphere(0, 0.87, 0, 0.18, palette.limb, 850);

        const upperArmL = addPartCapsule(-0.35, 0.44, 0, 0.08, 0.20, palette.shirt, 800);
        const lowerArmL = addPartCapsule(-0.35, 0.04, 0, 0.07, 0.20, palette.limb, 750);
        const upperArmR = addPartCapsule(0.35, 0.44, 0, 0.08, 0.20, palette.shirt, 800);
        const lowerArmR = addPartCapsule(0.35, 0.04, 0, 0.07, 0.20, palette.limb, 750);

        const upperLegL = addPartCapsule(-0.12, -0.38, 0, 0.09, 0.26, palette.pants, 900);
        const lowerLegL = addPartCapsule(-0.12, -0.87, 0, 0.08, 0.26, 0x262930, 850);
        const upperLegR = addPartCapsule(0.12, -0.38, 0, 0.09, 0.26, palette.pants, 900);
        const lowerLegR = addPartCapsule(0.12, -0.87, 0, 0.08, 0.26, 0x262930, 850);

        const addSwingTwist = (bodyA, bodyB, px, py, pz, twistAxis, planeAxis, normalCone, planeCone, twistMin, twistMax) =>
        {
            const p = [ rx + px, ry + py, rz + pz ];

            swingConstraints.push(crashcat.swingTwistConstraint.create(this.physicsWorld, {
                bodyIdA: bodyA.id,
                bodyIdB: bodyB.id,
                position1: p,
                position2: p,
                twistAxis1: twistAxis,
                twistAxis2: twistAxis,
                planeAxis1: planeAxis,
                planeAxis2: planeAxis,
                normalHalfConeAngle: normalCone,
                planeHalfConeAngle: planeCone,
                twistMinAngle: twistMin,
                twistMaxAngle: twistMax
            }));
        };

        const addHinge = (bodyA, bodyB, px, py, pz, hingeAxis, normalAxis, minAngle, maxAngle) =>
        {
            const p = [ rx + px, ry + py, rz + pz ];

            hingeConstraints.push(crashcat.hingeConstraint.create(this.physicsWorld, {
                bodyIdA: bodyA.id,
                bodyIdB: bodyB.id,
                pointA: p,
                pointB: p,
                hingeAxisA: hingeAxis,
                hingeAxisB: hingeAxis,
                normalAxisA: normalAxis,
                normalAxisB: normalAxis,
                limitsMin: minAngle,
                limitsMax: maxAngle
            }));
        };

        //  Spine and neck (swing-twist).
        addSwingTwist(pelvis.body, torso.body, 0, 0.13, 0, [ 0, 1, 0 ], [ 1, 0, 0 ], 0.5, 0.45, -0.45, 0.45);
        addSwingTwist(torso.body, head.body, 0, 0.67, 0, [ 0, 1, 0 ], [ 1, 0, 0 ], 0.55, 0.55, -0.6, 0.6);

        //  Shoulders (swing-twist) and elbows (hinge).
        addSwingTwist(torso.body, upperArmL.body, -0.26, 0.56, 0, [ 0, -1, 0 ], [ 0, 0, 1 ], 1.15, 1.05, -0.75, 0.75);
        addHinge(upperArmL.body, lowerArmL.body, -0.35, 0.24, 0, [ 1, 0, 0 ], [ 0, -1, 0 ], -2.0, 0.05);

        addSwingTwist(torso.body, upperArmR.body, 0.26, 0.56, 0, [ 0, -1, 0 ], [ 0, 0, 1 ], 1.15, 1.05, -0.75, 0.75);
        addHinge(upperArmR.body, lowerArmR.body, 0.35, 0.24, 0, [ 1, 0, 0 ], [ 0, -1, 0 ], -2.0, 0.05);

        //  Hips (swing-twist) and knees (hinge).
        addSwingTwist(pelvis.body, upperLegL.body, -0.12, -0.13, 0, [ 0, -1, 0 ], [ 1, 0, 0 ], 0.95, 0.75, -0.55, 0.55);
        addHinge(upperLegL.body, lowerLegL.body, -0.12, -0.63, 0, [ 1, 0, 0 ], [ 0, -1, 0 ], -0.05, 2.0);

        addSwingTwist(pelvis.body, upperLegR.body, 0.12, -0.13, 0, [ 0, -1, 0 ], [ 1, 0, 0 ], 0.95, 0.75, -0.55, 0.55);
        addHinge(upperLegR.body, lowerLegR.body, 0.12, -0.63, 0, [ 1, 0, 0 ], [ 0, -1, 0 ], -0.05, 2.0);

        //  Give the ragdoll a forward tumble down the stairs.
        const vx = Phaser.Math.FloatBetween(-0.6, 0.6);

        parts.forEach(mesh =>
        {
            crashcat.rigidBody.setLinearVelocity(this.physicsWorld, mesh.body, [ vx, 0.4, forwardSpeed ]);
        });

        crashcat.rigidBody.setAngularVelocity(this.physicsWorld, torso.body, [ 2.2, Phaser.Math.FloatBetween(-1.5, 1.5), 0.5 ]);

        this.ragdolls.push({ parts, swingConstraints, hingeConstraints });
    }

    removeRagdoll (ragdoll)
    {
        const crashcat = this.crashcat;

        ragdoll.swingConstraints.forEach(c => crashcat.swingTwistConstraint.remove(this.physicsWorld, c));
        ragdoll.hingeConstraints.forEach(c => crashcat.hingeConstraint.remove(this.physicsWorld, c));

        ragdoll.parts.forEach(mesh =>
        {
            crashcat.rigidBody.remove(this.physicsWorld, mesh.body);

            const idx = this.moving.indexOf(mesh);

            if (idx !== -1)
            {
                this.moving.splice(idx, 1);
            }

            mesh.destroy();
        });
    }

    fireBall (pointer)
    {
        const crashcat = this.crashcat;
        const ray = this.world.getPointerRay(pointer);
        const origin = ray.origin;
        const dir = ray.direction;
        const maxBalls = 14;

        let ball;

        if (this.balls.length >= maxBalls)
        {
            ball = this.balls.shift();
            this.balls.push(ball);

            crashcat.rigidBody.setPosition(this.physicsWorld, ball.body, [ origin.x, origin.y, origin.z ], true);
            crashcat.rigidBody.setAngularVelocity(this.physicsWorld, ball.body, [ 0, 0, 0 ]);
        }
        else
        {
            ball = this.world.addSphere(origin.x, origin.y, origin.z, 0.45, 'hazard', null, 12);

            ball.body = crashcat.rigidBody.create(this.physicsWorld, {
                shape: crashcat.sphere.create({ radius: 0.45, density: 3500 }),
                motionType: crashcat.MotionType.DYNAMIC,
                objectLayer: this.MOVING,
                position: [ origin.x, origin.y, origin.z ],
                restitution: 0.35
            });

            this.moving.push(ball);
            this.balls.push(ball);
        }

        crashcat.rigidBody.setLinearVelocity(this.physicsWorld, ball.body, [ dir.x * 32, dir.y * 32, dir.z * 32 ]);
    }

    resetScene ()
    {
        while (this.ragdolls.length > 0)
        {
            this.removeRagdoll(this.ragdolls.pop());
        }

        this.spawnRagdoll(-2.2, 8.6, -7.2, 3.0);
        this.spawnRagdoll(0.2, 7.6, -5.0, 3.4);
        this.spawnRagdoll(2.3, 6.4, -2.8, 3.2);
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

        const dt = Math.min(delta, 33) / 1000;
        const start = performance.now();

        this.crashcat.updateWorld(this.physicsWorld, undefined, dt);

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

        this.label.setText([
            'Crashcat Articulated Ragdolls (Swing-Twist + Hinge)',
            `Ragdolls: ${this.ragdolls.length}  |  Bodies: ${this.moving.length} (${awake} awake)  |  Step: ${physicsTime.toFixed(2)} ms`,
            'Click: Fire Ball  |  Drag: Orbit  |  SPACE: Drop Ragdoll  |  R: Reset'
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
