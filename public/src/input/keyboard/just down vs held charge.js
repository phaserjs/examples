class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/space3.png');
        this.load.image('ship', 'assets/sprites/shmup-ship2.png');
        this.load.atlas('flares', 'assets/particles/flares.png', 'assets/particles/flares.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 32, 'Keyboard JustDown (Tap) vs Held Key (Charge Shot)', {
            fontFamily: 'Arial',
            fontSize: '22px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.ship = this.add.sprite(140, 300, 'ship').setScale(2.2);

        //  Charge meter bar beneath the ship
        this.add.rectangle(140, 368, 124, 16, 0x111a2b).setStrokeStyle(2, 0x55aaff);
        this.chargeFill = this.add.rectangle(80, 368, 0, 12, 0x44eeff).setOrigin(0, 0.5);

        this.spaceKey = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
        this.shots = [];
        this.charge = 0;

        this.status = this.add.text(400, 540, 'Tap SPACE (or click) for rapid shot  |  Hold SPACE (or pointer) to charge mega blast!', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#ffee88'
        }).setOrigin(0.5);

        //  Also allow pointer hold/release so mouse users can test effortlessly
        this.pointerHeld = false;
        this.input.on('pointerdown', () =>
        {
            this.pointerHeld = true;
            this.fireShot(false);
        });
        this.input.on('pointerup', () =>
        {
            this.pointerHeld = false;
            if (this.charge >= 0.45)
            {
                this.fireShot(true);
            }
            this.charge = 0;
        });

        //  Fire one sample rapid + charged shot right away for visual clarity
        this.fireShot(false);
        this.time.delayedCall(250, () => this.fireShot(true));
    }

    fireShot (charged)
    {
        const bolt = this.add.image(this.ship.x + 42, this.ship.y, 'flares', charged ? 'yellow' : 'blue')
            .setScale(charged ? 1.15 : 0.48)
            .setBlendMode(Phaser.BlendModes.ADD);

        this.shots.push({ sprite: bolt, speed: charged ? 540 : 420 });
    }

    update (time, delta)
    {
        const dt = delta / 1000;

        //  JustDown fires EXACTLY once on the first frame SPACE is pressed
        if (Phaser.Input.Keyboard.JustDown(this.spaceKey))
        {
            this.fireShot(false);
        }

        //  Held state charges power meter over 1 second
        if (this.spaceKey.isDown || this.pointerHeld)
        {
            this.charge = Math.min(1, this.charge + dt);
        }

        //  JustUp fires the mega blast when released after charging
        if (Phaser.Input.Keyboard.JustUp(this.spaceKey))
        {
            if (this.charge >= 0.45)
            {
                this.fireShot(true);
            }
            this.charge = 0;
        }

        this.chargeFill.width = 120 * this.charge;
        this.chargeFill.fillColor = this.charge >= 0.85 ? 0xffee44 : 0x44eeff;

        for (let i = this.shots.length - 1; i >= 0; i--)
        {
            const s = this.shots[i];
            s.sprite.x += s.speed * dt;
            if (s.sprite.x > 840)
            {
                s.sprite.destroy();
                this.shots.splice(i, 1);
            }
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#060a14',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
