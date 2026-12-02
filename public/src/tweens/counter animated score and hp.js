class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/sky1.png');
        this.load.image('star', 'assets/sprites/star.png');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, 'tweens.addCounter() — Rolling Score & Dual Health Bar', {
            fontFamily: 'Arial',
            fontSize: '22px',
            color: '#ffffff'
        }).setOrigin(0.5);

        //  Rolling digital score card
        this.add.rectangle(400, 170, 480, 120, 0x0b1c30, 0.85).setStrokeStyle(3, 0x66ccff);
        this.add.text(400, 132, 'SCORE', {
            fontFamily: 'Arial',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#88ddff'
        }).setOrigin(0.5);

        this.score = 1250;
        this.scoreText = this.add.text(400, 182, '001250', {
            fontFamily: 'monospace',
            fontSize: '46px',
            fontStyle: 'bold',
            color: '#ffee55'
        }).setOrigin(0.5);

        //  Fighting-game style two-layer health bar (instant red drop + delayed white catch-up)
        this.add.text(400, 295, 'DUAL-LAYER DAMAGE BAR', {
            fontFamily: 'Arial',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.hp = 100;
        this.trailHp = 100;
        const barW = 460;

        this.add.rectangle(400, 340, barW + 8, 34, 0x0b1520).setStrokeStyle(2, 0xffffff);
        this.trailBar = this.add.rectangle(400 - barW / 2, 340, barW, 26, 0xffffff).setOrigin(0, 0.5);
        this.mainBar = this.add.rectangle(400 - barW / 2, 340, barW, 26, 0x44ee77).setOrigin(0, 0.5);

        this.makeBtn(210, 470, '+500 Score', '#1b6ca8', () => this.addScore(500));
        this.makeBtn(400, 470, 'Take 25 Hit', '#b02a37', () => this.takeDamage(25));
        this.makeBtn(590, 470, 'Reset HP', '#2b7a4b', () => this.resetHp());

        //  Run a sample score roll + damage bar drain immediately so the effect is visible
        this.addScore(1500);
        this.time.delayedCall(250, () => this.takeDamage(35));
    }

    makeBtn (x, y, label, bg, fn)
    {
        const btn = this.add.text(x, y, label, {
            fontFamily: 'Arial',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: bg,
            padding: { x: 18, y: 11 }
        }).setOrigin(0.5).setInteractive({ useHandCursor: true });

        btn.on('pointerdown', fn);
    }

    addScore (delta)
    {
        const start = this.score;
        this.score += delta;

        this.tweens.addCounter({
            from: start,
            to: this.score,
            duration: 650,
            ease: 'Cubic.easeOut',
            onUpdate: (tween) =>
            {
                const val = Math.round(tween.getValue());
                this.scoreText.setText(String(val).padStart(6, '0'));
            }
        });
    }

    takeDamage (dmg)
    {
        const prev = this.trailHp;
        this.hp = Math.max(0, this.hp - dmg);
        const ratio = this.hp / 100;

        this.mainBar.width = 460 * ratio;
        this.mainBar.fillColor = ratio > 0.5 ? 0x44ee77 : (ratio > 0.25 ? 0xffcc33 : 0xff4444);

        //  Delayed white bar smoothly drains down to match current HP
        this.tweens.addCounter({
            from: prev,
            to: this.hp,
            delay: 220,
            duration: 500,
            ease: 'Quad.easeOut',
            onUpdate: (tween) =>
            {
                this.trailHp = tween.getValue();
                this.trailBar.width = 460 * (this.trailHp / 100);
            }
        });
    }

    resetHp ()
    {
        this.hp = 100;
        this.trailHp = 100;
        this.mainBar.width = 460;
        this.trailBar.width = 460;
        this.mainBar.fillColor = 0x44ee77;
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#0e2840',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
