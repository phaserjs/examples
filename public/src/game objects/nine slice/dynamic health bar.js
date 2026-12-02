class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/cavern1.png');
        this.load.atlas('ui', 'assets/ui/nine-slice.png', 'assets/ui/nine-slice.json');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, 'NineSlice Dynamic Boss Health Bar', {
            fontFamily: 'Arial',
            fontSize: '25px',
            color: '#ffffff'
        }).setOrigin(0.5);

        this.boss = this.add.sprite(400, 290, 'monsters', 'magmagolem').setScale(0.95);

        this.maxWidth = 460;
        this.hp = 72;
        this.maxHp = 100;

        //  Background track (3-slice)
        this.add.nineslice(400, 120, 'ui', 'enemy_hp_bar', this.maxWidth + 16, 36, 12, 12, 0, 0);

        //  Fill bar anchored on the left so shrinking width drains cleanly from right to left
        this.hpFill = this.add.nineslice(
            400 - this.maxWidth / 2,
            120,
            'ui',
            'enemy_hp_fill',
            this.maxWidth * (this.hp / this.maxHp),
            24,
            10,
            10,
            0,
            0
        ).setOrigin(0, 0.5);

        this.hpText = this.add.text(400, 120, 'MAGMA GOLEM  —  72 / 100 HP', {
            fontFamily: 'Arial',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#ffffff',
            stroke: '#000000',
            strokeThickness: 3
        }).setOrigin(0.5);

        this.makeButton(250, 515, '-15 Damage', 0xff6655, () => this.changeHp(-15));
        this.makeButton(550, 515, '+20 Heal', 0x55dd77, () => this.changeHp(20));

        this.updateBarColor();
    }

    makeButton (x, y, label, tint, callback)
    {
        const btn = this.add.nineslice(x, y, 'ui', 'blue_button00', 200, 52, 20, 20, 0, 0)
            .setTint(tint)
            .setInteractive({ useHandCursor: true });

        this.add.text(x, y - 2, label, {
            fontFamily: 'Arial',
            fontSize: '18px',
            fontStyle: 'bold',
            color: '#ffffff'
        }).setOrigin(0.5);

        btn.on('pointerdown', callback);
    }

    changeHp (delta)
    {
        this.hp = Phaser.Math.Clamp(this.hp + delta, 0, this.maxHp);
        const targetW = Math.max(0, this.maxWidth * (this.hp / this.maxHp));

        this.hpFill.setVisible(this.hp > 0);
        this.hpText.setText(`MAGMA GOLEM  —  ${this.hp} / ${this.maxHp} HP`);

        if (delta < 0)
        {
            this.boss.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
            this.time.delayedCall(90, () => this.boss.clearTint());
        }

        this.tweens.add({
            targets: this.hpFill,
            width: Math.max(20, targetW),
            duration: 240,
            ease: 'Quad.easeOut'
        });

        this.updateBarColor();
    }

    updateBarColor ()
    {
        const ratio = this.hp / this.maxHp;
        if (ratio > 0.5)
        {
            this.hpFill.setTint(0x44ee66);
        }
        else if (ratio > 0.25)
        {
            this.hpFill.setTint(0xffcc33);
        }
        else
        {
            this.hpFill.setTint(0xff4444);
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
