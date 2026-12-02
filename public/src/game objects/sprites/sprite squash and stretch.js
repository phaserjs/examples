class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky4.png');
        this.load.atlas('jellies', 'assets/atlas/jellies.png', 'assets/atlas/jellies.json');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        //  Ground strip
        this.add.rectangle(400, 530, 800, 140, 0x3a8c4a);
        this.add.rectangle(400, 464, 800, 10, 0x56b868);

        this.add.text(400, 36, 'Sprite Squash & Stretch (Bottom-Center Origin)', {
            fontFamily: 'Arial',
            fontSize: '25px',
            color: '#1b2838'
        }).setOrigin(0.5);

        //  Dust emitter triggered on landing
        this.dust = this.add.particles(0, 0, 'flares', {
            frame: 'white',
            lifespan: 360,
            speed: { min: 40, max: 130 },
            angle: { min: 195, max: 345 },
            scale: { start: 0.22, end: 0 },
            alpha: { start: 0.85, end: 0 },
            emitting: false
        });

        this.jellies = [];

        for (let i = 0; i < 4; i++)
        {
            const x = 160 + i * 160;
            const groundY = 468;

            //  Origin (0.5, 1) anchors the sprite to the ground so squash/stretch stays planted
            const jelly = this.add.sprite(x, groundY, 'jellies', `NoShadow/Jelly${i + 1}`)
                .setOrigin(0.5, 1)
                .setScale(0.42)
                .setInteractive({ useHandCursor: true });

            jelly.setData('groundY', groundY);
            jelly.setData('bouncing', false);

            jelly.on('pointerdown', () => this.bounce(jelly));
            this.jellies.push(jelly);
        }

        //  Auto-bounce one jelly every 650ms for lively motion
        this.autoIdx = 0;
        this.bounce(this.jellies[1]);
        this.time.addEvent({
            delay: 650,
            loop: true,
            callback: () =>
            {
                this.bounce(this.jellies[this.autoIdx]);
                this.autoIdx = (this.autoIdx + 1) % this.jellies.length;
            }
        });

        this.add.text(400, 545, 'Click any jelly to bounce — origin (0.5, 1) keeps its base planted during squash', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#e8ffe8'
        }).setOrigin(0.5);
    }

    bounce (jelly)
    {
        if (jelly.getData('bouncing'))
        {
            return;
        }

        jelly.setData('bouncing', true);
        const groundY = jelly.getData('groundY');

        this.tweens.chain({
            targets: jelly,
            tweens: [
                //  1. Anticipation squash
                { scaleX: 0.56, scaleY: 0.28, duration: 90, ease: 'Quad.easeOut' },
                //  2. Launch upward with vertical stretch
                { y: groundY - 170, scaleX: 0.32, scaleY: 0.56, duration: 240, ease: 'Quad.easeOut' },
                //  3. Fall back to ground
                { y: groundY, scaleX: 0.36, scaleY: 0.50, duration: 220, ease: 'Quad.easeIn' },
                //  4. Impact squash + dust burst
                {
                    scaleX: 0.60,
                    scaleY: 0.26,
                    duration: 85,
                    ease: 'Quad.easeOut',
                    onStart: () => this.dust.explode(10, jelly.x, groundY - 4)
                },
                //  5. Elastic settle back to resting scale
                {
                    scaleX: 0.42,
                    scaleY: 0.42,
                    duration: 280,
                    ease: 'Elastic.easeOut',
                    onComplete: () => jelly.setData('bouncing', false)
                }
            ]
        });
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#87ceeb',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
