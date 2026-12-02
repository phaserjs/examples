class Example extends Phaser.Scene
{
    preload ()
    {
        this.load.image('bg', 'assets/skies/darkstone.png');
        this.load.atlas('monsters', 'assets/atlas/monsters.png', 'assets/atlas/monsters.json');
    }

    create ()
    {
        this.add.image(400, 300, 'bg');

        this.add.text(400, 34, 'Sprite Data Component & Reactive HP Bars', {
            fontFamily: 'Arial',
            fontSize: '25px',
            color: '#ffffff'
        }).setOrigin(0.5);

        const units = [
            { frame: 'hero-warrior', name: 'Warrior', hp: 100, maxHp: 100, scale: 0.9 },
            { frame: 'hero-mage', name: 'Mage', hp: 70, maxHp: 80, scale: 1.0 },
            { frame: 'icegolem', name: 'Ice Golem', hp: 140, maxHp: 140, scale: 0.65 },
            { frame: 'troll', name: 'Cave Troll', hp: 110, maxHp: 120, scale: 0.7 }
        ];

        units.forEach((u, i) =>
        {
            const x = 140 + i * 175;
            const y = 325;

            const sprite = this.add.sprite(x, y, 'monsters', u.frame)
                .setScale(u.scale)
                .setInteractive({ useHandCursor: true });

            //  Store custom game state directly on the sprite
            sprite.setData({
                name: u.name,
                hp: u.hp,
                maxHp: u.maxHp
            });

            //  Health bar UI attached visually above the sprite
            const barBg = this.add.rectangle(x, y - 115, 114, 16, 0x111111).setStrokeStyle(2, 0x666666);
            const barFill = this.add.rectangle(x - 55, y - 115, 110, 12, 0x44dd66).setOrigin(0, 0.5);
            const hpLabel = this.add.text(x, y + 105, '', {
                fontFamily: 'Arial',
                fontSize: '15px',
                color: '#ffffff',
                align: 'center'
            }).setOrigin(0.5);

            const refreshBar = () =>
            {
                const hp = sprite.getData('hp');
                const maxHp = sprite.getData('maxHp');
                const ratio = Phaser.Math.Clamp(hp / maxHp, 0, 1);

                barFill.width = 106 * ratio;
                barFill.fillColor = ratio > 0.5 ? 0x44dd66 : (ratio > 0.25 ? 0xffbb33 : 0xff4444);
                hpLabel.setText(`${sprite.getData('name')}\nHP: ${hp} / ${maxHp}`);
            };

            refreshBar();

            //  React automatically whenever 'hp' data changes
            sprite.on('changedata-hp', () =>
            {
                refreshBar();
            });

            //  Click to deal 20 damage (or heal back to full once depleted)
            sprite.on('pointerdown', () =>
            {
                const current = sprite.getData('hp');
                if (current > 0)
                {
                    sprite.setData('hp', Math.max(0, current - 20));
                    sprite.setTint(0xff6666);
                    this.time.delayedCall(90, () => sprite.clearTint());
                }
                else
                {
                    sprite.setData('hp', sprite.getData('maxHp'));
                }
            });
        });

        this.add.text(400, 525, 'Click any character to modify hp via setData() — bars update via changedata-hp', {
            fontFamily: 'Arial',
            fontSize: '15px',
            color: '#cccccc'
        }).setOrigin(0.5);
    }
}

const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    backgroundColor: '#1a1a1a',
    parent: 'phaser-example',
    scene: Example
};

const game = new Phaser.Game(config);
