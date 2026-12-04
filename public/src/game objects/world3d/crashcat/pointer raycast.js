//  Ported from Crashcat examples (https://crashcat.dev/examples) by Isaac Mason.
//
//  Move the pointer across a cluttered playground of boxes, spheres and
//  cylinders to cast a live Crashcat castRay (ClosestCastRayCollector). A
//  glowing hit sphere and surface-normal arrow snap onto the exact hovered
//  surface point. Click any body to pop it upward!
//
//  Move mouse: raycast | Click: pop hovered body | Drag: orbit | SPACE: pop | R: reset.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('sky', 'assets/panorama-360/sky-day.jpg');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', 'tech-floor.png');
        this.load.image('crate', 'tech-crate.png');
        this.load.image('wood', 'castle-wood.png');
        this.load.image('marble', 'office-marble.png');
        this.load.image('metal', 'tech-metal.png');
        this.load.image('hazard', 'tech-hazard.png');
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

    quatFromUpToDir (dx, dy, dz)
    {
        if (dy > 0.9999)
        {
            return [ 0, 0, 0, 1 ];
        }

        if (dy < -0.9999)
        {
            return [ 1, 0, 0, 0 ];
        }

        const ax = dz;
        const az = -dx;
        const w = 1 + dy;
        const invLen = 1 / Math.hypot(ax, az, w);

        return [ ax * invLen, 0, az * invLen, w * invLen ];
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
        this.queryFilter = crashcat.filter.create(settings.layers);
        this.raySettings = crashcat.createDefaultCastRaySettings();

        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setSky('sky');
        world.setAmbientColor(0x6e7a8e);
        world.setDirectionalLight(-0.5, -1, -0.4, 0xfff5e4, 1.05);
        world.setShadows(36, 1024);
        world.setGlow(2.6, 1.4, 0.25);

        world.camera.setPosition(0, 8.5, 14.5);

        this.control = world.createOrbitControl({
            target: { x: 0, y: 1.2, z: 0 },
            minPitch: 0.12,
            maxPitch: 1.35,
            minDistance: 6,
            maxDistance: 32,
            lerp: 0.12
        });

        this.input.mouse.disableContextMenu();
        this.input.addPointer(1);

        this.world = world;

        //  Arena floor and low perimeter curbs to keep popped shapes on the playground.
        this.floorMesh = this.addStaticBox(0, -0.5, 0, 22, 1, 22, 'floor', 11, 11, 'Arena Floor');
        this.addStaticBox(0, 0.35, -10.75, 22, 0.7, 0.5, 'hazard', 11, 1, 'North Curb');
        this.addStaticBox(0, 0.35, 10.75, 22, 0.7, 0.5, 'hazard', 11, 1, 'South Curb');
        this.addStaticBox(-10.75, 0.35, 0, 0.5, 0.7, 21, 'hazard', 11, 1, 'West Curb');
        this.addStaticBox(10.75, 0.35, 0, 0.5, 0.7, 21, 'hazard', 11, 1, 'East Curb');

        this.moving = [];
        this.bodyMap = new Map();
        this.bodyMap.set(this.floorMesh.body.id, this.floorMesh);

        this.populatePlayground();

        //  Glowing hit sphere and surface normal indicator (shaft + cone arrowhead).
        this.hitMarker = world.addSphere(0, -10, 0, 0.16, null, null, 12)
            .setLighting(false)
            .setTint(0x30ff90)
            .setGlow(1)
            .setVisible(false);

        this.normalArrow = world.addContainer(0, -10, 0).setVisible(false);
        this.normalArrow.add(
            world.addCylinder(0, 0.55, 0, 0.045, 1.1, null, null, 10)
                .setLighting(false)
                .setTint(0x40f0ff)
                .setGlow(0.9)
        );
        this.normalArrow.add(
            world.addCone(0, 1.24, 0, 0.15, 0.36, null, null, 12)
                .setLighting(false)
                .setTint(0xffee40)
                .setGlow(1)
        );

        this.hitLight = world.addLight(0, -10, 0, 6, 0x30ff90, 0);

        this.hoveredEntry = null;
        this.lastHitBody = null;
        this.lastHitPoint = [ 0, 0, 0 ];
        this.lastNormal = [ 0, 1, 0 ];
        this.lastHitDist = 0;
        this.hasPointerMoved = false;
        this.popCount = 0;

        //  Track pointer movement to switch seamlessly out of the initial auto-sweep.
        this.input.on('pointermove', () =>
        {
            this.hasPointerMoved = true;
        });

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

            const dist = Math.hypot(pointer.x - this.pointerDownPos.x, pointer.y - this.pointerDownPos.y);

            if (dist < 6 && this.lastHitBody)
            {
                this.popBody(this.lastHitBody, this.lastHitPoint);
            }
        });

        this.spaceKey = this.input.keyboard.addKey('SPACE');
        this.spaceKey.on('down', () =>
        {
            if (this.lastHitBody && this.lastHitBody.motionType === this.crashcat.MotionType.DYNAMIC)
            {
                this.popBody(this.lastHitBody, this.lastHitPoint);
            }
            else if (this.moving.length > 0)
            {
                const pick = this.moving[Math.floor(Math.random() * this.moving.length)];

                this.popBody(pick.body, pick.body.position);
            }
        });

        this.resetKey = this.input.keyboard.addKey('R');
        this.resetKey.on('down', () =>
        {
            this.resetPlayground();
        });
    }

    addStaticBox (x, y, z, w, h, d, texture, repX, repY, label)
    {
        const mesh = this.world.addBox(x, y, z, w, h, d, texture).setTextureRepeat(repX, repY);

        mesh.body = this.crashcat.rigidBody.create(this.physicsWorld, {
            shape: this.crashcat.box.create({ halfExtents: [ w / 2, h / 2, d / 2 ] }),
            motionType: this.crashcat.MotionType.STATIC,
            objectLayer: this.STATIC,
            position: [ x, y, z ],
            friction: 0.65,
            restitution: 0.25
        });

        mesh.label = label;
        mesh.baseTint = 0xffffff;

        return mesh;
    }

    populatePlayground ()
    {
        const crashcat = this.crashcat;
        const rng = new Phaser.Math.RandomDataGenerator([ 'raycast-playground' ]);
        const boxTints = [ 0xf4a261, 0xe76f51, 0xe9c46a, 0x90be6d ];
        const sphereTints = [ 0x4cc9f0, 0xf72585, 0x72efdd, 0xb5179e ];
        const cylTints = [ 0xa8dadc, 0xffb703, 0x8ecae6, 0xfb8500 ];

        //  Build a cluttered 6x6 playground of boxes, spheres, and cylinders.
        let index = 0;

        for (let gz = -2; gz <= 2; gz++)
        {
            for (let gx = -3; gx <= 3; gx++)
            {
                const x = gx * 2.15 + rng.realInRange(-0.35, 0.35);
                const z = gz * 2.15 + rng.realInRange(-0.35, 0.35);
                const kind = index % 3;

                let mesh;
                let shape;
                let y;
                let tint;
                let label;

                if (kind === 0)
                {
                    const w = rng.realInRange(0.95, 1.5);
                    const h = rng.realInRange(0.95, 1.9);
                    const d = rng.realInRange(0.95, 1.5);

                    y = h * 0.5 + 0.05;
                    tint = boxTints[index % boxTints.length];
                    label = `Box #${index + 1}`;
                    mesh = this.world.addBox(x, y, z, w, h, d, (index % 2 === 0) ? 'crate' : 'wood').setTint(tint);
                    shape = crashcat.box.create({ halfExtents: [ w / 2, h / 2, d / 2 ], density: 850 });
                }
                else if (kind === 1)
                {
                    const r = rng.realInRange(0.55, 0.85);

                    y = r + 0.05;
                    tint = sphereTints[index % sphereTints.length];
                    label = `Sphere #${index + 1}`;
                    mesh = this.world.addSphere(x, y, z, r, 'marble', null, 14).setTint(tint);
                    shape = crashcat.sphere.create({ radius: r, density: 950 });
                }
                else
                {
                    const r = rng.realInRange(0.45, 0.68);
                    const h = rng.realInRange(1.1, 2.0);

                    y = h * 0.5 + 0.05;
                    tint = cylTints[index % cylTints.length];
                    label = `Cylinder #${index + 1}`;
                    mesh = this.world.addCylinder(x, y, z, r, h, 'metal', null, 16).setTint(tint);
                    shape = crashcat.cylinder.create({ halfHeight: h / 2, radius: r, density: 900 });
                }

                const body = crashcat.rigidBody.create(this.physicsWorld, {
                    shape,
                    motionType: crashcat.MotionType.DYNAMIC,
                    objectLayer: this.MOVING,
                    position: [ x, y, z ],
                    friction: 0.55,
                    restitution: 0.3,
                    linearDamping: 0.06,
                    angularDamping: 0.06
                });

                mesh.body = body;
                mesh.label = label;
                mesh.baseTint = tint;
                mesh.startPos = [ x, y, z ];
                mesh.setTransform(body.position, body.quaternion);

                this.moving.push(mesh);
                this.bodyMap.set(body.id, mesh);
                index++;
            }
        }
    }

    popBody (body, hitPoint)
    {
        if (!body || body.motionType !== this.crashcat.MotionType.DYNAMIC)
        {
            return;
        }

        const invMass = (body.motionProperties) ? body.motionProperties.invMass : 0;
        const mass = (invMass > 0) ? (1 / invMass) : 500;

        //  Pop the clicked shape upward with slight off-center spin at the ray hit point.
        const impulse = [
            -this.lastNormal[0] * mass * 2.4,
            mass * 9.5,
            -this.lastNormal[2] * mass * 2.4
        ];

        this.crashcat.rigidBody.addImpulseAtPosition(this.physicsWorld, body, impulse, hitPoint);
        this.popCount++;
    }

    resetPlayground ()
    {
        const crashcat = this.crashcat;

        for (let i = 0; i < this.moving.length; i++)
        {
            const mesh = this.moving[i];
            const body = mesh.body;

            crashcat.rigidBody.setTransform(this.physicsWorld, body, mesh.startPos, [ 0, 0, 0, 1 ], true);
            crashcat.rigidBody.setLinearVelocity(this.physicsWorld, body, [ 0, 0, 0 ]);
            crashcat.rigidBody.setAngularVelocity(this.physicsWorld, body, [ 0, 0, 0 ]);
            mesh.setTransform(body.position, body.quaternion);
        }

        this.popCount = 0;
    }

    updateRaycast (time)
    {
        let origin;
        let dir;

        if (this.hasPointerMoved)
        {
            const ray = this.world.getPointerRay(this.input.activePointer);

            origin = [ ray.origin.x, ray.origin.y, ray.origin.z ];
            dir = [ ray.direction.x, ray.direction.y, ray.direction.z ];
        }
        else
        {
            //  Before the pointer moves, sweep a live demo ray across the shapes so the indicator is active immediately.
            const cam = this.world.camera;
            const t = time * 0.0011;
            const tx = Math.sin(t) * 4.5;
            const ty = 0.8 + Math.cos(t * 1.4) * 0.4;
            const tz = Math.cos(t * 0.85) * 3.8;

            origin = [ cam.x, cam.y, cam.z ];

            const dx = tx - cam.x;
            const dy = ty - cam.y;
            const dz = tz - cam.z;
            const len = Math.hypot(dx, dy, dz) || 1;

            dir = [ dx / len, dy / len, dz / len ];
        }

        const maxDist = 80;
        const collector = this.crashcat.createClosestCastRayCollector();

        this.crashcat.castRay(this.physicsWorld, collector, this.raySettings, origin, dir, maxDist, this.queryFilter);

        //  Restore previously highlighted shape tint.
        if (this.hoveredEntry)
        {
            this.hoveredEntry.setTint(this.hoveredEntry.baseTint);
            this.hoveredEntry = null;
        }

        if (collector.hit.status === this.crashcat.CastRayStatus.COLLIDING)
        {
            const hitBody = this.crashcat.rigidBody.get(this.physicsWorld, collector.hit.bodyIdB);
            const dist = collector.hit.fraction * maxDist;
            const hitPoint = [
                origin[0] + dir[0] * dist,
                origin[1] + dir[1] * dist,
                origin[2] + dir[2] * dist
            ];

            const normal = [ 0, 1, 0 ];

            if (hitBody)
            {
                this.crashcat.rigidBody.getSurfaceNormal(normal, hitBody, hitPoint, collector.hit.subShapeId);
            }

            const nLen = Math.hypot(normal[0], normal[1], normal[2]) || 1;
            const nx = normal[0] / nLen;
            const ny = normal[1] / nLen;
            const nz = normal[2] / nLen;

            this.lastHitBody = hitBody;
            this.lastHitPoint = hitPoint;
            this.lastNormal = [ nx, ny, nz ];
            this.lastHitDist = dist;

            //  Snap glowing sphere and oriented normal arrow onto the surface point.
            const quat = this.quatFromUpToDir(nx, ny, nz);

            this.hitMarker.setPosition(hitPoint[0], hitPoint[1], hitPoint[2]).setVisible(true);
            this.normalArrow.setTransform(hitPoint, quat).setVisible(true);
            this.hitLight.setPosition(hitPoint[0] + nx * 0.35, hitPoint[1] + ny * 0.35, hitPoint[2] + nz * 0.35);
            this.hitLight.intensity = 2.0;

            const entry = (hitBody) ? this.bodyMap.get(hitBody.id) : null;

            if (entry && hitBody.motionType === this.crashcat.MotionType.DYNAMIC)
            {
                entry.setTint(0xffff70);
                this.hoveredEntry = entry;
            }
        }
        else
        {
            this.lastHitBody = null;
            this.hitMarker.setVisible(false);
            this.normalArrow.setVisible(false);
            this.hitLight.intensity = 0;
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

        const stepMs = performance.now() - start;

        let awake = 0;

        for (let i = 0; i < this.moving.length; i++)
        {
            const mesh = this.moving[i];

            if (!mesh.body.sleeping)
            {
                mesh.setTransform(mesh.body.position, mesh.body.quaternion);
                awake++;
            }
        }

        this.updateRaycast(time);

        const hitMesh = (this.lastHitBody) ? this.bodyMap.get(this.lastHitBody.id) : null;
        const targetText = (hitMesh)
            ? `${hitMesh.label} | Dist: ${this.lastHitDist.toFixed(1)} m | Normal: (${this.lastNormal[0].toFixed(2)}, ${this.lastNormal[1].toFixed(2)}, ${this.lastNormal[2].toFixed(2)})`
            : 'Nothing under ray';

        this.label.setText([
            'Crashcat: Pointer Raycast & Surface Normal',
            `Bodies: ${this.moving.length} (${awake} awake) | Pops: ${this.popCount} | Step: ${stepMs.toFixed(2)} ms`,
            `Hit: ${targetText}`,
            'Move mouse: raycast | Click: pop upward | Drag: orbit | R: reset'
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
