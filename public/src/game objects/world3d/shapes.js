//  A World3D is a Game Object which draws a small 3D world. This shows the
//  shapes it can add: a plane, a box, a sphere, a cylinder, a cone, a quad
//  and a billboard, lit by a directional light and one point light.
//
//  The world is drawn at the size it is given. This one is given twice the
//  size of the game, and scaled down to half, which smooths its edges.
//  The mipmapFilter in the game config stops the floor shimmering in the distance.
//
//  Drag to look around, and turn the mouse wheel to zoom.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.setPath('assets/textures/retro-256/');

        this.load.image('floor', 'castle-flagstone.png');
        this.load.image('crate', 'tech-crate.png');
        this.load.image('marble', 'office-marble.png');
        this.load.image('wood', 'castle-wood.png');
        this.load.image('rust', 'industrial-rust.png');
        this.load.image('door', 'castle-door.png');

        this.load.setPath('assets/sprites/');

        this.load.image('gem', 'bombstar.png');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 1600, 1200).setScale(0.5);

        world.setBackgroundColor(0x1d2b53);
        world.setAmbientColor(0x606070);
        world.setDirectionalLight(-0.5, -1, -0.3, 0xffffff, 0.9);

        this.lamp = world.addLight(0, 1.5, 0, 6, 0xffaa44, 1.5);

        world.addPlane(0, 0, 0, 16, 16, 'floor').setTextureRepeat(8);

        this.shapes = [
            world.addBox(-3, 0.5, 0, 1, 1, 1, 'crate'),
            world.addSphere(-1.5, 0.5, 0, 0.5, 'marble'),
            world.addCylinder(0, 0.5, 0, 0.5, 1, 'wood'),
            world.addCone(1.5, 0.5, 0, 0.5, 1, 'rust'),
            world.addQuad(3, 0.5, 0, 1, 1, 'door').setDoubleSided()
        ];

        world.addBillboard(0, 0, -2, 'gem').setSize(1, 1);

        world.camera.setPosition(0, 2.5, 6);

        world.createOrbitControl({ target: { x: 0, y: 0.5, z: 0 }, minPitch: 0.05, maxDistance: 14, lerp: 0.15 });

        this.world = world;

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' });
    }

    update (time)
    {
        const t = time / 1000;

        this.shapes.forEach((shape, i) =>
        {
            shape.rotationY = t + i;
        });

        this.lamp.setPosition(Math.cos(t) * 3, 1.5, Math.sin(t) * 3);

        this.label.setText(`Meshes: ${this.world.meshes.length}\nDraw calls: ${this.world.drawCalls}`);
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
