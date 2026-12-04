//  Particles in a World3D. World3D.addParticles makes an emitter, which
//  throws out small flat sprites which face the camera.
//
//  The particles are moved by the GPU. Each is written once, when it is born,
//  and costs no script time after that, and each emitter is one draw call.
//
//  Here are a fire with smoke, a fountain of sparks which gravity pulls down,
//  a portal, and snow over the whole scene. Click the ground for an explosion.
//
//  Drag to look around, and turn the mouse wheel to zoom.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
        this.load.image('smoke', 'assets/particles/smoke-puff.png');
        this.load.image('snow', 'assets/particles/snowflake.png');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', 'castle-flagstone.png');
        this.load.image('stone', 'castle-stone.png');
        this.load.image('wood', 'castle-wood.png');
        this.load.image('metal', 'tech-metal.png');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setBackgroundColor(0x0b1020);
        world.setAmbientColor(0x39405a);
        world.setDirectionalLight(-0.4, -1, -0.3, 0x8090c0, 0.5);
        world.setFog(0x0b1020, 14, 40);

        this.ground = world.addPlane(0, 0, 0, 40, 40, 'floor').setTextureRepeat(10);

        //  A fire, in a ring of stones, with a light which flickers.

        for (let i = 0; i < 8; i++)
        {
            const angle = i / 8 * Math.PI * 2;

            world.addSphere(-4 + Math.cos(angle) * 0.7, 0.1, Math.sin(angle) * 0.7, 0.28, 'stone', null, 8);
        }

        world.addBox(-4, 0.12, 0, 0.9, 0.16, 0.16, 'wood').setRotation(0, 0.5, 0.2);
        world.addBox(-4, 0.12, 0, 0.9, 0.16, 0.16, 'wood').setRotation(0, -0.9, -0.2);

        this.fireLight = world.addLight(-4, 0.8, 0, 7, 0xff8830, 2);

        world.addParticles(-4, 0.2, 0, 'flares', {
            frame: [ 'yellow', 'red' ],
            lifespan: { min: 500, max: 900 },
            speed: { min: 0.8, max: 1.8 },
            spread: 14,
            zone: { x: 0.5, y: 0, z: 0.5 },
            size: { start: 0.7, end: 0.1 },
            alpha: { start: 0.9, end: 0 },
            tint: { start: 0xffffff, end: 0xff4400 },
            frequency: 20,
            quantity: 2,
            blendMode: 'ADD'
        });

        world.addParticles(-4, 1, 0, 'smoke', {
            lifespan: { min: 2500, max: 4000 },
            speed: { min: 0.5, max: 1 },
            spread: 12,
            gravityX: 0.15,
            size: { start: 0.4, end: 2.4 },
            alpha: { start: 0.35, end: 0 },
            tint: 0x9098a8,
            rotation: { min: 0, max: 6.28 },
            spin: { min: -0.6, max: 0.6 },
            frequency: 120
        });

        //  A fountain of sparks. Gravity pulls them back down.

        world.addCylinder(0, 0.3, 0, 0.5, 0.6, 'metal').setTextureRepeat(3, 1);

        this.fountain = world.addParticles(0, 0.6, 0, 'flares', {
            frame: 'white',
            lifespan: { min: 1200, max: 1800 },
            speed: { min: 5, max: 6.5 },
            spread: 9,
            gravityY: -7,
            size: { start: 0.22, end: 0.05 },
            scale: { min: 0.5, max: 1.5 },
            alpha: { start: 1, end: 0.2 },
            tint: { start: 0x80c8ff, end: 0x2050ff },
            frequency: 8,
            quantity: 3,
            maxParticles: 1000,
            blendMode: 'ADD'
        });

        world.addLight(0, 2.5, 0, 6, 0x4080ff, 1.4);

        //  A portal: a ring of particles which hardly move, born all around a flat box.

        world.addBox(4, 1.5, 0.25, 2.6, 3, 0.3, 'stone').setTextureRepeat(2, 2);

        world.addParticles(4, 1.5, 0.45, 'flares', {
            frame: [ 'green', 'blue' ],
            lifespan: { min: 600, max: 1400 },
            speed: { min: 0.1, max: 0.5 },
            direction: { x: 0, y: 0, z: 1 },
            spread: 60,
            zone: { x: 1.6, y: 2.2, z: 0 },
            size: { start: 0.05, end: 0.5 },
            alpha: { start: 0.8, end: 0 },
            frequency: 10,
            quantity: 2,
            maxParticles: 400,
            blendMode: 'ADD'
        });

        world.addLight(4, 1.5, 1.5, 5, 0x30ff90, 1.2);

        //  Snow, born in a wide flat box high above, falling at a steady speed.

        world.addParticles(0, 9, 0, 'snow', {
            lifespan: 9000,
            speed: { min: 0.9, max: 1.3 },
            direction: { x: 0.15, y: -1, z: 0 },
            spread: 6,
            zone: { x: 30, y: 0, z: 30 },
            size: 0.12,
            scale: { min: 0.5, max: 1.5 },
            alpha: { start: 0.9, end: 0.9 },
            spin: { min: -1, max: 1 },
            frequency: 10,
            quantity: 2,
            maxParticles: 2000
        });

        //  An explosion, which only emits when asked to. One emitter does every explosion.

        this.explosion = world.addParticles(0, 0, 0, 'flares', {
            frame: [ 'yellow', 'red', 'white' ],
            emitting: false,
            lifespan: { min: 400, max: 1100 },
            speed: { min: 1, max: 8 },
            direction: { x: 0, y: 1, z: 0 },
            spread: 80,
            gravityY: -6,
            size: { start: 0.5, end: 0 },
            scale: { min: 0.4, max: 1.6 },
            maxParticles: 1200,
            blendMode: 'ADD'
        });

        this.input.on('pointerup', pointer =>
        {
            //  A click, not the end of a drag.
            if (pointer.getDistance() > 8)
            {
                return;
            }

            const hit = world.hitTestPointer(pointer, null, [ this.ground ]);

            if (hit)
            {
                this.explosion.explode(150, hit.x, hit.y + 0.2, hit.z);
            }
        });

        world.camera.setPosition(0, 3.5, 11);

        world.createOrbitControl({ target: { x: 0, y: 1.5, z: 0 }, minPitch: 0.03, maxDistance: 25, lerp: 0.15 });

        this.world = world;

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' });
    }

    update (time)
    {
        const world = this.world;

        this.fireLight.intensity = 1.8 + Math.sin(time / 60) * 0.25 + Math.sin(time / 23) * 0.15;

        //  The fountain leans around in a circle.
        this.fountain.direction.set(Math.cos(time / 900) * 0.12, 1, Math.sin(time / 900) * 0.12);

        const particles = world.emitters.reduce((total, emitter) => total + emitter.count, 0);

        this.label.setText([
            'Click the ground for an explosion',
            `Emitters: ${world.emitters.length}`,
            `Particles in their buffers: ${particles}`,
            `Draw calls: ${world.drawCalls}`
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
