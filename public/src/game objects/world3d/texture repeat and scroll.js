//  A mesh of a World3D shows one frame of a texture, which can come from an
//  atlas. setTextureRepeat repeats the frame across the mesh, and
//  setTextureScroll moves it, which is how the water, the lava fall and the
//  conveyor belt here move. The slime changes frame, as an animation would.
//
//  Every texture here is a frame of one atlas, so the whole world is drawn
//  in a draw call for each shape.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('retro', 'assets/atlas/retro-textures.png', 'assets/atlas/retro-textures.json');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 800, 600);

        world.setBackgroundColor(0x10141c);
        world.setAmbientColor(0x707480);
        world.setDirectionalLight(-0.3, -1, -0.5, 0xffffff, 0.6);

        //  The floor shows its frame 12 times across and 12 down.
        world.addPlane(0, 0, 0, 12, 12, 'retro', 'tech-floor').setTextureRepeat(12);

        //  A pool of slime, sunk into a rim of boxes.
        this.slime = world.addPlane(-3, 0.3, 2, 3, 3, 'retro', 'tech-slime-0').setTextureRepeat(3);

        world.addBox(-3, 0.2, 0.4, 3.4, 0.4, 0.2, 'retro', 'tech-metal').setTextureRepeat(8, 1);
        world.addBox(-3, 0.2, 3.6, 3.4, 0.4, 0.2, 'retro', 'tech-metal').setTextureRepeat(8, 1);
        world.addBox(-4.6, 0.2, 2, 0.2, 0.4, 3, 'retro', 'tech-metal').setTextureRepeat(8, 1);
        world.addBox(-1.4, 0.2, 2, 0.2, 0.4, 3, 'retro', 'tech-metal').setTextureRepeat(8, 1);

        //  A fall of lava down a wall, which isn't lit, so it glows.
        world.addBox(3, 1.5, -3, 4, 3, 0.5, 'retro', 'industrial-rock').setTextureRepeat(4, 3);

        this.lava = world.addQuad(3, 1.5, -2.74, 2, 3, 'retro', 'neon-core-0').setTextureRepeat(2, 3).setLighting(false);

        world.addLight(3, 1, -1.5, 5, 0xff6020, 1.5);

        //  A conveyor belt, with crates on it.
        this.belt = world.addBox(2.5, 0.25, 2.5, 5, 0.5, 1.2, 'retro', 'tech-hazard').setTextureRepeat(5, 1);

        this.crates = [];

        for (let i = 0; i < 4; i++)
        {
            this.crates.push(world.addBox(0, 0.85, 2.5, 0.7, 0.7, 0.7, 'retro', 'tech-crate'));
        }

        //  Pipes, with the frame wrapped twice around each and repeated along it.
        for (let i = 0; i < 3; i++)
        {
            world.addCylinder(-3, 2 + i * 0.5, -3, 0.2, 5, 'retro', 'industrial-rust', 10).setRotation(0, 0, Math.PI / 2).setTextureRepeat(2, 5);
        }

        world.camera.setPosition(0, 4.5, 8.5).lookAt(0, 0.8, 0);

        this.world = world;

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff' });
    }

    update (time, delta)
    {
        const t = time / 1000;
        const speed = 0.8;

        //  The slime has 8 frames in the atlas.
        this.slime.setFrame('tech-slime-' + (Math.floor(t * 8) % 8));
        this.slime.textureScrollX = t * 0.05;

        //  Scroll the lava down, and change its frame too.
        this.lava.setFrame('neon-core-' + (Math.floor(t * 8) % 8));
        this.lava.textureScrollY = -t * 0.7;

        //  The belt is 5 units long, and shows its frame 5 times, so scrolling
        //  it by 1 moves it 1 unit: the same speed as the crates.
        this.belt.textureScrollX = -t * speed;

        this.crates.forEach((crate, i) =>
        {
            crate.x = 0.35 + ((t * speed + i * 1.1) % 4.3);
        });

        this.label.setText([
            `Meshes: ${this.world.meshes.length}`,
            `Draw calls: ${this.world.drawCalls}`
        ]);
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    pixelArt: true,
    scene: Example
};

const game = new Phaser.Game(config);
