//  How many meshes can a World3D draw? Meshes which share a shape and a
//  texture are drawn in one draw call, however many there are, and a mesh
//  which doesn't change costs nothing to draw again.
//
//  This starts with 5,000 boxes, each with its own frame of the atlas, size
//  and tint. Press the up arrow key to add 5,000 more, up to 50,000.
//
//  Press SPACE to spin every box, which is the worst case: each one is
//  written to the GPU again, every frame.

class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.atlas('retro', 'assets/atlas/retro-textures.png', 'assets/atlas/retro-textures.json');
    }

    create ()
    {
        const world = this.add.world3D(400, 300, 800, 600);

        world.setBackgroundColor(0x101820);
        world.setAmbientColor(0x606878);
        world.setDirectionalLight(-0.5, -1, -0.3, 0xffffff, 0.8);
        world.setFog(0x101820, 40, 160);

        this.world = world;
        this.frames = this.textures.get('retro').getFrameNames();
        this.random = new Phaser.Math.RandomDataGenerator([ 'boxes' ]);
        this.boxes = [];
        this.spin = false;

        this.addBoxes(5000);

        this.input.keyboard.on('keydown-UP', () =>
        {
            if (this.boxes.length < 50000)
            {
                this.addBoxes(5000);
            }
        });

        this.input.keyboard.on('keydown-SPACE', () =>
        {
            this.spin = !this.spin;
        });

        //  Time the whole of the render step, which includes the upload of the boxes which changed.
        this.renderTime = 0;

        let start = 0;

        this.game.events.on('prerender', () =>
        {
            start = performance.now();
        });

        this.game.events.on('postrender', () =>
        {
            this.renderTime += (performance.now() - start - this.renderTime) * 0.1;
        });

        this.updateTime = 0;

        this.label = this.add.text(10, 10, '', { font: '16px Courier', fill: '#ffffff', backgroundColor: '#000000a0' });
    }

    addBoxes (count)
    {
        const random = this.random;

        for (let i = 0; i < count; i++)
        {
            const n = this.boxes.length;

            //  A spiral, which grows as boxes are added.
            const radius = 4 + Math.sqrt(n) * 0.75;
            const angle = n * 2.39996;

            const box = this.world.addBox(
                Math.cos(angle) * radius,
                random.realInRange(0, 12),
                Math.sin(angle) * radius,
                random.realInRange(0.6, 1.6),
                random.realInRange(0.6, 1.6),
                random.realInRange(0.6, 1.6),
                'retro',
                random.pick(this.frames)
            );

            box.setRotation(random.rotation(), random.rotation(), 0);

            this.boxes.push(box);
        }
    }

    update (time)
    {
        const t = time / 1000;
        const world = this.world;

        const start = performance.now();

        if (this.spin)
        {
            const boxes = this.boxes;

            for (let i = 0; i < boxes.length; i++)
            {
                boxes[i].rotationY = t + i;
            }
        }

        this.updateTime += (performance.now() - start - this.updateTime) * 0.1;

        const distance = 20 + Math.sqrt(this.boxes.length) * 0.6;

        world.camera.setPosition(Math.cos(t * 0.1) * distance, 14, Math.sin(t * 0.1) * distance).lookAt(0, 5, 0);

        this.label.setText([
            `Boxes: ${this.boxes.length} (up arrow adds 5,000)`,
            `Spinning: ${(this.spin) ? 'all of them' : 'none'} (SPACE)`,
            `Draw calls: ${world.drawCalls}`,
            `Setting the rotations: ${this.updateTime.toFixed(2)} ms`,
            `Render step, on the CPU: ${this.renderTime.toFixed(2)} ms`,
            `Frames per second: ${this.game.loop.actualFps.toFixed(0)}`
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
