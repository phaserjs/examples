//  A decal is a mark on a surface: a scorch, a splash, a bullet hole, a sign.
//
//  World3D.addDecal makes one, from the position of the mark and the
//  direction the surface faces there. World3D.raycast, and hitTestPointer,
//  give both: the position the ray met a mesh at, and the normal of the face
//  it met. So a shot which leaves a mark is two calls.
//
//  A decal is drawn on top of the surface it lies on, with no flicker where
//  the two meet, and is lit as the surface is. Decals which share a texture
//  are one draw call, however many there are, and they need no sorting.
//
//  To mark a mesh which moves, make the decal a child of it. The crate in
//  the middle turns, and keeps its marks: the position and the normal are
//  taken into its space, with Mesh3D.getLocalPoint.
//
//  Decals aren't removed for you. This keeps the newest 300, and destroys
//  the oldest as each new one is made.
//
//  Click to shoot. 1, 2 and 3 choose scorches, splashes or holes.
//  It shoots by itself until you click. Drag to turn the camera.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('decals', 'assets/atlas/decals.png', 'assets/atlas/decals.json');

        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', [ 'industrial-concrete.png', 'industrial-concrete-n.png' ]);
        this.load.image('wall', [ 'industrial-wall.png', 'industrial-wall-n.png' ]);
        this.load.image('crate', [ 'tech-crate.png', 'tech-crate-n.png' ]);
        this.load.image('support', 'tech-support.png');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setAmbientColor(0x50505c);
        world.setDirectionalLight(-0.3, -1, -0.5, 0xfff0e0, 0.5);
        world.setBackgroundColor(0x000000);
        world.setFog(0x000000, 30, 80);

        //  The surfaces a shot can mark.
        this.targets = [
            world.addPlane(0, 0, 0, 24, 20, 'floor').setTextureRepeat(6, 5),
            world.addBox(0, 4, -10.25, 24, 8, 0.5, 'wall').setTextureRepeat(6, 2),
            world.addBox(-12.25, 4, 0, 0.5, 8, 20, 'wall').setTextureRepeat(5, 2),
            world.addBox(12.25, 4, 0, 0.5, 8, 20, 'wall').setTextureRepeat(5, 2),
            world.addBox(-6, 1, -5, 2, 2, 2, 'crate').setRotation(0, 0.4, 0),
            world.addBox(-6.3, 2.75, -5.1, 1.5, 1.5, 1.5, 'crate').setRotation(0, -0.3, 0),
            world.addBox(7, 4, -6, 1.2, 8, 1.2, 'support').setTextureRepeat(1, 6)
        ];

        //  The crate which turns.
        this.crate = world.addBox(1, 1.8, -2, 2.6, 2.6, 2.6, 'crate');

        this.targets.push(this.crate);

        world.addBox(1, 0.25, -2, 1, 0.5, 1, 'support');

        world.addLight(-4, 5, 2, 18, 0xffd0a0, 1.6);
        world.addLight(7, 3, -2, 14, 0x80a0ff, 1.4);

        //  The flash of a shot.
        this.flash = world.addLight(0, 0, 0, 7, 0xffc060, 0);

        world.camera.setPosition(0, 5, 13);

        world.createOrbitControl({ target: { x: 0, y: 3, z: -3 }, minPitch: 0, minDistance: 4, maxDistance: 22, lerp: 0.12 });

        this.input.mouse.disableContextMenu();

        this.kinds = [
            { name: 'scorches', frames: [ 'scorch1', 'scorch2' ], size: 1.6 },
            { name: 'splashes', frames: [ 'blood1', 'blood2', 'blood3' ], size: 1.8 },
            { name: 'holes', frames: [ 'hole', 'crack' ], size: 0.7 }
        ];

        this.kind = 0;
        this.decals = [];
        this.clicked = false;
        this.local = new Phaser.Math.Vector3();
        this.tip = new Phaser.Math.Vector3();
        this.ray = { origin: new Phaser.Math.Vector3(), direction: new Phaser.Math.Vector3() };
        this.random = new Phaser.Math.RandomDataGenerator([ 'decals' ]);

        [ 'ONE', 'TWO', 'THREE' ].forEach((key, i) =>
        {
            this.input.keyboard.on('keydown-' + key, () => { this.kind = i; });
        });

        this.input.on('pointerdown', pointer =>
        {
            if (pointer.leftButtonDown())
            {
                this.clicked = true;

                //  The nearest of the targets under the pointer, where, and the way the face there points.
                this.mark(world.hitTestPointer(pointer, null, this.targets), this.kind);
            }
        });

        //  Until the first click, a shot every 120 ms, at random.
        this.time.addEvent({ delay: 120, loop: true, callback: () =>
        {
            if (!this.clicked)
            {
                const random = this.random;

                this.ray.origin.set(0, 4, 10);
                this.ray.direction.set(random.realInRange(-1.1, 1.1), random.realInRange(-0.55, 0.3), -1);

                this.mark(world.raycast(this.ray, 100, this.targets), random.between(0, 2));
            }
        } });

        this.world = world;

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' }).setShadow(1, 1, '#000000', 2);
    }

    mark (hit, kind)
    {
        if (!hit)
        {
            return;
        }

        const world = this.world;
        const random = this.random;
        const entry = this.kinds[kind];
        const size = entry.size * random.realInRange(0.7, 1.3);

        let decal;

        if (hit.mesh === this.crate)
        {
            //  Into the space of the crate: the position, and a point one unit along the normal, give both.
            const local = hit.mesh.getLocalPoint(hit.x, hit.y, hit.z, this.local);
            const tip = hit.mesh.getLocalPoint(hit.x + hit.normalX, hit.y + hit.normalY, hit.z + hit.normalZ, this.tip);

            decal = world.addDecal(local.x, local.y, local.z, tip.x - local.x, tip.y - local.y, tip.z - local.z, size, 'decals', random.pick(entry.frames), random.rotation());

            hit.mesh.add(decal);
        }
        else
        {
            decal = world.addDecal(hit.x, hit.y, hit.z, hit.normalX, hit.normalY, hit.normalZ, size, 'decals', random.pick(entry.frames), random.rotation());
        }

        this.decals.push(decal);

        //  Keep the newest 300.
        if (this.decals.length > 300)
        {
            this.decals.shift().destroy();
        }

        //  A flash, just off the surface, which the update fades.
        this.flash.setPosition(hit.x + hit.normalX * 0.4, hit.y + hit.normalY * 0.4, hit.z + hit.normalZ * 0.4).setIntensity(3);
    }

    update (time, delta)
    {
        this.crate.rotationY += delta * 0.0006;

        this.flash.setIntensity(Math.max(0, this.flash.intensity - delta * 0.02));

        this.label.setText([
            'Click to shoot, drag to turn',
            `Marks (1, 2, 3): ${this.kinds[this.kind].name}`,
            `Decals: ${this.decals.length}`,
            `Draw calls: ${this.world.drawCalls}`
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
