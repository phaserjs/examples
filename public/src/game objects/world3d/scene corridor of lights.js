//  A corridor, with colored lights flying down it: the look of the arena
//  shooters of 1999. It is built in code from the shapes of a World3D.
//
//  - Each bolt is a ball which glows, a point light which follows it, and an
//    emitter which follows it too, and leaves a trail. That is three calls:
//    Mesh3D.setGlow, Light3D.startFollow and ParticleEmitter3D.startFollow.
//  - The bolts are oversaturated on purpose: a light can be brighter than 1.
//  - The walls, floor and ceiling have normal maps, so each light which
//    passes picks out the panels.
//  - When a bolt reaches the end of the corridor it bursts, and leaves a
//    scorch: a decal, placed with World3D.addDecal. So do the shots from the
//    turret, which uses World3D.raycast to find where they land.
//  - The lamps in the ceiling are spot lights, and their housings glow.
//  - The turret is a parent mesh, with a head and two barrels as its
//    children, which turns to track the nearest bolt.
//  - The supports are I-beams, made with createExtrude.
//
//  The camera drifts by itself until you press a key.
//  W, A, S and D to move, drag to look around.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
        this.load.atlas('decals', 'assets/atlas/decals.png', 'assets/atlas/decals.json');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', [ 'tech-floor.png', 'tech-floor-n.png' ]);
        this.load.image('wall', [ 'tech-wall.png', 'tech-wall-n.png' ]);
        this.load.image('panel', [ 'tech-panel.png', 'tech-panel-n.png' ]);
        this.load.image('metal', [ 'tech-metal.png', 'tech-metal-n.png' ]);
        this.load.image('support', [ 'tech-support.png', 'tech-support-n.png' ]);
        this.load.image('hazard', [ 'tech-hazard.png', 'tech-hazard-n.png' ]);
        this.load.image('crate', [ 'tech-crate.png', 'tech-crate-n.png' ]);
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setAmbientColor(0x14141c);
        world.setBackgroundColor(0x000000);
        world.setFog(0x000000, 30, 70);
        world.setGlow(2.6, 1.5);

        this.world = world;

        //  The corridor runs along the z axis, from -30 to 30. It is 8 wide and 6 high.
        const length = 60;

        this.surfaces = [
            world.addPlane(0, 0, 0, 8, length, 'floor').setTextureRepeat(4, 30).setReflection(0.12),
            world.addBox(0, 6.25, 0, 8, 0.5, length, 'panel').setTextureRepeat(4, 30),
            world.addBox(-4.25, 3, 0, 0.5, 6, length, 'wall').setTextureRepeat(20, 2),
            world.addBox(4.25, 3, 0, 0.5, 6, length, 'wall').setTextureRepeat(20, 2),
            world.addBox(0, 3, -30.25, 8, 6, 0.5, 'hazard').setTextureRepeat(4, 3),
            world.addBox(0, 3, 30.25, 8, 6, 0.5, 'hazard').setTextureRepeat(4, 3)
        ];

        //  The supports: the outline of an I-beam, given a depth, and stood against the walls every 10 units.
        world.createExtrude('beam', [
            -0.4, -0.5, 0.4, -0.5, 0.4, -0.38, 0.08, -0.38, 0.08, 0.38, 0.4, 0.38, 0.4, 0.5, -0.4, 0.5, -0.4, 0.38, -0.08, 0.38, -0.08, -0.38, -0.4, -0.38
        ], 1, null, false);

        for (let z = -25; z <= 25; z += 10)
        {
            //  The geometry lies along the z axis, 1 long. It is turned to stand up, or to cross the ceiling, and sized to fit.
            world.addMesh(-3.7, 3, z, 'beam', 'support').setRotation(Math.PI / 2, 0, 0).setScale(0.8, 0.8, 6).setTextureRepeat(1, 4);
            world.addMesh(3.7, 3, z, 'beam', 'support').setRotation(Math.PI / 2, 0, 0).setScale(0.8, 0.8, 6).setTextureRepeat(1, 4);
            world.addMesh(0, 5.6, z, 'beam', 'support').setRotation(0, Math.PI / 2, 0).setScale(0.8, 0.8, 8).setTextureRepeat(1, 5);
        }

        //  The lamps: a housing which glows, and a spot light which shines down from it.
        for (let z = -15; z <= 15; z += 30)
        {
            world.addBox(0, 5.9, z, 1.6, 0.12, 0.5).setLighting(false).setTint(0xd0e0ff).setGlow(0.8);

            world.addSpotLight(0, 5.8, z, 12, 0xb0c8ff, 2.2, 1.3, 0.7);
        }

        //  Crates, to break up the floor, and to stop a shot.
        const random = new Phaser.Math.RandomDataGenerator([ 'corridor' ]);

        this.random = random;

        for (let i = 0; i < 10; i++)
        {
            const side = (i % 2) ? -1 : 1;
            const size = random.realInRange(0.9, 1.5);
            const crate = world.addBox(side * random.realInRange(2.2, 3), size / 2, -24 + i * 5.2, size, size, size, 'crate').setRotation(0, random.rotation(), 0);

            this.surfaces.push(crate);
        }

        //  The bolts.
        const colors = [ 0xff2040, 0x30ff60, 0x4070ff, 0xffb020, 0xd040ff ];

        this.bolts = colors.map((color, i) =>
        {
            const ball = world.addSphere(0, 3, 0, 0.22, null, null, 10).setLighting(false).setTint(color).setGlow(1);

            //  The light is brighter than 1, so what it falls on is saturated with its color.
            world.addLight(0, 0, 0, 13, color, 3.4).startFollow(ball);

            const trail = world.addParticles(0, 0, 0, 'flares', {
                frame: 'white',
                lifespan: 500,
                frequency: 14,
                speed: { min: 0, max: 0.4 },
                size: { start: 0.55, end: 0.05 },
                alpha: { start: 0.8, end: 0 },
                tint: color,
                blendMode: 'ADD',
                glow: 0.6,
                maxParticles: 50
            }).startFollow(ball);

            //  The burst, for when it lands.
            const burst = world.addParticles(0, 0, 0, 'flares', {
                frame: 'white',
                emitting: false,
                lifespan: { min: 300, max: 700 },
                speed: { min: 2, max: 7 },
                gravityY: -6,
                size: { start: 0.4, end: 0.05 },
                alpha: { start: 1, end: 0 },
                tint: color,
                blendMode: 'ADD',
                glow: 0.8,
                maxParticles: 40
            });

            return { ball: ball, trail: trail, burst: burst, speed: 9 + i * 2.2, direction: (i % 2) ? -1 : 1, phase: i * 1.3, z: -28 + i * 11 };
        });

        //  The turret: a base, with a head which turns, and two barrels on the head.
        const turret = world.addContainer(-2.6, 0, 12);

        turret.add(world.addCylinder(0, 0.5, 0, 0.7, 1, 'metal', null, 10));

        this.head = world.addBox(0, 1.4, 0, 1, 0.7, 1.2, 'panel');

        turret.add(this.head);

        this.head.add(world.addCylinder(-0.25, 0, -0.9, 0.08, 1, 'metal', null, 8).setRotation(Math.PI / 2, 0, 0));
        this.head.add(world.addCylinder(0.25, 0, -0.9, 0.08, 1, 'metal', null, 8).setRotation(Math.PI / 2, 0, 0));

        this.muzzle = world.addLight(0, 0, 0, 6, 0xffe0a0, 0).startFollow(this.head, 0, 0, -1.5);

        this.decals = [];
        this.point = new Phaser.Math.Vector3();
        this.ray = { origin: new Phaser.Math.Vector3(), direction: new Phaser.Math.Vector3() };

        this.time.addEvent({ delay: 700, loop: true, callback: () => this.shoot() });

        world.camera.setPosition(0, 2.2, 22);
        world.camera.fov = 75;

        this.control = world.createFreeControl({ speed: 7, active: false });

        this.touring = true;

        this.input.keyboard.once('keydown', () =>
        {
            this.touring = false;
            this.control.active = true;
        });

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' }).setShadow(1, 1, '#000000', 2);
    }

    //  Leaves a mark where something landed, and keeps the newest 80.
    mark (x, y, z, normalX, normalY, normalZ, size)
    {
        const frame = this.random.pick([ 'scorch1', 'scorch2' ]);

        this.decals.push(this.world.addDecal(x, y, z, normalX, normalY, normalZ, size, 'decals', frame, this.random.rotation()));

        if (this.decals.length > 80)
        {
            this.decals.shift().destroy();
        }
    }

    shoot ()
    {
        //  From the end of the barrels, the way the head faces, with a little scatter.
        const random = this.random;
        const ray = this.ray;

        this.head.getWorldPoint(0, 0, -1.5, ray.origin);
        this.head.getForward(ray.direction);

        ray.direction.x += random.realInRange(-0.08, 0.08);
        ray.direction.y += random.realInRange(-0.08, 0.08);

        const hit = this.world.raycast(ray, 100, this.surfaces);

        if (hit)
        {
            this.mark(hit.x, hit.y, hit.z, hit.normalX, hit.normalY, hit.normalZ, random.realInRange(0.5, 0.9));
        }

        this.muzzle.setIntensity(4);
    }

    update (time, delta)
    {
        const seconds = Math.min(delta, 50) / 1000;
        const camera = this.world.camera;

        if (this.touring)
        {
            camera.setPosition(Math.sin(time / 5000) * 1.6, 2.2 + Math.sin(time / 3100) * 0.4, 20 + Math.sin(time / 7000) * 4);
            camera.lookAt(Math.sin(time / 4000) * 1.5, 2.4, -10);
        }

        let nearest = null;

        this.bolts.forEach(bolt =>
        {
            bolt.z += bolt.direction * bolt.speed * seconds;

            const t = time / 600 + bolt.phase;

            bolt.ball.setPosition(Math.sin(t) * 2.6, 3 + Math.cos(t * 1.4) * 1.7, bolt.z);

            if (Math.abs(bolt.z) > 29.6)
            {
                //  It met the end wall: burst, leave a scorch, and go back the other way.
                bolt.z = Phaser.Math.Clamp(bolt.z, -29.6, 29.6);

                bolt.burst.explode(30, bolt.ball.x, bolt.ball.y, bolt.z);

                this.mark(bolt.ball.x, bolt.ball.y, (bolt.z > 0) ? 30 : -30, 0, 0, (bolt.z > 0) ? -1 : 1, 1.8);

                bolt.direction *= -1;
            }

            if (!nearest || Math.abs(bolt.z - 12) < Math.abs(nearest.z - 12))
            {
                nearest = bolt;
            }
        });

        //  The head of the turret turns to face the nearest bolt.
        this.head.lookAt(nearest.ball.x, nearest.ball.y, nearest.ball.z);

        this.muzzle.setIntensity(Math.max(0, this.muzzle.intensity - delta * 0.03));

        this.label.setText([
            (this.touring) ? 'Press a key to move: W, A, S, D. Drag to look' : 'W, A, S and D to move, drag to look',
            `Meshes: ${this.world.meshes.length}  Lights: ${this.world.lights.length}  Decals: ${this.decals.length}  Draw calls: ${this.world.drawCalls}`
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    backgroundColor: '#000000',
    parent: 'phaser-example',
    render: { mipmapFilter: 'LINEAR_MIPMAP_LINEAR' },
    scene: Example
};

const game = new Phaser.Game(config);
