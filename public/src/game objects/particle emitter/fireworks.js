//  Three Particle Emitters burst into fireworks over a starfield, each on its own timer and in a random color.
//  The bursts are drawn into a Render Texture every frame, which is faded a little towards black first, so each one leaves a trail.
//  Example by @samme, updated for Phaser 4.

class Example extends Phaser.Scene
{
    emitters = [];
    trails;
    tints;

    init ()
    {
        const stars = this.textures.createCanvas('stars', 800, 600);
        const ctx = stars.getContext();

        ctx.fillStyle = 'black';
        ctx.fillRect(0, 0, 800, 600);
        ctx.fillStyle = 'white';

        for (let i = 0; i < 800; i++)
        {
            ctx.globalAlpha = Phaser.Math.FloatBetween(0, 1);
            ctx.fillRect(Phaser.Math.Between(0, 799), Phaser.Math.Between(0, 599), 1, 1);
        }

        stars.refresh();

        this.tints = Phaser.Display.Color.HSVColorWheel().map(color => color.color);
    }

    create ()
    {
        this.add.image(0, 0, 'stars').setOrigin(0, 0);

        this.trails = this.add.renderTexture(0, 0, 800, 600).setOrigin(0, 0).setBlendMode('ADD');

        const config = {
            alpha: { start: 1, end: 0, ease: 'Quad.easeOut' },
            angle: { start: 0, end: 360, steps: 100 },
            blendMode: 'SCREEN',
            emitting: false,
            frequency: -1,
            gravityY: 100,
            lifespan: 3000,
            quantity: 500,
            reserve: 500,
            rotate: 45,
            speed: { min: 100, max: 200 }
        };

        //  Each emitter bursts on a timer of its own, starting at a random point in it

        [ 3000, 4000, 5000 ].forEach(delay =>
        {
            //  The emitters aren't added to the Scene, as they're only drawn into the Render Texture
            const emitter = this.make.particles({ key: '__WHITE', config }, false);

            this.emitters.push(emitter);

            this.time.addEvent({
                delay,
                startAt: Phaser.Math.Between(0, delay),
                repeat: -1,
                callback: () => this.launch(emitter)
            });
        });
    }

    update (time, delta)
    {
        //  Fade what was drawn before towards black, by the same amount each second at any frame rate, then draw the bursts on top
        this.trails.fill(0x000000, 0.01 * delta).draw(this.emitters).render();
    }

    launch (emitter)
    {
        emitter.particleX = Phaser.Math.Between(0, 800);
        emitter.particleY = Phaser.Math.Between(0, 300);

        emitter.setParticleTint(Phaser.Utils.Array.GetRandom(this.tints));

        emitter.explode();
    }
}

const config = {
    type: Phaser.WEBGL,
    width: 800,
    height: 600,
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
