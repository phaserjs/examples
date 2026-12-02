class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
        this.load.atlas('jellies', 'assets/atlas/jellies.png', 'assets/atlas/jellies.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 32, 'Group Query Methods (getFirstAlive, getMatching, countActive)', {
            fontFamily: 'Arial',
            fontSize: '21px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.jellies = this.add.group();

        for (let i = 0; i < 12; i++)
        {
            const col = i % 4;
            const row = Math.floor(i / 4);
            const x = 190 + col * 140;
            const y = 165 + row * 125;

            const jelly = this.add.sprite(x, y, 'jellies', `WithShadow/Jelly${(i % 5) + 1}`)
                .setScale(0.32)
                .setInteractive({ useHandCursor: true });

            jelly.setData('team', i % 2 === 0 ? 'alpha' : 'beta');

            jelly.on('pointerdown', () =>
            {
                //  Toggle active/visible state to see query counts update live
                this.jellies.killAndHide(jelly);
                this.refreshHud();
            });

            this.jellies.add(jelly);
        }

        //  Highlight indicator ring
        this.ring = this.add.circle(0, 0, 52).setStrokeStyle(4, 0xffee44).setVisible(false);

        this.hud = this.add.text(400, 495, '', {
            fontFamily: 'monospace',
            fontSize: '15px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const actions = [
            { x: 170, label: 'Find getFirstAlive()', fn: () => this.highlightFirstAlive() },
            { x: 405, label: 'Revive getFirstDead()', fn: () => this.reviveFirstDead() },
            { x: 640, label: 'Highlight Even Row', fn: () => this.highlightMatching() }
        ];

        for (const a of actions)
        {
            const btn = this.add.text(a.x, 548, a.label, {
                fontFamily: 'Arial',
                fontSize: '15px',
                color: '#ffffff',
                backgroundColor: '#1b4965',
                padding: { x: 12, y: 8 }
            }).setOrigin(0.5).setInteractive({ useHandCursor: true });

            btn.on('pointerdown', a.fn);
        }

        this.highlightFirstAlive();
        this.refreshHud();
    }

    highlightFirstAlive ()
    {
        const alive = this.jellies.getFirstAlive();
        if (alive)
        {
            this.ring.setPosition(alive.x, alive.y).setVisible(true);
        }
        else
        {
            this.ring.setVisible(false);
        }
    }

    reviveFirstDead ()
    {
        const dead = this.jellies.getFirstDead();
        if (dead)
        {
            dead.setActive(true).setVisible(true);
            this.ring.setPosition(dead.x, dead.y).setVisible(true);
            this.refreshHud();
        }
    }

    highlightMatching ()
    {
        const matches = this.jellies.getMatching('visible', true);
        for (const item of matches)
        {
            this.tweens.add({
                targets: item,
                scale: { from: 0.4, to: 0.32 },
                duration: 240,
                ease: 'Back.easeOut'
            });
        }
    }

    refreshHud ()
    {
        this.hud.setText(
            `Click any jelly to killAndHide()  |  Alive: ${this.jellies.countActive(true)}  |  Dead: ${this.jellies.countActive(false)}`
        );
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e2c44',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
