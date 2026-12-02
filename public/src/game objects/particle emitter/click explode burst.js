class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 32, 'Particle Emitter One-Shot Explode Bursts', {
            fontFamily: 'Arial',
            fontSize: '25px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  emitting: false creates a dormant emitter ready for on-demand explode() bursts
        this.burstEmitter = this.add.particles(0, 0, 'flares', {
            frame: [ 'red', 'yellow', 'blue', 'green', 'white' ],
            lifespan: { min: 550, max: 1100 },
            speed: { min: 110, max: 320 },
            scale: { start: 0.65, end: 0 },
            gravityY: 220,
            blendMode: 'ADD',
            emitting: false
        });

        this.input.on('pointerdown', (pointer) =>
        {
            this.burstEmitter.explode(36, pointer.x, pointer.y);
        });

        //  Trigger festive auto-bursts so fireworks are immediately active
        this.burstEmitter.explode(36, 260, 260);
        this.burstEmitter.explode(36, 540, 240);

        this.time.addEvent({
            delay: 750,
            loop: true,
            callback: () =>
            {
                const rx = Phaser.Math.Between(140, 660);
                const ry = Phaser.Math.Between(140, 380);
                this.burstEmitter.explode(32, rx, ry);
            }
        });

        this.add.text(400, 560, 'Click anywhere to trigger emitter.explode(36, x, y)', {
            fontFamily: 'Arial',
            fontSize: '16px',
            color: '#aaddff'
        }).setOrigin(0.5);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#050814',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
