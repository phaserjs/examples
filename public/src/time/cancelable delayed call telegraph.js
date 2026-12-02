class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/cavern1.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 32, 'Cancelable delayedCall() — Interrupt Enemy Attack Telegraph', {
            fontFamily: 'Arial',
            fontSize: '21px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.enemy = this.add.sprite(400, 315, 'monsters', 'troll')
            .setScale(0.95)
            .setInteractive({ useHandCursor: true });

        //  Expanding red danger telegraph ring
        this.telegraphRing = this.add.circle(400, 315, 130, 0xff2233, 0.14).setStrokeStyle(4, 0xff4455);
        this.telegraphArc = this.add.arc(400, 315, 130, -90, -90, false, 0xff3344, 0.3);

        this.interrupts = 0;
        this.hitsTaken = 0;

        this.status = this.add.text(400, 495, 'CLICK THE TROLL BEFORE THE TELEGRAPH COMPLETES!', {
            fontFamily: 'Arial',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffdd66'
        }).setOrigin(0.5);

        this.stats = this.add.text(400, 540, 'Interrupted: 0   |   Hits Taken: 0', {
            fontFamily: 'monospace',
            fontSize: '16px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.enemy.on('pointerdown', () =>
        {
            if (this.attackTimer)
            {
                //  Cancel the pending delayedCall before it fires!
                this.attackTimer.remove(false);
                this.attackTimer = null;

                this.interrupts++;
                this.enemy.setTint(0x66eeff);
                this.status.setText('INTERRUPTED! delayedCall canceled cleanly.');
                this.refreshStats();

                this.time.delayedCall(650, () =>
                {
                    this.enemy.clearTint();
                    this.startTelegraph();
                });
            }
        });

        this.startTelegraph();
    }

    startTelegraph ()
    {
        this.telegraphRing.setVisible(true);
        this.telegraphArc.setVisible(true);
        this.status.setText('Enemy charging attack... Click Troll to interrupt!');

        this.attackTimer = this.time.delayedCall(2200, () =>
        {
            this.attackTimer = null;
            this.hitsTaken++;
            this.cameras.main.shake(220, 0.018);
            this.cameras.main.flash(200, 255, 60, 40);
            this.status.setText('SMASH! Telegraph completed — restarting...');
            this.refreshStats();

            this.time.delayedCall(800, () => this.startTelegraph());
        });
    }

    refreshStats ()
    {
        this.stats.setText(`Interrupted: ${this.interrupts}   |   Hits Taken: ${this.hitsTaken}`);
    }

    update ()
    {
        if (this.attackTimer)
        {
            const p = this.attackTimer.getProgress();
            this.telegraphArc.endAngle = -90 + p * 360;
        }
        else
        {
            this.telegraphArc.endAngle = -90;
        }
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a0c08',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
